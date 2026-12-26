import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// Lugnast: riggen andas, en djup symmetrisk våg (lång mjuk in- och utandning) som rullar från mitten och ut.
export const breathe: EffectDef = {
  key: "breathe", label: "Andas", tier: "lugn", modulate: { energy: true, pulse: false }, section: ["intro", "break"],
  desc: "Riggen andas från mitten och ut - mittparet först, kanten efter, långsamt och djupt.",
  flat: true,   // statiskt svep → kortare dwell
  render(c) {
    // Mittparet andas först, ytterparet en kvarts andetag efter, ett andetag per två takter, ner i nästan mörker mellan. Mitten i
    // palettens kulör, kanten i grannkulören, kulören per fras. Följer varken klangens tyngdpunkt (kulören hoppade) eller energin
    // som nivå (den ligger redan i motorn).
    const half = (c.count - 1) / 2;
    const ring = c.count > 2 ? (Math.abs(c.lamp - half) > 1 ? 1 : 0) : (c.lamp & 1);   // 0 mittparet, 1 ytterparet
    const ph = (c.hasBeat ? (c.beatIdx + c.beatFrac) / 8 : c.t / 8) - ring * 0.25;
    const b = 0.5 - 0.5 * Math.cos(2 * Math.PI * ph);
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    return hsv(((ring ? base + 1 : base) % 6) / 6, 1, 0.01 + 0.9 * b * b);
  },
};
