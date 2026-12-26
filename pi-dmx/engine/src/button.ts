/**
 * Physical push-button → cycle through modes.
 *
 * Read through gpiomon.ts, with internal pull-up bias so you only
 * need one wire from the GPIO to GND through a normally-open push-button.
 *
 * Debounced: ignores repeat edges within `debounceMs`.
 */

import { Gpiomon } from "./gpiomon.js";

export interface ButtonOptions {
  chip: string;              // e.g. "gpiochip0"
  line: number;              // BCM GPIO number (e.g. 17 = pin 11)
  debounceMs?: number;       // edge-level noise filter, default 40
  longPressMs?: number;      // hold threshold for long-press, default 700
  minPressIntervalMs?: number; // rate-limit between emitted "press" events, default 300
  /** BRÖLLOPSLÄGET (11-02): linjen är HÖG medan knappen hålls (433 MHz-mottagare YK04-typ, D0-D3) -> pull-down, stigande = tryck. */
  activeHigh?: boolean;
}

/**
 * Emits:
 *   "press"     — short click (release before longPressMs)
 *   "longPress" — held longer than longPressMs (fires on release)
 */
export class Button extends Gpiomon {
  private lastEdge = 0;
  private lastPressEmit = 0;
  private pressedAt: number | null = null;

  constructor(private readonly opts: ButtonOptions) {
    super([opts.activeHigh ? "--bias=pull-down" : "--bias=pull-up", "--format=%e", opts.chip, String(opts.line)]);
  }

  /** Both edges, so we can time press-and-hold: "1" = rising, "2" = falling. */
  protected rad(rad: string): void {
    const { debounceMs = 40, longPressMs = 700, minPressIntervalMs = 300, activeHigh } = this.opts;
    const now = performance.now();
    if (now - this.lastEdge < debounceMs) return;
    this.lastEdge = now;
    const down = activeHigh ? "1" : "2", up = activeHigh ? "2" : "1";   // activeHigh: stigande = tryck
    if (rad === down) this.pressedAt = now;
    else if (rad === up && this.pressedAt != null) {
      const held = now - this.pressedAt;
      this.pressedAt = null;
      if (held >= longPressMs) this.emit("longPress");
      else if (now - this.lastPressEmit >= minPressIntervalMs) {
        // Rate-limit short presses so bounce or panic-tapping can't skip modes.
        this.lastPressEmit = now;
        this.emit("press");
      }
    }
  }
}
