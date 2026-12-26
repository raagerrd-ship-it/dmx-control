/**
 * audio-dmx-engine entry point: bygger delarna, kopplar ihop dem och startar dem i ordning. Inget räknas här.
 *
 *   arecord → audio.ts → hopp.ts (analysatorn) → ramloop.ts → kedjan/motor.ts → dmx.ts → Unix socket → dmx-helper → PL011 → MAX485
 *
 *   startconfig.ts   inställningarna, ur /var/lib/audio-dmx-engine/config.json (sparas av persist.ts när något ändras)
 *   ingang.ts        ljudkortets ingång, och vad som görs när inspelningen krånglar
 *   ramloop.ts       när en ruta räknas, och vad lamporna får utan ljud
 *   knappar.ts       lägesknappen, stundknapparna och vredet
 *   server.ts        sidan på :80 och :443
 */

import "./v8Tiering.js";   // FORST: V8 optimerar om efter 100 anrop i st f 3000 (skrapet 450 -> 185 kB/s, se filen)
import { isLogOn } from "./quiet.js";   // FORST: tystar console.log innan ovriga moduler hinner logga
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { AudioCapture } from "./audio.js";
import { createAnalyser } from "./analyser.js";
import { BeatFeed } from "./beatFeed.js";
import { activeSlots } from "./config.js";
import { DmxSender } from "./dmx.js";
import { DmxSond } from "./dmxsond.js";
import { EffectEngine } from "./effects.js";
import { Hopp } from "./hopp.js";
import { applyInputRouting, valdIngang, vaktaInspelningen } from "./ingang.js";
import { InputMeter } from "./inputMeter.js";
import { logHealth } from "./healthLog.js";
import { DmxInput } from "./kedjan/input.js";
import { DmxOutput } from "./kedjan/output.js";
import { byggMotor } from "./kedjan/skal.js";
import { nastaLage, startaKnappar } from "./knappar.js";
import { ljudprogram } from "./ljudprogram.js";
import { LongRecord } from "./longRecord.js";
import { flushSave, scheduleSave } from "./persist.js";
import { Ramloop } from "./ramloop.js";
import * as health from "./runtimeHealth.js";
import { startServer, type Server } from "./server.js";
import { startConfig } from "./startconfig.js";
import { warmUpInBackground } from "./warmup.js";

const cfg = await startConfig();
// Re-apply the chosen codec input routing (the boot service restores the aux
// default; this honors a persisted mic choice). Inspelningen startar när den är klar (capture.start längre ner).
const ingangKlar = applyInputRouting(valdIngang(cfg));

// DELAD ANALYSATOR (analyser.ts/split.ts): tempo/gridfas/sektion gar alltid i en egen trad pa en egen karna —
// motivet ar matningen 15,6 % av hoppen over budget (0,99 ms snitt, toppar 235 ms mot 2,67 ms).
// EN KÄLLA (r0): analysatorns rutnät sätts av dess klocka (setBeatGrid), aldrig i motorns cfg.beat
const analyser = createAnalyser(BeatFeed.analyserCfg(cfg));
analyser.resetGain(valdIngang(cfg) === "mic" ? 20 : 1);
analyser.setGainLock(valdIngang(cfg) !== "mic", 1);  // aux: fixed 1x
const effects = new EffectEngine(cfg);
const dmx = new DmxSender();
const sond = new DmxSond(cfg);
const ram = new Ramloop(cfg, dmx, sond, () => motor.tick(), () => effects.darkForMs());
const slotsFor = () => Math.max(activeSlots(cfg.fixtures), cfg.fog?.enabled ? cfg.fog.address : 0);
ram.slots = slotsFor();
// MOTORN (ritningen steg 5, kedjan/motor.ts = lotus fil): INPUT (analysatorns senaste frame) → DIRIGENT → EFFEKT → HEARTBEAT → OUTPUT.
// Blocken byggs i kedjan/skal.ts: INPUT (frame, rutans klocka, kicken), DIRIGENT (steg 8, kedjan/dirigent.ts), EFFEKT (effects.render),
// HEARTBEAT (steg 7) och OUTPUT (steg 6, kedjan/output.ts: gör universumet och skickar det, dmx.send); ram.efter() är ramens
// bokföring efteråt. Samma motor i verktygen.
const output = new DmxOutput(cfg, dmx, () => ram.slots, (u) => ram.efter(u));
const input = new DmxInput(() => ram.frame);
const motor = byggMotor(input, effects, output);

