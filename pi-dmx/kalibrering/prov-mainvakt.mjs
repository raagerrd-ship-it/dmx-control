// Prov av Main-vakten utan mixer, motor och klocka:  node kalibrering/prov-mainvakt.mjs   (tas bort tillsammans med mainvakt.mjs)
// En låtsad mixer i kvartssekunder: USB = musik + Main + kanal, ingången = musik + Monitor. Musiken svänger som i ladan 12-26.
import { skapaVakt, usbMatare } from "./mainvakt.mjs";
import { GRANS_STANDARD } from "./schema.mjs";
import { KONST_DB } from "./main.mjs";
const RAKNEFEL = 0.7;   // räkningen visar lite för mycket, som i kväll
let fel = 0;
const lika = (vad, ok, mer = "") => { if (!ok) fel++; console.log((ok ? "ok   " : "FEL  ") + vad + (mer ? "  (" + mer + ")" : "")); };
/** `handelser` = { sekund: (s) => { ändra s.main, s.mon, s.monSagt, s.kanal, s.musik } }. Svar: kommandona { t, db } och Mains läge var halva sekund. */
async function kor({ sek = 40, main = -35, grans = -30, handelser = {}, tyst = () => false }) {
  const s = { main, mon: -7, monSagt: -7, kanal: 0, musik: 0 }, U = [], I = [], P = [], cmd = [], lage = []; let t = 0;
  const medel = (a, k) => (a.length < k ? NaN : 10 * Math.log10(a.slice(-k).reduce((x, y) => x + y, 0) / k)), eff = (d) => 10 ** (d / 10);
  const v = skapaVakt({ grans: () => (typeof grans === "function" ? grans(t) : grans), stall: async (db) => { cmd.push({ t, db }); s.main = db; },
    las: async () => { const rms = medel(I, Math.min(12, I.length)), topp = Math.max(...P.slice(-12)), ar = topp > -60;
      return { usbDb: medel(U, 12), usb1Db: medel(U, 4), monitor: s.monSagt, ing: { state: ar ? "bra" : "tyst", rmsDb: rms, peakDb: topp, nowDb: P[P.length - 1] ?? -120, cal: { peakDb: -6.6 } } }; } });
  for (let k = 1; k <= sek * 4; k++) {
    t = k / 4; const h = handelser[t]; if (h) h(s);
    const svang = 1.5 * Math.sin(k * 1.7) + 1 * Math.sin(k * 0.31), niva = tyst(t) ? -100 : s.musik - 12.5 + svang;
    U.push(eff(niva + s.main + s.kanal - KONST_DB + RAKNEFEL)); I.push(eff(niva + s.mon)); P.push(niva + s.mon + 12.5);
    if (k % 2 === 0) { await v.tick(); lage.push(s.main); }
  }
  return { cmd, main: s.main, lage };
}
let r = await kor({ main: -35 });                     lika("under gränsen: inget skickas", r.cmd.length === 0);
r = await kor({ main: -29 });                         lika("1 dB över, inom räkningens fel: inget skickas", r.cmd.length === 0);
const tider = [];
for (const till of [-27, -25, -20, -10, 10]) { r = await kor({ handelser: { 15: (s) => { s.main = till; } } }); const d = r.cmd[0] ? r.cmd[0].t - 15 : NaN; tider.push(d);
  lika(`uppdragen till ${till}: ner till -30, en gång`, r.cmd.length === 1 && r.main === -30 && d <= 4, `${d} s`); }
