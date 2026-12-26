import type { EffectDef } from "./types.js";
import { vaxel } from "./rig.js";
import { hsv } from "./color.js";

// ANDRUM (break): breakdownen ar en paus - riggen dimmar till en djup ton, ror sig langsamt och behaller bara
// hjartslaget svagt sa takten aldrig tappas. Ju langre breaket, desto morkare (ner till ett golv), och nar energin
// borjar komma tillbaka (buildUp) oppnar den forsiktigt. Dirigenten valjer den vid 'break'-gransen (section-tagg).
export const andrum: EffectDef = {
  key: "andrum", label: "Andrum", tier: "lugn", modulate: { energy: true, pulse: false }, section: ["break"],
  desc: "Breakdown: dimmat, langsamt, bara hjartslaget kvar.",
  drives: ["hazer"],
  render(c) {
    const age = Math.min(1, c.sectionAgeMs / 12000);
    // NIVA MOT REFRANGEN: ju langre under senaste refrangen breaket ligger (levelVsHighDb), desto djupare golv.
    const dip = c.levelVsHighDb < 0 ? Math.max(-0.10, c.levelVsHighDb / 60) : 0;
    // Inget golv: motorns grundnivå (FX_FLOOR) lyfter det till nästan fullt och gör alla lampor lika. Driften går ner i nästan
    // mörker och bär breakets nivå. Kulören byts per fras.
    const deep = Math.max(0.2, 1 - 0.4 * age + dip * 3);   // morknar langsamt, oppnar mot uppbyggnad
    const hue = (c.mixedSector(Math.floor(c.hueIdx / 16)) / 6 + 0.55) % 1;          // kall komplementton
    const drift = 0.5 + 0.5 * Math.sin(c.t * 0.4 + c.idx * 1.6);
    // HJÄRTSLAGET VANDRAR: slaget landar på en grupp i taget (jämn/udda eller inre/yttre via c.grouping), så att även breaket har
    // rörelse mellan lamporna. Grupp 0 på 1 och 4, grupp 1 på 2 och 3.
    const mine = c.group === vaxel(c.beatIdx);
    const beat = mine ? (c.hasBeat ? Math.exp(-c.beatFrac / 0.12) * 0.3 : c.heartPulse * 0.25) : 0;
    c.want.hazer = 0.5;
    return hsv(hue, 0.9, Math.min(1, 0.01 + 0.45 * drift * drift * deep + beat));
  },
};
