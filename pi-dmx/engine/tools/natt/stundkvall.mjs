// STUNDKVÄLL (natt 12-08, efter ladan24: knapparna Fest / Förfest / Middag-Tal skriver golv, tak, uttoning, drop, minidrop): hela kedjan
// på 8 lampor (ladans rigg) med stunden tryckt genom pressMoment (samma väg som knappen). Per fil och stund: lookarna (tid, byten, tier),
// ljuset på en tänd lampa (starkaste kanalen, DMX), släckt lamptid, hela riggen svart, riggens svängning per sekund, hårda uppsteg,
// drop/minidrop som dirigenten tänder, strobe-kanalen. Bara mätning - ändrar inget.
// node tools/natt/stundkvall.mjs <dist> <tools-mapp> <wav> <fest|forfest|middag> [sek]
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const [dist, tools, wav, moment, sekS] = process.argv.slice(2);
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = 25, maxS = Number(sekS || 100000);
const d = readFileSync(wav); let p = 12, dataOff = 44, dataLen = d.length - 44;
while (p + 8 <= d.length) { const id = d.toString("ascii", p, p + 4), sz = d.readUInt32LE(p + 4); if (id === "data") { dataOff = p + 8; dataLen = sz > 0 ? Math.min(sz, d.length - p - 8) : d.length - p - 8; break; } p += 8 + sz + (sz & 1); }
const n = dataLen >> 1, samples = new Float32Array(n); for (let i = 0; i < n; i++) samples[i] = d.readInt16LE(dataOff + i * 2) / 32768;
const imp = (f) => import(pathToFileURL(dist + "/" + f).href);
const { Analyser } = await imp("analyser.js"); const { EffectEngine } = await imp("effects.js"); const { BeatFeed } = await imp("beatFeed.js");
const { defaultConfig } = await imp("config.js"); const { EFFECT_KEYS, EFFECT_MAP } = await imp("effects/registry.js"); const { Hopp } = await imp("hopp.js");
const { pressMoment } = await imp("moment.js");
const cfg = JSON.parse(JSON.stringify(defaultConfig));
cfg.mode = "smart"; cfg.energyDrivesMode = true; cfg.beatPulse = true; cfg.master = 1; cfg.energyCeiling = true;
cfg.rotation = {}; for (const k of EFFECT_KEYS) cfg.rotation[k] = true;
cfg.fixtures = Array.from({ length: 8 }, (_, i) => ({ name: "Par " + (i + 1), address: 1 + 7 * i, preset: "rgb7" }));   // ladans 8 lampor, 1-56
for (const fx of cfg.fixtures) fx.cal = { off: 0, on: 16 };
const TRYCK = process.env.STUND_TRYCK ? Number(process.env.STUND_TRYCK) : -1;   // STUND_TRYCK=<s>: festen går, knappen trycks vid <s>; svaret = hur länge festens look står kvar
if (moment && moment !== "fest" && TRYCK < 0) pressMoment(cfg, moment);
if (process.env.STUND_FADE) cfg.fadeMinS = Number(process.env.STUND_FADE);   // natt 12-11: ratten Uttoning dragen efter knapptrycket (samma fält som /setup)
if (process.env.STUND_TAK) cfg.utTak = Number(process.env.STUND_TAK);   // natt 12-13: ratten Tak dragen efter knapptrycket (isär: vad i ett läge som kostar takt, taket eller uttoningen)
const TAKT = !!process.env.STUND_TAKT, lMin = new Float64Array(8).fill(1e9), lMax = new Float64Array(8), taktLook = new Map(); let taktSek = -1, taktLk = "";   // STUND_TAKT=1: svängning per LAMPA och sekund, per look (fältet taktLook)
// STUND_BIND=<ms> (natt 12-12): taktbundenhet per look - andel av ljusets UPPSTEG (summa DMX över lamporna) som faller inom +-<ms> från en kick i analysatorn,
// mot andelen av TIDEN som ligger i samma fönster (slumpen). lyft = uppstegsandel / tidsandel: 1 = ljuset bryr sig inte om kicken. Fältet taktBind.
const BIND = Number(process.env.STUND_BIND || 0), bRel = [], bStig = [], bLook = [], bKick = []; let stigRuta = 0;
let tryckt = false, tryckLook = "", tryckTier = "";
let hoppKick = false;
const acfg = JSON.parse(JSON.stringify(defaultConfig)); const an = new Analyser(acfg); an.clock = new BeatFeed(); an.setGainLock(true, 1);
const hopp = new Hopp(an, cfg, { softenRange: () => (rendera.dirigent ?? eng).softenRange(), noteTrack: () => {}, registerKick: (s) => { hoppKick = true; rendera.kick(s); } });
Date.now = () => EPOCH; performance.now = () => 0;
const eng = new EffectEngine(cfg); console.log = () => {};
const rendera = await (await import(pathToFileURL(tools + "/kedjanVag.mjs").href)).motorVag(pathToFileURL(dist + "/effects.js").href, eng);
const buf = new Float32Array(HOP); let lastRender = -1, frames = 0;
const L = 8, prev = new Float64Array(L), tand = [], steg = [];   // tand = starkaste kanalen på varje tänd lampa (histogram 0..255)
const hist = new Uint32Array(256); let lampRutor = 0, slackt = 0, svartRutor = 0, svartNu = 0, svartLangst = 0, hardaSteg = 0, strobe = 0;
let sekIdx = -1, sekMin = 0, sekMax = 0; const sving = [];
const lookS = new Map(); let look = "", lookStart = 0, byten = 0; const hall = []; let drops = 0, minis = 0, dropPrev = false, miniPrev = false, dropLookRutor = 0;
let lastRel = 0, svartFran = 0, svartLook = "", svartNiva = 0; const svarta = [];   // svarta sträckor >= 5 s: [start s, längd s, look, ingångens nivå]
for (let off = 0; off + HOP <= Math.min(n, maxS * SR); off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = samples[off + i];
  const rel = off / SR * 1000, ms = EPOCH + rel; an.setVirtualClock(process.env.STUND_EPOKFEL ? ms : rel);   // MÄTFÄLLA 48: analysatorn får t, inte EPOCH + t (dmxDump-familjen har felet kvar: basnotens ålder blir -1,7e9 s och droppar ger NaN = svart rigg; STUND_EPOKFEL=1 visar det)
  Date.now = () => ms; performance.now = () => ms - EPOCH;
  hoppKick = false; const fr = hopp.analys(buf); hopp.koppla(fr);
  const kick = !!fr.kick; if (BIND && kick) bKick.push(rel); if (kick && !hoppKick) rendera.kick(0.4 + Math.min(1, fr.energy * 1.4) * 0.6);
  if (ms - lastRender < STEP_MS && lastRender >= 0) continue; lastRender = ms;
  if (TRYCK >= 0 && !tryckt && rel >= TRYCK * 1000) { tryckt = true; tryckLook = String(rendera.dirigent?.val?.effekt ?? ""); tryckTier = EFFECT_MAP.get(tryckLook)?.tier ?? "?"; pressMoment(cfg, moment); }
  if (tryckt) { const lk = String(rendera.dirigent?.val?.effekt ?? ""), ti = EFFECT_MAP.get(lk)?.tier ?? "?";
    if (lk !== tryckLook || rel >= (TRYCK + 400) * 1000 || off + 2 * HOP > n) { process.stdout.write(JSON.stringify({ wav: wav.split(/[\/]/).pop().slice(15, 21), stund: moment, tryck: TRYCK, lookVidTryck: tryckLook, tier: tryckTier, starKvarS: +(rel / 1000 - TRYCK).toFixed(1), nyLook: lk, nyTier: ti }) + String.fromCharCode(10)); process.exit(0); } }
  const u = rendera(fr); if (!u) continue; frames++;
  const dt = (rel - lastRel) / 1000; lastRel = rel;
  if (rel < 15000) continue;
  if (process.env.STUND_SPAR && frames % 200 === 0 && rel / 1000 >= Number(process.env.STUND_SPAR)) process.stderr.write(JSON.stringify({ t: +(rel / 1000).toFixed(1), look: rendera.dirigent?.val?.effekt, niva: +(fr.level ?? 0).toFixed(3), tyst: fr.silent, sek: fr.section, u: Array.from(u.slice(0, 14)), ljus: eng.ljus ? Object.fromEntries(Object.entries(eng.ljus).filter(([k, x]) => typeof x === "number" || typeof x === "boolean")) : null }) + String.fromCharCode(10));   // analysatorns uppvärmning (mätfälla 44)
  let sum = 0, nagon = false;
  for (let k = 0; k < L; k++) {
    const b = k * 7, m = Math.max(u[b], u[b + 1], u[b + 2]);
    lampRutor++; if (m === 0) slackt++; else { hist[m]++; nagon = true; }
    if (m - prev[k] >= 30) hardaSteg++;
    if (BIND && m > prev[k]) stigRuta += m - prev[k];
    prev[k] = m; sum += m; if (u[b + 4] > 0) strobe++;
  }
  if (!nagon) { if (svartNu === 0) svartFran = rel; svartRutor++; svartNu += dt; if (svartNu > svartLangst) svartLangst = svartNu; } else { if (svartNu >= 5) svarta.push([+(svartFran / 1000).toFixed(1), +svartNu.toFixed(1), svartLook, +svartNiva.toFixed(3)]); svartNu = 0; }
  if (!nagon) { svartLook = String(rendera.dirigent?.val?.effekt ?? ""); svartNiva = fr.level ?? fr.energy ?? 0; }
  if (BIND) { bRel.push(rel); bStig.push(stigRuta); bLook.push(String(rendera.dirigent?.val?.effekt ?? "")); stigRuta = 0; }
  const medel = sum / L, si = Math.floor(rel / 1000);
  if (TAKT) { if (si !== taktSek) { if (taktSek >= 0 && taktLk) { let a = taktLook.get(taktLk); if (!a) taktLook.set(taktLk, a = []); let sv = 0, nn = 0; for (let k = 0; k < L; k++) { if (lMax[k] > 0) { sv += lMax[k] - lMin[k]; nn++; } } if (nn) a.push(sv / nn); }
      taktSek = si; lMin.fill(1e9); lMax.fill(0); taktLk = String(rendera.dirigent?.val?.effekt ?? ""); }
    for (let k = 0; k < L; k++) { const m = prev[k]; if (m < lMin[k]) lMin[k] = m; if (m > lMax[k]) lMax[k] = m; } }
  if (si !== sekIdx) { if (sekIdx >= 0) sving.push(sekMax - sekMin); sekIdx = si; sekMin = sekMax = medel; } else { if (medel < sekMin) sekMin = medel; if (medel > sekMax) sekMax = medel; }
  const dir = rendera.dirigent, v = dir?.val, lk = String(v?.effekt ?? dir?.smartMode ?? "");
  if (lk !== look) { if (look) { hall.push((rel - lookStart) / 1000); byten++; } look = lk; lookStart = rel; }
  lookS.set(lk, (lookS.get(lk) ?? 0) + dt);
  if (v?.drop && !dropPrev) drops++; dropPrev = !!v?.drop; if (v?.mini && !miniPrev) minis++; miniPrev = !!v?.mini;
  if (v && v.dropBangUntil > ms) dropLookRutor++;
}
if (svartNu >= 5) svarta.push([+(svartFran / 1000).toFixed(1), +svartNu.toFixed(1), svartLook, +svartNiva.toFixed(3)]);
function bind() { const m = new Map(); let j = 0;   // [look, sek, uppsteg DMX per s (alla lampor), andel av uppstegen vid kick %, andel av tiden vid kick %, lyft, kickar per s]
  for (let i = 0; i < bRel.length; i++) { const t = bRel[i]; while (j < bKick.length && bKick[j] < t - BIND) j++;
    const nara = j < bKick.length && bKick[j] <= t + BIND; let a = m.get(bLook[i]); if (!a) m.set(bLook[i], a = [0, 0, 0, 0, 0]);
    a[0]++; a[1] += bStig[i]; if (nara) { a[2] += bStig[i]; a[3]++; } }
  j = 0; while (j < bKick.length && bRel.length && bKick[j] < bRel[0] - STEP_MS) j++; for (let i = 0; i < bRel.length; i++) { while (j < bKick.length && bKick[j] < bRel[i]) { m.get(bLook[i])[4]++; j++; } }
  return [...m.entries()].map(([k, a]) => [k, Math.round(a[0] * STEP_MS / 1000), +(a[1] / (a[0] * STEP_MS / 1000)).toFixed(1), +(100 * a[2] / Math.max(1, a[1])).toFixed(1), +(100 * a[3] / a[0]).toFixed(1), +((a[2] / Math.max(1, a[1])) / Math.max(1e-9, a[3] / a[0])).toFixed(2), +(a[4] / (a[0] * STEP_MS / 1000)).toFixed(2)]).sort((x, y) => y[1] - x[1]); }
