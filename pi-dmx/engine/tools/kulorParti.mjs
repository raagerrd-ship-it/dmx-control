// KULÖR MOT PARTI (2026-12-16, "Kulören följer partiet"): kör analysator + motor ur <dist> över en wav (48 kHz mono, samma koppel som
// dmxDump.mjs, läget smart) och skriver en rad per 0,25 s: dirigentens parti (manusets nyckel visitKey) och look, effekternas
// GRUNDKULÖR (byggets egen mixedSector(floor(hueIdx / 16)), det de flesta effekter färgar med), RIGGENS kulör ur universumet
// (ljus per kulörsektor, mättade lampor) och ljuset per lampa. Dropens fönster märks (det vita och dropfärgen räknas inte som kulör).
//   node tools/kulorParti.mjs <dist> <wav> <ut.json> [sek]
import { readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const [dist, wav, ut, sekS] = process.argv.slice(2);
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = 25, WIN = 0.25, maxS = Number(sekS || 1e9);
const d = readFileSync(wav); let p = 12, dataOff = 44, dataLen = d.length - 44;
while (p + 8 <= d.length) { const id = d.toString("ascii", p, p + 4), sz = d.readUInt32LE(p + 4); if (id === "data") { dataOff = p + 8; dataLen = sz > 0 ? Math.min(sz, d.length - p - 8) : d.length - p - 8; break; } p += 8 + sz + (sz & 1); }
const n = dataLen >> 1;
const imp = (f) => import(pathToFileURL(dist + "/" + f).href);
const { Analyser } = await imp("analyser.js"); const { EffectEngine } = await imp("effects.js"); const { BeatFeed } = await imp("beatFeed.js");
const { defaultConfig, fixtureRoles } = await imp("config.js"); const { EFFECT_KEYS } = await imp("effects/registry.js"); const { Hopp } = await imp("hopp.js");
const pal = await imp("effects/palette.js");
const cfg = JSON.parse(JSON.stringify(defaultConfig));
cfg.mode = "smart"; cfg.energyDrivesMode = true; cfg.beatPulse = true; cfg.master = 1; cfg.energyCeiling = true;
const BARA = process.env.KP_BARA || "";   // KP_BARA=<effekt>: dirigenten har bara den effekten att välja (mätning per effekt, läget smart kvar)
cfg.rotation = {}; for (const k of EFFECT_KEYS) cfg.rotation[k] = !BARA || k === BARA;
for (const fx of cfg.fixtures) fx.cal = { off: 0, on: 16 };
const lamps = cfg.fixtures.map((fx) => { const roles = fixtureRoles(fx), base = fx.address - 1; const at = (r) => { const i = roles.indexOf(r); return i < 0 ? -1 : base + i; }; return { r: at("r"), g: at("g"), b: at("b"), dim: at("dim") }; });
const an = new Analyser(JSON.parse(JSON.stringify(defaultConfig))); an.clock = new BeatFeed(); an.setGainLock(true, 1);
let tNow = 0; const granser = [];
const hopp = new Hopp(an, cfg, { softenRange: () => { granser.push(+tNow.toFixed(2)); (rendera.dirigent ?? eng).softenRange(); }, noteTrack: () => {} });
Date.now = () => EPOCH; performance.now = () => 0;
const eng = new EffectEngine(cfg); console.log = () => {};
const rendera = await (await import("./kedjanVag.mjs")).motorVag(pathToFileURL(dist + "/effects.js").href, eng);
const dir = rendera.dirigent;
const buf = new Float32Array(HOP); let lastRender = -1;
const rows = [];   // [t, parti, look, grund, rigg, andel, ljus, drop, bpm, sektion, kulor, ljus per kulörsektor (6 tal, dropens rutor borträknade)]
let w0 = 0, sekt = new Float64Array(6), ljus = 0, nR = 0, grundN = new Float64Array(6), dropN = 0, sist = null;
const lampLjus = new Float64Array(lamps.length); let rutor = 0;
for (let off = 0; off + HOP <= Math.min(n, maxS * SR); off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = d.readInt16LE(dataOff + (off + i) * 2) / 32768;
  const tS = off / SR, ms = EPOCH + tS * 1000; tNow = tS; an.setVirtualClock(ms - EPOCH); Date.now = () => ms; performance.now = () => ms - EPOCH;
  const fr = hopp.analys(buf); hopp.koppla(fr);
  if (ms - lastRender < STEP_MS && lastRender >= 0) continue; lastRender = ms;
  const u = rendera(fr); if (!u) continue;
  if (tS - w0 >= WIN && nR > 0) {
    let b = 0, tot = 0; for (let s = 0; s < 6; s++) { tot += sekt[s]; if (sekt[s] > sekt[b]) b = s; }
    let g = 0; for (let s = 1; s < 6; s++) if (grundN[s] > grundN[g]) g = s;
    rows.push([+w0.toFixed(2), sist.parti, sist.look, g, tot > 0 ? b : -1, tot > 0 ? +(sekt[b] / tot).toFixed(2) : 0, +(ljus / nR).toFixed(4), dropN > 0 ? 1 : 0, sist.bpm, sist.sek, sist.kulor, [...sekt].map((x) => +x.toFixed(2))]);
    w0 = tS; sekt.fill(0); grundN.fill(0); ljus = 0; nR = 0; dropN = 0;
  }
  const dv = dir.val;
  const idrop = ms < dv.dropBangUntil + 1000 || ms < dv.miniBangUntil + 400;   // dropens vita och färg, och minidropens stöt, med uttoningen
  let l = 0;
  lamps.forEach((L, i) => {
    const k = L.dim >= 0 ? u[L.dim] / 255 : 1, r = u[L.r] * k / 255, g = u[L.g] * k / 255, b = u[L.b] * k / 255, v = Math.max(r, g, b), mn = Math.min(r, g, b);
    l += v; lampLjus[i] += v;
    if (idrop || v < 0.05 || v - mn < 0.5 * v) return;   // släckt eller omättad (vitt): ingen kulör
    const dd = v - mn; let h = r === v ? (g - b) / dd : g === v ? 2 + (b - r) / dd : 4 + (r - g) / dd; h = ((h % 6) + 6) % 6;
    sekt[Math.round(h) % 6] += v;
  });
  rutor++; ljus += l / lamps.length; nR++; if (idrop) dropN++;
  grundN[pal.mixedSector(Math.floor(eng.ctx.hueIdx / 16))]++;
  sist = { parti: dir.visitKey || "", look: dir.smartMode, bpm: Math.round(fr.bpm || 0), sek: fr.section || "", kulor: dv.kulor ?? -1 };
}
writeFileSync(ut, JSON.stringify({ dist, wav, sek: +tNow.toFixed(1), granser, lampLjus: [...lampLjus].map((x) => +(x / rutor).toFixed(5)), rows }));
process.stdout.write(`${ut}: ${rows.length} rader, ${granser.length} låtgränser, ljus per lampa ${[...lampLjus].map((x) => (x / rutor).toFixed(4)).join(" ")}\n`);
