import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";

// MÖTET (fart x vers och refräng, 2026-12-25, ägaren: "nya som kan dra nytta av placering"): två ljus går från var sin kant mot varandra
// i jämn fart över de verkliga avstånden (c.pos), möts i mitten på trean och är tillbaka på ettan. Mötet och vändningen slår till.
export const mote: EffectDef = {
  key: "mote", label: "Mötet", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low", "high"], toggle: true,
  desc: "Två ljus går från kanterna, möts i mitten på trean och vänder tillbaka till ettan.",
  render(c) {
    const tb = (((c.beatIdx % 4) + 4) % 4) + c.beatFrac, half = (c.count - 1) / 2;
    const d = Math.min(c.pos, c.count - 1 - c.pos) - (tb < 2 ? tb : 4 - tb) / 2 * half;   // lampans avstånd till ljuset på sin sida
    const slag = soft(tb % 2, 0.1, 0.4);   // 1 när ljusen just mötts eller vänt
    return hsv(c.mixedSector(Math.floor(c.hueIdx / 16)) / 6, 1, 0.02 + Math.exp(-d * d * 1.1) * (0.6 + 0.38 * slag));
  },
};
