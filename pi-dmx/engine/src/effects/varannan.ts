import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";
// Fart: VARANNAN lampa tar VARANNAN takt — jämna lampor slår på taktslaget, udda på
// off-beatet (halva takten mellan). Ger en spatial DUBBELTAKT / ping-pong i stället
// för att hela riggen blinkar dubbelt. De två grupperna har skilda palettfärger.
export const varannan: EffectDef = {
  key: "varannan", label: "Varannan", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low", "high"], toggle: true,
  desc: "Varannan lampa tar varannan takt — spatial dubbeltakt.",
  render(c) {
    // 0 = grupp A (på slaget), 1 = grupp B (off-beat); jamn/udda eller inre/yttre (c.grouping)
    const off = c.group;
    const onBeat = (off === 0) !== (((c.beatIdx >> 1) & 1) === 1);   // 1an-3an-stilen: A på 1-2, B på 3-4
    const phase = onBeat ? c.beatFrac : (c.beatFrac + 0.5) % 1;
    // skarp topp vid slaget, snabb decay; utan las: kickarna
    const pulse = c.hasBeat ? Math.pow(Math.max(0, 1 - phase * 1.8), 2.2) : c.heartPulse;
    // KULÖR PER TAKT: ett nytt kulörpar varannat slag syns som fladder på sekundärfärgen.
    const hue = c.mixedSector(Math.floor(c.hueIdx / 4) * 2 + off) / 6;
    // BASGÅNG: styrkan ur basens kropp.
    const v = c.shaped(0.08, pulse * (0.3 + 0.7 * c.bassBody));
    return hsv(hue, 1, Math.min(1, v));
  },
};
