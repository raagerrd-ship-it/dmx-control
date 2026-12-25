/**
 * Fastify HTTP + WebSocket for the mobile control UI.
 *
 * Serves the static PWA at / and exposes /ws for realtime state.
 * Config mutations from the client are applied to the shared config object
 * (which the effect engine reads every frame).
 */

import Fastify, { FastifyInstance } from "fastify";
import fastifyStatic from "@fastify/static";
import fastifyWebsocket from "@fastify/websocket";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { spawn, execFile } from "node:child_process";
import { promisify } from "node:util";
import { isLogOn, setLogOn } from "./quiet.js";
// 2026-10-04 (som lotus): git/nmcli asynkront - den synkrona varianten holl showens huvudtrad tills kommandot var klart nar
// nagon oppnade uppdaterings- eller wifi-panelen. Utan skal (nmcli far SSID/losenord fran anvandaren).
const execFileP = promisify(execFile);
import { readFileSync, writeFileSync, copyFileSync, existsSync, createReadStream } from "node:fs";
import type { EngineConfig, FixtureConfig, Mode, FixturePreset, ChannelRole } from "./config.js";
import { defaultConfig, fixtureRoles, lamporForst, PLATS_CM, RUM_SAKER, STALLNING_LUCKA_CM } from "./config.js";
import { applyIntensity } from "./moods.js";
import { isMoment, pressMoment, cleanTheme } from "./moment.js";
import type { FogStatus } from "./kedjan/output.js";
import type { Frame } from "./analyser.js";
import { EFFECT_MAP, EFFECT_META } from "./effects/registry.js";
import { logHealth, getHealthLog } from "./healthLog.js";
import { getRuntimeHealth, getAnalyserCost, getSplitStats } from "./runtimeHealth.js";
import { getPerf } from "./perfStats.js";
import { ljudprogram } from "./ljudprogram.js";
import { pin, pinSida } from "./pin.js";


// Version hämtas från package.json vid startup — ingen build-tid-magi, bara en
// synkron read en gång per process.
let PKG_VERSION = "dev";
try {
  const pkgPath = join(__dirname_shim(), "..", "package.json");
  PKG_VERSION = JSON.parse(readFileSync(pkgPath, "utf8")).version || "dev";
} catch { /* dev-läge utan package.json bredvid dist/ */ }
function __dirname_shim() { return dirname(fileURLToPath(import.meta.url)); }


const __dirname = dirname(fileURLToPath(import.meta.url));

// The card-level jack switches (Onboard MIC / MIC Jack / AUX Jack) are NOT
// captured by alsactl and reset to defaults (room mic ON) on every restore —
// they must be set explicitly after each state load.
// KLAR när kommandona är körda, och senast efter ROUTING_MAX_MS: motorn väntar på det före första inspelningen (index.ts), och en
// hängd amixer får aldrig hålla kvar en tyst rigg.
const ROUTING_MAX_MS = 2000;
export function applyInputRouting(input: "aux" | "mic"): Promise<void> {
  // Hela analoga kedjan sätts explicit — restore tappar även Aux-amp/mixins.
  const sw = input === "aux"
    ? "amixer -c Zero -q set 'AUX Jack' on; amixer -c Zero -q set 'Onboard MIC' off; amixer -c Zero -q set 'MIC Jack' off; " +
      // INGANGSNIVA (ladan 2026-10-07, agaren: "mycket battre nu"): Aux 53 (0 dB) + Mixin PGA +6/+3 dB overstyrde - 22-29 % av
      // samplen klippta, nastan varje sekund i 0 dBFS, nivaskillnaderna nadde aldrig analysatorn. Aux 49 = -6 dB, PGA 3 = 0 dB.
      // 10-08: klippte FORTFARANDE vid -6 dB (live niva 0,71-0,86, ~2,5 dB spann); 12 dB lagre gav 16,5 dB fall och ~9 dB spann
      // => klippningen satt i kodekens forstarkning, inte i mixern. Aux 41 = -18 dB STANDARD (agaren i ladan 10-08).
      "amixer -c Zero -q set 'Aux' 41 on; amixer -c Zero -q set 'Mixin PGA' 3; amixer -c Zero -q set 'Mixin Left Aux Left' on; amixer -c Zero -q set 'Mixin Right Aux Right' on"
    : "amixer -c Zero -q set 'Onboard MIC' on; amixer -c Zero -q set 'AUX Jack' off; amixer -c Zero -q set 'MIC Jack' off; " +
      "amixer -c Zero -q set 'Aux' 0 off; amixer -c Zero -q set 'Mixin Left Aux Left' off; amixer -c Zero -q set 'Mixin Right Aux Right' off";
  return new Promise((klar) => {
    const t0 = performance.now();
    const slut = (hur: string): void => { clearTimeout(tak); console.error(`[audioInput] ${hur} ${Math.round(performance.now() - t0)} ms`); klar(); };
    const tak = setTimeout(() => slut("svarar inte, går vidare efter"), ROUTING_MAX_MS);
    spawn("sh", ["-c", `alsactl restore Zero -f /etc/alsa/codec-zero-${input}.state 2>/dev/null; ${sw}`], { stdio: "ignore" })
      .on("error", (e) => slut(`spawn: ${(e as Error).message}`))   // annars kraschar ett spawn-fel hela root-processen
      .on("exit", () => slut("inställd på"));
  });
}

export interface ServerDeps {
  cfg: EngineConfig;
  getLatestFrame: () => Frame | null;
  /** Effekten som renderas just nu (smart-läget roterar). */
  getActiveMode: () => Mode;
  /** Langinspelningen (knappen "Spela in 5 min" i /setup). */
  longRecord?: { start(seconds: number): unknown; stop(): unknown; status(): unknown; mark(kind: string): unknown; editMark?(i: number, kind: string | null): unknown; lastPath?(): string };
  /** Ingångsmätaren (inputMeter.ts): nivån de senaste 3 s och ett WAV-klipp av det råa ljudet. */
  inputMeter?: { status(): { state: string; peakDb: number; rmsDb: number; crestDb: number; nowDb: number }; wav(seconds: number): Buffer };
  /** True om ljud-pipelinen bearbetat en frame nyligen (för watchdog /health). */
  getHealthy: () => boolean;
  /** Diagnos när getHealthy() är false: "audio" | "audio-safe" | "dmx" | "". */
  getFailReason?: () => string;
  /** Starta om ENBART ljudinfångningen (watchdogens riktade åtgärd). */
  recoverAudio?: () => void;

