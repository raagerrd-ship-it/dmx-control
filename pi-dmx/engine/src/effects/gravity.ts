import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// Full fart: GRAVITATIONS-VU — ljudet KNUFFAR upp en nivå som sen FALLER med
// gravitation; lamporna fylls vänster→höger upp till nivån → fysisk tyngd, inte
// en rå följare. En PEAK-PRICK i kontrastfärg håller senaste toppen och sjunker
// långsamt (minnet av den hårdaste smällen). Motorn räknar fysiken; effekten
// ritar bara stapeln + pricken. (WLED "Gravcenter"-mekaniken, anpassad för 4 PAR.)
export const gravity: EffectDef = {
  key: "gravity", label: "Gravitation", tier: "full", modulate: { energy: true, pulse: false }, section: ["high", "low"],
  desc: "Ljudet lyfter en nivå som faller med tyngd; en peak-prick hänger kvar.",
  render(c) {
    const n = Math.max(1, c.count);
    // REFRANGSKALA (2026-09-23): stapelns tak ar latens egen refrang (levelVsHighDb). 9 dB under refrangen nar stapeln bara
    // en tredjedel upp; vid refrangens niva fyller den riggen; over den slar pricken i taket och blinder onskas.
    const lv = c.levelVsHighDb;
    const scale = lv !== 0 || c.section === 'high' ? Math.max(0.33, Math.min(1.15, 1 + lv / 9)) : 1;
    const level = Math.min(1, c.gravLevel * scale), peak = Math.min(1, c.gravPeak * scale);
    if (lv > 1.5 && c.gravPeak > 0.8) c.want.blinder = Math.min(1, lv / 4);
    const fill = Math.max(0, Math.min(1, (level - c.ipos / n) * n));   // hur mkt av lampan under nivån
    const peakLamp = Math.min(n - 1, Math.floor(peak * n));
    if (c.idx === peakLamp && peak > 0.03) {
      const peakHue = ((c.mixedSector(Math.floor(c.hueIdx / 8)) + 3) % 6) / 6;   // peak i kontrastfärg
      // Pricken var hsv(_,1,1) = en lampa KONSTANT fullt tand medan stapeln pulsade (agaren 09-27). Nu pulsar den med
      // hjartat (djupare an stapeln sa den fortfarande sticker ut som topp) - minnet av smallen slar i takten.
      return hsv(peakHue, 1, c.heart(0.5));
    }
    const base = c.mixedSector(Math.floor(c.hueIdx / 8)) / 6;               // lugn färgvandring
    return hsv(base, 1, (0.05 + 0.95 * fill) * c.heart(0.3));   // nivan pulsar i takten, peak-pricken orord (09-27)
  },
};
