/** MEDDELANDENA FRÅN SIDAN (ws): ett namn, en funktion. Den ändrar inställningarna, och sedan sparas de och skickas till alla telefoner
 *  (server.ts). Vilka gästen får skicka står i pin.ts. Värden utanför området kläms, fel sort ändrar inget. */
import type { EngineConfig, Mode } from "./config.js";
import { lamporForst, RUM_SAKER } from "./config.js";
import { EFFECT_MAP } from "./effects/registry.js";
import { ljudprogram } from "./ljudprogram.js";
import { cleanTheme, isMoment, pressMoment } from "./moment.js";
import { applyIntensity } from "./moods.js";
import type { ServerDeps } from "./server.js";
import { identifyAll, identifyOne, stopIdentify } from "./webbIdentifiera.js";
import { sanitizeFixtures } from "./webbLampor.js";
import { sendState, type Telefon } from "./webbSandning.js";

type Falt = Record<string, unknown>;
/** Svarar "klar" när inget ska sparas och sidorna redan har fått veta (identifiera). */
type Gor = (msg: Falt, deps: ServerDeps, telefon: Telefon) => void | "klar";

const klam = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const objekt = (v: unknown): Falt | null => v && typeof v === "object" ? v as Falt : null;
const byte = (v: unknown): number => klam(Math.floor(Number(v)) || 0, 0, 255);
function isMode(m: unknown): m is Mode {
  return typeof m === "string" &&
    (m === "smart" || m === "blackout" || EFFECT_MAP.has(m as Mode));
}

/** RATTARNA: meddelandet, inställningen och området. Vad varje ratt gör står i config.ts. */
const RATTAR = {
  setMaster: ["master", 0, 1],                 // hela riggens ljus
  setSilenceHold: ["silenceHoldS", 0, 5],      // "Släcktid": sekunder under släckgränsen innan riggen släcks
  setSilenceLevel: ["silenceLevel", 0.01, 0.20],   // "Släckgräns": frame.level under vilken riggen tonas ut
  setLookFade: ["lookFadeMs", 0, 3000],        // "Övertoning": dirigentens effektbyte tonas över så många ms (0 = direkt)
  setFadeMin: ["fadeMinS", 0.25, 2],           // "Uttoning": tidskonstant i ljus. Snabbare än 0,25 s är förbjudet = outputs golv
  setMinOn: ["minOnMs", 0, 500],               // "Minsta på-tid" (lampans nivå, ms)
  setChMinOn: ["chMinOnMs", 0, 500],           // "Minsta på-tid per färg" (ms)
  setEnergyFloor: ["energyFloor", 0, 0.5],     // "Lägsta nivå": energins golv
  setVerseCeil: ["verseCeil", 0.3, 1],         // "Tak i vers": ljustaket i vers/intro/break, ägaren 10-12 'gör det justerbart'
} as const;
const ratt = ([falt, lo, hi]: (typeof RATTAR)[keyof typeof RATTAR]): Gor => (msg, { cfg }) => {
  if (Number.isFinite(msg.value)) cfg[falt] = klam(Number(msg.value), lo, hi);
};

