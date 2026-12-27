/**
 * BLOCKEN (ladan, ritningen steg 5-8, 2026-11-30): motorn (motor.ts, samma fil som lotus) kör INPUT → DIRIGENT → EFFEKT →
 * HEARTBEAT → OUTPUT. INPUT (input.ts DmxInput: frame, rutans klocka, kicken), DIRIGENT sedan steg 8 (dirigent.ts DmxDirigent: looken,
 * paletten, drop- och minidropfönstren), EFFEKT = EffectEngine.render (effects.ts: formar ljuset av dirigentens val och lämnar DmxLjus),
 * HEARTBEAT sedan steg 7/7b (heartbeat.ts DmxHeartbeat: energin, stunden, minsta tända nivån och uttoningen per lampa) och OUTPUT sedan
 * steg 6 (output.ts DmxOutput: golvet mot strobe, lamporna, kalibreringen, rökmaskinen, testlägena, sändningen). index.ts och verktygen
 * bygger motorn HÄR, så båda kör samma väg.
 */
import type { DmxLjus, EffectEngine } from "../effects.js";
import type { DmxInfo, DmxInput } from "./input.js";
import type { DmxOutput } from "./output.js";
import type { Scen } from "../scen.js";
import { DmxDirigent, DmxVal } from "./dmxDirigent.js";
import { DmxHeartbeat } from "./heartbeat.js";
import { Motor, type EffektUt } from "./motor.js";

export { DmxVal };
export type { DmxLjus };

/** Motorn med DMX-blocken. dirigent = DmxDirigent (låtgränsen softenRange och diagnostiken switchWhy m.fl. läses där). */
export type DmxMotor = Motor<DmxInfo, DmxVal, DmxLjus> & { readonly dirigent: DmxDirigent };

/** Motorn med dirigenten, effekten (EffectEngine.render), heartbeat-blocket och output-blocket. */
export function byggMotor(input: DmxInput, effects: EffectEngine, output: DmxOutput, scen?: Scen): DmxMotor {
  input.cfg = effects.cfg;   // lampans kalibrering i informationen (ritningen steg 10: effektens ljusform)
  const ut: EffektUt<DmxLjus> = { ljus: effects.ljus, heartbeat: 1 };   // samma objekt varje tick; heartbeat på (per lampa: ljus.e, Nej-vägen = 0)
  return new Motor<DmxInfo, DmxVal, DmxLjus>(
    input,
    new DmxDirigent(effects.cfg),                                                       // DIRIGENT: kedjan/dirigent.ts (steg 8)
    { steg: (info: DmxInfo, val: DmxVal): EffektUt<DmxLjus> => { ut.ljus = effects.render(info, val); scen?.lagg(ut.ljus); return ut; } },   // EFFEKT: render (och en scen utifrån, scen.ts)
    new DmxHeartbeat(effects.cfg),                                                      // HEARTBEAT: kedjan/heartbeat.ts (steg 7)
    output,                                                                              // OUTPUT: kedjan/output.ts (steg 6)
  ) as DmxMotor;
}
