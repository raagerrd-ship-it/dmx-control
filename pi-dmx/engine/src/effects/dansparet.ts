import type { EffectDef } from "./types.js";
import { hsv, SLACKT } from "./color.js";

// DANSPARET (labbet 4, ägaren i ladan 2026-11-07: 'denna är bättre' + 'ljuset skall hjälpa dom som dansar att dansa i takt'): två
// ljuspunkter i motfärger dansar ETT STEG PER SLAG - mot varandra, möts, förbi, tillbaka (STEPS över två takter, B speglad); varannan
// tvåtakt byter de plats. Slaget klingar, ett svagt spår ligger kvar där dansaren stod. Styrkan ur kicken/basens kropp.
// Kulören följer paletten och byts bara på taktens etta (aldrig på en tänd lampa mitt i ett slag - diodblinket).
const STEPS = [0, 1, 1, 0, 0, 1, 2, 3];
const h = (s: number) => (((s % 6) + 6) % 6) / 6;
export const dansparet: EffectDef = {
  key: "dansparet", label: "Dansparet", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Två ljuspunkter i motfärger dansar ett steg per slag och byter plats varannan takt.",
  render(c) {
    // ETT PAR PER STATIV (polering inför 12-04): dansen är ritad för fyra platser (STEPS 0..3). På 8+ lampor dansar ett par på varje
    // halva av riggen, det andra spegelvänt, så att varje steg är en lampa och hälften av lamporna lyser som på ladans fyra. Förr
    // spreds ett enda par över alla åtta (plats 0, 2, 5, 7): två lampor av åtta, refrängens mörkaste look (24 DMX mot 80-112).
    const N = Math.max(1, c.count),
      tva = N >= 8,
      n = tva ? N >> 1 : N,
      k = ((c.beatIdx % 8) + 8) % 8,
      prev = (k + 7) % 8,
      scale = (n - 1) / 3;
    const swap = Math.floor(c.beatIdx / 8) % 2 === 1;
    const a = Math.round(STEPS[k] * scale), b = n - 1 - a, ap = Math.round(STEPS[prev] * scale), bp = n - 1 - ap;
    const base = c.mixedSector(Math.floor(c.beatIdx / 32));
    const sA = swap ? base + 3 : base, sB = swap ? base : base + 3;
    const energy = 0.4 + 0.6 * Math.min(1, Math.max(c.drum.kick, c.bassBody));
    const pulse = Math.exp(-c.beatFrac * 2.5) * energy, l = c.lamp;
    if (tva && l >= 2 * n) return SLACKT;   // udda antal: sista lampan vilar
    const i = tva && l >= n ? 2 * n - 1 - l : l;   // andra halvan spegelvänd
    if (a === b && i === a) return hsv(h(k % 2 ? sB : sA), 1, pulse);   // de möts: den vars tur det är
    if (i === a) return hsv(h(sA), 1, pulse);
    if (i === b) return hsv(h(sB), 1, pulse);
    if (i === ap) return hsv(h(sA), 1, 0.22 * (1 - c.beatFrac));         // spåret efter steget
    if (i === bp) return hsv(h(sB), 1, 0.22 * (1 - c.beatFrac));
    return SLACKT;
  },
};
