import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";
// Fart: EN ljusstark stråle sveper fram och tillbaka över riggen (till skillnad
// från wave som är en regnbåge och chase som är gles) — en enda palettfärg som
// glider. Nivådriven, inga krav.
export const sopa: EffectDef = {
  key: "sopa", label: "Svep", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low"],
  desc: "En ljusstråle sveper fram och tillbaka i en färg.",
  render(c) {
    c.want.toggle = true;   // ingen grundnivå: utan den lyser hela riggen nästan jämnt och strålen syns inte
    const head = (Math.sin(c.wavePhase * 0.5) * 0.5 + 0.5) * (c.count - 1);
    const d = c.pos - head;   // lampans riktiga plats: i ordningen som växlar (ipos) hoppade strålen mellan sidorna
    const beam = Math.exp(-d * d * 0.7);
    const hue = c.mixedSector(0) / 6;   // partiets kulör
    const v = c.shaped(0.16, beam * (0.5 + c.audio * 0.6) + c.kickEnv * 0.3) + c.punch * 0.2;
    return hsv(hue, 1, Math.min(1, v) * c.heart(0.3));   // stralen pulsar i takten
  },
};
