import type { EffectDef } from "./types.js";
import { hsv, makeRise } from "./color.js";

// Full fart: SPEKTRAL KLYVNING. De INRE lamporna är en tung, andande basmatta i palettens djupaste färg; de YTTRE är SLÄCKTA tills
// ett anslag i virvel eller hi-hat slår till i kontrastfärg. Anslagen är mjukade: råa slår av och på på en enda ruta.
const rise = makeRise(0.1);
export const split: EffectDef = {
  key: "split", label: "Klyvning", tier: "full", section: ["high"], toggle: true,
  desc: "Inre lampor tung bas-matta, yttre lampor gnistrande diskant-anslag.",
  nolla: rise.nolla,
  render(c) {
    const isOuter = c.group === 1;   // inre/yttre eller jamn/udda (c.grouping)
    if (isOuter) {
      // Yttre: rappa transienter (snare/clap + hi-hats), släckt mellan slagen.
      const transient = Math.max(c.frame.onset.highMid, c.frame.onset.treble);
      const hue = ((c.mixedSector(0) + 3) % 6) / 6;         // kontrastfärg mot bas-mattan
      return hsv(hue, 1, rise(c.idx, c.now, transient * transient));   // hård men inte AV/PÅ
    }
    // Inre: tung, andande sub/bas-energi i palettens djupaste färg.
    const bass = Math.max(c.frame.spec.sub, c.frame.spec.bass);
    const hue = c.mixedSector(0) / 6;
    // Mattan ar SUSTAINED bas -> de inre lamporna lag konstant tanda medan de yttre gnistrade (agaren). heart(0.35)
    // racker inte (65 % kvar mellan slagen); nu djupare sa mattan tydligt pumpar i takten och slacks ner mellan slagen.
    return hsv(hue, 1, (0.05 + 0.95 * bass) * c.heart(0.65));   // bas-mattan pumpar i takten, anslagen ororda
  },
};
