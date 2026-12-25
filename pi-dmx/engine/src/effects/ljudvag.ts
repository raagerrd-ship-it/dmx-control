import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";

// LJUDVÅG (full x refräng, 2026-12-25, ägaren: "lägg även till nya som kan dra nytta av placering"): varje slag går ut från högtalarna och
// når lamporna i den ordning de står från dem (c.hog, avståndet i rummet). Lampan närmast en högtalare tänds på slaget, den längst bort
// ett halvt slag senare. Flyttas en högtalare i 3D-bilden ändras vågen. Halvan nära högtalarna i grundkulören, resten i motfärg.
export const ljudvag: EffectDef = {
  key: "ljudvag", label: "Ljudvåg", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Varje slag rullar ut från högtalarna och når lamporna efter avståndet till dem.",
  render(c) {
    const f = c.hasBeat ? c.beatFrac : 1 - c.kickEnv, at = 0.5 * c.hog;
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    return hsv(((c.hog < 0.5 ? base : base + 3) % 6) / 6, 1, 0.02 + 0.98 * soft(f >= at ? f - at : f + 1 - at, 0.06, 0.2));
  },
};
