import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";
import { vaxel } from "./rig.js";

// MULLRA (lugn x uppbyggnad): uppbyggnaden i en lugn låt bärs av basen. Mittlamporna mullrar med basens sustain (c.drum.bass) i
// paletten, ytterlamporna står i motfärg och ljusnar med uppbyggnaden (c.buildUp) - vänster på jämna slag, höger på udda, så kanten
// tickar svagt i takt. Basen i mitten, spänningen i kanten.
export const mullra: EffectDef = {
  key: "mullra", label: "Mullra", tier: "lugn", modulate: { energy: true, pulse: false }, section: ["build"],
  desc: "Lugn uppbyggnad: mitten mullrar med basen, kanterna ljusnar i motfärg mot dropen.",
  render(c) {
    const n = Math.max(1, c.count), slot = c.lamp, p = c.buildUp;
    const base = c.mixedSector(Math.floor(c.hueIdx / 32));
    const outer = slot === 0 || slot === n - 1;
    // Kanterna är släckta mellan tickarna: motorns grundnivå (FX_FLOOR 0,6) lyfter allt över ungefär 0,1 till minst 64 %. Mitten
    // glöder jämnt med hjärtat; basenergin bär mullrandet.
    if (!outer) return hsv(base / 6, 1, Math.min(1, 0.5 * c.heart(0.3)));
    const mine = (vaxel(c.beatIdx) === 0) === (slot === 0);   // 1an-3an-stilen: vänster på 1 och 4, höger på 2 och 3
    const tickV = mine ? Math.exp(-c.beatFrac / 0.3) : 0;
    return hsv(((base + 3) % 6) / 6, 0.95, Math.min(1, 0.01 + (0.15 + 0.5 * p) * tickV));
  },
};
