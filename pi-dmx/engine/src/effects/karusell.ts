import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { morker, partiKulor } from "./rig.js";

// KARUSELL (full x refräng): två kulörer mitt emot varandra går åt samma håll, en lampa per slag, med riktigt mörker emellan. När de har
// gått ställningen ut byter de sida. Riktningen vänder var åttonde takt. Tre kulörer med svans tände nästan hela riggen och gick inte att
// läsa (ägaren i ladan 12-26); svansen är nu bara nedtoningen.
export const karusell: EffectDef = {
  key: "karusell", label: "Karusell", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Två färger mitt emot varandra går åt samma håll, ett steg per slag, och byter sida efter halva varvet.",
  render(c) {
    const n = Math.max(1, c.count), tva = Math.min(2, n), p = (Math.floor(c.beatIdx / 32) & 1) === 0 ? c.lamp : n - 1 - c.lamp;
    const steg = (((c.beatIdx - p) % n) + n) % n;   // lampor bakom det första huvudet
    const x = steg * tva / n, vagn = Math.floor(x), huvud = (x - vagn) * n / tva < 1;
    return hsv(partiKulor(c, vagn), 1, huvud ? morker(0.25 + 0.7 * soft(c.hasBeat ? c.beatFrac : 1 - c.kickEnv, 0.12, 0.5)) : 0);
  },
};
