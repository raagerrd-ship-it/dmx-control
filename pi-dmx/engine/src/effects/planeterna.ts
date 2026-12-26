import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { morker, partiKulor } from "./rig.js";

// PLANETERNA (fart x vers och refräng): två ljus i var sin kulör går fram och tillbaka i olika fart, åtta och tolv slag per varv, så att
// de möts på nya ställen hela tiden. Där de möts lyser de starkast. Figuren upprepas först efter sex takter.
const lopare = (b: number, varv: number, n: number) => {
  const x = (((b % varv) + varv) % varv) / varv;
  return (x < 0.5 ? 2 * x : 2 - 2 * x) * (n - 1);
};
export const planeterna: EffectDef = {
  key: "planeterna", label: "Planeterna", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low", "high"], toggle: true,
  desc: "Två ljus i olika färg och fart går över riggen och möts på nya ställen, där de lyser starkast.",
  render(c) {
    const n = Math.max(1, c.count), b = c.beatIdx + c.beatFrac;
    const a = lopare(b, 8, n), z = n - 1 - lopare(b, 12, n), da = c.pos - a, dz = c.pos - z;
    const la = Math.exp(-da * da * 1.4), lz = Math.exp(-dz * dz * 1.4), mote = Math.max(0, 1 - Math.abs(a - z) / 1.2);
    const slag = 0.6 + 0.3 * soft(c.hasBeat ? c.beatFrac : 1 - c.kickEnv, 0.12, 0.4), v = Math.max(la, lz) * (slag + (1 - slag) * mote);
    return hsv(partiKulor(c, la >= lz ? 0 : 1), 1, morker(v));
  },
};
