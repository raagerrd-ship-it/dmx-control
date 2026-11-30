/**
 * INPUT (ladan, ritningen steg 5, 2026-11-30): linjeingången genom analysatorn. audio.ts ger ett hopp i taget och hopp.ts kör den
 * delade analysatorn och kopplingen. Blocket läser analysatorns senaste frame (som lotus getLatestFrame) och lämnar den
 * OFÖRÄNDRAD till motorn. Takten ligger i ramen (frame.bpm, bpmConfidence, beatPhaseMs, steg 4) - motorn har ingen egen klocka.
 * Ramen (index.ts) ger sin senaste frame; verktygen (bänken) ger sitt senaste hopp.
 */
import type { Frame } from "../analyser.js";
import type { InputBlock } from "./motor.js";

export interface DmxInfo {
  /** Analysatorns senaste frame (aldrig null när motorn kör: då lämnar input null). */
  frame: Frame | null;
}

export class DmxInput implements InputBlock<DmxInfo> {
  /** Samma objekt varje tick (inget skräp per tick). */
  readonly info: DmxInfo = { frame: null };
  /** senaste = analysatorns senaste frame, null innan något ljud har kommit. */
  constructor(private readonly senaste: () => Frame | null) {}
  /** null = inget ljud har någonsin kommit: motorn gör ingenting. */
  las(): DmxInfo | null {
    const f = this.senaste();
    if (f === null) return null;
    this.info.frame = f;
    return this.info;
  }
}
