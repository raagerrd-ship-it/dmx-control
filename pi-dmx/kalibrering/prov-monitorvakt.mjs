// Prov av monitorvakten utan mixer, motor och klocka:  node kalibrering/prov-monitorvakt.mjs   (tas bort tillsammans med monitorvakt.mjs)
import { monBytes, nivaBytes } from "./mixer.mjs";
import { skapaVakt, tillSteg, START_DB } from "./monitorvakt.mjs";
let fel = 0;
const lika = (vad, fick, vill) => { const ok = JSON.stringify(fick) === JSON.stringify(vill); if (!ok) fel++; console.log((ok ? "ok   " : "FEL  ") + vad + (ok ? "" : "\n       fick " + JSON.stringify(fick) + "\n       vill " + JSON.stringify(vill))); };
const cal = { peakDb: -6.6 };
async function kor(svar, { mixer = () => true, start } = {}) {
  const stallt = []; let i = 0;
  const v = skapaVakt({ niva: async () => { const s = svar[i]; if (s === "fel") throw new Error("motorn svarar inte"); return s; }, stall: async (db) => { stallt.push(db); }, mixer: () => mixer(i), start });
  for (; i < svar.length; i++) await v.tick();
  return { stallt, db: v.db };
}
const n = (antal, state, peakDb, c = cal) => Array.from({ length: antal }, () => ({ state, peakDb, cal: c }));
const b = monBytes(-5);
lika("kommandot: MON 1 och MON 2 (kanal 9 och 10), CC 7, samma värde som huvudutgångens", [[...b[0]], [...b[1]]], [[0xb8, 7, nivaBytes(-5)[2]], [0xb9, 7, nivaBytes(-5)[2]]]);
lika("start: -5 dB ställs en gång, sedan inget i zonen", await kor(n(90, "bra", -6.6)), { stallt: [tillSteg(START_DB)], db: tillSteg(START_DB) });
lika("klipper: ner 3 dB direkt, sedan två frågors väntan, sedan 3 dB till om det klipper än", (await kor(n(4, "klipper", 0))).stallt, [tillSteg(-5), tillSteg(tillSteg(-5) - 3), tillSteg(tillSteg(tillSteg(-5) - 3) - 3)]);
lika("efter en flytt: mätarens gamla topp (två frågor) ger ingen andra flytt (ladan 12-22 19:01)", (await kor([...n(32, "hog", -1.6), ...n(60, "bra", -6.6)])).stallt, [tillSteg(-5), tillSteg(tillSteg(-5) - 5)]);
lika("för starkt en minut: ner till målet i ett steg", (await kor(n(30, "hog", -1.6))).stallt, [tillSteg(-5), tillSteg(tillSteg(-5) - 5)]);
lika("29 frågor räcker inte", (await kor(n(29, "hog", -1.6))).stallt, [tillSteg(-5)]);
lika("för svagt: upp ett steg i minuten (plus väntan efter varje flytt)", (await kor(n(94, "lag", -20))).stallt, [-5.24, -4.6, -3.97, -3.33]);
lika("tyst, vilar och fel: inget rörs och minuten står still", (await kor([...n(20, "lag", -20), ...n(50, "tyst", -120), ...n(5, "vilar", -120), "fel", ...n(9, "lag", -20)])).stallt, [tillSteg(-5)]);
lika("... och den trettionde musikfrågan ger steget", (await kor([...n(20, "lag", -20), ...n(50, "tyst", -120), ...n(10, "lag", -20)])).stallt, [-5.24, -4.6]);
lika("ingen låst nivå: bara startvärdet", (await kor(n(90, "klipper", 0, null))).stallt, [tillSteg(-5)]);
lika("ingen mixer: ingenting", (await kor(n(90, "klipper", 0), { mixer: () => false })).stallt, []);
lika("mixern tillbaka: värdet ställs igen", (await kor(n(40, "bra", -6.6), { mixer: (i) => i < 5 || i >= 20 })).stallt, [tillSteg(-5), tillSteg(-5)]);
lika("taket +5 och golvet -25", [(await kor(n(30 * 40, "lag", -40))).db <= 5, (await kor(n(40, "klipper", 0))).db >= -25, (await kor(n(40, "klipper", 0))).db], [true, true, tillSteg(-25)]);
lika("minnet: börjar där den slutade", (await kor(n(3, "bra", -6.6), { start: -8 })).stallt, [tillSteg(-8)]);
console.log(fel ? `\n${fel} FEL` : "\nPROV OK"); process.exit(fel ? 1 : 0);
