/**
 * KOPPLINGEN PER HOPP (kedjan steg 1, 2026-11-27): det motorn gör med varje ljudhopp mellan analysatorn och effekterna.
 * Flyttad ordagrant ur index.ts, så att motorn och verktygen kör SAMMA koppling (verktygen läser <bygget>/hopp.js).
 *   const hopp = new Hopp(analyser, cfg, { softenRange: () => motor.dirigent.softenRange(), noteTrack: (n) => ..., registerKick: (s) => input.kick(s) });
 *   per hopp: const frame = hopp.analys(samples); ...motorns eget (diagnostik, inspelare)...; hopp.koppla(frame);
 * Det motorn själv gör vid en låtgräns går in som två anrop: softenRange (dynamikens omkalibrering) och noteTrack (inspelaren).
 */
import { BoundaryDetector } from "./boundaryDetector.js";
import type { Analyser, Frame } from "./analyser.js";
import type { EngineConfig } from "./config.js";

export interface HoppMotor {
  softenRange(): void;               // dirigentens låtgräns: manuset och paletten glöms (kedjan/dirigent.ts, ritningen steg 8)
  noteTrack(boundary: number): void; // inspelaren: en ny "låt" (ladan-<n>)
  registerKick?(strength: number): void;   // kicken till INPUT (kedjan/input.ts kick: rutans kickräknare och show-tidens knuff); verktyg utan effekter lämnar den bort
}

export class Hopp {
  // LATGRANS UR LJUDET (2026-09-23): gransdetektorn matas fran analysatorns stora FFT - ingen extra transform.
  readonly bounds = new BoundaryDetector(() => Date.now());
  private lastBoundary = 0;        // senast sedda låtgräns-räknare (dynamikens omkalibrering)
  // Argumentobjekt som fylls per hop i stallet for nya literaler (skrapjakten 10-01: 375 Hz). Mottagarna laser dem synkront.
  private readonly boundsArg = { level: 0, bpm: 0, bpmConfidence: 0, silent: true };

  constructor(private readonly analyser: Analyser, private readonly cfg: EngineConfig, private readonly motor: HoppMotor) {
    analyser.setSpectrumSink((mag, binHz) => this.bounds.pushSpectrum(mag, binHz));
  }

  analys(samples: Float32Array): Frame {
    const { analyser, cfg } = this;
    analyser.setSilenceLevel(cfg.silenceLevel);   // släckgränsen live (/setup) - EN tröskel, i analysatorn
    return analyser.process(samples);
  }

  koppla(frame: Frame): void {
    const { analyser, cfg, bounds, boundsArg } = this;
    // LATGRANS (se boundaryDetector.ts) -> mjuk omkalibrering av den lopande dynamiken (auto-rangen far krypa in
    // pa nya latens nivaer inom sekunder i stallet for en minut) och latbytes-hint till tempot: medianfonstret
    // (~5 s) och tempogrammet tillhor forra laten. Mjuk hint i st.f. hard nollstallning (brytaren DMX_BOUNDARY_SOFT borttagen 10-11) -
    // falska latgranser pa pop kastade tempolaset 5x/5 min (ladan 2026-09-04).
    boundsArg.silent = frame.silent; boundsArg.level = frame.level; boundsArg.bpm = frame.bpm; boundsArg.bpmConfidence = frame.bpmConfidence;
    bounds.tick(boundsArg);
    // (KARAKTARSSKIFTE och TEMPOVAXLING som lookbyte borttagna 10-12: LÅTMANUS i effects.ts - looken foljer latens sektioner, inte klangen.)
    if (bounds.boundaryCount !== this.lastBoundary) {
      this.lastBoundary = bounds.boundaryCount; this.motor.softenRange(); analyser.hintTrackChange(5000);   // riktig latgrans nollar sektionerna (tempotappet gor det inte langre)
      this.motor.noteTrack(this.lastBoundary);
    }
    // frame.dropCount går rakt till effekterna: analysatorns räknare (kedjan steg 8, outDrop-kopian borta).
    // KLOCKAN (kedjan steg 10N): analysatorn matar taktvägen själv sist i process(), i DMX som i lotus. Här bara utfallet till motorn (cfg.beat, cfg.beatErr).
    analyser.publishClock(cfg);
    // KICKEN (ritningen steg 2, 11-30, ordagrant ur index.ts): mata bastransienten till motorns INPUT i full 375 Hz så inga slag
    // missas -> show-tiden får en knuff, starkare ju tyngre basen är. Renderingen på kicken (KICK-BYPASS) gör ramen (index.ts).
    if (frame.kick) this.motor.registerKick?.(0.4 + Math.min(1, frame.energy * 1.4) * 0.6);
  }
}
