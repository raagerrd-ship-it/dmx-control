import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { morker, partiKulor } from "./rig.js";

// KARUSELL (full x refräng): tre kulörer går runt riggen efter varandra, en lampa per slag, var och en med ljust huvud och mörk svans.
// Riktningen vänder var åttonde takt.
export const karusell: EffectDef = {
  key: "karusell", label: "Karusell", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Tre färger går runt riggen efter varandra, ett steg per slag, med ljust huvud och mörk svans.",
  render(c) {
    const n = Math.max(1, c.count), tre = Math.min(3, n), p = (Math.floor(c.beatIdx / 32) & 1) === 0 ? c.lamp : n - 1 - c.lamp;
    const steg = (((c.beatIdx - p) % n) + n) % n;   // lampor bakom det första huvudet
    const x = steg * tre / n, vagn = Math.floor(x), bakom = (x - vagn) * n / tre;   // vilken kulör, och hur långt bak i svansen
    const f = c.hasBeat ? c.beatFrac : 1 - c.kickEnv;
    const v = bakom < 1 ? 0.25 + 0.7 * soft(f, 0.12, 0.5) : 0.32 * Math.exp(-(bakom - 1 + f) / 0.7);
    return hsv(partiKulor(c, vagn), 1, morker(v));
  },
};
