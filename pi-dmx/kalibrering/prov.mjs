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
// Mixerns nio band: rätt byte, och rundningen till mixerns steg.
const { bandBytes, dbTillCc, ccTillDb } = await import("./mixer.mjs");
const { forslag, MAL_STANDARD } = await import("./forslag.mjs");
const lika = (namn, a, b) => { const ok = JSON.stringify(a) === JSON.stringify(b); console.log(ok ? "ok  " : "FEL ", namn, ok ? "" : JSON.stringify(a) + " != " + JSON.stringify(b)); if (!ok) fel++; };
lika("rakt = 64 i alla band", bandBytes([0, 0, 0, 0, 0, 0, 0, 0, 0]).map((b) => [...b]), [11, 12, 13, 14, 15, 16, 17, 18, 19].map((cc) => [0xb7, cc, 64]));
lika("ytterlägena", [dbTillCc(15), dbTillCc(-15), dbTillCc(40), dbTillCc(-40)], [127, 1, 127, 0]);
lika("-3 dB i 62 Hz och +3 dB i 16 kHz", [[...bandBytes([-3, 0, 0, 0, 0, 0, 0, 0, 3])[0]], [...bandBytes([-3, 0, 0, 0, 0, 0, 0, 0, 3])[8]]], [[0xb7, 11, 51], [0xb7, 19, 77]]);
lika("ett steg är under 0,25 dB", Math.abs(ccTillDb(dbTillCc(-3)) + 3) < 0.125, true);
let kastar = false; try { bandBytes([0, 0, 0]); } catch { kastar = true; } lika("fel antal band vägras", kastar, true);