// LATGRANS UR LJUDET (2026-09-23). Det enda som blev kvar av latminnet: allt annat - fingeravtryck,
// igenkanning, replay, inlarning, offline-tvatt, strukturanalys, namngivning - var offline-arbete som ska ske
// pa PC:n och kostade i drift synkron disk-I/O + en BigInt-indexombyggnad (sekunder pa Pi:n) vid varje
// latcommit. Gransdetektorn ar utbruten oforandrad (tools/boundaryEquiv.mjs bevisar samma hop) och matas
// fran analysatorns stora FFT precis som forr - ingen extra transform.
// KOPPLINGEN PER HOPP (hopp.ts, kedjan steg 1): gransdetektorn, latgransen och klockans utfall - samma fil som verktygen kor.
const hopp = new Hopp(analyser, cfg, {
  softenRange: () => motor.dirigent.softenRange(),   // låtgränsen: dirigentens manus och palett glöms (ritningen steg 8)
  // kicken går via kopplingen (ritningen steg 2) in i INPUT (steg 8: rutans information), som i verktygen
  registerKick: (s) => input.kick(s),
});
// /api/health-log split (2026-11-08)
if (analyser.hopLane) { const lane = analyser.hopLane; health.setSplitStats(() => lane.stats()); }

// TAKTMATNINGEN (kick-PLL, tillit, fasfoljare, coast) bor i ANALYSATORN (analyserClock.ts, a7r): taktvägen eller sist i process().
// INGÅNGSMÄTAREN (inputMeter.ts): nivån och ett klipp av det råa ljudet till /setup; vilar när ingen tittar.
const inputMeter = new InputMeter(cfg.audio.rate);
// LANGINSPELNING (longRecord.ts): samma mapp som inspelarens fangster, sa hamtaren/banken ser dem.
const longRec = new LongRecord(process.env.DMX_RECORDER_DIR || "/var/lib/audio-dmx-engine/snippets", cfg.audio.rate, {
  latestFrame: () => ram.frame, look: () => effects.getActiveMode(), why: () => motor.dirigent.switchWhy,
  beat: () => (cfg.beat ? { bpm: cfg.beat.bpm, confidence: cfg.beat.confidence ?? 0 } : null),
});

const capture = new AudioCapture({
  device: cfg.audio.device,
  rate: cfg.audio.rate,
  channels: cfg.audio.channels,
  channel: cfg.audioChannel ?? "auto",
  hopSamples: cfg.fft.hop,
});

const HOP_MS = (cfg.fft.hop / cfg.audio.rate) * 1000;
health.setAnalyserBudgetMs(HOP_MS);   // en hop far kosta hogst en hop-period
capture.on("chunk", (samples: Float32Array) => {
  // MATNING BARA VID FELSOKNING (2026-10-04, agaren): runtimeHealth ar ren diagnostik (/api/health-log); watchdogens /health
  // bygger pa lastChunkAt och paverkas inte. PUT /api/debug/verbose {enabled:true} slar pa tidtagningen.
  const diag = isLogOn();
  const t0 = diag ? performance.now() : 0;
  // släckgränsen live + analysatorn (hopp.ts); ljudprogrammets krokar (ljudprogram.ts)
  const frame = ljudprogram.efter(hopp.analys(ljudprogram.fore(samples)));
  if (diag) {
    const anMs = performance.now() - t0;
    health.noteSlowCall("analyser.process", anMs);
    health.noteAnalyser(anMs);   // kostnad mot hop-budgeten (avgor om DMX ocksa behover worker-delningen)
    health.noteChunk();
  }
  longRec.push(samples);     // langinspelningen (knappen i /setup; en null-koll i vila, se longRecord.ts)
  inputMeter.push(samples);  // ingångsmätaren (/setup; en jämförelse i vila)
  ram.ljud(frame);
  hopp.koppla(frame);   // latgransen, klockans utfall och kicken (registerKick) till motorn (hopp.ts)
  if (frame.kick) ram.kick();
});
vaktaInspelningen(capture, cfg);
ram.start();

// 1 Hz-sampling av hälsomåtten (event-loop-lag mäts som schemats egen försening).
setInterval(() => { if (isLogOn()) health.sample(); }, 1000);   // diagnostik bara vid felsokning

// FÖRST INGÅNGEN, SEDAN INSPELNINGEN (2026-12-26): alsactl och amixer ställde om kodeken medan arecord just hade öppnat den, och
// arecord dog med Input/output error vid varje start. Väntar högst 2 s (ingang.ts ROUTING_MAX_MS).
void ingangKlar.then(() => capture.start());

const servrar: Server[] = [];
let knappar: ReturnType<typeof startaKnappar> | null = null;   // startas sist
/** Något ändrades på boxen (knapp eller vred): spara och säg till sidorna. */
const andrat = () => {
  scheduleSave(cfg);
  knappar?.synkaVredet();
  servrar[0]?.broadcastConfig();   // når telefonerna på båda portarna (server.ts servrar)
};

