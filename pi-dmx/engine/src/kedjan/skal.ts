/**
 * BLOCKEN (ladan, ritningen steg 5-7, 2026-11-30): motorn (motor.ts, samma fil som lotus) kör INPUT → DIRIGENT → EFFEKT →
 * HEARTBEAT → OUTPUT. Dirigenten ligger ännu i EffectEngine.render (effects.ts), så den är ett tunt skal: effekten anropar render och
 * lämnar ljuset (effects.ts DmxLjus), dirigenten släpper igenom. HEARTBEAT är ett eget block sedan steg 7/7b (heartbeat.ts DmxHeartbeat:
 * energin, stunden, minsta tända nivån och uttoningen per lampa) och OUTPUT sedan steg 6 (output.ts DmxOutput: golvet mot strobe, lamporna, kalibreringen,
 * rökmaskinen, testlägena, sändningen). Steg 8 flyttar ut dirigenten. index.ts och verktygen bygger motorn HÄR, så båda kör samma väg.
 */
import type { DmxLjus, EffectEngine } from "../effects.js";
import type { DmxInfo, DmxInput } from "./input.js";
import type { DmxOutput } from "./output.js";
import { DmxHeartbeat } from "./heartbeat.js";
import { Motor, type EffektUt } from "./motor.js";

/** Dirigentens val. Tomt tills dirigenten flyttas ut (steg 8): den väljer ännu inne i render. */
export type DmxVal = null;
export type { DmxLjus };

/** Motorn med skalet runt EffectEngine.render, heartbeat-blocket och output-blocket. */
export function byggMotor(input: DmxInput, effects: EffectEngine, output: DmxOutput): Motor<DmxInfo, DmxVal, DmxLjus> {
  const ut: EffektUt<DmxLjus> = { ljus: effects.ljus, heartbeat: 1 };   // samma objekt varje tick; heartbeat på (per lampa: ljus.e, Nej-vägen = 0)
  return new Motor<DmxInfo, DmxVal, DmxLjus>(
    input,
    { valj: (): DmxVal => null },                                                        // DIRIGENT: i render (steg 8)
    { steg: (info: DmxInfo): EffektUt<DmxLjus> => { ut.ljus = effects.render(info.frame!); return ut; } },   // EFFEKT: render
    new DmxHeartbeat(effects.cfg),                                                      // HEARTBEAT: kedjan/heartbeat.ts (steg 7)
    output,                                                                              // OUTPUT: kedjan/output.ts (steg 6)
  );
}
