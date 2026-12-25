// TID PER HOPP UTAN DATORNS BRUS (12-25): samma ljud flera varv genom flera byggen, växelvis; för varje hopp räknas det snabbaste varvet.
//   node tools/refaktor/hoppmin.mjs <wav> <sek> <varv> <bygge/analyser.js> [...]      Första varvet per bygge är uppvärmning.
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const [wav, sek, varv, ...B] = process.argv.slice(2), b = readFileSync(wav), HOP = 128, n = Math.min((b.length - 44) >> 1, sek * 48000), H = Math.floor(n / HOP), EPOCH = 1700000000000;
const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = b.readInt16LE(44 + i * 2) / 32768;
const log = console.log, mods = []; for (const p of B) mods.push(await import(pathToFileURL(resolve(p)).href)); const best = B.map(() => new Float64Array(H).fill(1e9));
for (let r = 0; r <= varv; r++) for (let k0 = 0; k0 < B.length; k0++) { const k = (k0 + r) % B.length; console.log = () => {};
  const an = mods[k].createAnalyser({ sampleRate: 48000, hopSize: HOP, autoGainTarget: 0.75, maxGain: 200, noiseFloor: 0.0015, onsetEnhancements: false }, "inline"), buf = new Float32Array(HOP); an.setGainLock(false);
  for (let h = 0; h < H; h++) { buf.set(y.subarray(h * HOP, h * HOP + HOP)); const ms = h * HOP / 48; Date.now = () => EPOCH + ms; an.setVirtualClock(ms); const t0 = process.hrtime.bigint(); an.process(buf); const d = Number(process.hrtime.bigint() - t0) / 1000; if (r > 0 && d < best[k][h]) best[k][h] = d; }
  console.log = log; }
B.forEach((p, k) => { const t = best[k].slice(3750).sort(), q = (x) => t[Math.floor(x * t.length)].toFixed(1); log(`${p.replace(/.*ref./, "").padEnd(28)} medel ${(t.reduce((s, v) => s + v, 0) / t.length).toFixed(1)}  p50 ${q(.5)}  p90 ${q(.9)}  p99 ${q(.99)}  p99,9 ${q(.999)} us`); });
