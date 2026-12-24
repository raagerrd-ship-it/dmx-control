// PULSMÄTT (2026-12-19, "en puls, två starter"): kör analysator + motor ur <dist> över en wav (samma koppel som dmxDump.mjs) och skriver
// en rad per renderad ruta: tid (ms), summan av lampornas kanaler (0..1 per kanal), basens energi, kick, analysatorns lås, dirigentens nyckel takt, effekten. PM_AV="från-till" (ms) tvingar
// takten av i motorn under fönstret (kräver kroken i bänkbygget: globalThis.__AV i effects.js). DUMP_MODE=<effekt> låser en effekt.
//   node tools/pulsMatt.mjs <dist> <wav> <ut.json> [sek]
import { readFileSync, writeFileSync } from "node:fs"; import { createHash } from "node:crypto"; import { pathToFileURL } from "node:url";
const [dist, wav, ut, sekS] = process.argv.slice(2);
const SR = 48000, HOP = 128, EPOCH = 1700000000000, STEP_MS = 25, maxS = Number(sekS || 120);
const d = readFileSync(wav); let p = 12, dataOff = 44, dataLen = d.length - 44;
while (p + 8 <= d.length) { const id = d.toString("ascii", p, p + 4), sz = d.readUInt32LE(p + 4); if (id === "data") { dataOff = p + 8; dataLen = sz > 0 ? Math.min(sz, d.length - p - 8) : d.length - p - 8; break; } p += 8 + sz + (sz & 1); }
const n = dataLen >> 1, samples = new Float32Array(n); for (let i = 0; i < n; i++) samples[i] = d.readInt16LE(dataOff + i * 2) / 32768;
const imp = (f) => import(pathToFileURL(dist + "/" + f).href);
const { Analyser } = await imp("analyser.js"); const { EffectEngine } = await imp("effects.js"); const { BeatFeed } = await imp("beatFeed.js");
const { defaultConfig, fixtureRoles } = await imp("config.js"); const { EFFECT_KEYS } = await imp("effects/registry.js"); const { Hopp } = await imp("hopp.js");
const cfg = JSON.parse(JSON.stringify(defaultConfig));
cfg.mode = process.env.DUMP_MODE || "smart"; cfg.energyDrivesMode = true; cfg.beatPulse = true; cfg.master = 1; cfg.energyCeiling = true;
cfg.rotation = {}; for (const k of EFFECT_KEYS) cfg.rotation[k] = true;
for (const fx of cfg.fixtures) fx.cal = { off: 0, on: 16 };
const lamps = cfg.fixtures.map((fx) => { const roles = fixtureRoles(fx), base = fx.address - 1; return roles.map((_, i) => base + i); });
if (process.env.PM_AV) globalThis.__AV = process.env.PM_AV.split("-").map(Number);
let hoppKick = false;
const an = new Analyser(JSON.parse(JSON.stringify(defaultConfig))); an.clock = new BeatFeed(); an.setGainLock(true, 1);
const hopp = new Hopp(an, cfg, { softenRange: () => (rendera.dirigent ?? eng).softenRange(), noteTrack: () => {}, registerKick: (s) => { hoppKick = true; rendera.kick(s); } });
Date.now = () => EPOCH; performance.now = () => 0;
const eng = new EffectEngine(cfg); console.log = () => {};
const rendera = await (await import("./kedjanVag.mjs")).motorVag(pathToFileURL(dist + "/effects.js").href, eng);
const H = createHash("md5"); let lastRender = -1; const buf = new Float32Array(HOP), rows = [];
for (let off = 0; off + HOP <= Math.min(n, maxS * SR); off += HOP) {
  for (let i = 0; i < HOP; i++) buf[i] = samples[off + i];
  const ms = EPOCH + off / SR * 1000; an.setVirtualClock(ms - EPOCH); Date.now = () => ms; performance.now = () => ms - EPOCH;
  hoppKick = false; const fr = hopp.analys(buf); hopp.koppla(fr);
  const kick = !!fr.kick; if (kick && !hoppKick) rendera.kick(0.4 + Math.min(1, fr.energy * 1.4) * 0.6);
  if (!kick && ms - lastRender < STEP_MS && lastRender >= 0) continue; lastRender = ms;
  const u = rendera(fr); if (!u) continue;
  let s = 0; for (const chs of lamps) for (const c of chs) s += u[c];
  H.update(Buffer.from(lamps.flat().map((c) => u[c])));
  rows.push([+(ms - EPOCH).toFixed(1), +(s / 255).toFixed(3), +(fr.bassEnergy ?? 0).toFixed(3), kick ? 1 : 0, fr.bpm > 40 && fr.bpmConfidence >= 0.2 ? 1 : 0, rendera.dirigent?.val?.takt ? 1 : 0, String(rendera.dirigent?.val?.effekt ?? '')]);
}
writeFileSync(ut, JSON.stringify({ md5: H.digest("hex"), rows }));
process.stdout.write(`${rows.length} rutor\n`);
