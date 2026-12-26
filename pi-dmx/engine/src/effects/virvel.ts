import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// VIRVEL (build, 2026-10-11): uppbyggnader har ofta en virvelrulle som tätnar. Varje virvelslag (drum.snare-flank) flyttar ljuset
// till nästa lampa runt riggen - rullen syns som en snurr som går fortare och fortare. Utan virvel: stegar på slaget. En kulör.
let pos = 0, armed = true, lastBeat = -1, stepBeat = -1;
export const virvel: EffectDef = {
  key: "virvel", label: "Virvel", tier: "fart", modulate: { energy: true, pulse: false }, section: ["build"], toggle: true,
  desc: "Uppbyggnad: varje virvelslag flyttar ljuset till nästa lampa - rullen snurrar runt riggen.",
  // platsen går vidare
  nolla() {
    armed = true;
    stepBeat = -1;
    lastBeat = -1;
  },
  render(c) {
    const n = Math.max(1, c.count);
    if (c.lamp === 0) {                                               // en gång per ruta, före alla lampor (idx växlar ordning)
      const s = c.drum.snare;
      // högst ett steg per slag (ägaren 10-12: 'inte kännas som en strobe')
      if (armed && s > 0.5 && c.beatIdx !== stepBeat) {
        pos = (pos + 1) % n;
        armed = false;
        stepBeat = c.beatIdx;
      } else if (s < 0.25) armed = true;
      // ingen virvel: steg på slaget
      if (c.beatIdx !== lastBeat && s < 0.1 && c.beatIdx !== stepBeat) {
        lastBeat = c.beatIdx;
        pos = (pos + 1) % n;
        stepBeat = c.beatIdx;
      } else if (c.beatIdx !== lastBeat) lastBeat = c.beatIdx;
    }
    const hue = c.mixedSector(Math.floor(c.hueIdx / 16)) / 6;
    if (c.idx === pos) return hsv(hue, 1, 0.6 + 0.35 * c.buildUp);   // starkare mot dropen
    return hsv(hue, 1, 0);
  },
};
