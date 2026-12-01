/**
 * KOPPLINGEN PER HOPP (kedjan steg 1, 2026-11-27): det motorn gör med varje ljudhopp mellan analysatorn och effekterna.
 * Flyttad ordagrant ur index.ts, så att motorn och verktygen kör SAMMA koppling (verktygen läser <bygget>/hopp.js).
 *   const hopp = new Hopp(analyser, cfg, { softenRange: () => motor.dirigent.softenRange(), noteTrack: (n) => ..., registerKick: (s) => input.kick(s) });
 *   per hopp: const frame = hopp.analys(samples); ...motorns eget (diagnostik, inspelare)...; hopp.koppla(frame);
 * Det motorn själv gör vid en låtgräns går in som två anrop: softenRange (dynamikens omkalibrering) och noteTrack (inspelaren).
 * LÅTGRÄNSEN (ritningen steg 12, 2026-11-30): gränsdetektorn och låtbytes-hinten ligger i analysatorn (analyser.ts bounds, sist i
 * process()); kopplingen läser bara analysatorns gränsräknare och för gränsen vidare till dirigenten och inspelaren.
 */
import type { Analyser, Frame } from "./analyser.js";
import type { BoundaryDetector } from "./boundaryDetector.js";
import type { EngineConfig } from "./config.js";

export interface HoppMotor {
  softenRange(): void;               // dirigentens låtgräns: manuset och paletten glöms (kedjan/dmxDirigent.ts, ritningen steg 8)
  noteTrack(boundary: number): void; // inspelaren: en ny "låt" (ladan-<n>)
  registerKick?(strength: number): void;   // kicken till INPUT (kedjan/input.ts kick: rutans kickräknare och show-tidens knuff); verktyg utan effekter lämnar den bort
}

export class Hopp {
  private lastBoundary = 0;        // senast sedda låtgräns-räknare (dynamikens omkalibrering)
  /** Analysatorns gränsdetektor (ritningen steg 12: analyser.ts bounds); verktygen läser den här som förr. */
  get bounds(): BoundaryDetector { return this.analyser.bounds!; }

  constructor(private readonly analyser: Analyser, private readonly cfg: EngineConfig, private readonly motor: HoppMotor) {}

  analys(samples: Float32Array): Frame {
    const { analyser, cfg } = this;
    analyser.setSilenceLevel(cfg.silenceLevel);   // släckgränsen live (/setup) - EN tröskel, i analysatorn
    return analyser.process(samples);
  }

  koppla(frame: Frame): void {
    const { analyser, cfg } = this;
    // LATGRANS (analysatorn: boundaryDetector.ts i analyser.ts, som redan gett hinten till tempot och sektionerna) -> mjuk omkalibrering
    // av den lopande dynamiken (auto-rangen far krypa in pa nya latens nivaer inom sekunder i stallet for en minut).
    // (KARAKTARSSKIFTE och TEMPOVAXLING som lookbyte borttagna 10-12: LÅTMANUS i effects.ts - looken foljer latens sektioner, inte klangen.)
    const b = analyser.bounds;
    if (b && b.boundaryCount !== this.lastBoundary) {
      this.lastBoundary = b.boundaryCount; this.motor.softenRange();
      this.motor.noteTrack(this.lastBoundary);
    }
    // frame.dropCount går rakt till effekterna: analysatorns räknare (kedjan steg 8, outDrop-kopian borta).
    // KLOCKAN (kedjan steg 10N): analysatorn matar taktvägen själv sist i process(), i DMX som i lotus. Här bara utfallet till motorn (cfg.beat, cfg.beatErr).
    analyser.publishClock(cfg);
    // KICKEN (ritningen steg 2, 11-30, ordagrant ur index.ts): mata bastransienten till motorns INPUT i full 375 Hz så inga slag
    // missas -> show-tiden får en knuff, starkare ju tyngre basen är. Renderingen på kicken (KICK-BYPASS) gör ramen (index.ts).
    // KICKENS STYRKA ur analysatorns basenergi (ritningen steg 11c, 2026-12-01; förr frame.energy x 1,4): x 0,36 ger samma medelstyrka
    // (0,24) på ladans inspelningar 11-13.
    if (frame.kick) this.motor.registerKick?.(0.4 + Math.min(1, frame.bassEnergy * 0.36) * 0.6);
  }
}
