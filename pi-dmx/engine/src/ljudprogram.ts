/**
 * LJUDPROGRAMMETS KROKAR I MOTORN (samlade 2026-12-14, ägaren: "rena moduler som enkelt går att ta bort").
 * Ljudprogrammet bredvid motorn (kalibrering/) behöver två saker av ljuset: tystnad i ingången medan mätsvepet spelas, och
 * musikens nivå ur analysatorn. Allt det ligger här: tillståndet, de två anropen i den heta vägen och de två rutterna.
 *
 * TA BORT: radera filen, byt `ljudprogram.efter(hopp.analys(ljudprogram.fore(samples)))` mot `hopp.analys(samples)` i index.ts,
 * ta bort `ljudprogram.rutter(app)` i server.ts och de två importraderna.
 *
 * Heta vägen (fore, efter): en jämförelse och två additioner per hopp, inget skräp.
 */
import type { FastifyInstance } from "fastify";
import type { Frame } from "./analyser.js";

/** MÄTSVEPET (2026-12-13, ägaren: ljudprogrammet ska inte "krocka" med lamporna): ljudprogrammet bredvid motorn (kalibrering/)
 *  säger till innan det spelar sitt svep genom mixern, och ingången lämnar tystnad så länge. Analysatorn ser en vanlig paus
 *  i stället för 22 kickar, en minidrop och en låtgräns (bänk 12-13), och lamporna tonar ner som vid tystnad.
 *  ms = hur länge från nu (0 = slut nu), högst 15 s så att ingången aldrig kan bli stående tyst. */
let tystTill = 0;
function tyst(ms: number): void { tystTill = ms > 0 ? Date.now() + Math.min(15000, ms) : 0; }

// NIVÅN TILL LJUDPROGRAMMET (12-13, en källa per storhet): analysatorns råa nivå (frame.inputRms) samlas per hopp och lämnas som
// ett medel sedan förra frågan (GET /api/niva). Två tal i en fast Float64Array: inget skräp per hopp.
const nivaSum = new Float64Array(2);   // [summan av rms i kvadrat, antal hopp]
let senaste: Frame | null = null;      // analysatorns senaste svar (för frame.silent)
const lasNiva = () => {
  const n = nivaSum[1], db = n > 0 ? Math.round(100 * Math.log10(Math.max(nivaSum[0] / n, 1e-12))) / 10 : null;
  nivaSum[0] = 0; nivaSum[1] = 0;
  return { db, tyst: senaste ? senaste.silent : true };
};

export const ljudprogram = {
  /** Före analysatorn: hoppet nollas medan mätsvepet gäller (se tyst). Lämnar samma buffert tillbaka. */
  fore(hopp: Float32Array): Float32Array {
    if (tystTill !== 0) { if (Date.now() < tystTill) hopp.fill(0); else tystTill = 0; }   // mätsvepet (se tyst)
    return hopp;
  },
  /** Efter analysatorn: nivån till ljudprogrammet (lasNiva). Lämnar samma svar tillbaka. */
  efter(frame: Frame): Frame {
    nivaSum[0] += frame.inputRms * frame.inputRms; nivaSum[1]++;
    senaste = frame;
    return frame;
  },
  /** LJUDPROGRAMMET BREDVID MOTORN (kalibrering/, 12-13): POST tyst {ms} = ingången lämnar tystnad så länge (mätsvepet, se tyst);
   *  GET niva = musikens nivå ur analysatorn sedan förra frågan (db av fullt, null = inget ljud har kommit) och analysatorns tystnad.
   *  En källa: diskantautomatiken frågar här i stället för att själv lyssna på mixern. */
  rutter(app: FastifyInstance): void {
    app.post("/api/input/tyst", async (req) => { tyst(Math.max(0, Number((req.body as Record<string, unknown> | null)?.ms) || 0)); return { ok: true }; });
    app.get("/api/niva", async () => lasNiva());
  },
};
