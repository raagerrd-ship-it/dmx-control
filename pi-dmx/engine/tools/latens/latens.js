// MÄTBYGGET (tools/latens): tidsstämplar i fasta buffertar. Ligger bara i dist medan mätningen pågår, aldrig i src.
// Klockan är performance.now() (CLOCK_MONOTONIC); off gör om till absolut monotonisk tid, samma som sampla.py och ftrace.
import { writeFile } from "node:fs";
import { PerformanceObserver } from "node:perf_hooks";
const VANTA = 1000 * +(process.env.LATENS_VANTA ?? 60), LANGD = 1000 * +(process.env.LATENS_LANGD ?? 360), UT = process.env.LATENS_UT ?? "/tmp/latens.bin";
const s = LANGD / 1000;
const B = new Float64Array(3 * Math.ceil(s * 400)), H = new Float64Array(3 * Math.ceil(s * 400)), R = new Float64Array(7 * Math.ceil(s * 320)), G = new Float64Array(3 * 20000);
let b = 0, h = 0, r = 0, g = 0, seg = 0, byten = 0, hopp = 0, kick = 0, oppen = false, pa = false, slut = false;
const T = new Float64Array(2);   // [första ljudet, hoppets start]
const off = () => Number(process.hrtime.bigint()) / 1e6 - performance.now();
const off0 = off();
new PerformanceObserver((l) => { for (const e of l.getEntries()) if (pa && g + 3 <= G.length) { G[g++] = e.startTime; G[g++] = e.duration; G[g++] = e.detail?.kind ?? 0; } }).observe({ entryTypes: ["gc"] });

/** Ny arecord: samplen räknas från noll. */
export function segment() { seg++; byten = 0; hopp = 0; }
/** Ljud framme i motorn (data från arecord). */
export function batch(n) {
  const t = performance.now(); byten += n;
  if (T[0] === 0) T[0] = t;
  if (!pa && !slut && t - T[0] >= VANTA) { pa = true; console.error("[latens] mäter"); }
  if (!pa) return;
  if (b + 3 <= B.length) { B[b++] = t; B[b++] = byten; B[b++] = seg; }
  if (t - T[0] >= VANTA + LANGD) { pa = false; slut = true; setTimeout(spara, 1000); }
}
export function hoppStart() { T[1] = performance.now(); }
/** Analysen klar för hoppet. */
export function hoppKlar(k) {
  hopp++;
  if (pa && h + 3 <= H.length) { H[h++] = T[1]; H[h++] = performance.now(); H[h++] = (seg * 2 ** 32 + hopp) * (k ? -1 : 1); }
}
export function kickRuta() { kick = 1; }
/** Rutan börjar räknas: [start, sista hoppet, kick, kom till sändaren, eftersläpning i sockeln, före write, efter write] */
export function ruta(t) {
  oppen = pa && r + 7 <= R.length;
  if (oppen) { R[r] = t; R[r + 1] = seg * 2 ** 32 + hopp; R[r + 2] = kick; R[r + 3] = R[r + 4] = R[r + 5] = R[r + 6] = 0; r += 7; }
  kick = 0;
}
export function sandare(ko) { if (oppen) { R[r - 4] = 1; R[r - 3] = ko; } }
export function fore() { if (oppen) R[r - 2] = performance.now(); }
export function efter() { if (oppen) R[r - 1] = performance.now(); oppen = false; }
function spara() {
  const huvud = Buffer.from(JSON.stringify({ off0, off1: off(), B: b, H: h, R: r, G: g }).padEnd(512));
  const del = (a, n) => Buffer.from(a.buffer, 0, n * 8);
  writeFile(UT, Buffer.concat([huvud, del(B, b), del(H, h), del(R, r), del(G, g)]), (e) => console.error(e ? "[latens] FEL " + e.message : "[latens] klar"));
}
