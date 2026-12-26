import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

const sel0 = (b: number, n: number) => (Math.imul(b + 5, 2654435761) >>> 0) % n;

// GLIMT (fart x break): breaket i en fartfylld låt - basen är borta men hi-hats och cymbaler fortsätter. Riggen glöder svagt och
// varje diskantanslag (c.trebleEnv) tänder en glimt i EN lampa som byter för varje åttondel (hash), så det gnistrar runt riggen
// utan att lysa upp allt.
export const glimt: EffectDef = {
  key: "glimt", label: "Glimt", tier: "fart", modulate: { energy: true, pulse: false }, section: ["break"],
  desc: "Break i fart: nästan mörkt, en mjuk glimt per slag i en ny lampa - starkare när diskanten hörs.",
  render(c) {
    const n = Math.max(1, c.count), me = c.idx, slot = c.lamp;
    // En glimt per SLAG i en ny lampa (aldrig samma två slag i rad), mjuk avklingning, fast kulör per lampa. Diskanten avgör bara
    // hur stark glimten blir: som nivå ger den fladder.
    let sel = sel0(c.beatIdx, n);
    if (n > 1 && sel === sel0(c.beatIdx - 1, n)) sel = (sel + 1) % n;
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    const hue = (((slot & 1) ? base + 3 : base) % 6) / 6;
    const gl = me === sel ? Math.exp(-c.beatFrac / 0.3) * (0.5 + 0.5 * Math.min(1, c.trebleEnv * 1.5)) : 0;
    return hsv(hue, 0.9, Math.min(1, 0.015 + 0.85 * gl));
  },
};
