// HELA MOTORN: startar index.js på datorn med låtsad arecord, låtsade knappar och låtsad dmx-helper, i realtid cirka 9 s. Provar att
// delarna är
// ihopkopplade: ljus av ljud, mörkt utan ljud, ljus igen, knapp, vred och sidans reglage, och att stoppet sparar och släcker.
//   node tools/kontrakt/helmotor.mjs <bygge>
import cp from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import { EventEmitter } from "node:events";
import { createRequire, syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const ENGINE = join(dirname(fileURLToPath(import.meta.url)), "../.."),
  dist = resolve(process.argv[2]),
  t0 = performance.now(),
  skriv = (s) => fs.writeSync(1, s + "\n"),
  vanta = (ms) => new Promise((r) => setTimeout(r, ms));
const WebSocket = createRequire(import.meta.url)("ws");
let roda = 0, antal = 0;
const prov = (namn, ok, sa) => {
  antal++;
  if (!ok) {
    roda++;
    skriv(`FEL   ${namn}: ${sa}`);
  }
};

// Låtsade program: arecord spelar uppvärmningsklippet i realtid, gpiomon skriver det provet säger, resten avslutar sig direkt
const wav = fs.readFileSync(join(ENGINE, "warmup/warmup.wav")).subarray(44 + 96000 * 20),
  PERIOD = 512;
let ljud = true,
  arecord = 0;
const gpio = [],
  startade = [];
cp.spawn = (k, a) => {
  const p = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter(), unref() {} });
  let ur = null,
    dod = false;
  startade.push([k, ...a].join(" "));
  p.kill = () => {
    if (dod) return true;
    dod = true;
    clearInterval(ur);
    setImmediate(() => p.emit("exit", null));
    return true;
  };
  if (k === "arecord") {
    arecord++;
    const fran = performance.now();
    let n = 0;
    ur = setInterval(() => {
      for (const till = (performance.now() - fran) * 48 / 128; n < till; n++) if (ljud) {
        const b = Buffer.alloc(PERIOD),
          o = (n * 256) % (wav.length - 256);
        for (let i = 0; i < 256; i += 2) {
          wav.copy(b, 2 * i, o + i, o + i + 2);
          wav.copy(b, 2 * i + 2, o + i, o + i + 2);
        }
        p.stdout.emit("data", b);
      }
    }, 2);
  }
  else if (k === "gpiomon") gpio.push({ a: a.join(" "), sag: (s) => p.stdout.emit("data", Buffer.from(s + "\n")) });
  else setImmediate(() => p.kill());
  return p;
};
// provets egen telefon använder den riktiga
const ramar = [];
let kopplad = 0;
const Riktig = net.Socket;
net.Socket = class extends EventEmitter { writableLength = 0; connect() {
  kopplad++;
  setImmediate(() => this.emit("connect"));
  return this;
} write(b) {
  ramar.push({ t: performance.now(), b: Buffer.from(b) });
  return true;
} end(b) { this.write(b); } destroy() {} };
syncBuiltinESMExports();
const mapp = fs.mkdtempSync(join(tmpdir(), "helmotor-")),
  CFG = join(mapp, "config.json"),
  PORT = 18500 + process.pid % 1000;
process.on("exit", () => fs.rmSync(mapp, { recursive: true, force: true }));
fs.writeFileSync(CFG, JSON.stringify({ activeMood: "fest", mode: "comet", moment: "tal", modeButton: { chip: "gpiochip0", line: 27 }, momentButtons: [{ chip: "gpiochip0", line: 5, moment: "middag", activeHigh: true }], intensityKnob: { chip: "gpiochip0", clk: 23, dt: 24, sw: 25 } }));
Object.assign(process.env, { PORT: String(PORT), CONFIG_PATH: CFG, DMX_RECORDER_DIR: join(mapp, "snippets") });
console.warn = console.error = () => {};
const kod = new Promise((ok) => { process.exit = (k) => ok(k); }), slut = process.reallyExit.bind(process);
await import(pathToFileURL(join(dist, "index.js")).href);

net.Socket = Riktig;
syncBuiltinESMExports();
const ws = new WebSocket(`ws://127.0.0.1:${PORT}/ws`),
  post = [];
