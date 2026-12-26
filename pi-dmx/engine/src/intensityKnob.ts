/**
 * KY-040 rotary encoder → stämnings-intensitet 0..1 (Chill → Galet).
 *
 * Läses genom gpiomon.ts. Två linjer bevakas samtidigt (CLK + DT) med
 * `--format="%e %o"` så vi vet edge-typ OCH offset per event. Kvadratur-
 * avkodning: på fallande CLK avgör DT:s senaste-kända logic-nivå riktningen.
 *
 *   DT hög på CLK↓ → medurs (+step)     KY-040 är pull-up (aktiv låg)
 *   DT låg på CLK↓ → moturs  (–step)
 *
 * Debounce: `debounceMs` mellan CLK-flanker (mekanisk kontakt studsar
 * ~1–2 ms — 3 ms räcker). Step: 0.05 per detent = 20 steg mellan 0 och 1
 * (matchar hyresgäst-uppfattningen "vred 1..10" med enkla halv-steg).
 *
 * Push-knappen (SW) är en vanlig `Button` (se knappar.ts).
 */

import { Gpiomon } from "./gpiomon.js";

export interface IntensityKnobOptions {
  chip: string;           // "gpiochip0"
  clk: number;            // BCM GPIO för CLK
  dt: number;             // BCM GPIO för DT
  debounceMs?: number;    // default 3
  stepPerDetent?: number; // default 0.05 (20 detents över 0..1)
  initial?: number;       // startvärde 0..1 (default 0.5 = Fest)
}

/** Emits "change" med det nya värdet (clamped 0..1). */
export class IntensityKnob extends Gpiomon {
  private value: number;
  private lastClkEdge = 0;
  private dtState = 1; // KY-040 pull-up: vilar högt

  constructor(private readonly opts: IntensityKnobOptions) {
    super(["--bias=pull-up", "--format=%e %o", opts.chip, String(opts.clk), String(opts.dt)]);
    this.value = Math.max(0, Math.min(1, opts.initial ?? 0.5));
  }

  get() { return this.value; }

  /** Extern setter (t.ex. UI skickar setIntensity). Broadcastar INTE change. */
  set(v: number) { this.value = Math.max(0, Math.min(1, v)); }

  /** `%e` = 1 (rising) / 2 (falling), `%o` = GPIO-nummer. */
  protected rad(rad: string): void {
    const { clk, dt, debounceMs = 3, stepPerDetent = 0.05 } = this.opts;
    const [edge, off] = rad.split(/\s+/).map(Number);
    if (off === dt) { this.dtState = edge === 1 ? 1 : 0; return; }   // DT-nivån läses vid CLK-flanken
    if (off !== clk || edge !== 2) return;   // KY-040: läs bara fallande CLK → en detent per hakk
    const now = performance.now();
    if (now - this.lastClkEdge < debounceMs) return;
    this.lastClkEdge = now;
    // Fallande CLK: DT hög = CW (öka), DT låg = CCW (minska).
    const next = Math.max(0, Math.min(1, this.value + (this.dtState === 1 ? stepPerDetent : -stepPerDetent)));
    if (next !== this.value) { this.value = next; this.emit("change", next); }
  }
}
