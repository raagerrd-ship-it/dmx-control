/** RUTTERNA FÖR DRIFT OCH MÄTNING: hälsan, loggen, ingångsnivån, långinspelningen och kvällens stund. Vilka gästen når står i pin.ts. */
import type { FastifyInstance } from "fastify";
import { createReadStream, existsSync } from "node:fs";
import { getHealthLog } from "./healthLog.js";
import { ljudprogram } from "./ljudprogram.js";
import { isMoment, pressMoment } from "./moment.js";
import { getPerf } from "./perfStats.js";
import { isLogOn, setLogOn } from "./quiet.js";
import { getAnalyserCost, getRuntimeHealth, getSplitStats } from "./runtimeHealth.js";
import type { ServerDeps } from "./server.js";
import { PKG_VERSION } from "./version.js";

/** broadcast = inställningarna till alla telefoner. */
export function driftRutter(app: FastifyInstance, deps: ServerDeps, broadcast: () => void): void {
  // Hälsokoll för watchdog: 200 om ljud-pipelinen lever, annars 503 med DIAGNOS i
  // kroppen ("audio", "audio-safe" eller "analysator"). Watchdogen kan då laga riktat i
  // stället för att alltid starta om motorn — en processomstart släcker showen i
  // ~4 s, en capture-omstart syns knappt.
  app.get("/health", (_req, reply) => {
    const fel = deps.getFailReason();
    reply.code(fel ? 503 : 200).send(fel || "ok");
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
    setLogOn(on);
    console.warn(`[debug] felsokningslogg ${on ? "PA" : "AV"}`);
    return { enabled: isLogOn(), record: false };
  });
  // INGÅNGSNIVÅN (inputMeter.ts, /setup "Ingångsnivå"): GET level = nivån de senaste 3 s + den låsta referensen; GET klipp.wav?s=4 =
  // det råa ljudet Pi:n hör just nu (spelas i webbläsaren); POST las {mixer} låser nuvarande nivå med ägarens anteckning om mixern,
  // POST las {clear:true} tar bort låsningen.
  app.get("/api/input/level", async () => ({ ...(deps.inputMeter?.status() ?? { state: "saknas" }), input: deps.cfg.audioInput, cal: deps.cfg.inputCal ?? null }));
  app.get("/api/input/klipp.wav", async (req, reply) => {
    if (!deps.inputMeter) return reply.code(404).send({ ok: false });
    const s = Math.max(1, Math.min(8, Number((req.query as Record<string, unknown>)?.s ?? 4) || 4));
    return reply.header("Content-Type", "audio/wav").header("Cache-Control", "no-store").send(deps.inputMeter.wav(s));
  });
  app.post("/api/input/las", async (req, reply) => {
    const b = (req.body ?? {}) as Record<string, unknown>;
    if (b.clear === true) {
      deps.cfg.inputCal = null;
      deps.onConfigChanged?.();
      broadcast();
      return { ok: true, cal: null };
    }
    const st = deps.inputMeter?.status();
    if (!st || st.state === "vilar" || st.state === "tyst" || st.state === "saknas") return reply.code(409).send({ ok: false, error: "inget ljud att låsa mot - spela musik och vänta ett par sekunder" });
    if (st.state === "klipper") return reply.code(409).send({ ok: false, error: "ingången klipper - sänk på mixern först" });
    const r = (v: number) => Math.round(v * 10) / 10;
    deps.cfg.inputCal = { peakDb: r(st.peakDb), rmsDb: r(st.rmsDb), crestDb: r(st.crestDb), mixer: String(b.mixer ?? "").slice(0, 120), at: new Date().toISOString() };
    deps.onConfigChanged?.();
    broadcast();
    return { ok: true, cal: deps.cfg.inputCal };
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
    const now = pressMoment(deps.cfg, m);
    deps.onConfigChanged?.();
    broadcast();
    return { ok: true, moment: now };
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
}
