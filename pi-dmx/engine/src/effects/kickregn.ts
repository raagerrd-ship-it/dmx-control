import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

const h = (x: number, n: number) => (Math.imul(x, 2654435761) >>> 0) % n;
/**
 * PAR: i refrängen tänder kicken ETT PAR (lampan och den mittemot) i stället för en lampa, annars blir refrängen mörkare än versen.
 * Introt har en lampa.
 */

// KICKREGN (full x intro och refräng): en fullfartslåts intro som redan har kicken. Varje slag tänder EN lampa (hash på slaget, ny
// plats varje gång) fullt på kicken, och på efterslaget en annan lampa till hälften i motfärg. Övriga släckta.
export const kickregn: EffectDef = {
  key: "kickregn", label: "Kickregn", tier: "full", modulate: { energy: true, pulse: false }, section: ["intro", "high"],
  desc: "Intro i full fart: varje kick tänder en ny lampa, efterslaget en annan i motfärg.",
  render(c) {
    const n = Math.max(1, c.count), me = c.idx;
    const on = h(c.beatIdx, n);
    let off = (on + 1 + (h(c.beatIdx + 7, n) % Math.max(1, n - 1))) % n;
    const on2 = c.section === "high" && n >= 3 ? (on + (n >> 1)) % n : -1;
    if (off === on2) off = (off + 1) % n === on ? off : (off + 1) % n;
    // KORSET: i refrängen slår 1:an och 3:an ett KORS (fyra lampor, varannan plats) och 2:an och 4:an paret. Takten får betoningen
    // 4-2-4-2 i stället för lika slag.
    const q = n >> 2, kors = on2 >= 0 && n >= 8 && (c.beatIdx & 1) === 0;
    if (kors && (off === (on + q) % n || off === (on + 3 * q) % n)) off = (off + 1) % n;
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    if (me === on || me === on2 || (kors && (me === (on + q) % n || me === (on + 3 * q) % n))) return hsv(base / 6, 1, Math.min(1, 0.2 + 0.8 * Math.max(c.kickEnv, Math.exp(-c.beatFrac / 0.2))));
    if (me === off && c.beatFrac >= 0.5) return hsv(((base + 3) % 6) / 6, 1, 0.5 * Math.exp(-(c.beatFrac - 0.5) / 0.15));
    return hsv(0, 0, 0);
  },
};
