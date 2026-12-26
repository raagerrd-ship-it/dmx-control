import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";
import { ettaTrea, halva } from "./rig.js";

// VAGBRYTARE (high): en vag per TAKT (4 slag) rullar fran ena kanten till den andra, och pa ettan (barShift
// fran analysatorn) bryter den med en vit kam over hela riggen. Takten syns som en FORM, inte bara som puls. Riktningen
// vaxlar varannan takt. Utan taktfas: ettan = slag 0 i fyrgruppen.
export const vagbrytare: EffectDef = {
  key: "vagbrytare", label: "Vagbrytare", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"],
  desc: "En vag per takt over riggen, kam pa ettan ena halvan och pa trean andra.",
  render(c) {
    const inBar = ((c.beatIdx % 4) + 4) % 4;                 // slagets plats i takten (ankaret flyttas till ettan av motorn)
    const barNo = Math.floor(c.beatIdx / 4);
    const prog = (inBar + c.beatFrac) / 4;                   // 0..1 genom takten
    const dir = barNo % 2 === 0 ? 1 : -1;
    const head = (dir > 0 ? prog : 1 - prog) * (c.count - 1);
    const d = Math.abs(c.ipos - head);
    // MJUK PULS (ägaren i ladan: refrängeffekterna 'väldigt AV/PÅ'): vågen sväller mjukt på varje slag och kammen på
    // ettan stiger och klingar (soft) i kulör i stället för att slå på direkt med vitt (diodblinket).
    const f = c.hasBeat ? c.beatFrac : 1 - c.kickEnv;
    // 1an-3an-stilen: kammen på ettan ena halvan, trean andra
    const crest = ettaTrea(c.beatIdx, halva(c.lamp, c.count)) ? 0.6 * soft(f, 0.12, 0.45) : 0;
    // Kulören per fras, mörkt framför och bakom vågen. Energin används inte som nivå, den ligger redan i motorn.
    const hue = c.mixedSector(Math.floor(c.hueIdx / 16)) / 6;
    const body = Math.max(0, Math.exp(-d * d * 0.9) - 0.1) / 0.9;
    const v = Math.min(1, body * (0.55 + 0.45 * soft(f, 0.12, 0.4)) + crest + c.sectionEntry * 0.5);
    return hsv(hue, 1, v);
  },
};