  /** True om DMX-sockeln mot helpern är öppen. UI:t visar röd banner annars. */
  getDmxConnected: () => boolean;
  /** Senast skickade DMX-kanalerna som base64 ("" innan något har skickats). Anropas bara medan någon har sidan öppen, 20 ggr/s. */
  getDmx: () => string;
  /** Rökmaskinens tillstånd (uppvärmning/värmekonto/drifträknare). null = ej ansluten. */
  getFogStatus: () => FogStatus | null;
  /** Nollställ rökmaskinens drifträknare efter underhåll. */
  resetFogService: () => void;
  probeDmx?: (channels: number[], frames: number) => void;
  onConfigChanged?: () => void;

  /** Advance to the next mode in the shared cycle. Returns the new mode. */
  cycleMode: () => Mode;
  /** Reset the AGC after an input-routing switch. */
  resetAgc: (startGain?: number) => void;
  setGainLock: (locked: boolean) => void;
}

export interface Server {
  app: FastifyInstance;
  /** Push current config to all connected clients (e.g. after a physical button press) */
  broadcastConfig: () => void;
}

// PORT 80 OCH 443 ÄR EN BOX: båda servrarnas telefoner får samma config, och blinkningen är en och samma (12-25).
const servrar = new Set<FastifyInstance>();
let identifyTimer: NodeJS.Timeout | null = null;
/** Configen som telefonerna får den: utan gamla nycklar som kan ligga kvar i en äldre config.json. */
const configMsg = (cfg: EngineConfig): string => {
  const { replicateToken: _1, acrKey: _2, acrSecret: _3, ...config } = cfg as any;
  return JSON.stringify({ type: "config", config });
};

