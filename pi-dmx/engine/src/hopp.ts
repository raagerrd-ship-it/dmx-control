/**
 * KOPPLINGEN PER HOPP: det motorn gör med varje ljudhopp mellan analysatorn och effekterna. Motorn och verktygen kör SAMMA koppling
 * (verktygen läser <bygget>/hopp.js).
 * const hopp = new Hopp(analyser, cfg, { softenRange: () => motor.dirigent.softenRange(), registerKick: (s) => input.kick(s) });
 * per hopp: const frame = hopp.analys(samples); ...motorns eget (diagnostik, långinspelning)...; hopp.koppla(frame);
 * LÅTGRÄNSEN: gränsdetektorn och låtbyteshinten ligger i analysatorn (analyser.ts bounds, sist i process()). Kopplingen läser bara
 * gränsräknaren och för gränsen vidare till dirigenten (softenRange, dynamikens omkalibrering).
 */
import type { Analyser, Frame } from "./analyser.js";
import type { BoundaryDetector } from "./boundaryDetector.js";
import type { EngineConfig } from "./config.js";

export interface HoppMotor {
  softenRange(): void;               // dirigentens låtgräns: manuset och paletten glöms (kedjan/dmxDirigent.ts)
  // kicken till INPUT (kedjan/input.ts kick: rutans kickräknare och show-tidens knuff); verktyg utan effekter lämnar den bort
  registerKick?(strength: number): void;
}

export class Hopp {
  private lastBoundary = 0;        // senast sedda låtgräns-räknare (dynamikens omkalibrering)
  /** Analysatorns gränsdetektor (analyser.ts bounds), för verktygen. */
  get bounds(): BoundaryDetector { return this.analyser.bounds!; }

  constructor(private readonly analyser: Analyser, private readonly cfg: EngineConfig, private readonly motor: HoppMotor) {}

  analys(samples: Float32Array): Frame {
    const { analyser, cfg } = this;
    analyser.setSilenceLevel(cfg.silenceLevel);   // släckgränsen live (/setup) - EN tröskel, i analysatorn
    return analyser.process(samples);
  }

  koppla(frame: Frame): void {
    const { analyser, cfg } = this;
    // LÅTGRÄNS (analysatorns boundaryDetector.ts, som redan gett hinten till tempot och sektionerna): mjuk omkalibrering av den
    // löpande dynamiken, så att den kryper in på nya låtens nivåer inom sekunder i stället för en minut.
    const b = analyser.bounds;
    if (b && b.boundaryCount !== this.lastBoundary) {
      this.lastBoundary = b.boundaryCount;
      this.motor.softenRange();
    }
    // frame.dropCount går rakt till effekterna.
    // KLOCKAN: analysatorn matar taktvägen själv sist i process(). Här bara utfallet till motorn (cfg.beat, cfg.beatErr).
    analyser.publishClock(cfg);
    // KICKEN: mata bastransienten till motorns INPUT i full 375 Hz så att inga slag missas. Show-tiden får en knuff, starkare ju
    // tyngre basen är. Renderingen på kicken gör ramen (ramloop.ts).
    // KICKENS STYRKA ur analysatorns basenergi: x 0,36 ger medelstyrkan 0,24 på ladans inspelningar.
    if (frame.kick) this.motor.registerKick?.(0.4 + Math.min(1, frame.bassEnergy * 0.36) * 0.6);
  }
}
