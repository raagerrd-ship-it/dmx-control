// RÖKKVÄLL (natt 12-07, efter huvudsessionens rokprov.mjs 12-06): hela kedjan med röken påslagen och ladans tal; per puff tid + knippa, per drop om den fick rök.
// node tools/natt/rokkvall.mjs <dist> <tools-mapp> <wav> [sek] [moment]   (ROK_PAUS_MS=60000 provar en annan paus än ladans 2 min)
// RÖKPROV (12-06): dmxDump med röken påslagen. Räknar dirigentens drop/minidrop, beslutets knippor (rokVill/rokNara) och puffar på rökkanalen.
// node rokprov.mjs <dist> <tools-mapp> <wav> [sek] [moment]
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url";
const [dist, tools, wav, sekS, moment] = process.argv.slice(2);
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = 25, maxS = Number(sekS || 100000);
const d = readFileSync(wav); let p = 12, dataOff = 44, dataLen = d.length - 44;
while (p + 8 <= d.length) { const id = d.toString("ascii", p, p + 4), sz = d.readUInt32LE(p + 4); if (id === "data") { dataOff = p + 8; dataLen = sz > 0 ? Math.min(sz, d.length - p - 8) : d.length - p - 8; break; } p += 8 + sz + (sz & 1); }
const n = dataLen >> 1, samples = new Float32Array(n); for (let i = 0; i < n; i++) samples[i] = d.readInt16LE(dataOff + i * 2) / 32768;
const imp = (f) => import(pathToFileURL(dist + "/" + f).href);
const { Analyser } = await imp("analyser.js"); const { EffectEngine } = await imp("effects.js"); const { BeatFeed } = await imp("beatFeed.js");
const { defaultConfig } = await imp("config.js"); const { EFFECT_KEYS } = await imp("effects/registry.js"); const { Hopp } = await imp("hopp.js");
const cfg = JSON.parse(JSON.stringify(defaultConfig));
cfg.mode = "smart"; cfg.energyDrivesMode = true; cfg.beatPulse = true; cfg.master = 1; cfg.energyCeiling = true;
cfg.rotation = {}; for (const k of EFFECT_KEYS) cfg.rotation[k] = true;
for (const fx of cfg.fixtures) fx.cal = { off: 0, on: 16 };
const ADR = 100;
cfg.fog = { enabled: true, address: ADR, onDrop: true, burstMs: 300, cooldownMs: Number(process.env.ROK_PAUS_MS || 120000), level: 255, warmupMs: 600000, sprayMs: 0, bursts: 0 };   // ladans tal (adressen fri från lamporna)
if (moment) cfg.moment = moment;
let hoppKick = false;
const acfg = JSON.parse(JSON.stringify(defaultConfig)); const an = new Analyser(acfg); an.clock = new BeatFeed(); an.setGainLock(true, 1);
const hopp = new Hopp(an, cfg, { softenRange: () => (rendera.dirigent ?? eng).softenRange(), noteTrack: () => {}, registerKick: (s) => { hoppKick = true; rendera.kick(s); } });
Date.now = () => EPOCH; performance.now = () => 0;
const eng = new EffectEngine(cfg); console.log = () => {};
const rendera = await (await import(pathToFileURL(tools + "/kedjanVag.mjs").href)).motorVag(pathToFileURL(dist + "/effects.js").href, eng);
const buf = new Float32Array(HOP); let lastRender = -1, frames = 0, fogPrev = 0;
const tid = (ms) => { const s = ms / 1000; return String(Math.floor(s / 60)).padStart(2, "0") + ":" + (s % 60).toFixed(1).padStart(4, "0"); };
const KN = ["DROP", "KNAPP", "EFFEKT", "HMINI", "HREFR"], puffS = [], puffKn = [], dropS = [], miniS = []; let villPrev = 0;
const vill = [0, 0, 0, 0, 0], nara = [0, 0, 0, 0, 0], puffar = [], drops = [], minis = [];
for (let off = 0; off + HOP <= Math.min(n, maxS * SR); off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = samples[off + i];
  const rel = off / SR * 1000, ms = EPOCH + rel; an.setVirtualClock(process.env.ROK_EPOKFEL ? ms : rel);   /* MÄTFÄLLA 48 rättad 12-08 (talen 12-07 mättes med felet; ROK_EPOKFEL=1 = som då) */ Date.now = () => ms; performance.now = () => ms - EPOCH;
  hoppKick = false; const fr = hopp.analys(buf); hopp.koppla(fr);
  const kick = !!fr.kick; if (kick && !hoppKick) rendera.kick(0.4 + Math.min(1, fr.energy * 1.4) * 0.6);
  if (!kick && ms - lastRender < STEP_MS && lastRender >= 0) continue; lastRender = ms;
  const u = rendera(fr); if (!u) continue; frames++;
  const lj = eng.ljus, v = rendera.dirigent?.val;
  if (lj) for (let i = 0; i < 5; i++) { if ((lj.rokVill >> i) & 1) vill[i]++; if ((lj.rokNara >> i) & 1) nara[i]++; }
  if (v?.drop) drops.push(tid(rel)); if (v?.mini) minis.push(tid(rel));
  const f = u[ADR - 1]; if (f > 0 && fogPrev === 0) { const m = lj ? (lj.rokVill | villPrev) : 0; puffar.push(tid(rel)); puffS.push(rel / 1000); puffKn.push(KN.filter((_, i) => (m >> i) & 1).join("+") || "?"); } fogPrev = f; villPrev = lj ? lj.rokVill : 0;
  if (v?.drop) dropS.push(rel / 1000); if (v?.mini) miniS.push(rel / 1000);
}
const uniq = (a) => a.filter((t, i) => i === 0 || t - a[i - 1] > 1); const dU = uniq(dropS), mU = uniq(miniS);
const medRok = dU.filter((t) => puffS.some((p) => p >= t - 0.1 && p - t < 1.5)).length;
process.stdout.write(JSON.stringify({ dropUnika: dU.length, dropMedRok: medRok, miniUnika: mU.length, puffKnippor: puffKn, puffS: puffS.map((x) => +x.toFixed(1)), dropS: dU.map((x) => +x.toFixed(1)), wav: wav.split(/[\\/]/).pop(), sek: Math.round(Math.min(n, maxS * SR) / SR), frames, harLjus: !!eng.ljus, harVal: !!rendera.dirigent?.val,
  drops: drops.length,  minis: minis.length, "vill[DROP,KNAPP,EFFEKT,HMINI,HREFR]": vill, nara, puffar: puffar.length, puffTider: puffar, bursts: cfg.fog.bursts }) + "\n");
