import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// DUELL: fråga och svar mellan kick och virvel med färgminne. Kicken "ropar" i palettens grundfärg på de inre lamporna, virveln
// "svarar" i kontrastfärgen på de yttre, och varje anslag lämnar ett avklingande eko så att duellen blir en dialog. Hi-haten
// glittrar svagt i mitten.
// ANSATS PÅ SLAGET: trumdetektorns enveloper ligger på ljudet. Stigningen är begränsad till RISE_S och fallet till ekots TAU_S, så
// att anslaget varken slår på en ruta eller släcks direkt.
const RISE_S = 0.05, TAU_S = 0.4;   // 0,03 -> 0,05: lika ljuslag (90 % 40 ms), hopp pop/mega 0,030/0,026 -> 0,028/0,024
const val: number[] = [], at: number[] = [];
function env(i: number, now: number, x: number): number {
  const prev = val[i] ?? 0, dt = Math.max(0, Math.min(0.2, (now - (at[i] ?? now)) / 1000));
  const y = x >= prev ? prev + (x - prev) * Math.min(1, dt / RISE_S) : Math.max(x, prev * Math.exp(-dt / TAU_S));
  val[i] = y;
  at[i] = now;
  return y;
}

export const duel: EffectDef = {
  key: "duel", label: "Duell", tier: "full", modulate: { energy: true, pulse: false }, section: ["high"], toggle: true,
  desc: "Kick ropar i palettfargen, virveln svarar i kontrastfargen - med eko.",
  nolla() { val.length = 0; at.length = 0; },
  render(c) {
    const d = c.drum;
    const isOuter = c.group === 1;   // inre/yttre eller jamn/udda (c.grouping)
    const base = c.mixedSector(Math.floor(c.hueIdx / 8));
    const hueCall = base / 6, hueResp = ((base + 3) % 6) / 6;
    const call = env(c.idx * 2, c.now, Math.pow(d.kick, 0.8)), resp = env(c.idx * 2 + 1, c.now, Math.pow(d.snare, 0.7));
    // BASGÅNG: de inre bär kicken OCH basens kropp (bassBody), de yttre bara virveln. Inget golv och inget gemensamt lyft, för då
    // lyser alla lampor lika.
    const bb = c.bassBody;
    if (isOuter) return hsv(hueResp, 1, Math.min(1, 0.06 + resp * 0.85 + call * 0.1));
    return hsv(hueCall, 1, Math.min(1, 0.06 + 0.9 * Math.max(call, bb * bb) + resp * 0.05 + d.hat * 0.1));
  },
};
