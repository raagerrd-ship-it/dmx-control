import type { EffectDef } from "./types.js";
import { hsv, soft } from "./color.js";


// SLÄGGA (full x refräng, ägaren: "fler effekter som uppfyller refräng/drop-kriterierna - tydlig basgång/takt"): varje slag slår
// ner i hela riggen. Släggans lampa slår FULLT, en ny lampa per slag, och de andra till halv styrka i palettens kulör, så att
// smällen flyttar ljuset. Taktens etta och frasens sista slag träffar hela riggen. Varannan lampa i motfärg. Allt glöder ut på
// basen mot nästa slag. Smällen hålls 0,22 slag: basenergin kommer ungefär 0,1 slag efter effektens klocka, och en kortare topp
// hinner knappt synas.
export const slagga: EffectDef = {
  key: "slagga", label: "Slägga", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Släggan slår fullt i en ny lampa per slag, ettan i hela riggen; de andra glöder svagare.",
  render(c) {
    const f = c.hasBeat ? c.beatFrac : 1 - c.kickEnv;
    const n = Math.max(1, c.count), b = c.beatIdx;
    const all = (b & 3) === 0 || (b & 15) === 15;                     // ettan + frasens sista slag: hela riggen
    const pos = ((b % n) + n) % n;                                    // släggans lampa (ordningen växlar motorn var 32:a slag)
    const hit = all || c.idx === pos;
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    const hue = ((c.group === 0 ? base : base + 3) % 6) / 6;
    // Inget vitt (ägaren i ladan: "R och G lyser men B bara blinkar till"): vitt i ~100 ms tänder den släckta dioden.
    if (hit) return hsv(hue, 1, 0.15 + 0.85 * soft(f, 0.12, 0.45));   // smällen i full kulör, klingar ut
    return hsv(hue, 1, 0.08 + 0.4 * soft(f, 0.15, 0.4));
  },
};
