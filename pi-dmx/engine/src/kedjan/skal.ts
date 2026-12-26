/**
 * BLOCKEN (ladan): motorn (motor.ts, samma fil som lotus) kör INPUT → DIRIGENT → EFFEKT → HEARTBEAT → OUTPUT.
 * INPUT (input.ts DmxInput): frame, rutans klocka, kicken
 * DIRIGENT (dmxDirigent.ts): looken, paletten, drop- och minidropfönstren
 * EFFEKT (effects.ts EffectEngine.render): formar ljuset av dirigentens val och lämnar DmxLjus
 * HEARTBEAT (heartbeat.ts DmxHeartbeat): energin, stunden, minsta tända nivån och uttoningen per lampa
 * OUTPUT (output.ts DmxOutput): golvet mot strobe, lamporna, kalibreringen, rökmaskinen, testlägena, sändningen
 * index.ts och verktygen bygger motorn HÄR, så båda kör samma väg.
 */
import type { DmxLjus, EffectEngine } from "../effects.js";
import type { DmxInfo, DmxInput } from "./input.js";
import type { DmxOutput } from "./output.js";
import { DmxDirigent, DmxVal } from "./dmxDirigent.js";
import { DmxHeartbeat } from "./heartbeat.js";
import { Motor, type EffektUt } from "./motor.js";

export { DmxVal };
export type { DmxLjus };

/** Motorn med DMX-blocken. dirigent = DmxDirigent (låtgränsen softenRange och diagnostiken switchWhy m.fl. läses där). */
export type DmxMotor = Motor<DmxInfo, DmxVal, DmxLjus> & { readonly dirigent: DmxDirigent };

/** Motorn med dirigenten, effekten (EffectEngine.render), heartbeat-blocket och output-blocket. */
export function byggMotor(input: DmxInput, effects: EffectEngine, output: DmxOutput): DmxMotor {
  input.cfg = effects.cfg;   // lampans kalibrering i informationen (effektens ljusform)
  // samma objekt varje tick; heartbeat på (per lampa: ljus.e, Nej-vägen = 0)
  const ut: EffektUt<DmxLjus> = { ljus: effects.ljus, heartbeat: 1 };
  return new Motor<DmxInfo, DmxVal, DmxLjus>(
    input,
    new DmxDirigent(effects.cfg),
    // EFFEKT: render
    { steg: (info: DmxInfo, val: DmxVal): EffektUt<DmxLjus> => { ut.ljus = effects.render(info, val); return ut; } },
    new DmxHeartbeat(effects.cfg),
    output,
  ) as DmxMotor;
}
