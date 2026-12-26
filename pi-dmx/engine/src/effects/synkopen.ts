import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { morker, partiKulor } from "./rig.js";

// SYNKOPEN (full x refräng): tre-tre-två i stället för rakt på slagen. Tre lampgrupper i var sin kulör slår på ettan, och:et efter tvåan
// och fyran. Grupperna byter plats varje takt.
export const synkopen: EffectDef = {
  key: "synkopen", label: "Synkopen", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Tre lampgrupper i var sin färg slår i otakt mot kicken: ettan, efter tvåan och fyran.",
  render(c) {
    const bar = Math.floor(c.beatIdx / 4), tb = c.beatIdx - 4 * bar + c.beatFrac;
    const g = (((c.lamp + bar) % 3) + 3) % 3, sedan = tb - 1.5 * g;
    const v = c.count < 3 ? soft(tb < 1.5 ? tb : tb < 3 ? tb - 1.5 : tb - 3, 0.1, 0.45) : sedan >= 0 ? soft(sedan, 0.1, 0.45) : 0;
    return hsv(partiKulor(c, g), 1, morker(v));
  },
};
