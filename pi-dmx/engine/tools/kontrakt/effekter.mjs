// KONTRAKTET FÖR EFFEKTERNA: kör varje effekt i registret genom den riktiga effektmotorn med en påhittad låt och larmar för tydliga fel.
//   node tools/kontrakt/effekter.mjs <dist> [effekt ...]       TAL=1 skriver mätetalen per effekt
// Fel (rött): kast, NaN, färg utanför 0..1, lampor som ser olika tillstånd i samma ruta, en lampa som aldrig tänds eller fastnar på
// fullt, och en figur som bara når en del av åtta lampor fast den når alla fyra. Att lampor är mörka eller olika med flit larmar inte.
import { bygge, klocka, stallKlockan, EPOCH, tomRam, lampor } from "./gemensamt.mjs";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { availableParallelism } from "node:os";
const DELAR = Math.max(1, Math.min(4, availableParallelism() - 1)), DT = 25, SEK = ["intro", "low", "build", "high", "break"];

/** KÄNDA FEL som väntar på ägarens ord: skrivs ut varje gång men stoppar inte. Ta bort raden när felet är rättat. */
const KANDA = {};
/** MED FLIT: effekter där mitten och kanterna har olika uppgifter på åtta lampor. Gäller bara regeln NÅR INTE. */
const MED_FLIT = {
  spaning: "ytterlamporna svarar på baktakten, mitten glöder",
  vidga: "energin öppnar riggen utifrån och in",
  eq: "ett eget frekvensband per lampa",
};

// GRÄNSERNA, satta mellan det dagens effekter ger och det de gamla felen gav (mätt 12-25, se README.md)
const G = { tand: 0.05, fullt: 0.5, fulltMer: 0.15, halv: 0.5, tur: 0.4, turMer: 0.3, turMax: 0.7 };

