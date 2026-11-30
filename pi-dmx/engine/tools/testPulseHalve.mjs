/** PRESENTATIONSTAKT: över 135 BPM ska hjärtslaget pulsa på VARANNAT slag, och
 *  hysteresen (15 BPM) ska hålla halveringen kvar hela vägen ner till 120.
 *  Mäter pulstoppar per minut på DMX-utgången med virtuell klocka. */
const { EffectEngine } = await import("../dist/effects.js");
const kedja = await (await import("./kedjanVag.mjs")).motorFabrik(new URL("../dist/effects.js", import.meta.url).href);   // MOTORNS VÄG (ritningen steg 6): render genom kedjan/motor.ts + output som index.ts; returnerar universumet
const { defaultConfig } = await import("../dist/config.js");

const frame = {
  level: 0.6, levelVU: 0.6, energy: 0.5, centroid: 0.4, flux: 0.1,
  kick: false, gain: 1, bpm: 0, bpmConfidence: 0.9, intensity: 0.5,
  dropCount: 0, levelInZone: false, levelBreaking: false, buildUp: 0, inRiser: false,
  punch: 0.5, glide: 0.5, warmth: 0.5, busy: 0.5,
  spec: { bass: 0.5, mid: 0.4, treble: 0.3, kick: 0.4, sub: 0.3, bands: new Float32Array(9) },
  onset: { kick: 0.2, sub: 0.15 },
  kickAnchorMs: 0, kickAtMs: 0, barShift: 0, silence: false,
};

const realNow = Date.now, realPerf = performance.now.bind(performance);

/** Kör en tempo-sekvens på EN motor (så hysteresen mäts) och returnerar
 *  pulstoppar/min för varje steg. Toppar räknas som uppåtkorsningar av mittnivån. */
function run(seq, secPerStep) {
  const cfg = JSON.parse(JSON.stringify(defaultConfig));
  cfg.beatPulse = true;
  cfg.mode = "mono";
  const eng = new EffectEngine(cfg); const rendera = kedja(eng);
  const out = [];
  let ms = 1700000000000;
  const STEP = 5;
  for (const s of seq) {
    const bpm = s.bpm, intensity = s.intensity ?? 0.5;
    cfg.beat = { anchorMs: ms, bpm, confidence: 1 };
    const samples = [];
    for (let k = 0; k < (secPerStep * 1000) / STEP; k++, ms += STEP) {
      Date.now = () => ms;
      performance.now = () => ms - 1700000000000;
      const u = rendera({ ...frame, bpm, intensity });
      let v = 0;
      for (let i = 0; i < u.length; i++) v += u[i];
      samples.push(v);
    }
    // Sista halvan (inkörd) → mittnivå-korsningar uppåt = pulser.
    const tail = samples.slice(samples.length >> 1);
    const lo = Math.min(...tail), hi = Math.max(...tail), mid = (lo + hi) / 2;
    let above = tail[0] > mid, cross = 0;
    for (const v of tail) {
      if (!above && v > mid) { cross++; above = true; }
      else if (above && v < mid) above = false;
    }
    const sec = (tail.length * STEP) / 1000;
    out.push({ bpm, ppm: (cross / sec) * 60, span: hi - lo });
  }
  return out;
}


// 100 (full takt) → 157 (halveras) → 128 (hysteres: kvar halverad) → 110 (släpper)
// → 118 med LÅG sektionsenergi (energistyrd halvering) → 118 med hög (släpper igen)
// Mätstorheten är pulser PER SLAG (ppm/bpm). Pre-dippen ger fler än en
// mittnivå-korsning per puls, så absoluta tal går inte att jämföra mot BPM —
// men full takt landar tydligt över 1,4 och halverad tydligt under 1,1.
const seq = [
  { bpm: 100, halved: false },
  { bpm: 157, halved: true },
  { bpm: 128, halved: true },   // hysteres: kvar halverad (>120)
  { bpm: 110, halved: false },  // under 120 → släpper
  { bpm: 118, intensity: 0.10, halved: true },   // lugnt parti → energin halverar
  { bpm: 118, intensity: 0.85, halved: false },  // refräng → full takt igen
];
const res = run(seq, 40);
Date.now = realNow; performance.now = realPerf;

let fail = 0;
res.forEach((r, i) => {
  const per = r.ppm / r.bpm;
  const ok = seq[i].halved ? per < 1.1 : per > 1.4;
  if (!ok) fail++;
  console.log(`bpm ${r.bpm} energi ${(seq[i].intensity ?? 0.5).toFixed(2)}  puls ${r.ppm.toFixed(1)}/min = ${per.toFixed(2)}/slag  ${seq[i].halved ? "halverad (<1.10)" : "full takt (>1.40)"}  ${ok ? "OK" : "FEL"}`);
});
if (fail) { console.log("MISSLYCKADES"); process.exit(1); }
console.log("OK");

