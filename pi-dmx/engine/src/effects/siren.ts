import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// SIREN (full x uppbyggnad): ett roterande blåljus. Ljuset stiger med förloppet (c.buildUp). Rulle blinkar; siren går runt.
export const siren: EffectDef = {
  key: "siren", label: "Siren", tier: "full", modulate: { energy: true, pulse: false }, section: ["build"], toggle: true,
  desc: "Uppbyggnad i full fart: ett roterande blåljus - två strålar i motfärg går runt riggen, smalare och ljusare mot dropen.",
  render(c) {
    // Två strålar i samma kulör (byts per fras) mittemot varandra går runt riggen, ett varv per två slag (varje lampa träffas av en stråle per slag,
    // aldrig fler). Mot dropen smalnar strålarna och ljuset stiger.
    const p = c.buildUp, n = Math.max(1, c.count);
    const ph = (((c.beatIdx + c.beatFrac) / 2) % 1 + 1) % 1;            // ett varv per två slag
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    const width = 1.1 - 0.4 * p;                                         // strålens halvbredd i lampor
    let best = 0;
    const hue = base / 6;
    for (let k = 0; k < 2; k++) {
      let d = Math.abs(c.pos + 0.5 - ((ph + k / 2) % 1) * n);
      d = Math.min(d, n - d);
      const v = Math.max(0, 1 - d / width);
      if (v > best) best = v;
      // samma kulör i båda: nästa stråle når lampan medan den förra tonar ut, och då syns ett byte som ett blink
    }
    return hsv(hue, 1, Math.min(1, (0.45 + 0.4 * p) * best * best));
  },
};