// Förslagen: en kurva som ligger på målet ger inga råd; kända fel ger rätt råd och rätt band.
const kurva = (plus) => BAND.map((hz, i) => ({ hz, db: MAL_STANDARD[i] + plus[i], osaker: false }));
let f = forslag(kurva([0, 0, 0, 0, 0, 0, 0, 0, 0]));
lika("på målet: inga råd, raka band", [f.rattar.length, f.eq], [0, [0, 0, 0, 0, 0, 0, 0, 0, 0]]);
f = forslag(kurva([5, 5, 5, 5, 5, 5, 5, 5, 5]));
lika("starkare överallt är inget fel", [f.rattar.length, f.eq], [0, [0, 0, 0, 0, 0, 0, 0, 0, 0]]);
f = forslag(kurva([6, 6, 0, 0, 0, 0, 0, 0, 0]));
lika("bas 6 dB för stark: slutsteget upp, banden sänker", [f.rattar.map((r) => r.ratt), f.rattar[0].db > 0, f.eq.slice(0, 3)], [["slutsteg"], true, [-6, -6, 0]]);
f = forslag(kurva([0, 0, 0, 0, 0, 0, -5, -5, -5]));
lika("svag diskant: L-potten upp, lyft högst 3 dB", [f.rattar.map((r) => r.ratt), f.rattar[0].db < 0, f.eq.slice(6)], [["l-pot"], true, [3, 3, 3]]);
f = forslag(kurva([0, 5, 0, 0, 0, 0, 0, 0, 0]));
lika("puckel vid 125 Hz: LPF", [f.rattar.map((r) => r.ratt), f.eq[1]], [["lpf"], -5]);
f = forslag(kurva([0, -5, 0, 0, 0, 0, 0, 0, 0]));
lika("hål vid 125 Hz: LPF åt andra hållet", [f.rattar.map((r) => r.ratt), f.rattar[0].db < 0, f.eq[1]], [["lpf"], true, 3]);
f = forslag(kurva([0, 0, 0, 0, 0, 1.5, -14, 0, 0]));
lika("små fel rörs inte, och ett djupt hål lyfts högst 3 dB", [f.eq[5], f.eq[6]], [0, 3]);
f = forslag(kurva([0, 0, 0, 0, 0, 14, 0, 0, 0]));
lika("en topp sänks högst 9 dB", f.eq[5], -9);
f = forslag(kurva([0, 0, 0, 0, 0, 4, 0, 0, 0]), MAL_STANDARD, [0, 0, 0, 0, 0, -2, 0, 0, 0]);
lika("räknar från det banden redan står på", f.eq[5], -6);
const os = kurva([8, 0, 0, 0, 0, 0, 0, 0, 0]); os[0].osaker = true; f = forslag(os);
lika("osäkert band: inget råd, bandet rörs inte", [f.rattar.length, f.eq[0]], [0, 0]);
// Nivån ut och begränsaren.
const mx = await import("./mixer.mjs");
lika("nivån: -70, 0 och +10 dB", [[...mx.nivaBytes(-70)], [...mx.nivaBytes(0)], [...mx.nivaBytes(10)]], [[0xb7, 7, 1], [0xb7, 7, 111], [0xb7, 7, 127]]);
lika("nivån kan aldrig bli av (CC 0)", mx.nivaTillCc(-200), 1);
lika("nivåns steg är under 0,7 dB", Math.abs(mx.ccTillNiva(mx.nivaTillCc(-20)) + 20) < 0.35, true);
lika("begränsaren: -30, -6 och 0 dB", [[...mx.begrBytes(-30)], [...mx.begrBytes(-6)], [...mx.begrBytes(0)]], [[0xb7, 8, 0], [0xb7, 8, 102], [0xb7, 8, 127]]);
kastar = 0; for (const g of [() => mx.nivaBytes(11), () => mx.nivaBytes(NaN), () => mx.begrBytes(1), () => mx.begrBytes(-31)]) try { g(); } catch { kastar++; }
lika("tal utanför reglagens område vägras", kastar, 4);
// Diskanten: ratten, sänkningen av sig själv och nivåmätaren.
const dk = await import("./diskant.mjs");
lika("ratten mjukast sänker 2, 4 och 8 kHz 4 dB", dk.total([1, 0, 0, 0, 0, -2, 0, 3, 0], -4, 0), [1, 0, 0, 0, 0, -6, -4, -1, 0]);
lika("den starkaste av ratten och automatiken gäller, de läggs inte ihop", [dk.total(dk.RAKT, -2, -3.5)[6], dk.total(dk.RAKT, -4, -1)[6], dk.total(dk.RAKT, 0, 0)[6]], [-3.5, -4, 0]);
let ef = null; for (let i = 0; i < 200; i++) ef = dk.jamna(ef, i < 100 ? -30 : -20, 2 / 30);
lika("nivån jämnas: första värdet gäller direkt, och 200 s efter ett lyft på 10 dB står den på det nya", [10 * Math.log10(dk.jamna(null, -30, 2 / 30)), Math.round(100 * Math.log10(ef)) / 10], [-30, -20]);
let ef2 = dk.jamna(null, -30, 2 / 30); for (let i = 0; i < 15; i++) ef2 = dk.jamna(ef2, -20, 2 / 30);
lika("nivån jämnas: en halv minut efter lyftet har den gått cirka två tredjedelar av vägen (i effekt)", Math.round(10 * Math.log10(ef2)), -22);
// Karaoke: mikrofonernas ingångar skickas till effekt 1, och av betyder att inget skickas.
lika("karaoke på: uttag 1 och 2 skickas till effekt 1 på -10 dB", mx.karaokeBytes([0, 1], true).map((b) => [...b]), [[0xb0, 16, mx.nivaTillCc(-10)], [0xb1, 16, mx.nivaTillCc(-10)]]);
lika("karaoke av: inget skickas (0), också från 7/8", mx.karaokeBytes([5], false).map((b) => [...b]), [[0xb5, 16, 0]]);
lika("inga mikrofoner valda: inga kommandon", mx.karaokeBytes([], true).length, 0);
kastar = false; try { mx.karaokeBytes([6], true); } catch { kastar = true; } lika("USB/BT-kanalen och okända ingångar vägras", kastar, true);
// Karaokemodulen (karaoke.mjs) mot en låtsad mixer: rätt byte på och av, och ingenting utan mixer eller utan valda ingångar.
const { karaoke } = await import("./karaoke.mjs");
let fick = []; const latsas = { mikar: [0, 5], mixer: () => ({ kort: 1 }), stall: async (mikar, pa) => { fick.push(...mx.karaokeBytes(mikar, pa).map((b) => [...b])); } };
await karaoke("pa", latsas); await karaoke("av", latsas);
lika("karaokemodulen: på skickar uttag 1 och 7/8 till effekt 1, av tar bort", fick, [[0xb0, 16, mx.nivaTillCc(-10)], [0xb5, 16, mx.nivaTillCc(-10)], [0xb0, 16, 0], [0xb5, 16, 0]]);
fick = []; const utan = await karaoke("pa", { ...latsas, mixer: () => null }), inga = await karaoke("pa", { ...latsas, mikar: [] });
lika("karaokemodulen: utan mixer eller utan valda ingångar skickas inget", [fick.length, utan, inga], [0, "ingen mixer ansluten, inget ändrat", "ingen ingång är vald, inget ändrat"]);
kastar = false; try { await karaoke("kanske", latsas); } catch { kastar = true; } lika("karaokemodulen: annat än pa och av vägras", kastar, true);
// Vilotiden (vila.mjs): kalibreringen avslutar sig själv när ingen har besökt den, och ett besök skjuter fram slutet.
const { vila, VILA_MS } = await import("./vila.mjs");
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
let slutade = 0; const besok = vila(() => { slutade = Date.now(); }, 300); const start = Date.now();
await vanta(200); besok(); await vanta(200); const fore = slutade; await vanta(250);
lika("vilotiden: tio minuter, ett besök skjuter fram slutet, och sedan tar det slut", [VILA_MS, fore, slutade - start >= 480], [600000, 0, true]);
console.log(fel ? "PROV FEL" : "PROV OK"); process.exit(fel ? 1 : 0);