if (!process.env.DEL) {   // huvudprocessen: delar effekterna på några processer och samlar svaren
  const [dist, ...valda] = process.argv.slice(2), t0 = performance.now();
  const svar = await Promise.all(Array.from({ length: DELAR }, (_, d) => new Promise((ok, nej) => {
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), dist, ...valda], { env: { ...process.env, DEL: String(d) }, stdio: ["ignore", "ignore", "inherit", "ipc"] });
    let r = null;
    p.on("message", (m) => { r = m; });
    p.on("exit", (k) => r ? ok(r) : nej(new Error(`del ${d} dog (kod ${k})`)));
  })));
  const antal = svar.reduce((s, r) => s + r.antal, 0),
    rutor = svar.reduce((s, r) => s + r.rutor, 0),
    fel = svar.flatMap((r) => r.fel);
  let roda = 0;
  if (process.env.TAL) for (const r of svar.flatMap((x) => x.tal)) console.log(JSON.stringify(r));
  for (const f of fel) {
    const k = KANDA[f.effekt]?.[0] === f.regel;
    if (!k) roda++;
    console.log(`${k ? "KÄNT" : "FEL "}  ${f.effekt.padEnd(13)} ${f.regel}: ${f.text}${k ? " – " + KANDA[f.effekt][1] : ""}`);
  }
  if (!valda.length) for (const k of Object.keys(KANDA)) if (!fel.some((f) => f.effekt === k && f.regel === KANDA[k][0])) console.log(`OBS   ${k}: det kända felet syns inte längre, ta bort raden i KANDA`);
  if (antal === 0) { roda++; console.log("FEL   inga effekter kördes"); }
  console.log(`${roda ? "RÖTT" : "GRÖNT"}  effekter: ${antal} st, ${rutor} rutor, ${roda} fel, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(roda ? 1 : 0);
}

const [dist, ...valda] = process.argv.slice(2), imp = bygge(dist);
console.log = console.warn = () => {};
stallKlockan();
klocka.nu = 1000;
const { defaultConfig } = await imp("config.js"),
{ EffectEngine } = await imp("effects.js"),
{ EFFECT_MAP, EFFECT_KEYS } = await imp("effects/registry.js");
const { DmxInput } = await imp("kedjan/input.js"),
{ DmxVal } = await imp("kedjan/dmxDirigent.js"),
bas = await tomRam(imp, structuredClone(defaultConfig));
const FALT = ["lamp", "idx", "pos", "ipos", "hog", "granne", "group", "band"];
let rutor = 0;

/** En körning: låten går genom effektens egna partier. ruta(lampornas svar, motorn, effektens render) anropas efter varje ruta. */
function kor(key, ord, { n, takt, bpm, slag0 = 0, sek }, ruta) {
  const cfg = structuredClone(defaultConfig);
  cfg.mode = key;
  cfg.fixtures = lampor(n);
  const eng = new EffectEngine(cfg),
    f = structuredClone(bas),
    inp = new DmxInput(() => f),
    v = new DmxVal();
  inp.cfg = cfg;
  v.effekt = key;
  v.takt = takt;
  v.lookNr = ord;
  const def = EFFECT_MAP.get(key), org = def.render, L = [], delar = def.section?.length ? def.section : SEK;
  def.render = (c) => {
    const r = org(c);
    L.push({ c: FALT.map((x) => c[x]), rgb: [r[0], r[1], r[2]] });
    return r;
  };
  const ms = bpm ? 60000 / bpm : 500, t0 = klocka.nu, del = 32 * ms;
  let sl = -1, i = -1, secT = 0, hog = 0;
  Object.assign(f, { bpm, bpmConfidence: takt ? 0.8 : 0, beatPhaseMs: EPOCH + t0 - slag0 * ms, silent: false, level: 0.3, levelVU: 0.3, levelLong: 0.2, bassLevel: 1, intensity: 0.6, profile: { punch: 0.6, bass: 0.6, bright: 0.5, beat: 0.8, bassline: 0.3 } });
  try {
    for (let q = 0; q < sek * 1000 / DT; q++) {
      klocka.nu += DT;
      rutor++;
      const t = klocka.nu - t0, b = t / ms, bi = Math.floor(b), e = (tau, x = b % 1) => Math.exp(-x * ms / tau);
      if (Math.floor(t / del) !== i) {
        i = Math.floor(t / del);
        secT = t;
        f.prevSection = f.section;
        f.section = delar[i % delar.length];
        if (f.section === "high") hog++;
      }
      const alder = t - secT, build = f.section === "build";
      f.sectionAgeMs = alder;
      f.sectionIndex = hog;
      f.sectionBars = alder / ms / 4;
      f.sectionTier = { high: 2, build: 1 }[f.section] ?? 0;
      f.sectionBuildProg = f.buildUp = build ? alder / del : 0;
      f.expectHighInMs = build ? del - alder : -1;
      f.kick = bi !== sl;
      sl = bi;
      if (f.kick) {
        f.kickAtMs = EPOCH + klocka.nu;
        f.bassNoteIdx++;
        f.bassNoteAtMs = klocka.nu;
        inp.kick(1);
      }
      const kick = e(120), bas2 = e(200), virvel = bi % 2 ? e(80) : 0, hat = e(50, (b * 2 % 1) / 2), lag = 0.5 + 0.4 * Math.sin(t / 2100);
      f.voice = 0.5 + 0.5 * Math.sin(t / 900);
      f.voicePhraseIdx = bi >> 2;
      f.centroid = 0.5 + 0.5 * Math.sin(t / 5000);
      f.drum = { kick, snare: virvel, hat, bass: bas2 };
      f.bassEnergy = f.bassEnergyShort = f.energy = 0.3 + 0.7 * bas2;
      f.bassSurge = e(150);
      f.spec = { sub: bas2, kick, bass: bas2, lowMid: lag, mid: 1 - lag, highMid: virvel, treble: hat, air: hat };
      f.onset = { ...f.spec, lowMid: virvel / 2, mid: virvel / 2 };
      L.length = 0;
      eng.render(inp.las(), v);
      ruta(L, eng, org);
    }
  } finally { def.render = org; }
}
const topp = (c) => Math.max(c[0], c[1], c[2]);

const keys = EFFECT_KEYS.filter((k, i) => (!valda.length || valda.includes(k)) && i % DELAR === +process.env.DEL), fel = [], tal = [];
for (const key of keys) {
  const hittade = new Map(), larm = (regel, text) => { if (!hittade.has(regel)) hittade.set(regel, text); };
  const kolla = (fall) => (L, eng, org) => {
    for (const l of L) for (const x of l.rgb) {
      if (x !== x) larm("NaN", fall); else if (x < -1e-9 || x > 1 + 1e-9) larm("UTANFÖR 0..1", `${x.toFixed(3)} vid ${fall}`);
    }
    // SAMMA TILLSTÅND: räknas rutan en gång till ska varje lampa ge samma svar. Annars såg en del av lamporna ett äldre tillstånd.
    const c = eng.ctx;
    for (const l of L) {
      FALT.forEach((x, k) => { c[x] = l.c[k]; });
      const r = org(c);
      if (l.rgb.some((x, k) => Math.abs(x - r[k]) > 1e-9)) larm("OLIKA TILLSTÅND", `lampa ${l.c[0] + 1} ser ett annat tillstånd än resten av rutan, vid ${fall}`);
    }
  };
  const forsok = (ord, o, ruta) => {
    const fall = `${o.n} lampor, ordning ${ord}, takt ${o.takt ? "på" : "av"}, ${o.bpm} BPM, slag ${o.slag0 ?? 0}`,
      k = kolla(fall);
    try {
      kor(key, ord, o, (L, eng, org) => {
      k(L, eng, org);
      ruta?.(L);
    });
    } catch (e) { larm("KASTAR", `${e.message} vid ${fall}`); }
  };
  // SVEPET: korta körningar över lampantal, ordning, takt, tempo och slagräknare (negativ och hög)
  for (const n of [1, 2, 4, 8, 12]) for (let ord = 0; ord < 4; ord++) for (const takt of [true, false]) for (const bpm of [0, 85, 140]) for (const slag0 of takt && bpm ? [-1000, 0, 4e9] : [0]) forsok(ord, { n, takt, bpm, slag0, sek: 1.5 });
  // FIGUREN: 64 s på fyra och åtta lampor, alla ordningar. Per plats i raden: starkaste ljuset, andel av tiden på fullt och över halva
  // toppen.
  const P = {};
  for (const n of [4, 8]) {
    const p = P[n] = Array.from({ length: n }, () => ({ max: 0, full: 0, v: [] }));
    for (let ord = 0; ord < 4; ord++) forsok(ord, { n, takt: true, bpm: 120, sek: 64 }, (L) => {
      for (const l of L) {
        const m = topp(l.rgb),
          q = p[l.c[1]];
        if (m > q.max) q.max = m;
        if (m >= 0.99) q.full++;
        q.v.push(m);
      }
    });
    const top = Math.max(...p.map((q) => q.max));
    for (const q of p) {
      q.full /= q.v.length;
      q.halv = q.v.filter((m) => m > G.halv * top).length / q.v.length;
    }
    p.fullMax = Math.max(...p.map((q) => q.full));
    const h = Math.max(...p.map((q) => q.halv));
    p.utan = p.filter((q) => q.halv < G.tur * h).length / n;
  }
  const a = P[8], nr = (f) => a.map((q, i) => f(q) ? i + 1 : 0).filter(Boolean).join(", ");
  if (a.some((q) => q.max < G.tand)) larm("TÄNDS ALDRIG", `plats ${nr((q) => q.max < G.tand)} av 8`);
  if (a.fullMax > G.fullt || a.fullMax - P[4].fullMax > G.fulltMer) larm("FAST PÅ FULLT", `plats ${nr((q) => q.full > a.fullMax / 2)} av 8 lyser fullt ${Math.round(a.fullMax * 100)} % av tiden (fyra lampor: ${Math.round(P[4].fullMax * 100)} %)`);
  if (a.utan - P[4].utan > G.turMer || a.utan > G.turMax) {
    if (!MED_FLIT[key]) larm("NÅR INTE", `plats ${nr((q) => q.halv < G.tur * Math.max(...a.map((x) => x.halv)))} av 8 får sällan eller aldrig figurens starka ljus`);
  }
  tal.push({ effekt: key, full4: +P[4].fullMax.toFixed(3), full8: +a.fullMax.toFixed(3), utan4: P[4].utan, utan8: a.utan, max8: a.map((q) => +q.max.toFixed(2)), halv8: a.map((q) => +q.halv.toFixed(3)), halv4: P[4].map((q) => +q.halv.toFixed(3)) });
  for (const [regel, text] of hittade) fel.push({ effekt: key, regel, text });
}
process.send({ antal: keys.length, rutor, fel, tal }, () => process.exit(0));
