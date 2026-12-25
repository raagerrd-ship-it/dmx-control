// KLOCKANS TILLSTÅND (12-25): anaMatt.mjs plus klockans inre värden var 8:e hopp, underlaget för klockaKorgar.py. Läser bara, ändrar inget.
// Fälten i `klocka`: se rad KF nedan. Händelser i `hand` [t, namn, värde]: nytt rutnät, låtgräns, kickens återstart, räknare som steg.
// ANALYSATORN I EN KÖRNING (12-24): motorns delade väg (inline) + hela ladans ljus med kickvägen, 20 ms-rader och händelser, för jämförelser
// mellan byggen. Skriver också klockaMotFacit.py:s format (slag [t, index, säker takt], granser).
//   node tools/klockaLogg.mjs <dist> <wav> <ut.json> [sek] [skift i sampel]
import { klockfalt, arKlocka } from "./klockfalt.mjs"; import { readFileSync, writeFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const [dist0, wav, ut, sekS, skiftS] = process.argv.slice(2), dist = resolve(dist0);
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = 25, maxS = Number(sekS || 1e9), SK = Number(skiftS || 0);
const d = readFileSync(wav); let p = 12, dataOff = 44, dataLen = d.length - 44;
while (p + 8 <= d.length) { const id = d.toString("ascii", p, p + 4), sz = d.readUInt32LE(p + 4); if (id === "data") { dataOff = p + 8; dataLen = sz > 0 ? Math.min(sz, d.length - p - 8) : d.length - p - 8; break; } p += 8 + sz + (sz & 1); }
const n = dataLen >> 1, imp = (f) => import(pathToFileURL(dist + "/" + f).href);
const { createAnalyser } = await imp("analyser.js"), { EffectEngine } = await imp("effects.js"), { defaultConfig } = await imp("config.js"), { EFFECT_KEYS } = await imp("effects/registry.js"), { Hopp } = await imp("hopp.js"), { hasBeat, beatIndex } = await imp("beatClock.js");
const cfg = JSON.parse(JSON.stringify(defaultConfig));
cfg.mode = "smart"; cfg.energyDrivesMode = true; cfg.beatPulse = true; cfg.master = 1; cfg.energyCeiling = true;
cfg.rotation = {}; for (const k of EFFECT_KEYS) cfg.rotation[k] = true; for (const fx of cfg.fixtures) fx.cal = { off: 0, on: 16 };
// slumpen i ljuset är låst, så två byggen med samma analys ger samma ljus
let fro = 1; Math.random = () => { fro = (fro * 16807) % 2147483647; return fro / 2147483647; };
const an = createAnalyser(JSON.parse(JSON.stringify(defaultConfig)), "inline"); an.setGainLock(true, 1);
let tNow = 0; const granser = [], kickar = [], kickAt = [], rader = [], ljus = [], slag = [], sekt = [];
Date.now = () => EPOCH; performance.now = () => 0; const eng = new EffectEngine(cfg); console.log = () => {};
const rendera = await (await import("./kedjanVag.mjs")).motorVag(pathToFileURL(dist + "/effects.js").href, eng), dir = rendera.dirigent;
const hopp = new Hopp(an, cfg, { softenRange: () => { granser.push(+tNow.toFixed(2)); (dir ?? eng).softenRange(); }, registerKick: (s) => rendera.kick(s) });
const feed0 = Object.values(an.hopLane.peer).find(arKlocka), feed = feed0 && klockfalt(feed0); if (!feed) throw new Error("hittar inte klockan");
const KF = ["t", "bpm", "ankareS", "konf", "sakerTakt", "tempoBpm", "tgClear", "freshKvarS", "first", "sure", "tgR", "octR", "octHi", "tyst", "kroppUnderDb", "quietMs", "coasting", "barOff", "beatTrust", "phLagMs", "tempoPausat"], klocka = [], hand = [];
const RAKN = ["hvSwitches", "pwFixes", "pwVetos", "tgSwitches", "jumpVetos", "pmJumps"], rk = RAKN.map(() => 0); const fas = []; let at = null, ater = 0, aterSamma = 0, gr0 = 0, gridPa = false, kv0 = 0;
{ const ui = feed.updateInner; feed.updateInner = function (frame, cfg, now, q) { const b = cfg.beat, k0 = feed.lastPllKickMs, g = feed.goodRep, ga = feed.goodAt; if (frame.kickAtMs > 0 && b && k0 && now - k0 > 1500 && g > 0 && now - ga < 21500) { const m = 60000 / b.bpm; let e = (((frame.kickAtMs - b.anchorMs) % m) + m) % m / m; if (e >= 0.5) e -= 1; if (Math.abs(e) < 0.25) { at = e; hand.push([+((now - EPOCH) / 1000).toFixed(3), "aterstart", +e.toFixed(3)]); } } const of0 = feed.onsetFixes; ui.call(this, frame, cfg, now, q); if (at !== null) { ater++; if (feed.onsetFixes !== of0) aterSamma++; at = null; } };
  // err i onsetStep räknas om utifrån (bestPh + phLag - shift); vid flytt ligger ankaret redan rätt, så skiftet tas ur ankaret före
  const os = feed.onsetStep; feed.onsetStep = function (cfg, now) { const n0 = feed.onsetFixes, v0 = feed.jumpVetos, p0 = feed.pmJumps, b = cfg.beat; if (!b) return os.call(this, cfg, now); const a0 = b.anchorMs, m0 = 60000 / b.bpm; os.call(this, cfg, now); if (feed.onsetFixes === n0) return;
    const nb = 60000 / b.bpm, idx = Math.floor((now - a0) / m0), fr = (now - a0) / m0 - idx, a1 = now - (idx + fr) * nb; let e = (((feed.scanRef + feed.bestPh * nb + feed.phLag - a1) % nb) + nb) % nb / nb; if (e >= 0.5) e -= 1; fas.push([+((now - EPOCH) / 1000).toFixed(3), +e.toFixed(3), +((b.anchorMs - a1) / nb).toFixed(3), feed.jumpVetos !== v0 ? 1 : feed.pmJumps !== p0 ? 2 : 0]); bandRad(feed, now, b.anchorMs, nb); }; }
// BANDENS VIKNING kring klockans rutnät (samma fönster och vikter som phFold): toppen inom +-6 av 48 fack vid slaget och ett halvt slag bort
const band = [], NB = 48, PB = 6; function bandRad(f, now, anc, per) {
  const S = new Float64Array(NB * PB), N = new Float64Array(NB); for (let i = 0; i < f.onN; i++) { const j = (f.onPos - 1 - i + 1024) % 1024, t = f.onT[j]; if (now - t > 5000) break; const r = (t - anc) % per, b = Math.floor(((r < 0 ? r + per : r) / per) * NB) % NB; N[b]++; for (let k = 0; k < PB; k++) S[b * PB + k] += f.phV[j * PB + k]; }
  const rad = [+((now - EPOCH) / 1000).toFixed(2)]; for (let k = 0; k < PB; k++) { let mu = 0, mx = 0, a = 0, h = 0; for (let b = 0; b < NB; b++) { const v = N[b] ? S[b * PB + k] / N[b] : 0; mu += v; if (v > mx) mx = v; const d = b <= 24 ? b : 48 - b; if (d <= 6 && v > a) a = v; if (d >= 18 && v > h) h = v; } mu /= NB; const w = mu > 0 ? (mx / mu - 1) / mu : 0; rad.push(+(w * a).toFixed(3), +(w * h).toFixed(3), mu > 0 ? +(mx / mu).toFixed(2) : 0); } band.push(rad); }
{ }
const buf = new Float32Array(HOP); let lastRender = -1, idx0 = -1, last = false, h = 0;
for (let off = SK; off + HOP <= Math.min(n, maxS * SR); off += HOP, h++) {
  for (let i = 0; i < HOP; i++) buf[i] = d.readInt16LE(dataOff + (off + i) * 2) / 32768;
  const tS = off / SR, ms = EPOCH + tS * 1000; tNow = tS; an.setVirtualClock(tS * 1000); Date.now = () => ms; performance.now = () => tS * 1000;
  const f = hopp.analys(buf); hopp.koppla(f);
  if (f.kick) kickar.push(+tS.toFixed(4)); if (f.kickAtMs > 0) kickAt.push(+((f.kickAtMs - EPOCH) / 1000).toFixed(5));
  const l = hasBeat(f); if (l) { const ix = beatIndex(f, ms); if (last && ix > idx0) slag.push([+tS.toFixed(3), ix, dir.val.takt ? 1 : 0]); idx0 = ix; } last = l;
  { const g = f.bpm > 40; if (g !== gridPa) { gridPa = g; hand.push([+tS.toFixed(3), g ? "rutnat" : "slapp", 0]); } if (feed.boundSeen !== gr0) { gr0 = feed.boundSeen; hand.push([+tS.toFixed(3), "grans", feed.sure ? 1 : 0]); }
    for (let i = 0; i < RAKN.length; i++) if (feed[RAKN[i]] !== rk[i]) { rk[i] = feed[RAKN[i]]; hand.push([+tS.toFixed(3), RAKN[i], rk[i]]); } }
  if (h % 8 === 0) klocka.push([+tS.toFixed(3), +f.bpm.toFixed(3), f.bpm > 40 ? +((f.beatPhaseMs - EPOCH) / 1000).toFixed(4) : 0, +f.bpmConfidence.toFixed(3), dir.val.takt ? 1 : 0, +feed.tempoBpm.toFixed(3), +feed.tgClear.toFixed(3), +Math.max(0, (feed.freshTo - ms) / 1000).toFixed(2), feed.first ? 1 : 0, feed.sure ? 1 : 0, feed.tgR, +feed.octR.toFixed(2), feed.octHi ? 1 : 0, f.silent ? 1 : 0, +(an.bodyUnderDb ?? 0).toFixed(1), Math.round(an.quietMs ?? 0), feed.gridCoasting ? 1 : 0, feed.barOff, +f.beatTrust.toFixed(3), +feed.phLag.toFixed(1), feed.brkFrom > 0 && feed.brkArm ? 1 : 0]);
  if (h % 8 === 0) rader.push([+tS.toFixed(3), +f.bpm.toFixed(2), +f.bpmConfidence.toFixed(3), +f.beatTrust.toFixed(3), dir.val.takt ? 1 : 0, f.sectionTier, f.dropCount, f.miniDropCount, +f.bassEnergy.toFixed(3), f.silent ? 1 : 0]);
  if (!sekt.length || sekt[sekt.length - 1][1] !== f.section) sekt.push([+tS.toFixed(2), f.section]);
  if (!f.kick && ms - lastRender < STEP_MS && lastRender >= 0) continue; lastRender = ms;
  const u = rendera(f); if (!u) continue; let s = 0; for (let i = 0; i < u.length; i++) s += u[i]; ljus.push([+tS.toFixed(3), s]);
}
writeFileSync(ut, JSON.stringify({ dist, wav, sek: +tNow.toFixed(1), granser, slag, kickar, kickAt, rader, sekt, ljus, KF, klocka, hand, fas, band, ater, aterSamma }));
process.stdout.write(`${ut}: ${tNow.toFixed(0)} s, kick ${kickar.length}, slag ${slag.length}\n`);
