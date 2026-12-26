import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

const h = (x: number, n: number) => (Math.imul(x + 11, 2654435761) >>> 0) % n;

// DROPPAR (lugn x refräng): en lugn refräng med basgång. Varje basnot (c.bassNoteIdx, vid tydlig basgång) faller som en droppe i en
// ny lampa (hash) och klingar av långsamt; förra droppen syns ännu svagare i grannkulören. Utan tydlig basgång faller en droppe per
// två slag. Övriga lampor ligger nästan mörka.
export const droppar: EffectDef = {
  key: "droppar", label: "Droppar", tier: "fart", modulate: { energy: true, pulse: false }, section: ["high"],
  desc: "Lugn refräng: varje basnot faller som en droppe i en ny lampa och klingar av långsamt.",
  render(c) {
    const n = Math.max(1, c.count);
    const clear = c.bassline >= 0.6;
    const beatS = c.frame.bpm ? 60 / c.frame.bpm : 0.5;
    const idx = clear ? c.bassNoteIdx : Math.floor(c.beatIdx / 2);     // utan basgång: halvtakt (en droppe per två slag)
    const age = clear ? c.bassNoteAge : ((((c.beatIdx % 2) + 2) % 2) + c.beatFrac) * beatS;   // sekunder sedan droppen
    const cur = h(idx, n);
    let prev = h(idx - 1, n);
    if (prev === cur) prev = (cur + 1) % n;
    // FAST kulör per lampa (grannkulörer): bara ljuset faller och klingar av, annars byter lampan kulör på varje basnot. Vilan är
    // 0,015 eftersom motorns grundnivå lyfter mer än så till en tredjedel.
    const base = c.mixedSector(Math.floor(c.hueIdx / 16));
    const hue = (((c.lamp & 1) ? base + 1 : base) % 6) / 6;
    // Droppen stiger på ungefär 80 ms, inte på en ruta.
    const x = Math.max(0, Math.min(1, age / 0.08)), up = x * x * (3 - 2 * x);
    if (c.lamp === cur) return hsv(hue, 0.95, Math.min(1, 0.08 + 0.85 * up * Math.exp(-age / 1.4)));
    if (c.lamp === prev) return hsv(hue, 0.95, 0.06 + 0.45 * Math.exp(-(age + 0.4) / 1.4));
    return hsv(hue, 1, 0.015);
  },
};
