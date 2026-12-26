import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { partiKulor, slump } from "./rig.js";

// SMITTA (fart x vers och refräng): FÄRGEN rör sig, inte ljuset. Hela riggen är tänd; på ettan slår en ny kulör ner i en lampa och
// smittar grannarna åt båda håll tills hela raden har bytt före nästa etta. Fronten lyser starkast.
export const smitta: EffectDef = {
  key: "smitta", label: "Smitta", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low", "high"], toggle: true,
  desc: "Hela riggen är tänd. På ettan slår en ny färg ner i en lampa och sprider sig åt båda håll tills alla har bytt.",
  render(c) {
    const n = Math.max(1, c.count), bar = Math.floor(c.beatIdx / 4), tb = c.beatIdx - 4 * bar + c.beatFrac;
    const start = slump(bar, n), d = Math.abs(c.pos - start), langst = Math.max(1, start, n - 1 - start);
    const sedan = tb - 3 * d / langst;   // slag sedan fronten nådde lampan. Den bortersta nås på fyran
    const front = sedan >= 0 ? soft(sedan, 0.12, 0.6) : 0;
    return hsv(partiKulor(c, sedan >= 0 ? bar : bar - 1), 1, 0.22 + 0.08 * c.beatPulse + 0.7 * front);
  },
};
