// EFFEKTKARTORNA på /setup (Showen, Effekter, info-knappen): åtta lampor uppifrån och ner, 16 slag från vänster till höger, efter hela
// kedjan med dimmer. Varje effekt låses på ladans egen musik från ett parti den är gjord för. Alla med samma parti har samma musik.
//   node tools/effektkartor/rita.mjs <dist> <mapp med ladan-2026-11-13 och ladan-2026-11-14>      skriver public/effektkartor.json
// Kör om när en effekt har ändrats eller lagts till. Tar cirka en halv minut. Inget här körs på boxen.
import { closeSync, openSync, readSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { join, resolve } from "node:path";
import { spawn } from "node:child_process";
import { deflateSync, crc32 } from "node:zlib";

/** Var musiken hämtas, i den ordning en effekt väljer: refrängen först om den spelas där. Sekunder in i inspelningen: analysatorn lyssnar
 *  från start, kartan börjar vid fran. Partiet beror på vad analysatorn hört, så flyttas start kan partiet bli ett annat (ritaren säger till). */
const PARTIER = {
  high: { namn: "en refräng", wav: "ladan-2026-11-13/lang-20261113T160345.wav", start: 240, fran: 327 },
  low: { namn: "en vers", wav: "ladan-2026-11-13/lang-20261113T160345.wav", start: 340, fran: 401 },
  build: { namn: "en uppbyggnad", wav: "ladan-2026-11-14/lang-20261114T193040.wav", start: 32, fran: 108 },
  break: { namn: "ett break", wav: "ladan-2026-11-13/lang-20261113T172432-lagad.wav", start: 540, fran: 560.9 },
  intro: { namn: "ett intro", wav: "ladan-2026-11-14/lang-20261114T200719.wav", start: 430, fran: 485.8 },
};
const SEK = 10, SLAG = 16, BILDER_S = 50, SR = 48000, HOP = 128, LAST = 25;   // LAST = så länge motorn gått när kartan börjar, partiet ska hinna börja

/** En liten PNG: en rad per lampa, en kolumn per bild. Roten ur värdet är ungefär vad ögat ser. */
function png(rutor, n) {
  const ra = Buffer.alloc(8 * (1 + n * 3));
  for (let l = 0; l < 8; l++) for (let j = 0; j < n; j++) for (let c = 0; c < 3; c++)
    ra[l * (1 + n * 3) + 1 + j * 3 + c] = Math.round(Math.sqrt(rutor[(j * 8 + l) * 3 + c] / 255) * 255);
  const bit = (typ, data) => {
    const b = Buffer.alloc(12 + data.length);
    b.writeUInt32BE(data.length, 0); b.write(typ, 4, "latin1"); data.copy(b, 8);
    b.writeUInt32BE(crc32(b.subarray(4, 8 + data.length)), 8 + data.length);
    return b;
  };
  const huvud = Buffer.alloc(13);
  huvud.writeUInt32BE(n, 0); huvud.writeUInt32BE(8, 4); huvud[8] = 8; huvud[9] = 2;
  return Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), bit("IHDR", huvud), bit("IDAT", deflateSync(ra, { level: 9 })), bit("IEND", Buffer.alloc(0))]).toString("base64");
}

