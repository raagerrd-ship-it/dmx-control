// FORMENS MÅTT (2026-12-19): kör en wav genom BARA analysatorn (odelad, som sektionMatt.mjs) och skriver stenen "form" per takt:
// takter [t_s, del, säkerhet, takt i delen, längd förra gången, takter kvar, stenens parti, dagens sektionsetikett, bpm, partiet det liknar], dagens sektioner
// [start_s, slut_s, etikett], låtgränserna och tiden per anrop av formens steg (µs). Mäts med tools/formMatt.py.
//   node tools/formMatt.mjs <wav> <ut.json> [dist]
import { readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const [path, ut, distArg] = process.argv.slice(2);
const DIST = pathToFileURL(resolve(distArg || new URL("../dist", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"))).href + "/";
const { Analyser } = await import(DIST + "analyser.js"); const { defaultConfig } = await import(DIST + "config.js");
const { Hopp } = await import(DIST + "hopp.js"); const { BeatFeed } = await import(DIST + "analyserClock.js");
const d = readFileSync(path); let p = 12, dataOff = 44, dataLen = d.length - 44;
while (p + 8 <= d.length) { const id = d.toString("ascii", p, p + 4), sz = d.readUInt32LE(p + 4); if (id === "data") { dataOff = p + 8; dataLen = sz > 0 ? Math.min(sz, d.length - p - 8) : d.length - p - 8; break; } p += 8 + sz + (sz & 1); }
const nSamples = dataLen >> 1, SR = 48000, HOP = 128, EPOCH = 1700000000000;
const cfg = JSON.parse(JSON.stringify(defaultConfig)), an = new Analyser(cfg); an.clock = new BeatFeed(); an.setGainLock(true, 1);
let tNow = 0; const latgrans = [];
const hopp = new Hopp(an, cfg, { softenRange: () => {}, noteTrack: () => latgrans.push(+tNow.toFixed(2)) });
const perf = performance.now.bind(performance); Date.now = () => EPOCH; console.log = () => {};
const form = an.form, fo = an.f.form; let stegUs = 0, stegN = 0, taktUs = 0, taktMax = 0;
if (form) { const steg = form.step.bind(form); form.step = () => { const n0 = fo.takter, t0 = perf(); steg(); const us = (perf() - t0) * 1000; stegUs += us; stegN++; if (fo.takter !== n0) { taktUs += us; if (us > taktMax) taktMax = us; } }; }
const buf = new Float32Array(HOP), takter = [], segs = [], vek = process.env.FORM_V ? [] : null; let n0 = 0, curSec = null, segStart = 0, hoppUs = 0, hoppN = 0;   // FORM_V=1: avtrycken följer med (utforskning)
for (let off = 0; off + HOP <= nSamples; off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = d.readInt16LE(dataOff + (off + i) * 2) / 32768;
  const tS = off / SR, ms = EPOCH + tS * 1000; tNow = tS;
  an.setVirtualClock(ms - EPOCH); Date.now = () => ms;
  const t0 = perf(); const fr = hopp.analys(buf); hopp.koppla(fr); hoppUs += (perf() - t0) * 1000; hoppN++;
  const s = fr.section ?? "";
  if (s !== curSec) { if (curSec !== null) segs.push([+segStart.toFixed(2), +tS.toFixed(2), curSec]); curSec = s; segStart = tS; }
  if (fo.takter !== n0) { n0 = fo.takter; if (n0 > 0) takter.push([+tS.toFixed(2), fo.del, +fo.sakerhet.toFixed(3), fo.taktIDel, fo.langdForra, fo.kvar, form.cur, s, Math.round(fr.bpm), form.ref]); else takter.push([+tS.toFixed(2), -1, 0, 0, 0, 0, 0, s, 0]);
    if (vek) vek.push(n0 > 0 ? Array.from(form.v, (x) => +x.toFixed(4)) : null); }
}
segs.push([+segStart.toFixed(2), +(nSamples / SR).toFixed(2), curSec]);
writeFileSync(ut, JSON.stringify({ wav: path, sek: +(nSamples / SR).toFixed(1), takter, segs, latgrans, vek: vek || undefined, kostnad: { stegUs: +(stegUs / Math.max(1, stegN)).toFixed(3), taktUs: +(taktUs / Math.max(1, takter.length)).toFixed(1), taktMaxUs: +taktMax.toFixed(1), hoppUs: +(hoppUs / hoppN).toFixed(1) } }));
process.stdout.write(`${ut}: ${takter.length} takter, ${latgrans.length} låtgränser, steg ${(stegUs / Math.max(1, stegN)).toFixed(3)} µs, takt ${(taktUs / Math.max(1, takter.length)).toFixed(1)} µs (max ${taktMax.toFixed(0)}), hopp ${(hoppUs / hoppN).toFixed(1)} µs\n`);
