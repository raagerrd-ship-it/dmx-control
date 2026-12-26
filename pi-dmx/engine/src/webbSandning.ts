/** DET SOM SKICKAS TILL TELEFONERNA: inställningarna när något ändras, och mätarna 20 gånger i sekunden medan någon har sidan öppen. */
import type { FastifyInstance } from "fastify";
import type { Frame } from "./analyser.js";
import type { EngineConfig } from "./config.js";
import { logHealth } from "./healthLog.js";
import { ljudprogram } from "./ljudprogram.js";
import type { ServerDeps } from "./server.js";

/** Det som används av ws-paketets WebSocket. */
export interface Telefon { readyState: number; bufferedAmount: number; send(s: string): void }

// PORT 80 OCH 443 ÄR EN BOX: båda servrarnas telefoner får samma config (12-25).
const servrar = new Set<FastifyInstance>();
export const kopplaServer = (app: FastifyInstance): void => {
  servrar.add(app);
  app.addHook("onClose", async () => { servrar.delete(app); });
};
const telefoner = (app: FastifyInstance): Iterable<Telefon> & { size: number } => app.websocketServer.clients;

/** Configen som telefonerna får den: utan gamla nycklar som kan ligga kvar i en äldre config.json. */
export const configMsg = (cfg: EngineConfig): string => {
  const { replicateToken: _1, acrKey: _2, acrSecret: _3, ...config } = cfg as EngineConfig & Record<string, unknown>;
  return JSON.stringify({ type: "config", config });
};

// ---- Backpressure ---------------------------------------------------------
// En långsam klient (svag WiFi-länk, mobil i bakgrunden) får annars sin
// send-kö att växa obegränsat: paketen levereras till slut, men då är de
// sekunder gamla och UI:t "spelar upp" gammal analys i slow motion.
//
// Regler:
//  • Analyspaket (`frame`) är FÄRSKVARA — köas aldrig. Är kön full släpps
//    paketet helt; nästa tick (50 ms) har färskare data ändå.
//  • State-paket (config, songList, …) måste komma fram, men bara det
//    SENASTE av varje typ är intressant. De läggs i en per-klient map
//    nycklad på `type`, så ett nyare paket skriver över ett äldre oskickat.
//    Kön flushas när sockets buffert har dränerats.
const HIGH_WATER = 4096;   // bytes i sockets sendbuffert = "klienten hänger inte med"
const vantar = new WeakMap<Telefon, Map<string, string>>();

/** Skicka ett state-paket med koalescering per typ (senaste vinner). */
export function sendState(c: Telefon, type: string, s: string): void {
  if (c.readyState !== 1) return;
  if (c.bufferedAmount > HIGH_WATER) {
    let p = vantar.get(c);
    if (!p) vantar.set(c, p = new Map());
    p.set(type, s);
    return;
  }
  vantar.get(c)?.delete(type);   // vi skickar det färska nu
  c.send(s);
}

/** Töm koalescerade state-paket för en klient som hunnit ikapp. */
function flushState(c: Telefon): void {
  const p = vantar.get(c);
  if (!p || p.size === 0) return;
  if (c.bufferedAmount > HIGH_WATER) return;
  for (const s of p.values()) c.send(s);
  p.clear();
}

const CONFIG_MS = 50;   // configen skickas högst så ofta: det görs i samma tråd som ljuset
let configVantar: NodeJS.Timeout | null = null, configIgen = false;

/** Aktuell config till alla anslutna telefoner, på båda portarna. Direkt, och ändras den tätt kommer den senaste efter CONFIG_MS. */
export function broadcastConfig(cfg: EngineConfig): void {
  if (configVantar) { configIgen = true; return; }
  const s = configMsg(cfg);
  for (const a of servrar) for (const c of telefoner(a)) sendState(c, "config", s);
  configVantar = setTimeout(() => {
    configVantar = null;
    if (configIgen) {
      configIgen = false;
      broadcastConfig(cfg);
    }
  }, CONFIG_MS);
  configVantar.unref();
}

// Mätarvärdena skickas 20 Hz till mobilen. Ett rått 0.42837192612 kostar 13
// tecken i varje paket och UI:t visar tre decimaler i bästa fall — tre
// decimaler räcker och halverar paketet, vilket är färre bytes över WiFi och
// därmed längre till HIGH_WATER-gränsen på en svag länk.
const r3 = (v: number | undefined) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v);

/** MÄTARNA: EN delad fläkt för alla klienter på en port.
 *  Tidigare hade varje socket sin EGEN 50 ms-timer och sin egen
 *  JSON.stringify → N× serialisering och N osynkade pushar. Nu byggs
 *  payloaden en gång per tick och samma sträng skickas till alla.
 *
 *  TOPPHÅLLNING + BATCH: vi POLLAR frames på 40 Hz men SKICKAR på 20 Hz, och
 *  tar MAX av level/energy/kick och OR av beat mellan två pushar. Analysatorn
 *  kan variera i takt (375 Hz normalt, men BPM-strid/tystnad glesar ut) utan
 *  att mätaren hackar — UI:t får alltid toppen i intervallet istället för ett
 *  slumpmässigt ögonblicksvärde som råkade ligga i en dal.
 *
 *  Beat-lås-prick: räkna takt-index ur den STABILA PLL-taktklockan (cfg.beat,
 *  samma som effekternas beatPulse) och flagga `beat:true` den push där indexet
 *  går fram. Servern kör på Pi:n → samma klocka som anchorMs (klient-oberoende).
 *  OBS: använd cfg.beat.anchorMs (stabilt, PLL-fasat), INTE frame.kickAnchorMs
 *  som hoppar till varje ny kick och nollar indexet → sporadiska blink. */
