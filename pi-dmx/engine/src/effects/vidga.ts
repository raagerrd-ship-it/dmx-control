import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// VIDGA (ägaren i ladan: "effekter som beroende pa energi kanske bara kor pa de yttre och sen om energin gar upp pa alla, men kor
// t.ex. i takt / heart-beat"). Energin öppnar riggen utifrån och in: låg energi = bara ytterlamporna glöder, mer energi =
// mittlamporna tänds en i taget, hög energi = alla slår i takt med effektens egen hjärtpuls. Pulsen djupnar med energin.
// Energin är frame.intensity (sektionens energi mot låtens eget snitt). gravLevel duger inte: den ligger nästan alltid på 1 i
// ladan, och då står riggen helt öppen. Taggad low och high, annars skär dirigentens sektionspool bort den.

export const vidga: EffectDef = {
  key: "vidga", label: "Vidga", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low", "high"],
  desc: "Ytterlamporna vid lag energi, oppnar inat med energin, alla i takt vid hog.",
  render(c) {
    const e = Math.max(0, Math.min(1, (c.frame.intensity - 0.3) / 0.6));
    const half = Math.max(1, (c.count - 1) / 2);
    const edge = Math.abs(c.pos - (c.count - 1) / 2) / half;          // 1 = ytterlampa, 0 = mitten
    const thr = 0.20 + 0.45 * (1 - edge);                              // ytter 0,20 - mitten 0,65 (4 lampor: inre 0,50)
    const x = Math.max(0, Math.min(1, (e - thr) / 0.15));
    const open = edge >= 0.99 ? 0.35 + 0.65 * x : x * x * (3 - 2 * x);  // ytterlamporna glor alltid lite
    const beat = c.heart(0.25 + 0.55 * e);                             // andning vid lag energi, tydligt slag vid hog
    // Innerlamporna får grannkulören i paletten, en ren kulör: en blandkulör lägger andra dioden vid tändpunkten, och den blinkar
    // med pulsen.
    const sec = Math.floor(c.hueIdx / 32);
    const hue = c.mixedSector(edge >= 0.99 ? sec : sec + 1) / 6;
    return hsv(hue, 0.95, Math.min(1, open * (0.55 + 0.45 * e) * beat));
  },
};