const serverDeps = {
  cfg,
  getLatestFrame: () => ram.frame,
  getActiveMode: () => effects.getActiveMode(),
  longRecord: longRec,
  inputMeter,
  // DIAGNOS för watchdogen, "" = frisk. Ett ljudfel går att laga riktat (starta om capturen) utan att slå ner hela showen med en
  // processomstart. En tappad förbindelse med hjälparen står i hälsologgen och på sidan: där hjälper det inte att starta om motorn.
  getFailReason: () => {
    if (ram.utanLjud() >= 10000) return capture.inSafeMode ? "audio-safe" : "audio";   // inget ljud bearbetat på 10 s
    // Den långsamma analysen (takt, sektion, drop) står still sedan 10 s och kommer inte igång själv. Aldrig de första 10 minuterna:
    // ett fel som kommer tillbaka direkt vid varje start får inte släcka riggen om och om igen.
    const s = analyser.hopLane?.stats();
    if (s && s.written * HOP_MS > 600_000 && s.behind * HOP_MS > 10_000) return "analysator";
    return "";
  },
  recoverAudio: () => capture.recover(),
  getDmxConnected: () => dmx.isConnected(),
  getDmx: () => { const u = ram.skickad(); return u ? Buffer.from(u.buffer, 0, ram.slots).toString("base64") : ""; },
  getFogStatus: () => output.getFogStatus(),           // rökmaskinen bor i output (ritningen steg 6)
  resetFogService: () => output.resetFogService(),
  probeDmx: (channels: number[], frames: number) => sond.start(channels, frames),
  cycleMode: () => {
    nastaLage(cfg);
    andrat();
    return cfg.mode;
  },
  onConfigChanged: () => {
    scheduleSave(cfg);
    knappar?.synkaVredet();   // nästa vridning fortsätter från sidans reglage
    ram.slots = slotsFor();
  },
};
/** Sidan får aldrig stoppa ljuset: går porten inte att öppna spelar motorn vidare och försöker igen. */
async function oppnaSidan(port: number, tls?: { key: Buffer; cert: Buffer }): Promise<void> {
  try {
    servrar.push(await startServer(serverDeps, port, tls));
    console.log(`sidan på port ${port}`);
  } catch (e) {
    logHealth("err", "sidan", `port ${port}: ${(e as Error).message}, nytt försök om 10 s`);
    setTimeout(() => void oppnaSidan(port, tls), 10_000);
  }
}
await oppnaSidan(Number(process.env.PORT ?? 80));

// UPPVARMNING (2026-09-27, realtidsprincipen - se warmup.ts): V8 far se alla sallsynta grenar pa skrap-instanser sa att
// process() optimeras en gang och ligger kvar. Startas EFTER server + ljud (22:54: bitar under uppstarten forsenade /health
// -> vakthunden startade om) och kors i sma bitar i bakgrunden. Klippet ligger bredvid bygget (../warmup/warmup.wav).
{
  const wp = fileURLToPath(new URL("../warmup/warmup.wav", import.meta.url));
  // I BAKGRUNDEN i sma bitar (22:49: synkron uppvarmning blockerade /health -> pi-dmx-watchdog startade om i loop).
  warmUpInBackground(cfg, wp, (r) => {
    if (r) console.warn(`[warmup] klar: ${r.secs.toFixed(0)} s ljud, ${r.hops} hop pa ${(r.ms / 1000).toFixed(1)} s (i bakgrunden)`);
    else console.warn(`[warmup] hoppas over: ${wp} saknas eller fel format (mono 16-bit ${cfg.audio.rate} Hz)`);
  });
}

// HTTPS on 443 (self-signed) — kept in case future features need a secure
// context on the phone (getUserMedia etc.). Optional, serves same routes.
const TLS_KEY = "/etc/audio-dmx/tls/key.pem";
const TLS_CERT = "/etc/audio-dmx/tls/cert.pem";
if (existsSync(TLS_KEY) && existsSync(TLS_CERT)) {
  try { await oppnaSidan(443, { key: readFileSync(TLS_KEY), cert: readFileSync(TLS_CERT) }); }
  catch (e) { console.error("[https] nyckeln gick inte att läsa:", (e as Error).message); }
}

knappar = startaKnappar(cfg, andrat);

// Rökens drifträknare tickar i RENDERLOOPEN, inte via config-meddelanden — utan
// det här skulle de bara nå flashen av en slump (nästa gång någon råkar röra en
// inställning). Spara var 5:e minut, och bara när något faktiskt rökt sedan
// sist: en tomgångsskrivning per 5 min hela kvällen sliter på SD-kortet i onödan.
let savedSprayMs = cfg.fog?.sprayMs ?? 0;
setInterval(() => {
  const s = cfg.fog?.sprayMs ?? 0;
  if (s !== savedSprayMs) { savedSprayMs = s; scheduleSave(cfg); }
}, 300000);

process.on("SIGTERM", async () => {
  capture.stop();
  knappar?.stop();
  dmx.close();
  const hogst = new Promise((ok) => setTimeout(ok, 5000));   // ett trögt kort får inte hålla kvar motorn
  await Promise.race([Promise.all([flushSave(), longRec.sparat()]), hogst]);
  process.exit(0);
});
