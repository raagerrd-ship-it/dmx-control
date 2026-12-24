// ANALYSATORN I EN KÖRNING (12-24): motorns delade väg (inline) + hela ladans ljus med kickvägen, 20 ms-rader och händelser, för jämförelser
// mellan byggen. Skriver också klockaMotFacit.py:s format (slag [t, index, säker takt], granser).
//   node tools/anaMatt.mjs <dist> <wav> <ut.json> [sek] [skift i sampel]
import { readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const [dist0, wav, ut, sekS, skiftS] = process.argv.slice(2), dist = resolve(dist0);
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = 25, maxS = Number(sekS || 1e9), SK = Number(skiftS || 0);
const d = readFileSync(wav); let p = 12, dataOff = 44, dataLen = d.length - 44;
while (p + 8 <= d.length) { const id = d.toString("ascii", p, p + 4), sz = d.readUInt32LE(p + 4); if (id === "data") { dataOff = p + 8; dataLen = sz > 0 ? Math.min(sz, d.length - p - 8) : d.length - p - 8; break; } p += 8 + sz + (sz & 1); }
const n = dataLen >> 1, imp = (f) => import(pathToFileURL(dist + "/" + f).href);
const { createAnalyser } = await imp("analyser.js"), { EffectEngine } = await imp("effects.js"), { defaultConfig } = await imp("config.js"), { EFFECT_KEYS } = await imp("effects/registry.js"), { Hopp } = await imp("hopp.js"), { hasBeat, beatIndex } = await imp("beatClock.js");
const cfg = JSON.parse(JSON.stringify(defaultConfig));
cfg.mode = "smart"; cfg.energyDrivesMode = true; cfg.beatPulse = true; cfg.master = 1; cfg.energyCeiling = true;
cfg.rotation = {}; for (const k of EFFECT_KEYS) cfg.rotation[k] = true; for (const fx of cfg.fixtures) fx.cal = { off: 0, on: 16 };
// slumpen i ljuset är låst, så två byggen med samma analys ger samma ljus
let fro = 1; Math.random = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
const an = createAnalyser(JSON.parse(JSON.stringify(defaultConfig)), "inline"); an.setGainLock(true, 1);
let tNow = 0; const granser = [], kickar = [], kickAt = [], rader = [], ljus = [], slag = [], sekt = [];
Date.now = () => EPOCH; performance.now = () => 0; const eng = new EffectEngine(cfg); console.log = () => {};
const rendera = await (await import("./kedjanVag.mjs")).motorVag(pathToFileURL(dist + "/effects.js").href, eng), dir = rendera.dirigent;
const hopp = new Hopp(an, cfg, { softenRange: () => { granser.push(+tNow.toFixed(2)); (dir ?? eng).softenRange(); }, registerKick: (s) => rendera.kick(s) });
const buf = new Float32Array(HOP); let lastRender = -1, idx0 = -1, last = false, h = 0;
for (let off = SK; off + HOP <= Math.min(n, maxS * SR); off += HOP, h++) {
  for (let i = 0; i < HOP; i++) buf[i] = d.readInt16LE(dataOff + (off + i) * 2) / 32768;
  const tS = off / SR, ms = EPOCH + tS * 1000; tNow = tS; an.setVirtualClock(tS * 1000); Date.now = () => ms; performance.now = () => tS * 1000;
  const f = hopp.analys(buf); hopp.koppla(f);
  if (f.kick) kickar.push(+tS.toFixed(4)); if (f.kickAtMs > 0) kickAt.push(+((f.kickAtMs - EPOCH) / 1000).toFixed(5));
  const l = hasBeat(f); if (l) { const ix = beatIndex(f, ms); if (last && ix > idx0) slag.push([+tS.toFixed(3), ix, dir.val.takt ? 1 : 0]); idx0 = ix; } last = l;
  if (h % 8 === 0) rader.push([+tS.toFixed(3), +f.bpm.toFixed(2), +f.bpmConfidence.toFixed(3), +f.beatTrust.toFixed(3), dir.val.takt ? 1 : 0, f.sectionTier, f.dropCount, f.miniDropCount, +f.bassEnergy.toFixed(3), f.silent ? 1 : 0]);
  if (!sekt.length || sekt[sekt.length - 1][1] !== f.section) sekt.push([+tS.toFixed(2), f.section]);
  if (!f.kick && ms - lastRender < STEP_MS && lastRender >= 0) continue; lastRender = ms;
  const u = rendera(f); if (!u) continue; let s = 0; for (let i = 0; i < u.length; i++) s += u[i]; ljus.push([+tS.toFixed(3), s]);
}
writeFileSync(ut, JSON.stringify({ dist, wav, sek: +tNow.toFixed(1), granser, slag, kickar, kickAt, rader, sekt, ljus }));
process.stdout.write(`${ut}: ${tNow.toFixed(0)} s, kick ${kickar.length}, slag ${slag.length}\n`);
