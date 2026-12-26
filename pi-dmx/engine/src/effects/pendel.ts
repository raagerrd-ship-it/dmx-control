import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// PENDEL: en enda mjuk ljustopp svänger fram och tillbaka över riggen — men
// TAKTLÅST, ett helt svep per 8 taktslag. Lugn i tempot, ändå musikalisk: den
// vänder exakt på frasgränsen i stället för att glida ur fas med låten.
// (mclk stegar på taktslag när takt finns, annars på tid → fryser aldrig.)
export const pendel: EffectDef = {
  key: "pendel", label: "Pendel", tier: "lugn", modulate: { energy: true, pulse: false }, section: ["low", "intro"],
  desc: "En mjuk ljustopp svänger taktlåst över riggen, ett svep per fras.",
  render(c) {
    const step = c.mclk(1, 0.5);                      // ett steg per taktslag
    // FRASPERIOD: med takt svänger pendeln KONTINUERLIGT över 4 takter ur sectionBars (takter sedan sektionens start). Den vänder
    // exakt på frasgränsen och börjar om när sektionen byter. Utan takt: 16 steg på klockan.
    const phase = c.hasBeat && c.sectionBars > 0 ? (c.sectionBars % 4) / 4 : (step % 16) / 16;   // fram och åter
    const tri = phase < 0.5 ? phase * 2 : 2 - phase * 2;   // 0..1..0
    const pos = tri * (c.count - 1);
    const d = Math.abs(c.ipos - pos);
    const glow = Math.exp(-d * 1.5);
    const hue = c.mixedSector(0) / 6;   // partiets kulör
    // toppen pulsar i takten
    return hsv(hue, 1, Math.min(1, 0.20 + glow * (0.55 + c.audio * 0.45) * c.heart(0.3) + c.punch * 0.2));
  },
};
