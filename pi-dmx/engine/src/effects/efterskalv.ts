import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// EFTERSKALV (full x break): breaket efter en drop i en fullfartslåt. Tempot finns kvar men energin har lagt sig: ena gruppen
// (c.group) slår på halvtakt (vartannat slag) med djup puls, andra gruppen glöder lågt i motfärg. Riggen håller pulsen vid liv
// tills nästa lyft. Grupperna byter roll varje fras.
export const efterskalv: EffectDef = {
  key: "efterskalv", label: "Efterskalv", tier: "full", modulate: { energy: true, pulse: false }, section: ["break"],
  desc: "Break i full fart: en lampgrupp slår på halvtakt, den andra glöder lågt i motfärg.",
  render(c) {
    const lead = c.group === (Math.floor(c.beatIdx / 16) & 1);
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    // Motorns grundnivå (FX_FLOOR 0,6) lyfter allt över ungefär 0,1 till minst 64 %, så "låg glöd" måste ligga på 0,01-0,03. Glöden
    // är 0,02 och pulsen klingar av till 0,02.
    if (!lead) return hsv(((base + 3) % 6) / 6, 1, 0.02);
    const ph = ((((c.beatIdx % 2) + 2) % 2) + c.beatFrac) / 2;        // halvtakt: ett slag per två
    return hsv(base / 6, 1, Math.min(1, 0.02 + 0.9 * Math.exp(-ph / 0.18)));
  },
};
