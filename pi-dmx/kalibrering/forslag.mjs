// FÖRSLAGEN (2026-12-13, ägaren: "Auto-Tune skall veta om och föreslå"): vad som bör ändras, ur den mätta kurvan.
// Ren funktion, inga beroenden. Två sorters svar:
//   1. Riggens egna rattar, som bara ägaren kan vrida på. De tar de GROVA felen (bas mot topp, diskant mot mellan).
//   2. Mixerns nio band, som Pi:n ställer själv. De tar resten.
//
// RIGGEN (ägaren 12-13):
//   Flow 8 huvudutgång -> två aktiva basar (the box pro Achat 118 A). På basarna: nivå och delningsfilter (LPF).
//     Ägaren har nivån på MAX och reglerar i stället med topparna och med ut från Flow 8.
//     LPF står på cirka 90 Hz (ägaren 12-13). Topparna börjar vid 125 Hz, så mellan dem kan det bli ett hål.
//   Basarnas utgång med fast högpass 125 Hz -> slutsteg med nivå för vänster och höger -> topparna.
//   Topparna (2 x 15" + horn med B&C DE35) har en L-pot som sänker hornet mot femtontummarna.
// Därför: bas mot topp rättas på SLUTSTEGET (basarna står redan på max), diskanten på L-POTTEN,
// och skarven vid 125 Hz på basarnas LPF.
import { BAND } from "./analys.mjs";

/** Målkurvan tills ägaren har sparat en egen: rakt med lyft bas och lite mjukare topp. Ett förslag, inte ett facit. */
export const MAL_STANDARD = [6, 3, 0, 0, 0, 0, 0, -1, -3];

const GROV_DB = 3;        // en ratt på riggen föreslås först vid så här stort fel (rattarna saknar skala, och basen mäts på ±2 dB)
const FIN_DB = 2;         // ett band rörs först vid så här stort fel (två mätningar på samma plats skilde 0,2-2,2 dB, 12-12)
export const LYFT_MAX = 3;
const SANK_MAX = -9;   // sänk toppar, lyft lite: ett hål i basen går inte att fylla med effekt

const medel = (v) => v.reduce((s, x) => s + x, 0) / v.length;
const hel = (v) => Math.round(Math.abs(v));

/**
 * band: nio mätta band [{ hz, db, osaker }] (medel över platserna). mal: nio tal i dB.
 * stallt: det mixerns nio band stod på när mätningen gjordes (nio tal i dB).
 * Svar: avvik = mätt mot målet med topparnas femtontummare (250 Hz-1 kHz) som noll,
 *       rattar = råd om riggens egna rattar, eq = de nio banden som de bör stå (inte ändringen).
 */
export function forslag(band, mal = MAL_STANDARD, stallt = BAND.map(() => 0)) {
  if (!Array.isArray(band) || band.length !== BAND.length) throw new Error("nio band krävs");
  const d = band.map((b, i) => b.db - mal[i]), noll = medel([d[2], d[3], d[4]]);
  const avvik = d.map((v) => v - noll), saker = (...i) => i.every((k) => !band[k].osaker);
  const rattar = [];

  const bas = avvik[0];   // 62 Hz: bara basarna spelar här
  if (saker(0) && Math.abs(bas) >= GROV_DB) rattar.push({ ratt: "slutsteg", db: bas, text: bas > 0
    ? `Basen ligger ${hel(bas)} dB över topparna. Basarna står på max, så höj slutsteget till topparna (vänster och höger lika). Blir det för starkt, sänk ut från Flow 8.`
    : `Basen ligger ${hel(bas)} dB under topparna. Basarna står redan på max, så sänk slutsteget till topparna (vänster och höger lika) och höj ut från Flow 8.` });

  const disk = medel([avvik[6], avvik[7], avvik[8]]);   // 4-16 kHz: säkert hornet, var delningen än ligger
  if (saker(6, 7, 8) && Math.abs(disk) >= GROV_DB) rattar.push({ ratt: "l-pot", db: disk, text: disk > 0
    ? `Diskanthornen ligger ${hel(disk)} dB över mellanregistret. Vrid ner L-potten på topparna.`
    : `Diskanthornen ligger ${hel(disk)} dB under mellanregistret. Vrid upp L-potten på topparna.` });

  // 125 Hz, där basar och toppar möts: en puckel sticker upp över BÅDA grannarna, ett hål ligger under båda.
  // (Mot grannarnas medel gav falskt larm när hela basen låg högt.)
  const over = avvik[1] - Math.max(avvik[0], avvik[2]), under = Math.min(avvik[0], avvik[2]) - avvik[1], skarv = over > 0 ? over : under > 0 ? -under : 0;
  if (saker(0, 1, 2) && Math.abs(skarv) >= GROV_DB) rattar.push({ ratt: "lpf", db: skarv, text: skarv > 0
    ? `En puckel på ${hel(skarv)} dB vid 125 Hz, där basar och toppar möts. Sänk LPF på basarna.`
    : `Ett hål på ${hel(skarv)} dB vid 125 Hz, där basar och toppar möts. Höj LPF på basarna. Hjälper det inte: vänd fasen på basarna, om de har en sådan knapp.` });

  const eq = avvik.map((v, i) => (band[i].osaker || Math.abs(v) < FIN_DB)
    ? stallt[i]
    : Math.round(Math.max(SANK_MAX, Math.min(LYFT_MAX, stallt[i] - v)) * 2) / 2);
  return { mal, avvik: avvik.map((v) => Math.round(v * 10) / 10), rattar, eq };
}
