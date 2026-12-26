import type { EffectDef } from "./types.js";
import { hsv, makeRise } from "./color.js";

// Lugn: LUFTGLÖD. Riggen är nästan mörk med en svag, långsamt driftande blågrön glöd. Varje cymbal, shaker och s-ljud i sången
// (luftbandet 10-16 kHz) tänder en gnista, med egen fas per lampa. Gör sig i akustiskt, jazz och ambient, där de andra effekterna
// är för hårda. Kulören glider mot cyan när luften ligger kvar (stråkar) och tillbaka mot grönt på korta anslag.
// Gnistorna stiger mjukt ur trebleEnv/airEnv: rakt på anslaget slog de på en enda ruta.
const rise = makeRise(0.08);
export const airglow: EffectDef = {
  key: "airglow", label: "Luft-glöd", tier: "lugn", modulate: { energy: true, pulse: false }, section: ["intro", "break"],
  desc: "Nästan mörkt; varje cymbal/shaker/väsljud tänder en gnista i kanten.",
  flat: true,   // statiskt svep → kortare dwell
  nolla: rise.nolla,
  render(c) {
    // Glöden ligger på 0,01-0,03 och gnistorna kommer ur de mjukade enveloperna. Motorns grundnivå (FX_FLOOR) lyfter allt högre
    // till nästan fullt ljus, och råa anslag (en hopp långa) fladdrar.
    const base = 0.01 + 0.02 * (0.5 + 0.5 * Math.sin(c.t * 0.3 + c.idx * 1.7));   // svag vilo-glöd
    // GNISTOR I TVA GRUPPER: hi-hat/shaker (onset.treble) tander grupp 0, luften/vasljuden (onset.air) grupp 1
    // (jamn/udda eller inre/yttre via c.grouping). Forut fick alla fyra lampor SAMMA gnista (onset ar rigg-globalt) -> ingen
    // rorelse mellan lamporna alls, bara ett unisont flimmer.
    const own = c.group === 0 ? c.trebleEnv : c.airEnv;
    const other = c.group === 0 ? c.airEnv : c.trebleEnv;
    const spark = rise(c.idx, c.now, c.shaped(0, Math.max(own, other * 0.35)) * 0.95);   // egen rost fullt, den andra svagt
    const hue = 0.40 + c.frame.spec.air * 0.10;                    // grön → cyan när air sustained
    return hsv(hue, 1, Math.min(1, base * c.heart(0.3) + spark));   // glöden pulsar med hjartat, gnistorna ororda
  },
};
