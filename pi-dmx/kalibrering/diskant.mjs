// LUGNARE DISKANT NÄR VOLYMEN ÖKAR (2026-12-13, ägaren: "är det inte ofta diskanten man vill lugna på kvällen
// när musiken ökar?" - "Båda"). Två vägar till samma sänkning, ovanpå rummets inställning:
//   A. en ratt på hyrarens sida: normal, mjukare, mjukast
//   B. av sig själv: ju närmare festnivå musiken spelas, desto mer sänks diskanten, långsamt (egen modul sedan 12-14: diskantvakt.mjs)
// Den starkaste av de två gäller (de läggs inte ihop), så sänkningen blir aldrig mer än 4 dB.
// Rena funktioner. Talen är ett första förslag och ska ställas efter ägarens öra i ladan.
import { BAND } from "./analys.mjs";

/** Banden som sänks: 2, 4 och 8 kHz. Där sitter hårdheten; 16 kHz lämnas. */
export const DISKANTBAND = [5, 6, 7];
/** Rattens tre lägen, i dB. */
export const STEG = [0, -2, -4];

/** De nio banden som mixern ska få: rummets inställning med diskantsänkningen ovanpå. */
export function total(rum, manuell, auto) {
  const ner = Math.min(manuell, auto);
  return rum.map((v, i) => Math.max(-15, Math.min(15, DISKANTBAND.includes(i) ? v + ner : v)));
}

/**
 * Musikens nivå, utjämnad. Nivån kommer från motorn (analysatorn), ett medel per fråga i dB av fullt; här jämnas den som effekt
 * med andelen k per fråga (2 s mellan frågorna och k = 2/30 ger cirka en halv minut). Svar: den utjämnade effekten (inte dB).
 * Tysta stunder matas inte in (analysatorns tystnad), så en paus mellan två låtar drar inte ner nivån.
 */
export const jamna = (effekt, db, k) => { const nu = 10 ** (db / 10); return effekt === null ? nu : effekt + (nu - effekt) * k; };
export const RAKT = BAND.map(() => 0);