export class Matarflakt {
  private lastBeatIdx = -1;
  private frameDrops = 0;         // analyspaket släppta pga full sendbuffert (diagnostik)
  private lastDropLogMs = 0;
  private pkLevel = 0;
  private pkEnergy = 0;
  private pkKick = false;
  private pkBeat = false;
  private subTick = 0;
  private timer: ReturnType<typeof setInterval> | null = null;
  private sandStund: EngineConfig["moment"];   // stunden sidorna känner till

  constructor(private readonly app: FastifyInstance, private readonly deps: ServerDeps) { this.sandStund = deps.cfg.moment; }

  /** Startas av första telefonen och stoppar sig själv när den sista har gått. */
  start(): void { if (!this.timer) { this.subTick = 0; this.timer = setInterval(() => this.tick(), 25); } }

  private tick(): void {
    const { deps } = this;
    const frame = deps.getLatestFrame();
    if (!frame) return;
    // 1) Ackumulera topparna (körs 40 Hz).
    if (frame.level > this.pkLevel) this.pkLevel = frame.level;
    if (frame.energy > this.pkEnergy) this.pkEnergy = frame.energy;
    if (frame.kick) this.pkKick = true;
    const bc = deps.cfg.beat;
    if (bc && bc.bpm > 40) {
      const idx = Math.floor((Date.now() - bc.anchorMs) / (60000 / bc.bpm));
      if (this.lastBeatIdx >= 0 && idx > this.lastBeatIdx) this.pkBeat = true;
      this.lastBeatIdx = idx;
    } else { this.lastBeatIdx = -1; }
    // 2) Skicka varannan tick (20 Hz) — en sträng för alla klienter.
    if (++this.subTick < 2) return;
    this.subTick = 0;
    // tårtan gick tillbaka av sig själv: sidans rattar följer med
    if (deps.cfg.moment !== this.sandStund) { this.sandStund = deps.cfg.moment; broadcastConfig(deps.cfg); }
    const clients = telefoner(this.app);
    if (clients.size === 0) {
      if (this.timer) { clearInterval(this.timer); this.timer = null; }
      return;
    }
    const s = this.ram(frame);
    this.pkLevel = 0;
    this.pkEnergy = 0;
    this.pkKick = false;
    this.pkBeat = false;
    for (const c of clients) {
      if (c.readyState !== 1) continue;
      // Klienten hänger inte med → SLÄPP analyspaketet (färskvara, aldrig kö).
      if (c.bufferedAmount > HIGH_WATER) { this.frameDrops++; continue; }
      // Har den precis dränerat kön? Skicka eftersläpande state FÖRST, så UI:t
      // aldrig ritar en frame mot en gammal config.
      flushState(c);
      c.send(s);
    }
    this.loggaSlapp();
  }

  private ram(frame: Frame): string {
    const { deps } = this;
    const p = frame.profile;
    // INGÅNGENS TOPPNIVÅ till sidans övre mätare (ägaren 11-13: "mätarna visar olika ... lika släpande som nedre så det är enkelt för
    // gästerna att justera"): SAMMA mätare som Ingångsnivå-kortet. Den hålls vaken bara medan någon har sidan öppen.
    const il = deps.inputMeter?.status();
    return JSON.stringify({
      type: "frame",
      level: r3(this.pkLevel),
      inNow: il ? Math.round(il.nowDb * 10) / 10 : null, inPeak: il ? Math.round(il.peakDb * 10) / 10 : null, inState: il ? il.state : "saknas",
      energy: r3(this.pkEnergy),
      kick: this.pkKick,
      gain: r3(frame.gain),
      bpm: frame.bpm,
      bpmConfidence: r3(frame.bpmConfidence),
      intensity: r3(frame.intensity),   // sektionsenergi (diagnostik)
      dropCount: frame.dropCount,   // monoton drop-räknare (diagnostik)
      buildUp: r3(frame.buildUp),    // uppbyggnad 0..1 (diagnostik)
      inRiser: frame.inRiser,       // riser PÅGÅR — utan detta fältet läser en
                                    // extern mätning undefined, vilket i en
                                    // percentiltabell ser exakt ut som en nolla.
                                    // Det ledde till slutsatsen "signalen är död"
                                    // och en revert av en korrekt fix (820e7b6).
      inZone: frame.levelInZone,
      // karaktarsprofil (diagnostik) — rundad som resten
      profile: p ? { punch: r3(p.punch), bass: r3(p.bass), bright: r3(p.bright), beat: r3(p.beat) } : p,
      beat: this.pkBeat,
      beatErr: deps.cfg.beatErr ?? 0,
      mode: deps.getActiveMode(),
      activeIntensity: r3(deps.cfg.activeIntensity),   // vred/slider-position (0..1)
      mainDb: ljudprogram.mainNu(),   // Main på mixern i dB, null = okänt (ljudprogram.ts, 12-25)
      activeMoment: deps.cfg.moment ?? "fest",   // bröllopsläget: aktiv stund, så alla klienter visar samma

      fog: deps.getFogStatus(),     // null när maskinen inte är ansluten
      dmx: deps.getDmx(),           // ljuset som just nu skickas (kanal 1 och uppåt, base64): sidans 3D-bild visar lampornas riktiga färger
      // Drift-hälsa: UI:t visar en banner om DMX-helpern är nere.
      dmxOk: deps.getDmxConnected(),
    });
  }

  /** Logga släpp högst en gång per 10 s — annars döljer en svag länk allt annat. */
  private loggaSlapp(): void {
    if (this.frameDrops === 0) return;
    const now = Date.now();
    if (now - this.lastDropLogMs <= 10000) return;
    this.lastDropLogMs = now;
    logHealth("info", "server", `${this.frameDrops} analyspaket släppta (långsam klient)`);
    this.frameDrops = 0;
  }
}
