import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { morker, partiKulor } from "./rig.js";

// STUDSBOLL (fart x vers och refräng): en boll släpps i ena kanten och studsar över riggen med allt kortare studsar - på ettan, trean,
// fyran och och:et efter. Högt upp är den svag och bred, i nedslaget skarp. Nästa takt kommer den från andra kanten.
const NER = [0, 2, 3, 3.5, 4], PLATS = [0, 0.5, 0.8, 0.95, 1];   // nedslagen i slag, och var på raden
export const studsboll: EffectDef = {
  key: "studsboll", label: "Studsboll", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low", "high"], toggle: true,
  desc: "En boll studsar över riggen med allt kortare studsar, och kommer tillbaka från andra hållet i nästa takt.",
  render(c) {
    const n = Math.max(1, c.count), bar = Math.floor(c.beatIdx / 4), tb = Math.min(3.999, c.beatIdx - 4 * bar + c.beatFrac);
    const k = tb < 2 ? 0 : tb < 3 ? 1 : tb < 3.5 ? 2 : 3, u = (tb - NER[k]) / (NER[k + 1] - NER[k]);
    const x = (PLATS[k] + (PLATS[k + 1] - PLATS[k]) * u) * (n - 1), hojd = 4 * u * (1 - u) * (NER[k + 1] - NER[k]) / 2;
    const d = (bar & 1 ? n - 1 - c.pos : c.pos) - x, bredd = 0.45 + 0.7 * hojd;
    const ljus = Math.exp(-d * d / (2 * bredd * bredd)) * (0.4 - 0.15 * hojd + 0.6 * soft(tb - NER[k], 0.08, 0.3));
    return hsv(partiKulor(c, bar), 1, morker(ljus));
  },
};
