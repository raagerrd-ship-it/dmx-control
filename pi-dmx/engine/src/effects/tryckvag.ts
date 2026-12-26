import type { EffectDef } from "./types.js";
import { vaxel } from "./rig.js";
import { hsv, soft } from "./color.js";

// TRYCKVÅG: varje slag sveper ett tryck lampa för lampa över raden (ägaren 11-22: "alla 8 egna"), Par 1 -> 8 på slag 1 och 4, 8 -> 1 på 2
// och 3. Räknas på lampans verkliga plats (c.pos), inte på c.idx som växlar ordning.
export const tryckvag: EffectDef = {
  key: "tryckvag", label: "Tryckvåg", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Varje slag sveper ett tryck lampa för lampa över riggen, åt höger på 1 och 4, åt vänster på 2 och 3.",
  render(c) {
    // ÄGAREN 11-22 "alla 8 egna": trycket sveper lampa för lampa över riggen på varje slag, Par 1 -> 8 på slag 1 och 4, 8 -> 1 på 2 och 3
    // (växeln)
    const f = c.hasBeat ? c.beatFrac : 1 - c.kickEnv;
    // fronten når lampan efter halva slaget som mest
    const n = Math.max(1, c.count), p = vaxel(c.beatIdx) === 0 ? c.pos : n - 1 - c.pos, at = n > 1 ? 0.5 * p / (n - 1) : 0;
    // första lampan i grundfärg, resten i motfärg. Platsen är ett decimaltal ur 3D-bilden, så jämför inte med === 0
    const hue = ((c.mixedSector(Math.floor(c.hueIdx / 16)) + (p < 1e-6 ? 0 : 3)) % 6) / 6;
    return hsv(hue, 1, 0.05 + 0.95 * soft(f >= at ? f - at : f + 1 - at, 0.06, 0.18));
  },
};