const MEDDELANDEN: Record<string, Gor> = {
  ...Object.fromEntries(Object.entries(RATTAR).map(([typ, r]) => [typ, ratt(r)])),

  // ── Ljuset och kvällen ──
  /** Vred/slider 0..1 = ljustaket (stämningarna borttagna 10-11) - samma kontrakt för KY-040 och UI. */
  setIntensity(msg, { cfg }) { if (typeof msg.value === "number") applyIntensity(cfg, msg.value); },
  /** BRÖLLOPSLÄGET (moment.ts): samma väg som POST /api/moment och de fysiska knapparna; tryck på aktiv stund = fest. */
  setMoment(msg, { cfg }) {
    if (isMoment(msg.value) && ljudprogram.stundGar(cfg, msg.value)) pressMoment(cfg, msg.value);
  },
  setThemeColors(msg, { cfg }) { cfg.themeColors = cleanTheme(msg.value); },   // parets färger (1-3 av de sex rena), tom = standard
  setMode(msg, { cfg }) { if (isMode(msg.mode)) cfg.mode = msg.mode; },
  cycleMode(_msg, deps, telefon) {
    sendState(telefon, "modeChanged", JSON.stringify({ type: "modeChanged", mode: deps.cycleMode() }));
  },
  /** "Golv": lägsta ljus för en tänd lampa, andel av lampans kalibrerade område (kedjan/output.ts). Taket följer med upp. */
  setUtGolv(msg, { cfg }) {
    if (!Number.isFinite(msg.value)) return;
    cfg.utGolv = klam(Number(msg.value), 0, 1);
    if ((cfg.utTak ?? 1) < cfg.utGolv) cfg.utTak = cfg.utGolv;
  },
  /** "Tak": högsta ljus, andel av lampans kalibrerade område. Golvet följer med ner. */
  setUtTak(msg, { cfg }) {
    if (!Number.isFinite(msg.value)) return;
    cfg.utTak = klam(Number(msg.value), 0, 1);
    if ((cfg.utGolv ?? 0) > cfg.utTak) cfg.utGolv = cfg.utTak;
  },
  setDrop(msg, { cfg }) { cfg.drop = !!msg.value; },           // "Drop": dirigenten tänder dropen (kedjan/dmxDirigent.ts)
  setMiniDrop(msg, { cfg }) { cfg.miniDrop = !!msg.value; },   // "Minidrop": dirigenten tänder minidropen
  setScenicAnchor(msg, { cfg }) { cfg.scenicAnchor = !!msg.value; },
  setRotation(msg, { cfg }) {
    if (EFFECT_MAP.has(msg.mode as Mode)) cfg.rotation = { ...cfg.rotation, [msg.mode as Mode]: !!msg.value };
  },
  // Alla / Inga i effektlistan
  setRotationAll(msg, { cfg }) { cfg.rotation = Object.fromEntries([...EFFECT_MAP.keys()].map((k) => [k, !!msg.value])); },

  // ── Lamporna och rummet ──
  setFixtures(msg, { cfg }) {
    const cleaned = Array.isArray(msg.fixtures) ? sanitizeFixtures(msg.fixtures) : null;
    if (cleaned) { cfg.fixtures = lamporForst(cleaned); stopIdentify(cfg); }
  },
  /** FLYTTEN I 3D-BILDEN (ägaren 12-25, även gästens) kommer som ETT meddelande: lampornas lägen, sakerna på golvet, lampornas
   *  vinkel och ställningen till vänster. Kom de ett och ett ritade svaret på det första upp de gamla platserna en ruta.
   *  Av lamporna tas bara lägena; ID, namn, typ och kalibrering står kvar ur boxens egen lista. */
  setLage(msg, { cfg }) {
    const lage = msg.lage;
    if (Array.isArray(lage) && lage.length === cfg.fixtures.length) {
      const cleaned = sanitizeFixtures(cfg.fixtures.map((fx, i) => ({ ...fx, lage: lage[i] ?? fx.lage })));
      if (cleaned) cfg.fixtures = cleaned;
    }
    const nyttRum = objekt(msg.rum), nyVinkel = objekt(msg.vinkel);
    if (nyttRum) {
      const rum: NonNullable<EngineConfig["rum"]> = {};   // config.ts rum, hela cm inom 50 m
      const cm = (v: unknown): v is number => typeof v === "number" && Math.abs(v) <= 5000;
      for (const k of RUM_SAKER) {
        const p = objekt(nyttRum[k]);
        if (p && cm(p.x) && cm(p.z)) rum[k] = { x: Math.round(p.x), z: Math.round(p.z) };
      }
      cfg.rum = rum;
    }
    if (nyVinkel) {
      const vinkel: NonNullable<EngineConfig["vinkel"]> = {};   // config.ts vinkel
      for (const k of ["A", "B"] as const) {
        const v = nyVinkel[k];
        if (typeof v === "number" && v >= 0 && v <= 90) vinkel[k] = Math.round(v);
      }
      cfg.vinkel = vinkel;
    }
    // LAMPKARTAN: ställningen som står till vänster (kedjan/output.ts)
    if (msg.vanster === "A" || msg.vanster === "B") cfg.stallningVanster = msg.vanster;
  },

  // ── Testlägena (kedjan/output.ts testa) ──
  identifyAll(msg, { cfg }) { identifyAll(cfg, typeof msg.stepMs === "number" ? msg.stepMs : 700); return "klar"; },
  identifyOne(msg, { cfg }) { if (typeof msg.index === "number") { identifyOne(cfg, msg.index); return "klar"; } },
  identifyStop(_msg, { cfg }) { stopIdentify(cfg); return "klar"; },
  /** Kalibrerings-slider: tvinga en lampa till ett rått DMX-värde. index<0 = av. */
  setCalTest(msg, { cfg }) {
    const index = Math.floor(Number(msg.index));
    if (!(index >= 0 && index < cfg.fixtures.length)) { cfg.calTest = null; return; }
    stopIdentify(cfg);
    const channel = (["all", "r", "g", "b", "w", "full"] as const).find((k) => k === msg.channel) ?? "all";
    cfg.calTest = { index, value: byte(msg.value), channel };
  },
  /** STEGTEST (ljuskurvan, ladan 10-01): DIM-varde per lampa, fargen full. values saknas/tom = av. */
  setLevelTest(msg, { cfg }) {
    const values = Array.isArray(msg.values) ? msg.values.map(byte) : [];
    if (!values.length) { cfg.levelTest = null; return; }
    const channel = (["all", "r", "g", "b", "w"] as const).find((k) => k === msg.channel) ?? "all";
    const colorValues = Array.isArray(msg.colorValues) && msg.colorValues.length ? msg.colorValues.map(byte) : undefined;
    stopIdentify(cfg);
    cfg.calTest = null;
    cfg.walkTest = null;
    cfg.levelTest = { values, channel, colorValues };
  },
  /** Walk-test: tänd en rå DMX-kanal på mål-fixturen. index<0 = av. */
  setWalkTest(msg, { cfg }) {
    const index = Math.floor(Number(msg.index)), channel = Math.floor(Number(msg.channel));
    if (!(index >= 0 && index < cfg.fixtures.length && channel >= 0 && channel < 32)) { cfg.walkTest = null; return; }
    stopIdentify(cfg);
    cfg.calTest = null;
    cfg.walkTest = { index, channel };
  },
  probeDmx(msg, deps) {
    deps.probeDmx?.(Array.isArray(msg.channels) ? msg.channels.map(Number) : [1, 2, 3, 4, 5, 6, 7], Number(msg.frames) || 400);
  },

  // ── Röken ──
  setFog(msg, { cfg }) {
    const f = objekt(msg.fog);
    if (!f) return;
    const cur = cfg.fog ?? { enabled: false, address: 128, onDrop: true, burstMs: 2500, cooldownMs: 25000, level: 255 };
    const heltal = (v: unknown, lo: number, hi: number, nu: number) => typeof v === "number" ? klam(Math.round(v), lo, hi) : nu;
    cfg.fog = {
      enabled: typeof f.enabled === "boolean" ? f.enabled : cur.enabled,
      address: heltal(f.address, 1, 512, cur.address),
      onDrop: typeof f.onDrop === "boolean" ? f.onDrop : cur.onDrop,
      burstMs: heltal(f.burstMs, 200, 8000, cur.burstMs),
      cooldownMs: heltal(f.cooldownMs, 0, 300000, cur.cooldownMs),
      level: heltal(f.level, 0, 255, cur.level),
      // Uppvärmning: 0 = "hoppa över nedräkningen" (maskinen redan varm), tak 30 min.
      warmupMs: typeof f.warmupMs === "number" ? klam(Math.round(f.warmupMs), 0, 1800000) : cur.warmupMs,
      // Drifträknarna ägs av motorn — aldrig satta av klienten.
      sprayMs: cur.sprayMs, bursts: cur.bursts, serviceAtMs: cur.serviceAtMs, warmStartMs: cur.warmStartMs,
    };
  },
  fogNow(_msg, { cfg }) { cfg.fogTrigger = true; },            // engångs-puff (motorn nollställer flaggan)
  fogService(_msg, deps) { deps.resetFogService(); },          // tank påfylld / rengjord → nollställ räknarna

  /** Ringen runt vredet (avstängd tillsvidare, startconfig.ts). */
  setRing(msg, { cfg }) {
    const r = objekt(msg.ring), cur = cfg.intensityRing;
    if (!r || !cur) return;
    cfg.intensityRing = {
      bus: cur.bus, device: cur.device,
      maxBright: typeof r.maxBright === "number" ? klam(r.maxBright, 0.05, 1) : cur.maxBright,
      pulseBoost: typeof r.pulseBoost === "number" ? klam(r.pulseBoost, 0, 0.5) : cur.pulseBoost,
      blackoutFadeMs: typeof r.blackoutFadeMs === "number" ? klam(Math.round(r.blackoutFadeMs), 0, 3000) : cur.blackoutFadeMs,
    };
  },
};

/** Utför meddelandet. Sant = inställningarna ska sparas och skickas till alla telefoner. Ett okänt namn gör inget. */
export function utfor(msg: Falt, deps: ServerDeps, telefon: Telefon): boolean {
  const typ = String(msg.type);
  return Object.hasOwn(MEDDELANDEN, typ) && MEDDELANDEN[typ](msg, deps, telefon) !== "klar";
}
