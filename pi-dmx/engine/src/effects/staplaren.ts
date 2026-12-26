import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { morker, partiKulor } from "./rig.js";

// STAPLAREN (full x refräng): på varje slag skjuts en bit från ena kanten och landar på stapeln i den andra. Efter åtta slag är riggen
// full, slår till i nästa kulör och töms, och nästa stapel byggs från andra hållet.
export const staplaren: EffectDef = {
  key: "staplaren", label: "Staplaren", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "En bit per slag skjuts över riggen och landar på stapeln. När den är full slår allt till, och nästa byggs från andra hållet.",
  render(c) {
    const n = Math.max(1, c.count), varv = Math.floor(c.beatIdx / 8), k = c.beatIdx - 8 * varv, f = c.beatFrac;
    const p = varv & 1 ? n - 1 - c.lamp : c.lamp, plats = n - 1 - p;   // plats 0 = stapelns botten
    const klara = Math.floor(k * n / 8), nasta = Math.floor((k + 1) * n / 8);   // landade nu, och vid nästa slag
    let v = k === 0 ? soft(f, 0.1, 0.3) : 0;   // full stapel: hela riggen
    if (plats < klara) v = Math.max(v, 0.15 + (plats >= Math.floor((k - 1) * n / 8) ? 0.8 * soft(f, 0.08, 0.35) : 0));
    else if (nasta > klara) {   // biten i luften
      const d = p - f * f * (n - 1 - klara);
      v = Math.max(v, 0.6 * Math.exp(-d * d * 1.2) * Math.min(1, f / 0.15));
    }
    return hsv(partiKulor(c, varv), 1, morker(v));
  },
};
