/**
 * KONSERTREPLAY (2026-10-11 kväll, analysen av konsertläget efter ladan): kör en långinspelning (lang-*.wav) genom analysatorn +
 * effektmotorn som concertBench (ladans config, beatFeed, låtgränser) och skriver en tidslinje i 10 Hz med det showen GÖR:
 *   look, orsak (switchWhy), sektion, intensitet, ljus (medel 0..1), tända lampor, drop/nästan-drop/lyft/minidrop-look/build-landning.
 *   (+ 'pal' = palettindex, kulörfamiljen; mäts med tools/rodTrad.mjs)
 * Jämförs med inspelningens events.json (det som hände live, med dåvarande kod) och ägarens markeringar.
 *   node tools/konsertReplay.mjs <wav> --json ut.json [--trace ut.f32]
 *  --trace (10-12, energikedjan): varje renderruta (40 Hz) som Float32 x 10: t, sektion (0 intro 1 low 2 build 3 high 4 break 5 annat),
 *  lampa 0..3 (starkaste kanalen efter kalibreringen, 0..1), bodyDb, diskant-dB (specAbs treble+air), drop-look (dropColEnv>0 eller
 *  minidrop-looken), energin (eBass). Mäts med tools/energiMatt.mjs.
 *  --bas-ref subkick (10-16): trace-kolumnen 'bas' = sub+kick (20-120 Hz, medel av sub- och kick-dB som DMX_BASS_SUBKICK) i stället för bodyDb.
 */
