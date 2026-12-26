import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// DYNING (fart x break): breaket där bara basen (eller en matta) ligger kvar. En smal dyning rullar långsamt över riggen på klockan
// (2,5 s per varv, ingen takt) och dess höjd är basens uthållighet (c.drum.bass, annars halva intensiteten). Utan bas ligger havet
// nästan stilla. Flod och wave rör sig i takt, dyning gör det inte.
export const dyning: EffectDef = {
  key: "dyning", label: "Dyning", tier: "fart", modulate: { energy: true, pulse: false }, section: ["break"],
  desc: "Break i fart: en smal dyning rullar långsamt över riggen, lika hög som basen.",
  render(c) {
    const n = Math.max(1, c.count);
    const w = 0.5 + 0.5 * Math.cos(2 * Math.PI * (c.t / 2.5 - c.ipos / n));
    // Fast kulör per lampa och fast höjd: basenergin gör redan dyningen hög med basen, och kulören bytte annars varje gång vågen
    // passerade mitten.
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    return hsv((((c.lamp & 1) ? base + 1 : base) % 6) / 6, 0.95, Math.min(1, 0.015 + 0.85 * w ** 3));
  },
};
