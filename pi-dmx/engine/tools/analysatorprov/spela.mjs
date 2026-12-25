// Spelar en inspelning genom ett bygges analysator, så fort datorn orkar, och skriver vad den svarade som JSON.
//   node tools/analysatorprov/spela.mjs <mapp med analyser.js> <system> <wav> <start s> <slag.json>
// Bara analyser.js används, samma fil i ladan och lotus. slag.json = tiderna där rutnätet ska avläsas (s från filens början).
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { join, resolve } from "node:path";
import { SYSTEM } from "./system.mjs";
const [mapp, system, wav, start, slagfil] = process.argv.slice(2), HOP = 128, EPOCH = 1.7e12, ut = process.stdout, slag = JSON.parse(readFileSync(slagfil, "utf8"));
const d = readFileSync(wav); if (d.toString("latin1", 0, 4) !== "RIFF") throw new Error("inte en wav-fil: " + wav);
let o = 12; while (o + 8 <= d.length && d.toString("latin1", o, o + 4) !== "data") { const n = d.readUInt32LE(o + 4); o += 8 + n + (n & 1); }
const ch = d.readUInt16LE(22), SR = d.readUInt32LE(24), n = Math.floor(Math.min(d.readUInt32LE(o + 4) || Infinity, d.length - o - 8) / 2 / ch), pcm = (i) => d.readInt16LE(o + 8 + i * 2 * ch) / 32768;
if (SR !== 48000 || d.readUInt16LE(34) !== 16) throw new Error("väntade 48 kHz, 16 bitar: " + wav);
console.log = console.warn = () => {}; let nu = 0; performance.now = () => nu; Date.now = () => EPOCH + nu;
const { createAnalyser } = await import(pathToFileURL(resolve(join(mapp, "analyser.js"))).href), { cfg, niva } = await SYSTEM[system](mapp);
let gain = 1; if (niva) { let top = 0; for (let a = 0; a + SR <= n; a += SR) { let s = 0; for (let i = a; i < a + SR; i++) s += pcm(i) ** 2; top = Math.max(top, s / SR); } gain = niva / Math.sqrt(top); }
const an = createAnalyser({ ...cfg, beat: null }, "inline"); an.setGainLock(true, 1); if (cfg.silenceLevel !== undefined) an.setSilenceLevel(cfg.silenceLevel);
const buf = new Float32Array(HOP), r = { sek: n / SR, start: +start, drop: [], mini: [], slag: [] }; let nd = 0, nm = 0, k = 0;
for (let off = Math.round(+start * SR); off + HOP <= n; off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = pcm(off + i) * gain;
  const t = off / SR; nu = t * 1000; an.setVirtualClock(nu); const f = an.process(buf);
  if (f.dropCount !== nd) { nd = f.dropCount; r.drop.push(+t.toFixed(2)); }
  if (f.miniDropCount !== nm) { nm = f.miniDropCount; r.mini.push(+t.toFixed(2)); }
  // rutnätet som det såg ut när slaget kom: felet mot närmaste linje (ms, + = linjen kom efter slaget) och tempot. null = ingen takt
  for (; k < slag.length && slag[k] <= t; k++) { if (slag[k] < +start) continue; const per = 60000 / f.bpm, x = (f.beatPhaseMs - EPOCH - slag[k] * 1000) / per; r.slag.push(f.bpm > 40 ? [slag[k], +((x - Math.round(x)) * per).toFixed(1), +f.bpm.toFixed(2)] : [slag[k], null, 0]); }
}
ut.write(JSON.stringify(r), () => process.exit(0));
