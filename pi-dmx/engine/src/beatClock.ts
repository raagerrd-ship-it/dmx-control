/**
 * TAKTKLOCKAN — en sanning om var i takten vi är.
 *
 * EN VÄG TILL KLOCKAN (ritningen steg 4, 2026-11-30): takten läses ur RAMEN, som i lotus (`kedjan/input.ts`).
 * Analysatorns klocka skriver den i varje hopp: `frame.bpm`, `frame.bpmConfidence` och ankaret `frame.beatPhaseMs`
 * (publishPhase i analyserClock.ts: klockans ankare minus GRID_PHASE_OFFSET_MS, som är 0 i ladan). Förr läste effekterna
 * samma klocka genom en andra dörr, `cfg.beat` (hopp.ts publishClock). Samma värden: bevisat bit för bit med dmxDump.
 *
 * Själva UTRÄKNINGEN låg förut duplicerad på åtta ställen — analysatorn, hjärtslaget,
 * grid-effekterna, ballistikens tempoberoende decay. Det gjorde att en rättelse bara
 * hamnade på ett av dem: MÄTT 2026-08-08 kulminerade hjärtslaget vid fas 0,10 av takten
 * (~48 ms EFTER slaget) medan övriga konsumenter räknade utan samma korrigering.
 *
 * LEAD: ljus är trögare än ljud. En konsument som behöver tid på sig att resa sig ber
 * om sitt eget försprång i stället för att räkna om fasen själv — hjärtslaget begär
 * sin attacktid så toppen landar PÅ slaget, drops har sina 120 ms. Klockan äger
 * matematiken; varje konsument äger sitt försprång.
 */

/** Takten i ramen (analysatorns klocka). Ramen (Frame) har fälten; bpm 0 = ingen takt. */
export interface Takt {
  bpm: number;
  /** 0..1 från tempomätningen. */
  bpmConfidence: number;
  /** Väggklocka (ms) för ett taktslag — klockans ankare. */
  beatPhaseMs: number;
}

/** Under detta räknas takten som opålitlig — bättre ingen takt än en som sitter fel.
 *  Konsumenter som `hasBeat` säger nej till faller tillbaka på VERKLIGA kicks, vilket
 *  alltid följer musiken även om det inte följer ett rutnät. */
import { MIN_BEAT_CONFIDENCE, GRID_EARLY_MS } from "./analyserClock.js";   // a7r: klockans konstanter bor i analysatorn
export { MIN_BEAT_CONFIDENCE, GRID_EARLY_MS };

/** RUTNÄTET PÅ ANSATSEN (a5, arenan tvavagar 2026-11-08): taktmatningens vikningstopp (basens dB-stigning över 6 hop) ligger
 *  efter anslagets början - sektionLag-gridfasen mot basansatserna, signerat fel median +18..23 ms på alla fyra lang-filerna.
 *  Effektklockan publiceras därför så mycket tidigare (analyserClock.ts), och ljusets försprång (effects.ts showLead)
 *  är lika mycket kortare: ljuset landar som förr, rutnätet sitter på slaget. */


/**
 * Är takten låst OCH pålitlig?
 * Tempot måste vara rimligt (> 40 BPM) och mätningen säker nog. Konfidensgrinden bor
 * HÄR och inte hos varje konsument: låg den utspridd kunde grid-effekterna dansa på ett
 * gissat rutnät medan hjärtslaget höll tyst — olika delar av riggen i olika takt.
 */
export function hasBeat(t: Takt): boolean {
  return t.bpm > 40 && t.bpmConfidence >= MIN_BEAT_CONFIDENCE;
}

/** Taktperioden i ms. Faller tillbaka på 500 ms (120 BPM) när ingen takt är låst. */
export function beatMs(t: Takt): number {
  return hasBeat(t) ? 60000 / t.bpm : 500;
}

/**
 * Var i takten är vi? 0 = precis på slaget, 0,5 = mitt emellan.
 * @param leadMs försprång: hur långt FÖRE slaget anroparen vill ligga. Ett värde
 *   > 0 flyttar fasen framåt, så det som tar `leadMs` att bygga upp hinner fram.
 */
export function beatPhase(t: Takt, nowMs: number, leadMs = 0): number {
  if (!hasBeat(t)) return 0;
  const ms = 60000 / t.bpm;
  const since = nowMs - t.beatPhaseMs + leadMs;
  // Undvik dubbel modulo: en rest räcker, korrigera bara om den är negativ.
  const rem = since % ms;
  return (rem < 0 ? rem + ms : rem) / ms;
}

/** Löpande taktnummer sedan ankaret — för effekter som byter färg per takt. */
export function beatIndex(t: Takt, nowMs: number): number {
  if (!hasBeat(t)) return 0;
  return Math.floor((nowMs - t.beatPhaseMs) / (60000 / t.bpm));
}

/** Millisekunder kvar till nästa slag (med valfritt försprång). */
export function nextBeatIn(t: Takt, nowMs: number, leadMs = 0): number {
  const ms = beatMs(t);
  return (1 - beatPhase(t, nowMs, leadMs)) * ms;
}
