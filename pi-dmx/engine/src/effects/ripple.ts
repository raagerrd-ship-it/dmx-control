import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";

// Full fart: KRUSNING från MITTEN. Varje slag slår ner i MITTEN och krusningen VANDRAR utåt: de inre lamporna tänds på slaget, de
// yttre en fjärdedels slag senare, och varje ring klingar av som en våg. En rörelse ut från mitten, inte en växling. Höjden skalas
// mot låtens egen refräng (levelVsHighDb): 9 dB under refrängen är den en liten krusning i mitten, vid refrängens nivå slår den ut
// till kanterna. Kontrastfärg på ytterringen. Under 3 lampor: jämn/udda = ring.
export const ripple: EffectDef = {
  key: "ripple", label: "Krusning", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Slaget slar ner i mitten och krusningen rullar utat, hogre ju narmare refrangens niva.",
  render(c) {
    const center = (c.count - 1) / 2;
    const d = Math.abs(c.pos - center);                      // avstånd från mitten
    const maxD = center || 1;
    const ring = c.count < 3 ? (c.lamp % 2) : d / maxD;       // 0 = mitten .. 1 = kanten
    const isOuter = ring > 0.99;
    const lv = c.levelVsHighDb;
    const amp = lv !== 0 || c.section === 'high' ? Math.max(0.35, Math.min(1, 1 + lv / 9)) : 0.8;   // refrangskala
    const delay = ring * 0.25;                               // fjardedels slag ut till kanten
    // slag sedan krusningen nadde DEN HAR ringen
    let age = c.beatFrac - delay;
    if (age < 0) age += 1;
    // Mjuk våg (soft), kammen i kulör (ljusare, inte vit: vitt tänder den släckta dioden), kulörparet per fras.
    const wave = soft(age, 0.1, 0.25) * (1 - ring * (1 - amp) * 0.8);   // yttre ringar svagare nar amp ar lag
    const pairBase = c.mixedSector(Math.floor(c.hueIdx / 16));
    const hue = ((isOuter ? pairBase + 3 : pairBase) % 6) / 6;   // motfärg mitt vs ytter
    const crest = amp > 0.9 && isOuter ? wave * 0.25 : 0;        // kammen i kanten vid refrangens niva
    const v = 0.08 + wave * (0.45 + 0.45 * amp) + crest + c.audio * 0.15 + c.punch * 0.3;
    return hsv(hue, 1, Math.min(1, v));
  },
};
