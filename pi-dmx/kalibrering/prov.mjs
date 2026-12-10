// Prov av analysen utan telefon och högtalare:  node kalibrering/prov.mjs
// Bygger en låtsad inspelning (svepet fördröjt, färgat med en känd kurva, plus brus) och ser att kurvan kommer tillbaka.
import { analysera, svep, fft, BAND, RATE } from "./analys.mjs";

const KURVA = [6, 3, 0, 0, 0, 0, -6, -3, -9];   // dB per band, det "rummet" gör
function fargat(rate) {   // samma förstärkning i hela bandet (trappa), så att rätt svar är känt exakt
  const x = svep(rate), M = 1 << 19, re = new Float64Array(M), im = new Float64Array(M);
  re.set(x); fft(re, im);
  for (let i = 1; i < M / 2; i++) {
    const hz = i * rate / M; let k = 0; while (k < 8 && hz > BAND[k] * Math.SQRT2) k++;
    const a = 10 ** (KURVA[k] / 20); re[i] *= a; im[i] *= a; re[M - i] *= a; im[M - i] *= a;
  }
  fft(re, im, true);
  return re.subarray(0, x.length);
}
let fro = 1; const slump = () => ((fro = (fro * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;

let fel = 0;
for (const [rate, fordroj, brus] of [[48000, 1.234, 0.0005], [44100, 0.4, 0.0005], [48000, 2.0, 0.02]]) {
  const f = fargat(rate), y = new Float64Array(Math.round((fordroj + 0.5) * rate) + f.length);   // i telefonens takt
  for (let i = 0; i < y.length; i++) y[i] = brus * slump();
  for (let i = 0, o = Math.round(fordroj * rate); i < f.length; i++) y[o + i] += 0.5 * f[i];
  const s = analysera(y, rate);
  if (!s.ok) { console.log("FEL", rate, s.fel); fel++; continue; }
  const noll = (KURVA[2] + KURVA[3] + KURVA[4] + KURVA[5] + KURVA[6]) / 5;
  const avvik = s.band.map((b, i) => +(b.db - (KURVA[i] - noll)).toFixed(1));
  const storst = Math.max(...avvik.map(Math.abs)), osakra = s.band.filter((b) => b.osaker).map((b) => b.hz);
  console.log(`${rate} Hz, svepet hittat vid ${s.startS} s (rätt ${(fordroj + 0.3).toFixed(2)}), brus ${brus}: störst avvikelse ${storst} dB, osäkra band [${osakra}]`, avvik.join(" "));
  if (storst > 1 || Math.abs(s.startS - fordroj - 0.3) > 0.01) fel++;
}
const tom = analysera(new Float64Array(12 * RATE).map(() => 0.01 * slump()), RATE);
console.log("bara brus:", tom.ok ? "FEL, hittade ett svep" : tom.fel); if (tom.ok) fel++;
console.log(fel ? "PROV FEL" : "PROV OK"); process.exit(fel ? 1 : 0);
