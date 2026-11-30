/**
 * BLOCKEN SOM SKAL (ladan, ritningen steg 5, 2026-11-30): motorn (motor.ts, samma fil som lotus) kör INPUT → DIRIGENT → EFFEKT →
 * HEARTBEAT → OUTPUT. Dirigenten, effekten, heartbeat och halva output ligger ännu i EffectEngine.render (effects.ts), så här är
 * de tunna skal runt den: effekten anropar render, dirigenten och heartbeat släpper igenom (Nej-vägen), output lämnar universumet
 * till ramens sändning (index.ts: dmx.send; bänken: md5). Stegen 6-8 i planen flyttar ut output, heartbeat och dirigenten ett i taget.
 * index.ts och verktygen bygger motorn HÄR, så båda kör samma väg.
 */
import type { EffectEngine } from "../effects.js";
import type { DmxInfo, DmxInput } from "./input.js";
import { Motor, type EffektUt } from "./motor.js";

/** Dirigentens val. Tomt tills dirigenten flyttas ut (steg 8): den väljer ännu inne i render. */
export type DmxVal = null;
/** Ljuset: DMX-universumet som render lämnar. */
export type DmxLjus = Uint8Array;

/** Motorn med skalen runt EffectEngine.render. skicka = ramens sändning (anropas en gång per tick med universumet). */
export function byggMotor(input: DmxInput, effects: EffectEngine, skicka: (universe: Uint8Array) => void): Motor<DmxInfo, DmxVal, DmxLjus> {
  const ut: EffektUt<DmxLjus> = { ljus: new Uint8Array(0), heartbeat: 0 };   // samma objekt varje tick
  return new Motor<DmxInfo, DmxVal, DmxLjus>(
    input,
    { valj: (): DmxVal => null },                                                        // DIRIGENT: i render (steg 8)
    { steg: (info: DmxInfo): EffektUt<DmxLjus> => { ut.ljus = effects.render(info.frame!); return ut; } },   // EFFEKT: render
    { steg: (ljus: DmxLjus): DmxLjus => ljus },                                          // HEARTBEAT: i render (EffectFade, steg 7); Nej-vägen
    { steg: (ljus: DmxLjus): void => skicka(ljus) },                                     // OUTPUT: ramens sändning (steg 6)
  );
}