export async function startServer(
  deps: ServerDeps,
  port = 80,
  tls?: { key: Buffer; cert: Buffer },
): Promise<Server> {
  const app = Fastify((tls ? { logger: false, https: tls } : { logger: false }) as any) as unknown as FastifyInstance;

  // Identify runner: blinks fixtures in order (or one specific fixture) so the
  // user can visually locate them. All state lives on cfg.identify so the
  // effect engine picks it up on the next frame.
  const stopIdentify = () => {
    if (identifyTimer) { clearInterval(identifyTimer); identifyTimer = null; }
    deps.cfg.identify = null;
    broadcast();
  };
  const startIdentifyAll = (stepMs = 700) => {
    stopIdentify();
    if (deps.cfg.fixtures.length === 0) return;
    let i = 0;
    deps.cfg.identify = { index: 0 };
    broadcast();
    identifyTimer = setInterval(() => {
      i++;
      if (i >= deps.cfg.fixtures.length) { stopIdentify(); return; }
      deps.cfg.identify = { index: i };
      broadcast();
    }, stepMs);
  };
  const identifyOne = (index: number, holdMs = 1500) => {
    stopIdentify();
    if (index < 0 || index >= deps.cfg.fixtures.length) return;
    deps.cfg.identify = { index };
    broadcast();
    identifyTimer = setTimeout(() => stopIdentify(), holdMs);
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
  const pendingOf = (c: any): Map<string, string> => (c.__pending ??= new Map<string, string>());

  /** Skicka ett state-paket med koalescering per typ (senaste vinner). */
  const sendState = (c: any, type: string, s: string) => {
    if (c.readyState !== 1) return;
    if ((c.bufferedAmount ?? 0) > HIGH_WATER) { pendingOf(c).set(type, s); return; }
    const p = pendingOf(c);
    if (p.size) p.delete(type);   // vi skickar det färska nu
    c.send(s);
  };

  /** Töm koalescerade state-paket för en klient som hunnit ikapp. */
  const flushState = (c: any) => {
    const p = c.__pending as Map<string, string> | undefined;
    if (!p || p.size === 0) return;
    if ((c.bufferedAmount ?? 0) > HIGH_WATER) return;
    for (const s of p.values()) c.send(s);
    p.clear();
  };

  /** Aktuell config till alla anslutna telefoner, på båda portarna. */
  let sandStund = deps.cfg.moment;   // stunden i den senast skickade configen (ramloopen)
  const broadcast = () => {
    const s = configMsg(deps.cfg);
    for (const a of servrar) for (const c of a.websocketServer.clients) sendState(c, "config", s);
  };



  await app.register(fastifyWebsocket);
  servrar.add(app);
  // ÄGARENS KOD (pin.ts): allt under /api, /wifi och /factory-reset som inte är gästens nekas utan koden.
  app.addHook("onRequest", async (req, reply) => {
    if (!pin.rutt(req.method, req.routeOptions?.url, req.headers.cookie, req.socket.remoteAddress))
      return reply.code(401).send({ ok: false, error: "Ägarens kod krävs, ladda om sidan" });
  });
  app.get("/api/pin", async (req) => pin.status(req.headers.cookie));
  const pinSvar = (reply: any, r: { kaka: string } | { fel: string }) => "fel" in r ? reply.code(400).send({ ok: false, error: r.fel }) : reply.header("set-cookie", r.kaka).send({ ok: true });
  app.post("/api/pin", async (req, reply) => pinSvar(reply, pin.oppna((req.body as Record<string, unknown> | null)?.kod, req.socket.remoteAddress ?? "")));
  await app.register(fastifyStatic, {
    root: join(__dirname, "..", "public"),
    prefix: "/",
  });
  // Ägar-/setup-sida: samma app, men fixture-/system-/wifi-sektionerna avslöjas
  // bara här (klienten kollar /setup i URL:en). Hyresgäster använder "/". Utan ägarens kod visas sidan som frågar efter den.
  app.get("/setup", (req, reply) => pin.agare(req.headers.cookie, req.socket.remoteAddress) ? reply.header("cache-control", "no-store").sendFile("index.html")
    : reply.header("cache-control", "no-store").type("text/html; charset=utf-8").send(pinSida));

  // CAPTIVE PORTAL: när en telefon/laptop ansluter till Pi-AP:n gör OS:et en
  // "internet-koll" mot en känd URL. DNS på AP:n (dnsmasq-shared.d) pekar ALLA
  // domäner till 192.168.4.1 → koll-requesten landar här. Vi svarar med en 302 →
  // OS:et ser "ingen internet, inloggning krävs" och poppar upp kontroll-sidan
  // automatiskt. Redirect till "/" (hyresgäst-vyn), INTE /setup (ägar-sektioner).
  const CAPTIVE_PORTAL = "http://192.168.4.1/";
  const captiveRedirect = (_req: any, reply: any) => reply.code(302).header("location", CAPTIVE_PORTAL).send();
  // OS-specifika probe-URLer (explicita → vinner över statiska filens wildcard).
  for (const p of [
    "/generate_204", "/gen_204",                 // Android / Chrome OS
    "/hotspot-detect.html",                        // Apple iOS/macOS (CNA)
    "/library/test/success.html",                  // Apple (äldre)
    "/connecttest.txt", "/ncsi.txt", "/redirect",  // Windows NCSI
    "/canonical.html",                             // Firefox
  ]) app.get(p, captiveRedirect);
  // Fallback: alla övriga okända GET (andra probe-varianter, godtyckliga domäner
  // OS:et testar) → samma redirect. Icke-GET behåller normal 404.
  app.setNotFoundHandler((req, reply) => {
    if (req.method === "GET") return captiveRedirect(req, reply);
    return reply.code(404).send();
  });

  // Hälsokoll för watchdog: 200 om ljud-pipelinen lever, annars 503 med DIAGNOS i
  // kroppen ("audio", "audio-safe" eller "dmx"). Watchdogen kan då laga riktat i
  // stället för att alltid starta om motorn — en processomstart släcker showen i
  // ~4 s, en capture-omstart syns knappt.
  app.get("/health", (_req, reply) => {
    if (deps.getHealthy()) reply.code(200).send("ok");
    else reply.code(503).send(deps.getFailReason?.() || "stale");
  });

  // Riktad åtgärd: starta om ENBART ljudinfångningen (watchdogens första steg).
  app.post("/api/audio/recover", async () => { deps.recoverAudio?.(); return { ok: true }; });


  // ---- Version + systemlogg ------------------------------------------------
  // Uthyrning: när något går fel behöver support kunna se "vilken firmware" och
  // "vad hände de senaste minuterna" utan SSH. Version läses en gång vid start
  // (PKG_VERSION), logg är en ring­buffert i minnet (se healthLog.ts).
  app.get("/api/version", async () => ({ version: PKG_VERSION }));
  // LOGGBRYTAREN (2026-10-04, samma som lotus): PUT {enabled:true|false} slar console.log pa/av utan omstart; motorn startar alltid tyst.
  // record finns inte har - ladans motor har ingen inspelare (recorder.ts borta ur bada repona 12-24; langinspelningen ar longRecord.ts).
  app.get("/api/debug/verbose", async () => ({ enabled: isLogOn(), record: false }));
  app.put("/api/debug/verbose", async (req) => {
    const on = ((req.body ?? {}) as Record<string, unknown>).enabled === true;
    setLogOn(on); console.warn(`[debug] felsokningslogg ${on ? "PA" : "AV"}`);
    return { enabled: isLogOn(), record: false };
  });
  // INGÅNGSNIVÅN (inputMeter.ts, /setup "Ingångsnivå"): GET level = nivån de senaste 3 s + den låsta referensen; GET klipp.wav?s=4 =
  // det råa ljudet Pi:n hör just nu (spelas i webbläsaren); POST las {mixer} låser nuvarande nivå med ägarens anteckning om mixern,
  // POST las {clear:true} tar bort låsningen.
  app.get("/api/input/level", async () => ({ ...(deps.inputMeter?.status() ?? { state: "saknas" }), input: deps.cfg.audioInput, cal: deps.cfg.inputCal ?? null }));
  ljudprogram.rutter(app, deps.cfg);   // ljudprogrammet bredvid motorn: tystnad, nivå, och start av kalibrering, karaoke och diskant (ljudprogram.ts)
  app.get("/api/input/klipp.wav", async (req, reply) => {
    if (!deps.inputMeter) return reply.code(404).send({ ok: false });
    const s = Math.max(1, Math.min(8, Number((req.query as Record<string, unknown>)?.s ?? 4) || 4));
    return reply.header("Content-Type", "audio/wav").header("Cache-Control", "no-store").send(deps.inputMeter.wav(s));
  });
  app.post("/api/input/las", async (req, reply) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (b.clear === true) { deps.cfg.inputCal = null; deps.onConfigChanged?.(); broadcast(); return { ok: true, cal: null }; }
    const st = deps.inputMeter?.status();
    if (!st || st.state === "vilar" || st.state === "tyst" || st.state === "saknas") return reply.code(409).send({ ok: false, error: "inget ljud att låsa mot - spela musik och vänta ett par sekunder" });
    if (st.state === "klipper") return reply.code(409).send({ ok: false, error: "ingången klipper - sänk på mixern först" });
    const r = (v: number) => Math.round(v * 10) / 10;
    deps.cfg.inputCal = { peakDb: r(st.peakDb), rmsDb: r(st.rmsDb), crestDb: r(st.crestDb), mixer: String(b.mixer ?? "").slice(0, 120), at: new Date().toISOString() };
    deps.onConfigChanged?.(); broadcast(); return { ok: true, cal: deps.cfg.inputCal };
  });
  // LANGINSPELNING (longRecord.ts): POST {seconds} startar (10..3600), POST {stop:true} sparar det som finns, GET = status.
  app.get("/api/longrec", async () => deps.longRecord?.status() ?? { active: false, error: "saknas" });
  app.post("/api/longrec", async (req) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (!deps.longRecord) return { active: false, error: "saknas" };
    return b.stop === true ? deps.longRecord.stop() : deps.longRecord.start(Number(b.seconds ?? 300));
  });
  // LYSSNA PÅ SENASTE INSPELNINGEN (ägaren 11-13: "först göra 1 min inspelning för att se så det inte är något annat i kedjan som sabbar
  // ljudet"): filen som den ligger på kortet, rakt till webbläsarens spelare.
  app.get("/api/longrec/senaste.wav", async (_req, reply) => {
    const p = deps.longRecord?.lastPath?.() ?? "";
    if (!p || !existsSync(p)) return reply.code(404).send({ ok: false, error: "ingen inspelning sparad sedan motorn startade" });
    return reply.header("Content-Type", "audio/wav").header("Cache-Control", "no-store").send(createReadStream(p));
  });
  // ÄGARENS MARKERING (facit): POST {kind:'latbyte'|'drop'|'mini'|'uppbyggnad'|'intedrop'} - se LongRecord.mark.
  // Med index: ändra ({index, kind}) eller ta bort ({index, remove:true}) en markering i den pågående inspelningen.
  app.post("/api/mark", async (req) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (typeof b.index === "number") return deps.longRecord?.editMark?.(Math.floor(b.index), b.remove === true ? null : String(b.kind ?? "mini")) ?? { ok: false };
    return deps.longRecord?.mark(String(b.kind ?? 'mini')) ?? { ok: false };
  });
  // GC-stopp per sort, renderingstid och händelseloopens fördröjning per minut - alltid på (perfStats.ts, 10-16)
  app.get("/api/perf", async () => getPerf());
  // BRÖLLOPSLÄGET (moment.ts): {"moment":"middag"} - samma väg som gästsidans knappar (tryck på aktiv stund = fest).
  app.get("/api/moment", async () => ({ moment: deps.cfg.moment ?? "fest", themeColors: deps.cfg.themeColors ?? null }));
  app.post("/api/moment", async (req, reply) => {
    const m = ((req.body ?? {}) as Record<string, unknown>).moment;
    if (!isMoment(m)) return reply.code(400).send({ ok: false, error: "moment: fest | forfest | middag | karaoke | forstadans | tartan | show" });
    if (!ljudprogram.stundGar(deps.cfg, m)) return reply.code(400).send({ ok: false, error: "karaoke kräver mixern (Flow 8) i USB" });
    const now = pressMoment(deps.cfg, m); deps.onConfigChanged?.(); broadcast(); return { ok: true, moment: now };
  });
  app.get("/api/health-log", async () => ({
    version: PKG_VERSION,
    now: Date.now(),
    // Realtidsmått (chunk/render-fps, event-loop-lag, jitter, overruns, långa anrop).
    // Max-värden är peak SEDAN FÖRRA hämtningen — läsningen nollställer dem.
    measuring: isLogOn(),   // runtime/analyserCost mats bara med felsokning pa (PUT /api/debug/verbose, 2026-10-04) - annars star de still
    runtime: getRuntimeHealth(),
    analyserCost: getAnalyserCost(),   // us/hop mot hop-budgeten - underlag for worker-beslutet (2026-09-22)
    split: getSplitStats(),   // workerns eftersläpning (taktvägen), alltid levande (2026-11-08)
    events: getHealthLog(),
  }));


  // ---- Config export / import ---------------------------------------------
  // Ägaren kan ladda ner config.json som backup och ladda upp igen — så en
  // brickad enhet kan återskapas på 30 s utan att paras om alla lampor/BLE.
  const CFG_PATH = process.env.CONFIG_PATH ?? "/var/lib/audio-dmx-engine/config.json";
  app.get("/api/config/export", async (_req, reply) => {
    // Strippa transienta fält (samma som persist.ts) så exporten är ren.
    // replicateToken strippas OCKSA: exporten ar en fil agaren delar och sparar,
    // och en API-nyckel i klartext dar ar en lackande hemlighet som overlever
    // langt efter att den glomts bort. Den bor bara i configen pa Pi:n.
    const { identify: _1, beat: _2, beatErr: _3, fogTrigger: _4, walkTest: _5, calTest: _6, levelTest: _10, replicateToken: _7,
            acrKey: _8, acrSecret: _9, ...persist } = deps.cfg as any;
    const body = JSON.stringify({ version: PKG_VERSION, exportedAt: new Date().toISOString(), config: persist }, null, 2);
    const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    return reply
      .header("content-type", "application/json")
      .header("content-disposition", `attachment; filename="pi-dmx-config-${stamp}.json"`)
      .send(body);
  });

  app.post("/api/config/import", async (req, reply) => {
    // Accepterar antingen { config: {...} } (från vår export) eller ett rått
    // config-objekt (för händigt manuellt bruk). Skriver till samma sökväg
    // som persist.ts men går förbi debouncern → syns direkt efter restart.
    const body = req.body as any;
    const incoming = body && typeof body === "object"
      ? (body.config && typeof body.config === "object" ? body.config : body)
      : null;
    if (!incoming || typeof incoming !== "object") {
      return reply.code(400).send({ error: "invalid JSON body" });
    }
    // Grov sanity check: måste ha en fixtures-array (matchar persist.ts).
    if (!Array.isArray(incoming.fixtures)) {
      return reply.code(400).send({ error: "config saknar fixtures[]" });
    }
    // Samma kontroll som när lamporna sparas från sidan, och varje känt fält ska ha rätt sort: motorn startar om på filen.
    const lampor = sanitizeFixtures(incoming.fixtures);
    if (!lampor) return reply.code(400).send({ error: `en enhet i filen är trasig, eller så är de fler än ${MAX_ENHETER}` });
    const sort = (v: unknown) => Array.isArray(v) ? "lista" : v === null ? "null" : typeof v;
    const trasigt = Object.entries(defaultConfig).find(([k, v]) => v !== null && k in incoming && !(k === "modeButton" && incoming[k] === null) && sort(incoming[k]) !== sort(v));
    if (trasigt) return reply.code(400).send({ error: `fältet ${trasigt[0]} i filen är trasigt` });
    incoming.fixtures = lampor;
    try {
      // Behåll nuvarande som .import-<ts>-backup ifall användaren ångrar sig.
      try {
        const ts = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        copyFileSync(CFG_PATH, `${CFG_PATH}.import-${ts}.bak`);
      } catch { /* first import, no prior */ }
      writeFileSync(CFG_PATH, JSON.stringify(incoming, null, 2), "utf8");
      logHealth("info", "config", "importerad — startar om motorn");
      // Motorn läser config i startup → begär restart. Detached så vi hinner svara.
      spawn("systemd-run", ["--unit=pi-dmx-restart", "--collect", "--quiet",
        "systemctl", "restart", "audio-dmx-engine"], { detached: true, stdio: "ignore" })
        .on("error", (e) => console.error("[import] restart spawn:", (e as Error).message)).unref();
      return reply.send({ imported: true, restarting: true });
    } catch (e) {
      logHealth("err", "config", `import misslyckades: ${(e as Error).message}`);
      return reply.code(500).send({ error: (e as Error).message });
    }
  });



  // Fabriks-reset: flytta undan configen (BEHÅLL den som .factory-<ts> för
  // återhämtning om ägaren ångrar sig), tvinga en systemd-restart så motorn
  // laddar defaults. Fixtures FÖRSVINNER — det är hela poängen med reset.
  app.post("/factory-reset", async (_req, reply) => {
    try {
      const CFG = process.env.CONFIG_PATH ?? "/var/lib/audio-dmx-engine/config.json";
      const ts = new Date().toISOString().replace(/[:.]/g, "-");
      spawn("sh", ["-c", `mv -f ${CFG} ${CFG}.factory-${ts} 2>/dev/null; mv -f ${CFG}.bak ${CFG}.bak.factory-${ts} 2>/dev/null; systemctl restart audio-dmx-engine`], { detached: true, stdio: "ignore" })
        .on("error", (e) => console.error("[factory-reset] spawn:", (e as Error).message)).unref();
      logHealth("warn", "config", "fabriks-reset — motorn startas om");
      return reply.send({ started: true });
    } catch (e) {
      logHealth("err", "config", `fabriks-reset misslyckades: ${(e as Error).message}`);
      return reply.code(500).send({ error: (e as Error).message });
    }
  });

  // ---- WiFi / phone hotspot ------------------------------------------------
  // The appliance has two network personalities, chosen at boot by
  // autoconnect-priority: the user's phone hotspot (200, internet for updates
  // and online features) wins over the own AP "pi-dmx" (100, offline gigs).
  const HOTSPOT_CON = "phone-hotspot";
  const nmcli = async (...args: string[]) =>
    (await execFileP("nmcli", args, { encoding: "utf8" })).stdout.trim();
  const hotspotSsid = async (): Promise<string | null> => {
    try {
      const ssid = await nmcli("-g", "802-11-wireless.ssid", "con", "show", HOTSPOT_CON);
      return ssid || null;
    } catch { return null; }
  };

  app.get("/wifi/status", async () => {
    try {
      const active = (await nmcli("-t", "-f", "NAME,DEVICE", "con", "show", "--active"))
        .split("\n").find((l) => l.endsWith(":wlan0"))?.split(":")[0] ?? null;
      return { active, apCon: active === "pi-dmx-ap", hotspotSsid: await hotspotSsid() };
    } catch (e) {
      return { error: (e as Error).message };
    }
  });

  app.post("/wifi/hotspot", async (req, reply) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    const ssid = typeof b.ssid === "string" ? b.ssid.trim() : "";
    const password = typeof b.password === "string" ? b.password : "";
    if (ssid.length < 1 || ssid.length > 32)
      return reply.code(400).send({ error: "SSID måste vara 1–32 tecken" });
    if (password !== "" && (password.length < 8 || password.length > 63))
      return reply.code(400).send({ error: "Lösenord måste vara 8–63 tecken (eller tomt för öppet nät)" });
    try {
      try { await nmcli("con", "delete", HOTSPOT_CON); } catch { /* didn't exist */ }
      await nmcli("con", "add", "type", "wifi", "ifname", "wlan0",
        "con-name", HOTSPOT_CON, "ssid", ssid, "autoconnect", "yes");
      await nmcli("con", "modify", HOTSPOT_CON, "connection.autoconnect-priority", "200");
      if (password !== "") {
        await nmcli("con", "modify", HOTSPOT_CON,
          "802-11-wireless-security.key-mgmt", "wpa-psk",
          "802-11-wireless-security.psk", password);
      }
      return { saved: true, ssid };
    } catch (e) {
      return reply.code(500).send({ error: (e as Error).message });
    }
  });

  app.post("/wifi/hotspot/connect", async (_req, reply) => {
    if (!(await hotspotSsid())) return reply.code(400).send({ error: "Ingen hotspot sparad" });
    // Detached: switching wlan0 away from the AP kills this HTTP connection,
    // so fire-and-forget and let the client show its own guidance.
    spawn("nmcli", ["con", "up", HOTSPOT_CON], { detached: true, stdio: "ignore" })
      .on("error", (e) => console.error("[wifi] spawn:", (e as Error).message)).unref();
    return { switching: true };
  });

  app.delete("/wifi/hotspot", async (_req, reply) => {
    try {
      await nmcli("con", "delete", HOTSPOT_CON);
      return { deleted: true };
    } catch (e) {
      return reply.code(500).send({ error: (e as Error).message });
    }
  });

  // ---- Frame-push: EN delad fläkt för alla klienter -------------------------
  // Tidigare hade varje socket sin EGEN 50 ms-timer och sin egen
  // JSON.stringify → N× serialisering och N osynkade pushar. Nu byggs
  // payloaden en gång per tick och samma sträng skickas till alla.
  //
  // TOPPHÅLLNING + BATCH: vi POLLAR frames på 40 Hz men SKICKAR på 20 Hz, och
  // tar MAX av level/energy/kick och OR av beat mellan två pushar. Analysatorn
  // kan variera i takt (375 Hz normalt, men BPM-strid/tystnad glesar ut) utan
  // att mätaren hackar — UI:t får alltid toppen i intervallet istället för ett
  // slumpmässigt ögonblicksvärde som råkade ligga i en dal.
  //
  // Beat-lås-prick: räkna takt-index ur den STABILA PLL-taktklockan (cfg.beat,
  // samma som effekternas beatPulse) och flagga `beat:true` den push där indexet
  // går fram. Servern kör på Pi:n → samma klocka som anchorMs (klient-oberoende).
  // OBS: använd cfg.beat.anchorMs (stabilt, PLL-fasat), INTE frame.kickAnchorMs
  // som hoppar till varje ny kick och nollar indexet → sporadiska blink.
  // Mätarvärdena skickas 20 Hz till mobilen. Ett rått 0.42837192612 kostar 13
  // tecken i varje paket och UI:t visar tre decimaler i bästa fall — tre
  // decimaler räcker och halverar paketet, vilket är färre bytes över WiFi och
  // därmed längre till HIGH_WATER-gränsen på en svag länk.
  const r3 = (v: number | undefined) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v);
  let lastBeatIdx = -1;

  let frameDrops = 0;         // analyspaket släppta pga full sendbuffert (diagnostik)
  let lastDropLogMs = 0;
  let pkLevel = 0, pkEnergy = 0, pkKick = false, pkBeat = false, subTick = 0;
  let frameTimer: ReturnType<typeof setInterval> | null = null;

  const frameTick = () => {
    const frame = deps.getLatestFrame();
    if (!frame) return;
    // 1) Ackumulera topparna (körs 40 Hz).
    if (frame.level > pkLevel) pkLevel = frame.level;
    if (frame.energy > pkEnergy) pkEnergy = frame.energy;
    if (frame.kick) pkKick = true;
    const bc = deps.cfg.beat;
    if (bc && bc.bpm > 40) {
      const idx = Math.floor((Date.now() - bc.anchorMs) / (60000 / bc.bpm));
      if (lastBeatIdx >= 0 && idx > lastBeatIdx) pkBeat = true;
      lastBeatIdx = idx;
    } else { lastBeatIdx = -1; }
    // 2) Skicka varannan tick (20 Hz) — en sträng för alla klienter.
    if (++subTick < 2) return;
    subTick = 0;
    if (deps.cfg.moment !== sandStund) { sandStund = deps.cfg.moment; broadcast(); }   // tårtan gick tillbaka av sig själv: sidans rattar följer med
    const clients = app.websocketServer.clients;
    if (clients.size === 0) {
      if (frameTimer) { clearInterval(frameTimer); frameTimer = null; }
      return;
    }
    const p = frame.profile;
    // INGÅNGENS TOPPNIVÅ till sidans övre mätare (ägaren 11-13: "mätarna visar olika ... lika släpande som nedre så det är enkelt för
    // gästerna att justera"): SAMMA mätare som Ingångsnivå-kortet. Den hålls vaken bara medan någon har sidan öppen.
    const il = deps.inputMeter?.status();
    const s = JSON.stringify({
      type: "frame",
      level: r3(pkLevel),
      inNow: il ? Math.round(il.nowDb * 10) / 10 : null, inPeak: il ? Math.round(il.peakDb * 10) / 10 : null, inState: il ? il.state : "saknas",
      energy: r3(pkEnergy),
      kick: pkKick,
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
      beat: pkBeat,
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
    pkLevel = 0; pkEnergy = 0; pkKick = false; pkBeat = false;
    for (const c of clients) {
      const cc = c as any;
      if (cc.readyState !== 1) continue;
      // Klienten hänger inte med → SLÄPP analyspaketet (färskvara, aldrig kö).
      if ((cc.bufferedAmount ?? 0) > HIGH_WATER) { frameDrops++; continue; }
      // Har den precis dränerat kön? Skicka eftersläpande state FÖRST, så UI:t
      // aldrig ritar en frame mot en gammal config.
      flushState(cc);
      cc.send(s);
    }
    // Logga släpp högst en gång per 10 s — annars döljer en svag länk allt annat.
    if (frameDrops > 0) {
      const now = Date.now();
      if (now - lastDropLogMs > 10000) {
        lastDropLogMs = now;
        logHealth("info", "server", `${frameDrops} analyspaket släppta (långsam klient)`);
        frameDrops = 0;
      }
    }
  };



  app.register(async (f) => {
    f.get("/ws", { websocket: true }, (conn, req) => {
      // @fastify/websocket v10+ passes the raw WebSocket; older versions pass
      // a SocketStream with `.socket`. Support both.
      const sock: any = (conn as any).socket ?? conn;
      // Send initial state — effekt-katalogen (en sanningskälla för UI-listorna)
      // följt av configen.
      sock.send(JSON.stringify({ type: "effects", effects: EFFECT_META }));
      sock.send(JSON.stringify({ type: "lampmatt", platsCm: PLATS_CM, luckaCm: STALLNING_LUCKA_CM }));   // lampkartans mått: sidan ritar med motorns tal (en källa)
      sock.send(configMsg(deps.cfg));

      // Starta den delade fläkten vid första klienten (den stoppar sig själv
      // när sista klienten försvinner).
      if (!frameTimer) { subTick = 0; frameTimer = setInterval(frameTick, 25); }


      sock.on("message", (raw: Buffer) => {
        try {
          const msg = JSON.parse(raw.toString());
          if (!pin.msg(msg, req.headers.cookie, req.socket.remoteAddress)) { sock.send('{"type":"pin"}'); return; }   // ägarens kod saknas eller har gått ut
          if (msg.type === "setIntensity" && typeof msg.value === "number") {
            // Vred/slider 0..1 = ljustaket (stämningarna borttagna 10-11) - samma kontrakt för KY-040 och UI.
            applyIntensity(deps.cfg, msg.value);
          } else if (msg.type === "setMoment" && isMoment(msg.value) && ljudprogram.stundGar(deps.cfg, msg.value)) {
            // BRÖLLOPSLÄGET (moment.ts): samma väg som POST /api/moment och de fysiska knapparna; tryck på aktiv stund = fest.
            pressMoment(deps.cfg, msg.value);
          } else if (msg.type === "setThemeColors") {
            deps.cfg.themeColors = cleanTheme(msg.value);   // parets färger (1-3 av de sex rena), tom = standard
          } else if (msg.type === "setMode" && isMode(msg.mode)) {
            deps.cfg.mode = msg.mode;
          } else if (msg.type === "cycleMode") {
            const next = deps.cycleMode();
            sendState(sock, "modeChanged", JSON.stringify({ type: "modeChanged", mode: next }));
          } else if (msg.type === "probeDmx") {
            deps.probeDmx?.(Array.isArray(msg.channels) ? msg.channels.map(Number) : [1, 2, 3, 4, 5, 6, 7], Number(msg.frames) || 400);
          } else if (msg.type === "setMaster") {
            deps.cfg.master = clamp01(msg.value);
          } else if (msg.type === "setSilenceHold" && Number.isFinite(msg.value)) {
            // "Släcktid": sekunder under släckgränsen innan riggen släcks (0..5).
            deps.cfg.silenceHoldS = Math.max(0, Math.min(5, Number(msg.value)));
          } else if (msg.type === "setLookFade" && Number.isFinite(msg.value)) {
            deps.cfg.lookFadeMs = Math.max(0, Math.min(3000, Number(msg.value)));   // "Övertoning": dirigentens effektbyte tonas över så många ms (0 = direkt)
          } else if (msg.type === "setFadeMin" && Number.isFinite(msg.value)) {
            // "Uttoning": lampans uttoning, tidskonstant i ljus (0,25..2 s; snabbare än 0,25 är förbjudet = outputs golv). kedjan/heartbeat.ts.
            deps.cfg.fadeMinS = Math.max(0.25, Math.min(2, Number(msg.value)));
          } else if (msg.type === "setMinOn" && Number.isFinite(msg.value)) {
            deps.cfg.minOnMs = Math.max(0, Math.min(500, Number(msg.value)));       // "Minsta på-tid" (lampans nivå, ms)
          } else if (msg.type === "setChMinOn" && Number.isFinite(msg.value)) {
            deps.cfg.chMinOnMs = Math.max(0, Math.min(500, Number(msg.value)));     // "Minsta på-tid per färg" (ms)
          } else if (msg.type === "setEnergyFloor" && Number.isFinite(msg.value)) {
            // "Lägsta nivå": energins golv (0..0,5) - tysta partier lyser minst så här mycket av effektens ljus.
            deps.cfg.energyFloor = Math.max(0, Math.min(0.5, Number(msg.value)));
          } else if (msg.type === "setUtGolv" && Number.isFinite(msg.value)) {
            // "Golv": lägsta ljus för en tänd lampa, andel av lampans kalibrerade område (kedjan/output.ts). Taket följer med upp.
            deps.cfg.utGolv = Math.max(0, Math.min(1, Number(msg.value))); if ((deps.cfg.utTak ?? 1) < deps.cfg.utGolv) deps.cfg.utTak = deps.cfg.utGolv;
          } else if (msg.type === "setUtTak" && Number.isFinite(msg.value)) {
            // "Tak": högsta ljus, andel av lampans kalibrerade område. Golvet följer med ner.
            deps.cfg.utTak = Math.max(0, Math.min(1, Number(msg.value))); if ((deps.cfg.utGolv ?? 0) > deps.cfg.utTak) deps.cfg.utGolv = deps.cfg.utTak;
          } else if (msg.type === "setDrop") {
            deps.cfg.drop = !!msg.value;       // "Drop": dirigenten tänder dropen (kedjan/dmxDirigent.ts)
          } else if (msg.type === "setMiniDrop") {
            deps.cfg.miniDrop = !!msg.value;   // "Minidrop": dirigenten tänder minidropen
          } else if (msg.type === "setVerseCeil" && Number.isFinite(msg.value)) {
            // "Tak i vers": ljustaket i vers/intro/break (0,3..1), ägaren 10-12 'gör det justerbart'.
            deps.cfg.verseCeil = Math.max(0.3, Math.min(1, Number(msg.value)));
          } else if (msg.type === "setSilenceLevel" && Number.isFinite(msg.value)) {
            // "Släckgräns": frame.level under vilken riggen tonas ut (0,01..0,20). Enda källan sedan 10-11.
            deps.cfg.silenceLevel = Math.max(0.01, Math.min(0.20, Number(msg.value)));
          } else if (msg.type === "setFixtures" && Array.isArray(msg.fixtures)) {
            const cleaned = sanitizeFixtures(msg.fixtures);
            if (cleaned) { deps.cfg.fixtures = lamporForst(cleaned); stopIdentify(); }
          } else if (msg.type === "setLage") {
            // FLYTTEN I 3D-BILDEN (ägaren 12-25, även gästens) kommer som ETT meddelande: lampornas lägen, sakerna på golvet, lampornas
            // vinkel och ställningen till vänster. Kom de ett och ett ritade svaret på det första upp de gamla platserna en ruta.
            // Av lamporna tas bara lägena; ID, namn, typ och kalibrering står kvar ur boxens egen lista.
            if (Array.isArray(msg.lage) && msg.lage.length === deps.cfg.fixtures.length) {
              const cleaned = sanitizeFixtures(deps.cfg.fixtures.map((fx, i) => ({ ...fx, lage: msg.lage[i] ?? fx.lage })));
              if (cleaned) deps.cfg.fixtures = cleaned;
            }
            if (msg.rum && typeof msg.rum === "object") {
              const rum: NonNullable<EngineConfig["rum"]> = {};   // config.ts rum, hela cm inom 50 m
              for (const k of RUM_SAKER) { const p = msg.rum[k]; if (p && [p.x, p.z].every((v) => typeof v === "number" && Math.abs(v) <= 5000)) rum[k] = { x: Math.round(p.x), z: Math.round(p.z) }; }
              deps.cfg.rum = rum;
            }
            if (msg.vinkel && typeof msg.vinkel === "object") {
              const vinkel: NonNullable<EngineConfig["vinkel"]> = {};   // config.ts vinkel
              for (const k of ["A", "B"] as const) { const v = msg.vinkel[k]; if (typeof v === "number" && v >= 0 && v <= 90) vinkel[k] = Math.round(v); }
              deps.cfg.vinkel = vinkel;
            }
            if (msg.vanster === "A" || msg.vanster === "B") deps.cfg.stallningVanster = msg.vanster;   // LAMPKARTAN: ställningen som står till vänster (kedjan/output.ts)
          } else if (msg.type === "identifyAll") {
            startIdentifyAll(typeof msg.stepMs === "number" ? msg.stepMs : 700);
            return; // broadcast already handled
          } else if (msg.type === "identifyOne" && typeof msg.index === "number") {
            identifyOne(msg.index);
            return;
          } else if (msg.type === "identifyStop") {
            stopIdentify();
            return;
          } else if (msg.type === "setCalTest") {
            // Kalibrerings-slider: tvinga en lampa till ett rått DMX-värde. index<0 = av.
            const idx = Math.floor(Number(msg.index));
            if (Number.isFinite(idx) && idx >= 0 && idx < deps.cfg.fixtures.length) {
              stopIdentify();
              const chSel = (["all", "r", "g", "b", "w", "full"].includes(msg.channel as string) ? msg.channel : "all") as "all" | "r" | "g" | "b" | "w" | "full";
              deps.cfg.calTest = { index: idx, value: Math.max(0, Math.min(255, Math.floor(Number(msg.value)) || 0)), channel: chSel };
            } else {
              deps.cfg.calTest = null;
            }
          } else if (msg.type === "setLevelTest") {
            // STEGTEST (ljuskurvan, ladan 10-01): DIM-varde per lampa, fargen full. values saknas/tom = av.
            const vals = Array.isArray(msg.values) ? (msg.values as unknown[]).map((v) => Math.max(0, Math.min(255, Math.floor(Number(v)) || 0))) : [];
            const chSel = (["all", "r", "g", "b", "w"].includes(msg.channel as string) ? msg.channel : "all") as "all" | "r" | "g" | "b" | "w";
            const cvals = Array.isArray(msg.colorValues) ? (msg.colorValues as unknown[]).map((v) => Math.max(0, Math.min(255, Math.floor(Number(v)) || 0))) : undefined;
            if (vals.length) { stopIdentify(); deps.cfg.calTest = null; deps.cfg.walkTest = null; deps.cfg.levelTest = { values: vals, channel: chSel, colorValues: cvals?.length ? cvals : undefined }; }
            else deps.cfg.levelTest = null;
          } else if (msg.type === "setWalkTest") {
            // Walk-test: tänd en rå DMX-kanal på mål-fixturen. index<0 = av.
            const idx = Math.floor(Number(msg.index));
            const ch = Math.floor(Number(msg.channel));
            if (Number.isFinite(idx) && idx >= 0 && idx < deps.cfg.fixtures.length && Number.isFinite(ch) && ch >= 0 && ch < 32) {
              stopIdentify();
              deps.cfg.calTest = null;
              deps.cfg.walkTest = { index: idx, channel: ch };
            } else {
              deps.cfg.walkTest = null;
            }
          } else if (msg.type === "setRotation" && EFFECT_MAP.has(msg.mode)) {
            deps.cfg.rotation = { ...deps.cfg.rotation, [msg.mode]: !!msg.value };
          } else if (msg.type === "setRotationAll") {
            deps.cfg.rotation = Object.fromEntries([...EFFECT_MAP.keys()].map((k) => [k, !!msg.value]));   // Alla / Inga i effektlistan
          } else if (msg.type === "setFog" && msg.fog && typeof msg.fog === "object") {
            const f = msg.fog as Record<string, unknown>;
            const cur = deps.cfg.fog ?? { enabled: false, address: 128, onDrop: true, burstMs: 2500, cooldownMs: 25000, level: 255 };
            deps.cfg.fog = {
              enabled: typeof f.enabled === "boolean" ? f.enabled : cur.enabled,
              address: typeof f.address === "number" ? Math.max(1, Math.min(512, Math.round(f.address))) : cur.address,
              onDrop: typeof f.onDrop === "boolean" ? f.onDrop : cur.onDrop,
              burstMs: typeof f.burstMs === "number" ? Math.max(200, Math.min(8000, Math.round(f.burstMs))) : cur.burstMs,
              cooldownMs: typeof f.cooldownMs === "number" ? Math.max(0, Math.min(300000, Math.round(f.cooldownMs))) : cur.cooldownMs,
              level: typeof f.level === "number" ? Math.max(0, Math.min(255, Math.round(f.level))) : cur.level,
              // Uppvärmning: 0 = "hoppa över nedräkningen" (maskinen redan varm), tak 30 min.
              warmupMs: typeof f.warmupMs === "number" ? Math.max(0, Math.min(1800000, Math.round(f.warmupMs))) : cur.warmupMs,
              // Drifträknarna ägs av motorn — aldrig satta av klienten.
              sprayMs: cur.sprayMs, bursts: cur.bursts, serviceAtMs: cur.serviceAtMs, warmStartMs: cur.warmStartMs,
            };
          } else if (msg.type === "setScenicAnchor") {
            deps.cfg.scenicAnchor = !!msg.value;
          } else if (msg.type === "setRing" && msg.ring && typeof msg.ring === "object" && deps.cfg.intensityRing) {
            const r = msg.ring as Record<string, unknown>;
            const cur = deps.cfg.intensityRing;
            deps.cfg.intensityRing = {
              bus: cur.bus, device: cur.device,
              maxBright:      typeof r.maxBright === "number"      ? Math.max(0.05, Math.min(1,    r.maxBright))      : cur.maxBright,
              pulseBoost:     typeof r.pulseBoost === "number"     ? Math.max(0,    Math.min(0.5,  r.pulseBoost))     : cur.pulseBoost,
              blackoutFadeMs: typeof r.blackoutFadeMs === "number" ? Math.max(0,    Math.min(3000, Math.round(r.blackoutFadeMs))) : cur.blackoutFadeMs,
            };
          } else if (msg.type === "fogNow") {
            deps.cfg.fogTrigger = true;   // engångs-puff (motorn nollställer flaggan)
          } else if (msg.type === "fogService") {
            deps.resetFogService();       // tank påfylld / rengjord → nollställ räknarna
          }
          deps.onConfigChanged?.();
          // Echo back — koalescerat: en långsam klient får bara den senaste configen.
          broadcast();
        } catch { /* ignore malformed */ }
      });

      // Den delade frame-fläkten stoppar sig själv när sista klienten stängt.
    });
  });

  await app.listen({ port, host: "::" });   // 12-21 (ägaren i ladan: "ja"): :: tar både IPv4 och IPv6; hotspoten ger pi-dmx.local en IPv6-adress och 0.0.0.0 nekade den
  logHealth("info", "server", `HTTP redo på port ${port} (v${PKG_VERSION})`);

  const broadcastConfig = () => broadcast();

  return { app, broadcastConfig };
}

function isMode(m: unknown): m is Mode {
  return typeof m === "string" &&
    (m === "smart" || m === "blackout" || EFFECT_MAP.has(m as Mode));
}
const clamp01 = (x: number) => typeof x === "number" && x >= 0 && x <= 1 ? x : 0;

const VALID_PRESETS: FixturePreset[] = ["rgb", "rgb7", "rgbw", "dimmer", "custom"];
const VALID_ROLES: ChannelRole[] = ["r", "g", "b", "w", "dim", "strobe", "hazer", "uv", "blinder", "laser", "co2", "unused"];

const MAX_ENHETER = 64;   // effektmotorns, heartbeats och outputs fasta arrayer har 64 platser
/** Validate + normalize a fixtures[] patch. Returns null if any entry is bogus or there are too many. */
function sanitizeFixtures(input: unknown[]): FixtureConfig[] | null {
  if (input.length > MAX_ENHETER) return null;
  const out: FixtureConfig[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== "object") return null;
    const r = raw as Record<string, unknown>;
    const name = typeof r.name === "string" ? r.name.slice(0, 40) : "Fixture";
    const address = Math.floor(Number(r.address));
    const preset = r.preset as FixturePreset;
    if (!Number.isFinite(address) || address < 1 || address > 512) return null;
    if (!VALID_PRESETS.includes(preset)) return null;

    let roles: ChannelRole[] | undefined;
    if (preset === "custom") {
      if (!Array.isArray(r.roles) || r.roles.length === 0 || r.roles.length > 32) return null;
      roles = [];
      for (const role of r.roles) {
        if (!VALID_ROLES.includes(role as ChannelRole)) return null;
        roles.push(role as ChannelRole);
      }
    }
    const bandsArr = Array.isArray(r.bands)
      ? ([...new Set(r.bands.filter((b) => ["bass", "mid", "treble", "kick", "low"].includes(b as string)))] as NonNullable<FixtureConfig["bands"]>)
      : undefined;
    // Per-lampa ljus-kalibrering: off/on klippta till 0..255. Släpps om båda 0.
    let cal: FixtureConfig["cal"];
    if (r.cal && typeof r.cal === "object") {
      const cr = r.cal as Record<string, unknown>;
      const clampByte = (x: unknown) => Math.max(0, Math.min(255, Math.floor(Number(x)) || 0));
      const off = clampByte(cr.off), on = clampByte(cr.on);
      // Per-färg-trösklar (valfria): bara med om satta (>0).
      const perCol: Record<string, number> = {};
      for (const k of ["onR", "onG", "onB", "onW"] as const) { const v = clampByte(cr[k]); if (v > 0) perCol[k] = v; }
      { const v = clampByte(cr.full); if (v > 0 && v < 255) perCol.full = v; }   // fullpunkt (DIM); 255/0 = standard
      // KALIBRERING PER LAMPA (11-08): ljuskurva (gamma 1..3) och tak (0,5..1); utanför/ej tal = standard (fältet släpps).
      { const g = Number(cr.gamma); if (cr.gamma !== undefined && cr.gamma !== null && cr.gamma !== "" && Number.isFinite(g) && g >= 1 && g <= 3) perCol.gamma = Math.round(g * 100) / 100; }
      { const t = Number(cr.top); if (cr.top !== undefined && cr.top !== null && cr.top !== "" && Number.isFinite(t) && t >= 0.5 && t <= 1) perCol.top = Math.round(t * 1000) / 1000; }
      if (off > 0 || on > 0 || Object.keys(perCol).length) cal = { off, on, ...perCol };
    }
    // LAMPKARTAN (12-19): ställning A eller B och plats 1..16 i ställningen; annat = ingen karta för lampan (listans ordning).
    let plats: FixtureConfig["plats"];
    if (r.plats && typeof r.plats === "object") {
      const pr = r.plats as Record<string, unknown>, p = Math.floor(Number(pr.plats));
      if ((pr.stallning === "A" || pr.stallning === "B") && p >= 1 && p <= 16) plats = { stallning: pr.stallning, plats: p };
    }
    // LÄGET I RUMMET (cm, config.ts lage): tre tal inom 50 m, avrundade till hela cm; annat = inte placerad.
    let lage: FixtureConfig["lage"];
    if (r.lage && typeof r.lage === "object") {
      const l = r.lage as Record<string, unknown>;
      if ([l.x, l.y, l.z].every((v) => typeof v === "number" && Math.abs(v) <= 5000)) lage = { x: Math.round(l.x as number), y: Math.round(l.y as number), z: Math.round(l.z as number) };
    }
    const fx: FixtureConfig = { name, address, preset, ...(roles ? { roles } : {}), ...(bandsArr?.length ? { bands: bandsArr } : {}), ...(cal ? { cal } : {}), ...(plats ? { plats } : {}), ...(lage ? { lage } : {}) };

    // Check the fixture fits within the universe
    const width = fixtureRoles(fx).length;
    if (address + width - 1 > 512) return null;

    out.push(fx);
  }
  return out;
}
