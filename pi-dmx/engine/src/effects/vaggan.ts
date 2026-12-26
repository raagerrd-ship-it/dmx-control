import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";
import { morker, partiKulor } from "./rig.js";

// VAGGAN (lugn x intro, break och vers): riggen lutar som en båt. Ljuset rinner över till ena sidan och tillbaka på fyra takter, med en
// kulör per sida.
export const vaggan: EffectDef = {
  key: "vaggan", label: "Vaggan", tier: "lugn", modulate: { energy: true, pulse: false }, section: ["intro", "break", "low"], toggle: true,
  desc: "Lugnt: ljuset rinner över till ena sidan av riggen och tillbaka, som en båt som lutar.",
  render(c) {
    const n = Math.max(1, c.count), fas = c.hasBeat ? (c.beatIdx + c.beatFrac) / 16 : c.t / 8;
    const x = n > 1 ? 2 * c.pos / (n - 1) - 1 : 1, lut = Math.sin(2 * Math.PI * fas), niva = Math.exp(-1.6 * (x - lut) * (x - lut));   // en bred pöl som passerar mitten på vägen över
    return hsv(partiKulor(c, x < 0 ? 0 : 1), 1, morker(niva));
  },
};
