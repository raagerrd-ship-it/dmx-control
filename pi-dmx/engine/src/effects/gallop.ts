import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";

// Full fart: GALLOPP — två grupper (varannan lampa) slår OMLOTT: grupp A exakt
// på taktslaget, grupp B på off-beatet (&) → dubbel upplevd rytm, ett "dun-ka
// dun-ka" tvärs riggen. Kontrastfärger per grupp, mörk mellan slagen. Färgparet
// byts var 4:e takt. (Rave = grupp släcks helt, flip = båda tända & byter färg;
// gallop = grupperna delar RYTMEN i off-beat.)
export const gallop: EffectDef = {
  key: "gallop", label: "Gallopp", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Grupperna slår omlott – beat & off-beat, dubbel rytm.",
  render(c) {
    const even = c.group === 0;   // jamn/udda eller inre/yttre (c.grouping)
    // RIKTIG GALOPP (2026-09-27): grupp B slar TVA ganger - pa "&" (0,5) och pa sista sextondelen (0,75), den andra svagare -
    // "da-da-DUM" mot grupp A:s slag. Forut var B en enkel off-beat = identiskt monster med varannan (rV ~0,9 pa fyra lampor).
    // MJUK PULS (11-02, ägaren i ladan 11-01: refrängeffekterna 'väldigt AV/PÅ'): båda grupperna stiger mjukt och klingar (soft)
    // i stället för att slå på direkt och falla kvadratiskt; figuren (A på slaget, B på & och sista sextondelen) är densamma.
    const f = c.hasBeat ? c.beatFrac : 1 - c.kickEnv;
    const p1 = (f + 0.5) % 1, p2 = (f + 0.25) % 1;           // faser sedan 0,5 resp. 0,75
    const offPulse = Math.max(soft(p1, 0.12, 0.18) * 0.75, soft(p2, 0.1, 0.15));
    const lead = even !== (((c.beatIdx >> 1) & 1) === 1);       // 1an-3an-stilen (11-20): A slår 1-2, B slår 3-4 (var: A alla slag)
    const groupPulse = lead ? soft(f, 0.12, 0.3) : offPulse;  // slagets grupp on-beat, den andra galopp-figuren
    const pairBase = c.mixedSector(Math.floor(c.hueIdx / 4));
    const hue = ((even ? pairBase : pairBase + 3) % 6) / 6;   // motfärger
    // BASGANG (a8 11-07): figuren (vem som slår när) är rutnätets, styrkan basens kropp - kickEnv/punch-mattan (alla lampor lika) bort
    const bb = c.bassBody;
    // STANDARD 2026-11-08 (ladan 11-07: godkänt; backup-tagg backup/fore-tio-standard-20261108)
    const v = 0.06 + 0.94 * Math.min(1, groupPulse * (0.3 + 0.7 * bb) + (lead ? 0.25 * bb * bb : 0));
    return hsv(hue, 1 - c.punch * 0.3, v);   // riktig dunk slår igenom rytmen
  },
};
