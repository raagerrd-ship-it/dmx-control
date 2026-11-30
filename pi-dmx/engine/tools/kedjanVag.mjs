// MOTORNS VÄG I BÄNKEN (ritningen steg 5, 2026-11-30): verktygen renderar genom SAMMA motor som index.ts - <bygget>/kedjan/skal.js
// byggMotor (kedjan/motor.ts: INPUT -> DIRIGENT -> EFFEKT -> HEARTBEAT -> OUTPUT). INPUT = verktygets senaste hopp, OUTPUT = universumet tillbaka.
// Steg 6: OUTPUT är kedjan/output.js DmxOutput (gör universumet; sändaren här tar emot det). eng.universe och eng.render som
// universum finns inte längre: använd returvärdet. rendera.output = output-blocket (fix.intent för dynBench), null före steg 6.
// Byggen före steg 5 (t.ex. REF dist-ritn0) saknar kedjan/: då eng.render direkt, som index.ts gjorde då (samma ljus, returnerar eng.universe).
//   const rendera = await motorVag(<url till bygget>/effects.js, eng);   ...   const u = rendera(fr);   // u = universumet
//   const kedja = await motorFabrik(<url till bygget>/effects.js);  ...  const rendera = kedja(eng);   // synkront, en motor per motorinstans
export async function motorFabrik(effektUrl) {
  let inp, skal, outp = null;
  try { [inp, skal] = await Promise.all([import(new URL("kedjan/input.js", effektUrl).href), import(new URL("kedjan/skal.js", effektUrl).href)]); }
  catch (e) { if (e?.code === "ERR_MODULE_NOT_FOUND") return (eng) => { const r = (fr) => eng.render(fr); r.output = null; return r; }; throw e; }
  try { outp = await import(new URL("kedjan/output.js", effektUrl).href); } catch (e) { if (e?.code !== "ERR_MODULE_NOT_FOUND") throw e; }
  return (eng) => {
    let senaste = null, ut = null, output = null, motor;
    if (outp?.DmxOutput) {   // steg 6+: output-blocket
      output = new outp.DmxOutput(eng.cfg, { send: (u) => { ut = u; } }, () => 512, () => {});
      motor = skal.byggMotor(new inp.DmxInput(() => senaste), eng, output);
    } else motor = skal.byggMotor(new inp.DmxInput(() => senaste), eng, (u) => { ut = u; });   // steg 5: output-skalet lämnade universumet
    const rendera = (fr) => { senaste = fr; ut = null; motor.tick(); return ut; };
    rendera.output = output;
    return rendera;
  };
}
export async function motorVag(effektUrl, eng) { return (await motorFabrik(effektUrl))(eng); }
