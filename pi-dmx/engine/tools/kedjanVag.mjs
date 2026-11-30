// MOTORNS VÄG I BÄNKEN (ritningen steg 5, 2026-11-30): verktygen renderar genom SAMMA motor som index.ts - <bygget>/kedjan/skal.js
// byggMotor (kedjan/motor.ts: INPUT -> DIRIGENT -> EFFEKT -> HEARTBEAT -> OUTPUT). INPUT = verktygets senaste hopp, OUTPUT = universumet tillbaka.
// Byggen före steg 5 (t.ex. REF dist-ritn0) saknar kedjan/: då eng.render direkt, som index.ts gjorde då (samma ljus).
//   const rendera = await motorVag(<url till bygget>/effects.js, eng);   ...   const u = rendera(fr);   // u = universumet (eng.universe)
export async function motorVag(effektUrl, eng) {
  let inp, skal;
  try { [inp, skal] = await Promise.all([import(new URL("kedjan/input.js", effektUrl).href), import(new URL("kedjan/skal.js", effektUrl).href)]); }
  catch (e) { if (e?.code === "ERR_MODULE_NOT_FOUND") return (fr) => eng.render(fr); throw e; }
  let senaste = null, ut = null;
  const motor = skal.byggMotor(new inp.DmxInput(() => senaste), eng, (u) => { ut = u; });
  return (fr) => { senaste = fr; ut = null; motor.tick(); return ut; };
}