r = await kor({ handelser: { 15: (s) => { s.main = -20; }, 19: (s) => { s.main = -10; }, 30: (s) => { s.main = 10; } } });
lika("någon drar upp igen två gånger: ner varje gång", r.cmd.length === 3 && r.main === -30, r.cmd.map((c) => c.t).join(" "));
r = await kor({ main: -20, handelser: {} });          lika("redan för hög när vakten startar: dras ner", r.main === -30, `${r.cmd[0] && r.cmd[0].t} s`);
r = await kor({ handelser: { 15: (s) => { s.mon -= 13; } } });   lika("MON neddragen 13 dB för hand: rörs inte", r.cmd.length === 0);
r = await kor({ handelser: { 15: (s) => { s.mon += 6; } } });    lika("MON uppdragen 6 dB för hand: rörs inte", r.cmd.length === 0);
r = await kor({ main: -31, handelser: { 15: (s) => { s.mon -= 3; s.monSagt -= 3; }, 25: (s) => { s.mon += 0.63; s.monSagt += 0.63; } } }); lika("monitorvakten flyttar MON: rörs inte", r.cmd.length === 0);
r = await kor({ main: -31, tyst: (t) => t % 10 < 3 });           lika("pauser i musiken: rörs inte", r.cmd.length === 0);
r = await kor({ main: -31, handelser: { 15: (s) => { s.musik = -8; }, 22: (s) => { s.musik = 3; } } }); lika("musiken blir svag och stark: rörs inte", r.cmd.length === 0);
r = await kor({ main: -36, sek: 60, handelser: { 15: (s) => { s.kanal = 10; } } });
lika("kanalens reglage upp 10 dB (räkningen fel): höjningen tas tillbaka, ingen pumpning", r.cmd.length === 2 && Math.abs(r.main + 36) <= 2.5 && Math.max(...r.lage) <= -30, JSON.stringify(r.cmd));
r = await kor({ main: -10, grans: GRANS_STANDARD, handelser: { 15: (s) => { s.main = 10; } } }); lika("gränsen 0: +10 blir 0", GRANS_STANDARD === 0 && r.main === 0);
r = await kor({ main: -1, grans: 0 });                lika("gränsen 0: -1 rörs inte", r.cmd.length === 0);
// SCHEMAT BYTER: gränsen sänks medan musiken spelar
const byte = (t) => (t < 15 ? 0 : -10), steg = (c) => Math.max(...c.slice(1).map((x, i) => c[i].db - x.db));
r = await kor({ main: -3, sek: 90, grans: byte });
lika("gränsen 0 blir -10: tonas ner utan hopp", Math.abs(r.main + 10) < 0.7 && r.lage.every((x, i) => !i || r.lage[i - 1] >= x) && r.cmd[0].db >= -5 && steg(r.cmd) < 1, `${r.cmd.length} steg, ${r.cmd[0].t} till ${r.cmd.at(-1).t} s, första ${r.cmd[0].db}`);
r = await kor({ main: -14, sek: 60, grans: byte });              lika("Main redan under den nya gränsen: rörs inte", r.cmd.length === 0);
r = await kor({ main: -3, sek: 90, grans: byte, handelser: { 30: (s) => { s.main = -30; } } }); lika("någon drar ner till -30 mitt i toningen: får stå kvar", r.main === -30, `${r.cmd.filter((c) => c.t >= 30).length} steg efter`);
r = await kor({ main: -3, sek: 90, grans: byte, handelser: { 30: (s) => { s.main = 5; } } });   lika("någon drar upp mitt i toningen: ner igen och klart", Math.abs(r.main + 10) < 0.7);
r = await kor({ main: -3, sek: 90, grans: byte, tyst: (t) => t > 10 && t < 25 });               lika("tyst när gränsen byter: tonas när musiken är tillbaka", Math.abs(r.main + 10) < 0.7 && r.cmd[0].t >= 25 && steg(r.cmd) < 1);
r = await kor({ main: -12, sek: 40, grans: (t) => (t < 15 ? -10 : 0) });                        lika("gränsen höjs: Main rörs inte", r.cmd.length === 0);
r = await kor({ main: -16, sek: 90, grans: byte, handelser: { 5: (s) => { s.kanal = 10; } } }); lika("räkningen 10 dB fel vid bytet: Main tillbaka där den stod", Math.abs(r.main + 16) <= 2.5, JSON.stringify(r.cmd.map((c) => Math.round(c.db))));
const u = usbMatare(4), b = Buffer.alloc(4 * 48); for (let i = 0; i < 48; i++) b.writeInt32LE((i % 2 ? -1 : 1) * 1073741824, i * 4); u.ta(b.subarray(0, 101)); u.ta(b.subarray(101));
lika("usbMatare: halv skala = -6,02 dB även när bitarna delar ett sampel", Math.abs(u.db() + 6.02) < 0.01 && Math.abs(u.db1() + 6.02) < 0.01);
console.log(`tid från uppdragning till kommando: ${tider.join(" / ")} s`);
console.log(fel ? `\n${fel} FEL` : "\nPROV OK"); process.exit(fel ? 1 : 0);
