// KONTRAKTET FÖR EFFEKTENS MINNE: en effekt som spelat ett starkt parti för 20 min sedan ska börja likadant som en som aldrig spelat.
//   node tools/kontrakt/minne.mjs <dist> [effekt ...]
// Rött betyder att effekten har variabler utanför render som inte nollas i dess nolla() (src/effects/types.ts).
import { bygge, klocka, stallKlockan, EPOCH, tomRam, lampor } from "./gemensamt.mjs";
const [dist, ...valda] = process.argv.slice(2),
  imp = bygge(dist),
  skriv = (s) => process.stdout.write(s + "\n"),
  start = process.hrtime.bigint();
console.log = console.warn = () => {};
stallKlockan();
klocka.nu = 1000;
const { defaultConfig } = await imp("config.js"),
  bas = await tomRam(imp, structuredClone(defaultConfig)),
  DT = 20,
  MS = 60000 / 124,
  FORE = 3000,
  GRANS = 8;
/** TUREN GÅR VIDARE: vilken lampa som står på tur, eller vilket mönster, får skilja. Där provas bara hela riggens ljus. */
const TUR = { virvel: "platsen", sangare: "lampan som sjunger", sokljus: "strålens plats", minnet: "refrängens mönster, som ska kännas igen" },
  TUR_GRANS = 20;
const graf = async (k) => {
  const [a, b, c, d, e] = await Promise.all(["effects.js", "effects/registry.js", "kedjan/input.js", "kedjan/skal.js", "kedjan/output.js"].map((f) => imp(f, k)));
  return { ...a, ...b, ...c, ...d, ...e };
};
const ny = await graf("ny"), begagnad = await graf("begagnad");   // två kopior av bygget: effekternas variabler delas inte
/** En annan effekt i 3 s, sedan key. Ger ljuset per ruta och lampa från bytet. */
function spel(G, key, t0, sek, styrka, klang) {
  klocka.nu = t0;
  const cfg = structuredClone(defaultConfig),
    f = structuredClone(bas),
    rutor = [],
    anker = Math.floor(t0 / MS) * MS,
    del = G.EFFECT_MAP.get(key).section?.[0] ?? "high";
  let u = null,
    sist = -1;
  cfg.fixtures = lampor(8);
  cfg.mode = key === "mono" ? "pulse" : "mono";
  const inp = new G.DmxInput(() => f),
    m = G.byggMotor(inp, new G.EffectEngine(cfg), new G.DmxOutput(cfg, { send: (x) => { u = x; } }, () => 512, () => {}));
  for (let i = 0; i < (FORE + sek * 1000) / DT; i++) {
    klocka.nu += DT;
    if (i === FORE / DT) cfg.mode = key;
    const b = (klocka.nu - anker) / MS,
      bi = Math.floor(b),
      e = (tau) => styrka * Math.exp(-(b % 1) * MS / tau),
      virvel = bi % 2 ? e(80) : 0,
      hatt = styrka * Math.exp(-((b * 2) % 1) * MS / 100),
      alder = 8000 + i * DT;
    Object.assign(f, { bpm: 124, bpmConfidence: 0.8, beatPhaseMs: EPOCH + anker, silent: false, level: 0.35, levelVU: 0.35, levelLong: 0.2, bassLevel: 1, bassEnergy: 1, bassEnergyShort: 1, intensity: 0.6, section: del, sectionAgeMs: alder, sectionBars: alder / MS / 4, sectionIndex: 2, sectionTier: 1, sectionBuildProg: del === "build" ? 0.5 : 0, centroid: klang, voice: 0.5, voicePhraseIdx: bi >> 2 });
    f.drum = { kick: e(120), snare: virvel, hat: hatt, bass: e(200) };
    f.spec = { sub: e(200), kick: e(120), bass: e(200), lowMid: 0.4, mid: 0.4, highMid: virvel, treble: hatt, air: hatt };
    f.onset = { ...f.spec };
    f.kick = bi !== sist;
    sist = bi;
    if (f.kick) {
      inp.kick(1);
      f.kickAtMs = EPOCH + klocka.nu;
      f.bassNoteIdx++;
      f.bassNoteAtMs = klocka.nu;
    }
    m.tick();
    if (i >= FORE / DT) rutor.push(Array.from({ length: 8 }, (_, l) => [0, 1, 2].map((c) => u[7 * l + c] * u[7 * l + 3] / 255)));
  }
  return rutor;
}
let roda = 0, T = 1e6;
const nycklar = valda.length ? valda : ny.EFFECT_KEYS;
for (const key of nycklar) {
  let lampa = 0, rigg = 0, slut = 0;
  for (const fas of [0, 0.5, 0.95]) {
    T += 5e6 + fas * MS;
    spel(begagnad, key, T, 6 + fas * 2, 1, 0.95);
    const t = T + 1.2e6,
      a = spel(ny, key, t, 4, 0.35, 0.1),
      b = spel(begagnad, key, t, 4, 0.35, 0.1);
    a.forEach((r, i) => {
      let s = 0;
      r.forEach((x, l) => {
        x.forEach((v, c) => {
          const d = Math.abs(v - b[i][l][c]);
          if (d > lampa) lampa = d;
          if (d > GRANS) slut = Math.max(slut, i * DT);
        });
        s += Math.max(...b[i][l]) - Math.max(...x);
      });
      rigg = Math.max(rigg, Math.abs(s) / 8);
    });
  }
  const fel = key === "minnet" ? false : TUR[key] ? rigg > TUR_GRANS : lampa > GRANS;
  if (fel) {
    roda++;
    skriv(`FEL   ${key.padEnd(13)} MINNET NOLLAS INTE: en lampa skiljer ${Math.round(lampa)} DMX-steg och riggen ${Math.round(rigg)}, i ${(slut / 1000).toFixed(2)} s efter bytet`);
  }
}
skriv(`${roda ? "RÖTT " : "GRÖNT"}  effekternas minne: ${nycklar.length} st, ${roda} fel, ${(Number(process.hrtime.bigint() - start) / 1e9).toFixed(0)} s`);
process.exit(roda ? 1 : 0);
