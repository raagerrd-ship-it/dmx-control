// KLOCKAN MOT FACIT (2026-12-19): kör analysator + motor ur <dist> över en wav (samma koppel som fartParti.mjs) och skriver klockans
// slag: tid (s, när rutnätets index stegar, utan effektens försprång), index (ettan = index % 4 == 0), och om takten var säker
// (dirigentens DmxVal.takt). Dessutom låtgränserna motorn såg. klockaMotFacit.py jämför mot ett facit (Beat This: beatsS, downbeatsS).
//   node tools/klockaMotFacit.mjs <dist> <wav> <ut.json> [sek]
import { readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const [dist, wav, ut, sekS] = process.argv.slice(2);
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = 25, WIN = 0.25, maxS = Number(sekS || 1e9);
const d = readFileSync(wav); let p = 12, dataOff = 44, dataLen = d.length - 44;
while (p + 8 <= d.length) { const id = d.toString("ascii", p, p + 4), sz = d.readUInt32LE(p + 4); if (id === "data") { dataOff = p + 8; dataLen = sz > 0 ? Math.min(sz, d.length - p - 8) : d.length - p - 8; break; } p += 8 + sz + (sz & 1); }
const n = dataLen >> 1;
const imp = (f) => import(pathToFileURL(dist + "/" + f).href);
const { Analyser } = await imp("analyser.js"); const { EffectEngine } = await imp("effects.js"); const { BeatFeed } = await imp("beatFeed.js");
const { defaultConfig, fixtureRoles } = await imp("config.js"); const { EFFECT_KEYS } = await imp("effects/registry.js"); const { Hopp } = await imp("hopp.js");
const { hasBeat, beatIndex } = await imp("beatClock.js");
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
const slag = [];   // [t, index, säker takt 0/1]
let idx0 = -1, last = false, sakerS = 0, lastS = 0, n25 = 0; const lampLjus = new Float64Array(lamps.length); let rutor = 1;
for (let off = 0; off + HOP <= Math.min(n, maxS * SR); off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = d.readInt16LE(dataOff + (off + i) * 2) / 32768;
  const tS = off / SR, ms = EPOCH + tS * 1000; tNow = tS; an.setVirtualClock(ms - EPOCH); Date.now = () => ms; performance.now = () => ms - EPOCH;
  const fr = hopp.analys(buf); hopp.koppla(fr);
  const l = hasBeat(fr);
  if (l) { const ix = beatIndex(fr, ms); if (last && ix > idx0) slag.push([+tS.toFixed(3), ix, dir.val.takt ? 1 : 0]); idx0 = ix; lastS += HOP / SR; if (dir.val.takt) sakerS += HOP / SR; }
  last = l;
  if (ms - lastRender < STEP_MS && lastRender >= 0) continue; lastRender = ms;
  rendera(fr);
}
const rows = slag;
writeFileSync(ut, JSON.stringify({ dist, wav, sek: +tNow.toFixed(1), granser, lastS: +lastS.toFixed(1), sakerS: +sakerS.toFixed(1), slag }));
process.stdout.write(`${ut}: ${rows.length} slag, låst ${lastS.toFixed(0)} s, säker ${sakerS.toFixed(0)} s, ${granser.length} låtgränser, ljus per lampa ${[...lampLjus].map((x) => (x / rutor).toFixed(4)).join(" ")}\n`);
