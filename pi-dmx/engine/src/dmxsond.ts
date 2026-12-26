/** DIAGNOSTIK: sampla den FAKTISKA DMX-utgången (efter puls, tak och kalibrering)
 * så pulsen kan verifieras på det som lamporna får — inte på en mellansignal.
 *
 * Anropas från BÅDA sändvägarna. Låg den bara i motorns väg blev reservvägen
 * osynlig för proben — och då går felläget inte att mäta med det verktyg som ska
 * bevisa det. (Precis det hände 2026-08-08: uttoningen gav noll rader.)
 */
import type { EngineConfig } from "./config.js";

export class DmxSond {
  private left = 0;
  private chs: number[] = [];
  private rows: string[] = [];
  private t0 = 0;
  constructor(private readonly cfg: EngineConfig) {}

  /** Skriv kanalerna chs (0 = första) i de närmaste rutorna. Raden kommer i loggen när alla är tagna. */
  start(chs: number[], frames: number): void {
    this.chs = chs;
    this.rows = [];
    this.t0 = performance.now();
    this.left = frames;
  }

  sample(universe: Uint8Array): void {
    if (this.left <= 0) return;
    this.left--;
    const cfg = this.cfg;
    // Taktfasen räknas ur samma klocka som effekterna använder → 0 = precis på slaget.
    let bf = -1;
    if (cfg.beat && cfg.beat.bpm > 40) {
      const bMs = 60000 / cfg.beat.bpm;
      bf = ((((Date.now() - cfg.beat.anchorMs) % bMs) + bMs) % bMs) / bMs;
    }
    this.rows.push(`${Math.round(performance.now() - this.t0)},${bf.toFixed(3)},${this.chs.map((c) => universe[c]).join(",")}`);
    if (this.left === 0) console.log("[dmxprobe] ms,beatFrac," + this.chs.join(",") + "|" + this.rows.join("|"));
  }
}