let cfg = null;
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.type === "config") cfg = m.config; else post.push(m);
};
await new Promise((ok) => { ws.onopen = ok; });
const lyser = (r) => {
  let s = 0;
  for (let i = 2; i < 30; i++) if ((i - 2) % 7 < 3) s += r.b[i];
  return s;
},
  sedan = (ms) => ramar.filter((r) => r.t > performance.now() - ms),
  sag = async (m) => {
    ws.send(JSON.stringify(m));
    await vanta(120);
  };
const knapp = async (rad, ner, upp, hall = 80) => {
  const g = gpio.find((x) => x.a.endsWith(rad));
  g?.sag(ner);
  await vanta(hall);
  g?.sag(upp);
  await vanta(120);
};
await vanta(400);
prov("starten rättar en gammal config", cfg.mode === "smart" && cfg.moment === "fest" && cfg.activeIntensity === 1 && !("activeMood" in cfg), JSON.stringify([cfg.mode, cfg.moment, cfg.activeIntensity]));
prov("ingången ställs in", startade.some((s) => /^sh -c alsactl restore .*aux\.state/.test(s)), "applyInputRouting kördes inte");
prov("en inspelning och en förbindelse", arecord === 1 && kopplad === 1, `${arecord} och ${kopplad}`);
await vanta(1600);
{
  const r = sedan(1000),
    max = Math.max(...r.map(lyser));
  prov("ljus av ljud", max > 100, `ljusaste ramen ${max}`);
  prov("ramarna", r.length > 20 && r.length < 320, `${r.length} per sekund`);
  prov("sidans ram", post.some((m) => m.type === "frame" && m.level > 0 && m.dmxOk && m.dmx.length > 10), "ingen ram med nivå");
}
prov("hälsan", await (await fetch(`http://127.0.0.1:${PORT}/health`)).text() === "ok", "inte ok");
// Ljudet dör: ramen hålls, tonas och är svart, inspelningen startas om, och ljuset kommer tillbaka
ljud = false;
const tyst = performance.now();
await vanta(1300);
{
  const r = ramar.filter((x) => x.t > tyst + 60 && x.t < tyst + 1300);
  prov("mörkt utan ljud", r.length > 20 && lyser(r.at(-1)) === 0, `sista ramen ${lyser(r.at(-1))} av ${r.length}`);
  prov("ljuset stiger inte när ljudet är borta", r.every((x, i) => !i || lyser(x) <= lyser(r[i - 1])), "en ram är ljusare än den före");
  prov("inspelningen startas om", arecord >= 2, `${arecord} starter`);
}
ljud = true;
await vanta(1500);
prov("ljus igen", Math.max(...sedan(700).map(lyser)) > 100, "fortfarande mörkt");
// Knappen, stundknappen, vredet och sidans reglage
await sag({ type: "setRotationAll", value: true });
await knapp(" 27", "2", "1");
prov("knappen byter läge", cfg.mode !== "smart", cfg.mode);
await sag({ type: "setMode", mode: "smart" });
await knapp(" 5", "1", "2");
prov("stundknappen", cfg.moment === "middag", cfg.moment);
await sag({ type: "setMoment", value: "fest" });
await sag({ type: "setIntensity", value: 0.5 });
const vrid = async (dt) => {
  const g = gpio.find((x) => x.a.endsWith(" 23 24"));
  g?.sag(`${dt} 24`);
  g?.sag("2 23");
  await vanta(120);
};
await vrid(2);
prov("vredet fortsätter från sidans reglage", Math.abs(cfg.activeIntensity - 0.45) < 0.001, `sidan 0,5, ett steg ner gav ${cfg.activeIntensity}`);
await knapp(" 25", "2", "1", 750);
prov("långt tryck på vredet släcker", cfg.mode === "blackout", cfg.mode);
await vanta(120);
prov("blackout är svart", lyser(ramar.at(-1)) === 0, `${lyser(ramar.at(-1))}`);
await sag({ type: "setMode", mode: "smart" });
// En låst effekt som tänder hela raden: med smart kan en effekt med en enda tänd lampa vara vald, och då säger ljussumman inget om felet.
await sag({ type: "setMode", mode: "party" });
// Ett fel i ett hopp eller i sidans mätare får inte fälla motorn. Ett fel i varje hopp ska göra det.
{
  const las = async (f) => import(pathToFileURL(join(dist, f)).href),
    fall = [];
  process.on("uncaughtException", (e) => fall.push([performance.now(), e.message]));
  const { Hopp } = await las("hopp.js"), { InputMeter } = await las("inputMeter.js"), { LongRecord } = await las("longRecord.js"), { Matarflakt } = await las("webbSandning.js");
  /** Byter en metod mot en som kastar `antal` gånger, sedan den riktiga. */
  const kasta = (P, metod, antal, vad) => {
    const riktig = P[metod];
    let kvar = antal;
    P[metod] = function (...a) {
      if (kvar-- > 0) throw new Error(vad);
      return riktig.apply(this, a);
    };
    return () => { P[metod] = riktig; };
  };
  const logg = async (vad) => (await (await fetch(`http://127.0.0.1:${PORT}/api/health-log`)).text()).split(vad).length - 1;
  for (const [namn, P, metod, antal] of [["analysen", Hopp.prototype, "analys", 1], ["kopplingen", Hopp.prototype, "koppla", 1], ["ingångsmätaren", InputMeter.prototype, "push", 400], ["långinspelningen", LongRecord.prototype, "push", 400], ["sidans mätare", Matarflakt.prototype, "ram", 20]]) {
    fall.length = 0;
    const vad = `provfel ${metod} ${antal}`, ater = kasta(P, metod, antal, vad);
    await vanta(1300);
    ater();
    prov(`fel i ${namn} fäller inte motorn`, fall.length === 0, `motorn hade fallit ${fall.length} gånger`);
    prov(`fel i ${namn}: ljuset lyser`, Math.max(...sedan(500).map(lyser)) > 100, "mörkt");
    const n = await logg(vad);
    prov(`fel i ${namn} syns i loggen en gång`, n === 1, `${n} rader`);
  }
  post.length = 0;
  await vanta(300);
  prov("sidans mätare går igen", post.some((m) => m.type === "frame"), "ingen ram");
  fall.length = 0;
  const fran = performance.now(), ater = kasta(Hopp.prototype, "analys", 1e9, "provfel hela tiden");
  await vanta(2500);
  ater();
  prov("fel i varje hopp startar om motorn efter cirka en sekund", fall.length > 0 && fall[0][0] - fran > 700 && fall[0][0] - fran < 2300, fall.length ? `efter ${Math.round(fall[0][0] - fran)} ms` : "motorn står kvar utan ljus");
  process.removeAllListeners("uncaughtException");
  await vanta(1200);
}
// Stoppet: en ändring som inte hunnit sparas skrivs, och allt släcks
const spelar = await (await fetch(`http://127.0.0.1:${PORT}/api/longrec`, { method: "POST", headers: { "content-type": "application/json" }, body: '{"seconds":60}' })).json();
await vanta(10500);
await sag({ type: "setVerseCeil", value: 0.77 });
process.emit("SIGTERM");
const k = await Promise.race([kod, vanta(2000).then(() => "ingen")]),
  sparad = JSON.parse(fs.readFileSync(CFG, "utf8")),
  sist = ramar.at(-1).b;
prov("stoppet", k === 0, `slutkod ${k}`);
prov("stoppet sparar", sparad.verseCeil === 0.77 && !("beat" in sparad), `verseCeil ${sparad.verseCeil}`);
prov("stoppet släcker", sist.length === 514 && sist.subarray(2).every((x) => x === 0), `${sist.length} byte`);
{
  const m = join(mapp, "snippets"),
    f = fs.existsSync(m) ? fs.readdirSync(m) : [],
    w = f.find((x) => x.endsWith(".wav")),
    b = w && fs.readFileSync(join(m, w));
  prov("en pågående inspelning blir hel", !!b && b.toString("latin1", 0, 4) === "RIFF" && b.readUInt32LE(40) === b.length - 44 && b.length > 960000 && f.length === 3, `${JSON.stringify(spelar)} ${f} ${b?.length}`);
}
skriv(`${roda ? "RÖTT " : "GRÖNT"}  hela motorn: ${antal} prov, ${roda} fel, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
fs.rmSync(mapp, { recursive: true, force: true });
slut(roda ? 1 : 0);
