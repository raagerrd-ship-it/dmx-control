/**
 * DROP-TIMING (2026-10-12, ägarens uppdrag 'FULL DROP-TIMINGEN': "känns som bara var 3:e träffar rätt").
 * Kör en långinspelning genom analysatorn + effektmotorn (samma koppel som konsertReplay) och skriver per hop (375 Hz) baskroppen
 * (frame.bodyDb, rå dB) + alla drop-händelser: analysatorns fyrning ([dropfire]-raden), showens riktiga drop (dropBangUntil),
 * spärrad drop -> minidrop, minidrop-looken (miniBangUntil), energilyftet (liftCount). Analysen (flank, fördröjning, baslyft)
 * görs i tools/dropTimingStat.mjs på utfilerna.
 *   node tools/dropTiming.mjs <wav> --json ut.json [--dist dir] [--step 5]
 */
import { readFileSync, writeFileSync } from "node:fs";
process.env.DMX_DROP_TRACE = process.env.DMX_DROP_TRACE ?? "1";
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const path = args.find((a) => a.endsWith(".wav"));
const { pathToFileURL } = await import("node:url");
const DIST = opt("--dist", null) ? pathToFileURL(opt("--dist") + "/").href : new URL("../dist/", import.meta.url).href;
const { Analyser } = await import(DIST + "analyser.js");
const { EffectEngine } = await import(DIST + "effects.js");
const { BeatFeed } = await import(DIST + "beatFeed.js");
const { defaultConfig } = await import(DIST + "config.js");
const { EFFECT_KEYS } = await import(DIST + "effects/registry.js");
const { Hopp } = await import(DIST + "hopp.js");   // MOTORNS KOPPLING PER HOPP (kedjan steg 1)
const d = readFileSync(path); const nSamples = (d.length - 44) >> 1;
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = Number(opt("--step", 25));   // --step 5 = som live (200 Hz, mätfälla 46)
const cfg = JSON.parse(JSON.stringify(defaultConfig));
cfg.mode = "smart"; cfg.energyDrivesMode = true; cfg.master = 1;
cfg.rotation = {}; for (const k of EFFECT_KEYS) cfg.rotation[k] = true;
const an = new Analyser(JSON.parse(JSON.stringify(defaultConfig))); an.clock = new BeatFeed(); an.setGainLock(true, 1);   // odelad: klockan i process()
const hopp = new Hopp(an, cfg, { softenRange: () => (rendera.dirigent ?? eng).softenRange(), noteTrack: () => {} });
Date.now = () => EPOCH; performance.now = () => 0;
const eng = new EffectEngine(cfg);
const rendera = await (await import("./kedjanVag.mjs")).motorVag(DIST + "effects.js", eng);   // MOTORNS VÄG (ritningen steg 5): render genom kedjan/motor.ts som index.ts (före steg 5: eng.render)
let tNow = 0; const LINES = [];
console.log = (...a) => { const s = a.join(" "); if (/^\[(dropfire|dropedge|dropcalm|dirigent)\]/.test(s)) LINES.push([+tNow.toFixed(3), s.slice(0, 260)]); };
const buf = new Float32Array(HOP);
const BODY = new Float32Array(Math.ceil(nSamples / HOP));
let nb = 0, lastRender = -1;
let lastDrop = 0, lastBang = 0, lastMiniBang = 0, lastLift = 0;
const EV = { fire: [], show: [], miniLook: [], lift: [], sec: [] };
let prevSec = '';
for (let off = 0; off + HOP <= nSamples; off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = d.readInt16LE(44 + (off + i) * 2) / 32768;
  const tS = off / SR, ms = EPOCH + tS * 1000; tNow = tS;
  an.setVirtualClock(ms - EPOCH); Date.now = () => ms; performance.now = () => ms - EPOCH;
  const fr = hopp.analys(buf);
  BODY[nb++] = fr.bodyDb ?? -90;
  if (fr.dropCount !== lastDrop) { lastDrop = fr.dropCount; EV.fire.push(+tS.toFixed(3)); }
  if ((fr.section ?? '') !== prevSec) { prevSec = fr.section ?? ''; EV.sec.push([+tS.toFixed(2), prevSec]); }
  hopp.koppla(fr);
  if (ms - lastRender < STEP_MS && lastRender >= 0) continue;
  lastRender = ms; rendera(fr);
  if ((rendera.dirigent ?? eng).dropBangUntil !== lastBang) { lastBang = (rendera.dirigent ?? eng).dropBangUntil; if (lastBang > 0) EV.show.push(+tS.toFixed(3)); }
  if ((rendera.dirigent ?? eng).miniBangUntil !== lastMiniBang) { lastMiniBang = (rendera.dirigent ?? eng).miniBangUntil; if (lastMiniBang > 0) EV.miniLook.push(+tS.toFixed(3)); }
  if (((rendera.dirigent ?? eng).liftCount ?? 0) !== lastLift) { lastLift = (rendera.dirigent ?? eng).liftCount ?? 0; EV.lift.push(+tS.toFixed(3)); }
}
const out = { wav: path, hopS: HOP / SR, body: Buffer.from(BODY.buffer, 0, nb * 4).toString('base64'), ev: EV, lines: LINES };
writeFileSync(opt("--json", "timing.json"), JSON.stringify(out));
process.stdout.write(`${path}: fire ${EV.fire.length} show ${EV.show.length} miniLook ${EV.miniLook.length} lift ${EV.lift.length}\n`);