const pct = (h, q) => { let tot = 0; for (const x of h) tot += x; let a = 0; for (let i = 0; i < 256; i++) { a += h[i]; if (a >= tot * q) return i; } return 0; };
const med = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const sek = Math.round(Math.min(n, maxS * SR) / SR), min = (sek - 15) / 60;
const lookar = [...lookS.entries()].sort((a, b) => b[1] - a[1]).map(([k, s]) => [k, Math.round(s), EFFECT_MAP.get(k)?.tier ?? "?"]);
process.stdout.write(JSON.stringify({ wav: wav.split(/[\\/]/).pop(), stund: moment, sek, golv: cfg.utGolv, tak: cfg.utTak, uttoning: cfg.fadeMinS, drop: cfg.drop, mini: cfg.miniDrop,
  tandMedian: pct(hist, 0.5), tandP95: pct(hist, 0.95), tandMax: pct(hist, 1), slacktPct: +(100 * slackt / lampRutor).toFixed(1), svartPct: +(100 * svartRutor / (lampRutor / L)).toFixed(1), svartLangstS: +svartLangst.toFixed(1),
  svingMedian: +med(sving).toFixed(1), svingP90: +([...sving].sort((a, b) => a - b)[Math.floor(sving.length * 0.9)] ?? 0).toFixed(1), hardaStegPerMin: +(hardaSteg / min).toFixed(1), strobeRutor: strobe,
  dropTanda: drops, miniTanda: minis, dropLookPct: +(100 * dropLookRutor / (lampRutor / L)).toFixed(1), byten, bytenPerMin: +(byten / min).toFixed(2), hallMedianS: +med(hall).toFixed(1), hallKortastS: +(hall.length ? Math.min(...hall) : 0).toFixed(1),
  ...(TAKT ? { taktLook: [...taktLook.entries()].map(([k, a]) => [k, a.length, +med(a).toFixed(1), EFFECT_MAP.get(k)?.tier ?? "?"]).sort((x, y) => y[1] - x[1]) } : {}),
  ...(BIND ? { taktBind: bind() } : {}),
  svarta, unika: lookar.length, ejLugn: lookar.filter((x) => x[2] !== "lugn").map((x) => x[0] + " " + x[1] + " s"), lookar }) + "\n");
