import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";

// GRANNAR (fart x vers, 2026-12-25, ägaren: "nya som kan dra nytta av placering"): lampor som sitter nära varandra hör ihop (c.granne).
// Grupperna turas om per slag, en i var halva av riggen, och i gruppen svarar varannan lampa på efterslaget i sin egen kulör.
export const grannar: EffectDef = {
  key: "grannar", label: "Grannar", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low"], toggle: true,
  desc: "Lampor som sitter nära varandra turas om i grupp, och ljuset hoppar mellan grannarna inom slaget.",
  render(c) {
    const n = c.grannar > 2 ? Math.ceil(c.grannar / 2) : c.grannar, udda = c.lamp & 1;
    const f = c.beatFrac - udda * 0.5, tur = c.granne % n === ((c.beatIdx % n) + n) % n;
    return hsv(((c.mixedSector(Math.floor(c.hueIdx / 16)) + udda) % 6) / 6, 1, 0.02 + (tur && f >= 0 ? 0.95 * soft(f, 0.08, 0.3) : 0));
  },
};
