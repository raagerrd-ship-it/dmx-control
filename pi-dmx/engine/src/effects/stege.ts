import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// STEGE: riggen blir en frekvensstege och musiken klättrar i den. Lampa 0 är
// basen, sista lampan är luften — men till skillnad från EQ tänds varje pinne
// av sitt bands ANSLAG (onset), inte av dess nivå. Resultatet är löpande
// uppgångar när en fill eller ett break rullar uppåt genom registret.
export const stege: EffectDef = {
  key: "stege", label: "Stege", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low"],
  desc: "Riggen är en frekvensstege — anslag i varje band tänder sin pinne, fills rullar uppåt.",
  render(c) {
    const o = c.frame.onset, s = c.frame.spec;
    const n = Math.max(1, c.count);
    const p = c.idx / n;                                  // 0 = botten, 1 = topp
    // Fyra pinnar täcker sub→luft; fler lampor interpolerar mellan dem.
    const hit = p < 0.25 ? Math.max(o.sub, o.kick)
              : p < 0.50 ? o.lowMid
              : p < 0.75 ? o.highMid
              :            Math.max(o.treble, o.air);
    const bed = p < 0.5 ? Math.max(s.sub, s.bass) * 0.25 : s.treble * 0.2;
    // BASNOTER (2026-09-23): vid tydlig basgang klattrar en pinne per BASNOT uppat i stegen (bassNoteIdx % n) och klingar av
    // med noten - basgangen syns som en uppgang, ovanpa bandens egna anslag.
    const climb = c.bassline >= 0.6 && (c.bassNoteIdx % n) === c.idx ? Math.exp(-c.bassNoteAge / 0.2) * 0.7 : 0;
    const hue = 0.02 + p * 0.55;                          // rött i botten → blått i topp
    // badden pulsar, anslagen ororda (09-27)
    return hsv(hue, 1 - climb * 0.3, Math.min(1, (0.05 + bed) * c.heart(0.35) + hit * 0.95 + climb + c.punch * 0.2));
  },
};