import { ladanCfg } from "./benchCfg.mjs";   // bänkens config = ladans (8 lampor, släckgräns, lead) - natt 11-14
import { readFileSync, writeFileSync } from "node:fs";
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const path = args.find((a) => a.endsWith(".wav"));
const { pathToFileURL } = await import("node:url");
const DIST = opt("--dist", null) ? pathToFileURL(opt("--dist") + "/").href : new URL("../dist/", import.meta.url).href;   // --dist: prova en patchad kopia
const { Analyser, createAnalyser } = await import(DIST + "analyser.js");
const { EffectEngine } = await import(DIST + "effects.js");
const { BeatFeed } = await import(DIST + "beatFeed.js");
const { defaultConfig, fixtureRoles } = await import(DIST + "config.js");
const { EFFECT_KEYS } = await import(DIST + "effects/registry.js");
const { Hopp } = await import(DIST + "hopp.js");   // MOTORNS KOPPLING PER HOPP (kedjan steg 1): låtgränsen, dropräknaren, taktvägen som index.ts
const d = readFileSync(path); const nSamples = (d.length - 44) >> 1;
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = Number(opt("--step", 25));   // --step 5 = som live (200 Hz)
const cfg = ladanCfg(defaultConfig);
cfg.mode = "smart"; cfg.energyDrivesMode = true; cfg.master = 1;   if (process.env.KR_MODE) cfg.mode = process.env.KR_MODE;   // KR_MODE=<look> (11-12): en fast look i stället för dirigenten - etikettens verkan på ljuset utan lookföljdens slump
cfg.rotation = {}; for (const k of EFFECT_KEYS) cfg.rotation[k] = true;
const lamps = cfg.fixtures.map((fx) => { const roles = fixtureRoles(fx), base = (fx.address ?? 1) - 1; const at = (r) => { const i = roles.indexOf(r); return i < 0 ? -1 : base + i; }; return { r: at("r"), g: at("g"), b: at("b"), dim: at("dim") }; });
// --delad-cfg (MÄTFÄLLA 47, 10-13): live får analysatorn MOTORNS cfg (index.ts createAnalyser(cfg)), så kickgrinden mot taktgridet
// och taktfasen (analyser.ts beatSrc.beat = cfg.beat) är PÅ live - med en egen kopia (bänkarnas standard) är cfg.beat alltid null där.
// DELNINGEN SOM LIVE (10-19): ladan kör den delade analysatorn delad (worker) - snabba sidan i motorns
// tråd med motorns cfg, långsamma (tempo/gridfas/sektion + taktvägen) i en worker. Här körs den som motorns inline-läge
// (createAnalyser 'inline': samma tråd, deterministiskt, taktvägen i långsamma sidan). --odelad = en analysator i en tråd med klockan i process().
const liveAnalyser = (c) => { if (!args.includes("--odelad")) return createAnalyser(c, "inline"); const a = new Analyser(c); a.clock = new BeatFeed(); return a; };
const an = liveAnalyser(args.includes("--delad-cfg") ? BeatFeed.analyserCfg(cfg) : ladanCfg(defaultConfig)); an.setGainLock(true, 1);
const LIVE_KICK = args.includes("--live-kick") || args.includes("--kick-onset"), KICK_ONSET = args.includes("--kick-onset");
const KON_THR = Number(opt("--kon-thr", 0.5)), KON_MIN = Number(opt("--kon-min", 0.05)); let konAvg = 0, konPrev = 0, konPrev2 = 0, konLast = -1e9, kickN = 0;
// Ritningen steg 2 (11-30): med --live-kick kickar kopplingen (hopp.js registerKick) som i motorn; byggen före steg 2 gör det inte, då gör verktyget det nedan.
let hoppKick = false;
const hopp = new Hopp(an, cfg, { softenRange: () => (rendera.dirigent ?? eng).softenRange(), noteTrack: () => LOG.push([+tNow.toFixed(2), 'LATGRANS']), registerKick: LIVE_KICK && !KICK_ONSET ? (s) => { hoppKick = true; rendera.kick(s); } : undefined });
Date.now = () => EPOCH; performance.now = () => 0;
const eng = new EffectEngine(cfg);
const rendera = await (await import("./kedjanVag.mjs")).motorVag(DIST + "effects.js", eng);   // MOTORNS VÄG (ritningen steg 5): render genom kedjan/motor.ts som index.ts (före steg 5: eng.render)
// KR_SEED (11-12, ljusdomarens spridning): dirigenten drar den MINST SPELADE av de bäst passande lookerna (pickLook), så ett annat
// 'tidigare i kväll' ger en annan lookföljd på SAMMA analys. Seed n > 0 ger var tredje look 60 s förspelad tid. Osatt/0 = som förr.
// KR_TOG=0|1 (11-12): lås dirigentens toggle-låt-beslut (manusTog, avgörs annars vid låtens FÖRSTA lookval) - skiljer ljusets kvalitet
// från slumpen i när det valet råkar tas. Osatt = som förr.
if (process.env.KR_TOG === '0' || process.env.KR_TOG === '1') { const v = process.env.KR_TOG === '1'; Object.defineProperty(eng, 'manusTog', { get: () => v, set: () => {} }); }
{ const sd = Number(process.env.KR_SEED || 0); if (sd > 0) EFFECT_KEYS.forEach((k, i) => { if ((i + sd) % 3 === 0) (rendera.dirigent ?? eng).lookPlayMs.set(k, Float64Array.of(60000)); }); }
let tNow = 0; const LOG = [];
console.log = (...a) => { const s = a.join(" "); if (/^\[dirigent\]/.test(s)) LOG.push([+tNow.toFixed(2), s.slice(11, 140)]); };
const buf = new Float32Array(HOP);
let lastRender = -1, lastRow = -1;
const TRACE = opt("--trace", null) ? [] : null; const TRACE_ALLA = args.includes("--trace-alla"); /* 11-15: lampa 4.. sist i varje rad (kolumn 10 och uppåt) - rytm.py läser alla åtta */ const REF_SK = opt("--bas-ref", "body") === "subkick"; const SEC = { intro: 0, low: 1, build: 2, high: 3, break: 4 };
// --slag (natt 10-25; 11-16: + frasläget lastBeatIdx % 16 per orsak, samma frasgräns som concertBench bytePaFras): var i takten landar varje lookbyte - på en taktklocka-tick (slaget), på ettan (beatIdx % 4 = 0, analysatorns
// barShift), och ms sedan senaste tick - per orsak (switchWhy). Skrivs till stdout, json:en ändras inte.
const SLAG = args.includes("--slag") ? new Map() : null; const SLAG_T = []; const SLAG_SW = [];   /* 11-16 kväll: varje lookbyte (t, orsak) exakt -> json 'switches' (frasdom.py) */   /* 11-16: taktklockans tick (t, beatIdx) -> json 'ticks' - jämförs med Beat This-ettorna (sektionLagHand.py) */ let slagTick = -1e12, slagLook = null;
const ROWS = [];   // [t, look, why, sec, int, light, nLit, drops, near, lift, miniLook, upgrades, bpm]
let acc = { light: 0, nLit: 0, n: 0, mini: 0, hi: 0, lo: 9, top: 0 };
for (let off = 0; off + HOP <= nSamples; off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = d.readInt16LE(44 + (off + i) * 2) / 32768;
  const tS = off / SR, ms = EPOCH + tS * 1000; tNow = tS;
  // MÄTFÄLLA 48 (10-13): analysatorns virtuella väggklocka är virtualEpoch (1,7e12) + det som skickas in - med EPOCH + t blev
  // kickAtMs/beatAnchorMs 1,7e12 ms före Date.now() (beatFeed/effekterna), så taktklockans fas efter varje tempobyte och
  // effekternas slag satt en godtycklig, tempoberoende bit från kickarna (128 BPM: 0,67 slag). Live är båda Date.now().
  // --epok-fel = gamla (felaktiga) vägen för jämförelse mot äldre json.
  an.setVirtualClock(args.includes("--epok-fel") ? ms : ms - EPOCH); Date.now = () => ms; performance.now = () => ms - EPOCH;
  hoppKick = false; const fr = hopp.analys(buf); hopp.koppla(fr);
  // --live-kick (natt 10-22, MÄTFÄLLA 52): live (index.ts) matar registerKick och renderar direkt (KICK-BYPASS) på frame.kick - bänkarna
  // gjorde det inte. --kick-onset: händelsen = onset.kick-toppen (lokalt max över --kon-thr x avklingande toppen, tau 2 s, minst 150 ms isär) i stället för frame.kick.
  let kickEv = false;
  if (LIVE_KICK) {
    if (KICK_ONSET) { const o = fr.onset.kick; konAvg = Math.max(o, konAvg * 0.99867); kickEv = konPrev > konPrev2 && konPrev >= o && konPrev > KON_THR * konAvg && konPrev > KON_MIN && ms - konLast > 150; if (kickEv) konLast = ms; konPrev2 = konPrev; konPrev = o; }
    else kickEv = !!fr.kick;
    if (kickEv) { if (!hoppKick) rendera.kick(0.4 + Math.min(1, fr.energy * 1.4) * 0.6); kickN++; }
  }
  if (!kickEv && ms - lastRender < STEP_MS && lastRender >= 0) continue;
  lastRender = ms; const u = rendera(fr); if (!u) continue;
  if (SLAG) { if ((eng.takt ?? eng).tickNow) { slagTick = ms; SLAG_T.push(+tS.toFixed(3), (eng.takt ?? eng).lastBeatIdx); } const lk = eng.getActiveMode(); if (lk !== slagLook) { if (slagLook !== null) { const w = (rendera.dirigent ?? eng).switchWhy || '-'; SLAG_SW.push(+tS.toFixed(3), w); const k = SLAG.get(w) ?? { n: 0, tick: 0, one: 0, after: [], fras: new Array(16).fill(0) }; k.n++; k.fras[((eng.lastBeatIdx % 16) + 16) % 16]++; if (eng.tickNow) { k.tick++; if ((eng.takt ?? eng).lastBeatIdx % 4 === 0) k.one++; } k.after.push(ms - slagTick); SLAG.set(w, k); } slagLook = lk; } }
  const lv = lamps.map((L) => Math.max(u[L.r] ?? 0, u[L.g] ?? 0, u[L.b] ?? 0) * (L.dim >= 0 ? u[L.dim] / 255 : 1));   // verkligt ljus = färg x dimmer
  if (TRACE) { const sa = fr.specAbs ?? {}; TRACE.push(tS, SEC[fr.section] ?? 5, lv[0] / 255, lv[1] / 255, lv[2] / 255, lv[3] / 255, REF_SK && sa.sub != null ? (20 * Math.log10(sa.sub + 1e-7) + 20 * Math.log10(sa.kick + 1e-7)) / 2 : fr.bodyDb ?? -90,
    20 * Math.log10((sa.treble ?? 0) + (sa.air ?? 0) + 1e-7), (eng.dropColEnv ?? 0) > 0.005 || ms < (rendera.dirigent ?? eng).miniBangUntil ? 1 : 0, eng.eBass ?? eng.eSm ?? 0); if (TRACE_ALLA) for (let i = 4; i < lv.length; i++) TRACE.push(lv[i] / 255); }
  { const L = lv.reduce((a, b) => a + b, 0) / (lv.length * 255), T = Math.max(...lv) / 255; acc.light += L; acc.top = (acc.top ?? 0) + T; if (T > acc.hi) acc.hi = T; if (T < acc.lo) acc.lo = T; }
  acc.nLit += lv.filter((x) => x > 0.3 * 255).length; acc.n++;   // hi/lo/top = ljusaste lampan
  if (ms < (rendera.dirigent ?? eng).miniBangUntil) acc.mini = 1;
  if (ms - lastRow >= 100) {
    lastRow = ms;
    ROWS.push([+tS.toFixed(2), eng.getActiveMode(), (rendera.dirigent ?? eng).switchWhy, fr.section ?? '', +(fr.intensity ?? 0).toFixed(2), +(acc.light / acc.n).toFixed(3), +(acc.nLit / acc.n).toFixed(1),
      fr.dropCount ?? 0, (rendera.dirigent ?? eng).nearCount ?? 0, (rendera.dirigent ?? eng).liftCount ?? 0, acc.mini, (rendera.dirigent ?? eng).buildUpgrades ?? 0, Math.round(fr.bpm ?? 0), +(fr.bodyDb ?? -90).toFixed(1), fr.miniDropCount ?? 0, +(fr.profile?.bassline ?? 0).toFixed(2), +acc.hi.toFixed(3), +acc.lo.toFixed(3), +((acc.top ?? 0) / acc.n).toFixed(3), (rendera.dirigent ?? eng).paletteIdx ?? -1,
      +(fr.bpmConfidence ?? 0).toFixed(2), +(eng.beatTrust ?? 0).toFixed(2), +(cfg.beat?.bpm ?? 0).toFixed(1), cfg.beat && cfg.beat.bpm > 40 && (cfg.beat.confidence ?? 0) >= 0.2 ? 1 : 0]);
    acc = { light: 0, nLit: 0, n: 0, mini: 0, hi: 0, lo: 9, top: 0 };
  }
}
const out = { wav: path, nLamps: lamps.length, columns: ['t', 'look', 'why', 'sec', 'int', 'light', 'nLit', 'drops', 'near', 'lift', 'miniLook', 'upgrades', 'bpm', 'bodyDb', 'aMini', 'bass', 'hi', 'lo', 'top', 'pal', 'conf', 'trust', 'cbpm', 'lock'], rows: ROWS, log: LOG, ...(SLAG ? { ticks: SLAG_T, switches: SLAG_SW } : {}) };
writeFileSync(opt("--json", "replay.json"), JSON.stringify(out));
if (TRACE) writeFileSync(opt("--trace"), Buffer.from(new Float32Array(TRACE).buffer));
if (SLAG) for (const [w, k] of [...SLAG].sort((x, y) => y[1].n - x[1].n)) { const af = [...k.after].sort((x, y) => x - y); process.stdout.write(`slag ${w}: ${k.n} byten, på slaget ${(100 * k.tick / k.n).toFixed(0)} %, på ettan ${(100 * k.one / k.n).toFixed(0)} %, ms efter slaget p50 ${af[af.length >> 1]?.toFixed(0)} p90 ${af[Math.floor(af.length * 0.9)]?.toFixed(0)}, frasgräns ±1 slag ${(100 * (k.fras[15] + k.fras[0] + k.fras[1]) / k.n).toFixed(0)} % (slump 19), slag i frasen ${k.fras.join(' ')}\n`); }
process.stdout.write(`${path}: ${ROWS.length} rader, ${LOG.length} loggrader${LIVE_KICK ? `, kickhändelser ${kickN}` : ""}\n`);