/** Ett parti: analysatorn en gång, sedan motorn en gång per effekt med samma ramar. Klockan är virtuell, så svaret blir alltid lika. */
async function parti(dist, ljud, sektion) {
  const D = pathToFileURL(resolve(dist) + "/").href, { wav, start, fran, namn } = PARTIER[sektion], VARM = fran - start;
  let nu = 0;
  performance.now = () => nu; Date.now = () => 1.8e12 + nu;
  const I = (f) => import(D + f);
  const { ladanCfg } = await import("../benchCfg.mjs");
  const { createAnalyser } = await I("analyser.js"), { EffectEngine } = await I("effects.js"), { BeatFeed } = await I("beatFeed.js"), { defaultConfig, fixtureRoles } = await I("config.js"),
    { EFFECTS, EFFECT_KEYS, EFFECT_MAP } = await I("effects/registry.js"), { Hopp } = await I("hopp.js"), { DmxInput } = await I("kedjan/input.js"), { byggMotor } = await I("kedjan/skal.js"), { DmxOutput } = await I("kedjan/output.js");
  const effekter = EFFECTS.filter((e) => (Object.keys(PARTIER).find((s) => e.section?.includes(s)) ?? "high") === sektion).map((e) => e.key);
  const plats = [0, 30, 80, 110], konfig = () => {   // två ställningar isär, som i ladan
    const cfg = ladanCfg(defaultConfig);
    Object.assign(cfg, { mode: "smart", energyDrivesMode: true, master: 1, rotation: {} });
    cfg.fixtures = cfg.fixtures.map((f, i) => ({ ...f, lage: { x: (i < 4 ? -310 : 200) + plats[i % 4], y: 200, z: -40 } }));
    return cfg;
  };
  const fd = openSync(join(ljud, wav), "r"), pcm = Buffer.alloc(Math.round((VARM + SEK) * SR) * 2);
  readSync(fd, pcm, 0, pcm.length, 44 + start * SR * 2); closeSync(fd);
  const c0 = konfig(), an = createAnalyser(BeatFeed.analyserCfg(c0), "inline");
  an.setGainLock(true, 1);
  let kick = null, kickar = [], senast = -1e9;
  const hopp = new Hopp(an, c0, { softenRange() {}, registerKick: (s) => { kick = s; }, noteTrack() {} }), ramar = [], buf = new Float32Array(HOP);
  console.log = console.warn = () => {};
  for (let o = 0; o + HOP <= pcm.length / 2; o += HOP) {
    nu = 1000 + o / SR * 1000; kick = null;
    for (let i = 0; i < HOP; i++) buf[i] = pcm.readInt16LE((o + i) * 2) / 32768;
    const fr = hopp.analys(buf); hopp.koppla(fr);
    if (o / SR < VARM - LAST) continue;
    if (kick !== null) kickar.push(kick);
    if (kick === null && nu - senast < 5) continue;
    senast = nu; ramar.push([nu, structuredClone(fr), kickar, structuredClone(c0.beat), c0.beatErr]); kickar = [];
  }
  const t0 = 1000 + VARM * 1000, i0 = ramar.findIndex((r) => r[0] >= t0), bpm = ramar[i0][1].bpm, n = Math.round(SLAG * 60 / bpm * BILDER_S);
  const i1 = ramar.findIndex((r) => r[0] >= t0 + n / BILDER_S * 1000), sektioner = [...new Set(ramar.slice(i0, i1).map((r) => r[1].section))];
  const kartor = {}, oro = [];
  for (const k of effekter) {
    const cfg = konfig(), rutor = new Uint8Array(n * 24);
    for (const x of EFFECT_KEYS) cfg.rotation[x] = x === k;
    EFFECT_MAP.get(k).nolla?.();
    const lampor = cfg.fixtures.map((fx) => { const r = fixtureRoles(fx); return ["r", "g", "b", "dim"].map((x) => fx.address - 1 + r.indexOf(x)); });
    let sen = null, u = null, j = 0, ratt = 0;
    nu = ramar[0][0];
    const eng = new EffectEngine(cfg), input = new DmxInput(() => sen), motor = byggMotor(input, eng, new DmxOutput(cfg, { send: (x) => { u = x; } }, () => 512, () => {}));
    for (const [t, fr, ks, beat, beatErr] of ramar) {
      if (j >= n) break;
      nu = t; sen = fr; Object.assign(cfg, { beat, beatErr });
      for (const s of ks) input.kick(s);
      motor.tick();
      for (; j < n && t >= t0 + j * 1000 / BILDER_S; j++) {
        if (eng.getActiveMode() === k) ratt++;
        lampor.forEach((L, l) => { for (let c = 0; c < 3; c++) rutor[(j * 8 + l) * 3 + c] = u[L[c]] * u[L[3]] / 255 + .5; });
      }
    }
    if (ratt < n) oro.push(`${k} spelade bara ${ratt} av ${n} bilder`);
    kartor[k] = { parti: namn, sek: +(n / BILDER_S).toFixed(1), png: png(rutor, n) };
  }
  if (sektioner.join() !== sektion) oro.push(`musiken är ${sektioner.join(", ")}`);
  process.stdout.write(JSON.stringify({ kartor, info: `${namn}: ${effekter.length} effekter, ${bpm.toFixed(0)} BPM${oro.length ? ", OBS " + oro.join(", ") : ""}`, ordning: EFFECT_KEYS }), () => process.exit(0));
}

const [dist, ljud, sektion] = process.argv.slice(2);
if (!ljud) { console.log("node tools/effektkartor/rita.mjs <dist> <mapp med inspelningarna>"); process.exit(1); }
if (sektion) await parti(dist, ljud, sektion);
else {
  const svar = await Promise.all(Object.keys(PARTIER).map((s) => new Promise((ok, fel) => {
    let ut = "";
    const p = spawn(process.execPath, [fileURLToPath(import.meta.url), dist, ljud, s], { stdio: ["ignore", "pipe", "inherit"] });
    p.stdout.on("data", (d) => { ut += d; });
    p.on("close", (kod) => kod === 0 ? ok(JSON.parse(ut)) : fel(new Error(s + " misslyckades")));
  })));
  const alla = Object.assign({}, ...svar.map((s) => s.kartor)), ordning = svar[0].ordning;
  const rad = JSON.stringify(Object.fromEntries(ordning.map((k) => [k, alla[k]]))).replaceAll('"},"', '"},\n"') + "\n";
  writeFileSync(new URL("../../public/effektkartor.json", import.meta.url), rad);
  console.log(svar.map((s) => s.info).join("\n") + `\n${ordning.length} kartor, ${(rad.length / 1000).toFixed(0)} kB`);
}
