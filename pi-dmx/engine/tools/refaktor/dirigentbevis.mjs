// BEVIS FÖR DIRIGENTEN (12-25): node tools/refaktor/dirigentbevis.mjs <före-dist> <efter-dist> [antal frön] [rutor] [första frö]. Två dirigenter sida vid sida på slumpade låtar;
// varje fält i valet och varje loggrad jämförs i varje ruta. 15 frön à 40 000 rutor tar ca 15 s. Sökvägarna ska vara hela.
import { pathToFileURL } from "node:url"; const [a, b, nf = 40, nr = 40000, f0 = 0] = process.argv.slice(2); const ut = console.log;
const H = async (d) => { const D = pathToFileURL(d + "/").href; return { K: (await import(D + "kedjan/dmxDirigent.js")).DmxDirigent, cfg: (await import(D + "config.js")).defaultConfig, keys: (await import(D + "effects/registry.js")).EFFECT_KEYS, q: await import(D + "quiet.js") }; };
const A = await H(a), B = await H(b); let logg = []; console.log = (...x) => logg.push(x.join(" ")); let byten = 0, drops = 0, rad = 0; const kn = {}, tack = {};
for (let fro = +f0; fro < +f0 + +nf; fro++) {
  let s = fro * 7919 + 1; const R = () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, P = (p) => R() < p, V = (l) => l[Math.floor(R() * l.length)];
  const mk = (X) => { const c = JSON.parse(JSON.stringify(X.cfg)); Object.assign(c, { mode: "smart", energyDrivesMode: true, drop: true, miniDrop: true, rotation: {} }); return c; }; const ca = mk(A), cb = mk(B), da = new A.K(ca), db = new B.K(cb), bada = (f) => { f(ca); f(cb); };
  if (P(.4)) { const pr = R(); for (const k of A.keys) if (P(pr)) bada((c) => { c.rotation[k] = false; }); }
  const f = { bpm: 120, bpmConfidence: 1, beatTrust: 1, beatPhaseMs: 0, dropCount: 0, dropDemoted: 0, dropSpaced: 0, dropMiniBack: 0, dropBuildCount: 0, miniDropCount: 0, stopCount: 0, stopS: 1, nearDropDb: 0, nearDipDb: 10, liftDb: 0, section: "low", sectionBars: 0, intensity: .5, intensityHold: .4, buildUp: 0, profile: { punch: .8, bass: .3, bright: .45, beat: .9, bassline: .3 } };
  let t = 10000 + R() * 1e4, stund = 0, delad = false;
  for (let i = 0; i < +nr; i++) { const dt = V([5, 25, 25, 25, 40]); t += dt; const T = 1.7e12 + t;
    if (fro % 5 === 4) f.section = ""; else if (P(.004)) { f.section = V(["intro", "low", "low", "build", "build", "high", "high", "break", P(.1) ? "" : "low"]); f.sectionBars = 0; } if (P(.01)) f.sectionBars = V([0, 1, 4]);
    if (P(.002)) f.dropCount++; if (P(.0015)) f.dropDemoted++; if (P(.001)) f.dropSpaced++; if (P(.004)) f.dropMiniBack++; if (P(.002)) f.dropBuildCount++; if (P(.003)) f.miniDropCount++; if (P(.002)) f.stopCount++;
    f.nearDropDb = P(.004) ? 10 + R() * 15 : 0; f.liftDb = P(.01) ? 12 : 0; if (P(.005)) f.intensityHold = R(); if (P(.01)) f.intensity = P(.3) ? 1 : R(); if (P(.01)) f.buildUp = P(.4) ? 0 : R();
    if (P(.002)) { f.bpm = P(.1) ? 0 : 80 + R() * 80; } if (P(.003)) f.bpmConfidence = P(.3) ? 0 : 1; if (P(.003)) f.beatTrust = R(); if (P(.003)) f.beatPhaseMs = T - R() * 500; if (P(.003)) for (const k in f.profile) f.profile[k] = R();
    if (P(.0004)) bada((c) => { c.mode = c.mode === "smart" ? V.fast ?? "blackout" : "smart"; }); if (P(.0002)) { const m = V(["wave", "party", "blackout", "smart"]); bada((c) => { c.mode = m; }); }
    if (P(.0003)) { stund = V([0, 0, 1, 3]); const d = P(.5), m = P(.5); bada((c) => { c.drop = d; c.miniDrop = m; }); } if (P(.0002)) { const e = P(.7); bada((c) => { c.energyDrivesMode = e; }); } if (P(.0002)) delad = !delad;
    if (P(.0008)) { logg = []; da.softenRange(); const l = logg; logg = []; db.softenRange(); if (l.join() !== logg.join()) { ut("OLIKA latgrans", fro, i); process.exit(1); } }
    const info = { frame: f, nu: t, vagg: T, dt: dt / 1000, dtT: 1, stund, delad }; const las = (d) => { logg = []; let v; try { v = d.valj(info); } catch (e) { return "KAST " + e.message; } return JSON.stringify([v.effekt, v.lookNr, v.palett, v.kulor, v.fart, v.drop, v.mini, v.dropBangUntil, v.dropLiftUntil, v.miniBangUntil, v.miniLiftUntil, v.miniFore, v.takt, d.switchWhy, d.switchCount, d.switchKnippa, d.nearCount, d.liftCount, logg]); };
    const c0 = da.switchCount, x = las(da), y = las(db); rad++; if (x !== y) { ut("OLIKA frö", fro, "ruta", i, "\n", x, "\n", y); process.exit(1); } if (da.switchCount !== c0) { byten++; kn[da.switchKnippa] = (kn[da.switchKnippa] ?? 0) + 1; }
  } }
ut(`FUZZ OK: ${rad} rutor, ${byten} lookbyten lika. ${JSON.stringify(kn)}`); process.exit(0);
