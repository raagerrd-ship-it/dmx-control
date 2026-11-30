/**
 * BLOCKEN (ladan, ritningen steg 5-6, 2026-11-30): motorn (motor.ts, samma fil som lotus) kör INPUT → DIRIGENT → EFFEKT →
 * HEARTBEAT → OUTPUT. Dirigenten och heartbeat ligger ännu i EffectEngine.render (effects.ts), så här är de tunna skal: effekten
 * anropar render och lämnar ljuset (effects.ts DmxLjus), dirigenten och heartbeat släpper igenom (Nej-vägen). OUTPUT är ett eget
 * block sedan steg 6 (output.ts DmxOutput: golvet mot strobe, lamporna, kalibreringen, rökmaskinen, testlägena, sändningen).
 * Stegen 7-8 i planen flyttar ut heartbeat och dirigenten. index.ts och verktygen bygger motorn HÄR, så båda kör samma väg.
 */
import type { DmxLjus, EffectEngine } from "../effects.js";
import type { DmxInfo, DmxInput } from "./input.js";
import type { DmxOutput } from "./output.js";
import { Motor, type EffektUt } from "./motor.js";

/** Dirigentens val. Tomt tills dirigenten flyttas ut (steg 8): den väljer ännu inne i render. */
export type DmxVal = null;
export type { DmxLjus };

/** Motorn med skalen runt EffectEngine.render och output-blocket. */
export function byggMotor(input: DmxInput, effects: EffectEngine, output: DmxOutput): Motor<DmxInfo, DmxVal, DmxLjus> {
  const ut: EffektUt<DmxLjus> = { ljus: effects.ljus, heartbeat: 0 };   // samma objekt varje tick
  return new Motor<DmxInfo, DmxVal, DmxLjus>(
    input,
    { valj: (): DmxVal => null },                                                        // DIRIGENT: i render (steg 8)
    { steg: (info: DmxInfo): EffektUt<DmxLjus> => { ut.ljus = effects.render(info.frame!); return ut; } },   // EFFEKT: render
    { steg: (ljus: DmxLjus): DmxLjus => ljus },                                          // HEARTBEAT: i render (EffectFade, steg 7); Nej-vägen
    output,                                                                              // OUTPUT: kedjan/output.ts (steg 6)
  );
}
