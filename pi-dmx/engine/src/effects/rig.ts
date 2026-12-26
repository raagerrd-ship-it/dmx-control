import type { EffectContext } from "./types.js";
/** 1AN-3AN-STILEN (ägaren): det en effekt gör på taktens etta gör trean på andra halvan - förväxlas 1 och 3 byter bara halvorna plats. */
export const halva = (lamp: number, n: number) => n < 2 ? -1 : lamp < n / 2 ? 0 : 1;
export const ettaTrea = (beatIdx: number, g: number) => {
  const b = ((beatIdx % 4) + 4) % 4;
  return g < 0 ? b === 0 || b === 2 : b === 2 * g;
};
/**
 * VÄXELN för effekter som växlar två grupper varje slag: grupp 0 på 1 och 4, grupp 1 på 2 och 3, så att ettan och trean hamnar på
 * olika lampor.
 */
export const vaxel = (beatIdx: number) => (beatIdx ^ (beatIdx >> 1)) & 1;

/** PARTIETS TRE KULÖRER efter varandra: 0 är partiets egen, 1 och 2 de andra i låtens familj. Aldrig samma två gånger i rad. */
const TRE = [0, 2, 4];   // de tal som ger mixedSector plats 0, 1 och 2 i familjen
export const partiKulor = (c: EffectContext, k: number) => c.mixedSector(TRE[((k % 3) + 3) % 3]) / 6;
/** Ett tal 0..n-1 per steg som ser slumpat ut men är detsamma för alla lampor. */
export const slump = (steg: number, n: number) => (Math.imul(steg + 17, 2654435761) >>> 8) % n;
/** RIKTIGT MÖRKER: det svagaste av figuren blir 0 (släckt) i stället för en glöd, så att den syns mot svart. */
export const morker = (v: number) => v <= 0.08 ? 0 : Math.min(1, (v - 0.08) / 0.9);
