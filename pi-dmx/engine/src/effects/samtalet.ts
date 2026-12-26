import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { halva, morker, partiKulor } from "./rig.js";

// SAMTALET (full x refräng och vers): ena halvan säger kort-kort-lång (ett, och, två) och den andra svarar likadant på trean i sin egen
// kulör. Varannan takt går orden åt andra hållet.
export const samtalet: EffectDef = {
  key: "samtalet", label: "Samtalet", tier: "full", modulate: { energy: true, pulse: false }, section: ["high", "low"], toggle: true,
  desc: "Ena halvan säger kort-kort-lång på ettan, den andra svarar på trean i en annan färg.",
  render(c) {
    const n = Math.max(1, c.count), bar = Math.floor(c.beatIdx / 4), tb = c.beatIdx - 4 * bar + c.beatFrac;
    const h = halva(c.lamp, n), vanster = Math.floor(n / 2), antal = h < 0 ? 1 : h === 0 ? vanster : n - vanster;
    const fran = h < 0 ? 0 : h === 0 ? c.lamp : n - 1 - c.lamp, plats = bar & 1 ? antal - 1 - fran : fran;
    const ord = Math.min(2, Math.floor(plats * 3 / antal));   // lampans ord: 0, 1 eller 2
    const t = h < 0 ? tb % 2 : (tb - 2 * h + 4) % 4, sedan = t - 0.5 * ord;
    const v = sedan >= 0 ? soft(sedan, 0.08, ord === 2 ? 0.6 : 0.25) : 0;
    return hsv(partiKulor(c, h < 0 ? 0 : h), 1, morker(v));
  },
};
