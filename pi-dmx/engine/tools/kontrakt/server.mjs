// WEBBSERVERN: varje rutt och varje meddelande från sidan, som ägare och som gäst. Allt som händer skrivs som rader (svaret, vad som
// ändrades i
// inställningarna, vad telefonerna fick, vilka program som startades) och jämförs med facit bredvid. En rad som skiljer är rött.
//   node tools/kontrakt/server.mjs <bygge>            jämför med server.facit.txt
//   node tools/kontrakt/server.mjs <bygge> --skriv    skriver nytt facit: läs skillnaden i git innan den sparas
import cp from "node:child_process";
import fs from "node:fs";
import { createRequire, syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { randomInt } from "node:crypto";
const HAR = dirname(fileURLToPath(import.meta.url)),
  ENGINE = join(HAR, "../.."),
  FACIT = join(HAR, "server.facit.txt"),
  t0 = performance.now(),
  skriv = (s) => process.stdout.write(s + "\n");
const { EventEmitter } = await import("node:events"), WebSocket = createRequire(import.meta.url)("ws");

// Inget program startas: nmcli, systemctl och sh skrivs upp i stället
// en kopia av bygget med sidan och ett känt versionsnummer bredvid, som på boxen
const bygg = join(ENGINE, ".arena/kontrakt", `server-${process.pid}`), dist = join(bygg, "dist");
fs.cpSync(resolve(process.argv[2]), dist, { recursive: true });
fs.cpSync(join(ENGINE, "public"), join(bygg, "public"), { recursive: true });
fs.writeFileSync(join(bygg, "package.json"), '{"version":"prov","type":"module"}');
process.on("exit", () => { for (const m of [bygg, mapp]) fs.rmSync(m, { recursive: true, force: true }); });
const mapp = fs.mkdtempSync(join(tmpdir(), "server-")), CFG = join(mapp, "config.json");
process.env.CONFIG_PATH = CFG;
const rader = [],
  program = [],
  ren = (s) => String(s).replaceAll(CFG, "<config>").replaceAll(CFG.replaceAll("\\", "\\\\"), "<config>").replace(/\d{4}-\d\d-\d\dT[\d:.-]+Z?/g, "<tid>").replace(/"(now|t|fore|startAt)":\d+/g, '"$1":0');
let hotspot = "";
cp.spawn = (k, a) => {
  program.push([k, ...a].join(" "));
  const p = new EventEmitter();
  p.unref = () => {};
  return p;
};
cp.execFile = (k, a, o, klar = o) => {
  program.push([k, ...a].join(" "));
  const s = a.join(" ");
  setImmediate(() => klar(null, { stdout: s.includes("wireless.ssid con show") ? hotspot : s.includes("--active") ? "pi-dmx-ap:wlan0\nlo:lo\n" : "", stderr: "" }));
  return new EventEmitter();
};
syncBuiltinESMExports();
console.log = console.warn = console.error = () => {};

const imp = (f) => import(pathToFileURL(join(dist, f)).href),
{ startServer } = await imp("server.js"),
{ defaultConfig } = await imp("config.js"),
{ pin } = await imp("pin.js");
const cfg = structuredClone(defaultConfig);
let andrat = 0, frame = null, frisk = true;
const deps = {
  cfg, getLatestFrame: () => frame, getActiveMode: () => "wave", getFailReason: () => frisk ? "" : "audio", recoverAudio: () => program.push("recoverAudio"), getDmxConnected: () => true, getDmx: () => "AAA=",
  getFogStatus: () => null, resetFogService: () => program.push("resetFogService"), probeDmx: (c, n) => program.push(`probeDmx ${c} ${n}`), onConfigChanged: () => { andrat++; },
  cycleMode: () => { cfg.mode = cfg.mode === "smart" ? "wave" : "smart"; return cfg.mode; },
  longRecord: { start: (s) => ({ active: true, target: s }), stop: () => ({ active: false }), status: () => ({ active: false }), mark: (k) => ({ ok: true, kind: k }), editMark: (i, k) => ({ i, k }), lastPath: () => "" },
  inputMeter: { status: () => ({ state: "bra", peakDb: -6.04, rmsDb: -18.26, crestDb: 12.22, nowDb: -9.99 }), wav: (s) => Buffer.from(`wav ${s}`) },
};
const a = await startServer(deps, 0), b = await startServer(deps, 0);   // boxens två portar

/** Skillnaden i inställningarna, ett fält per ändring. */
let bild = {};
const platt = () => Object.fromEntries(Object.entries(cfg).map(([k, v]) => [k, JSON.stringify(v)]));
bild = platt();
const skillnad = () => {
  const nu = platt(),
    ut = [];
  for (const k of new Set([...Object.keys(bild), ...Object.keys(nu)])) if (bild[k] !== nu[k]) ut.push(`${k}=${nu[k]}`);
  bild = nu;
  return ut.join(" ") || "inget";
};
const rad = (vad, svar) => {
  rader.push(ren(`${vad}\n    ${svar}; ändrat: ${skillnad()}; sparas ${andrat}${program.length ? "; kör: " + program.join(" | ") : ""}`));
  andrat = 0;
  program.length = 0;
};

const IP = { ägare: "127.0.0.1", gäst: "192.168.4.23" };
async function http(vem, method, url, payload, headers = {}) {
  const r = await a.app.inject({ method, url, payload, headers, remoteAddress: IP[vem] }),
    typ = String(r.headers["content-type"] ?? ""),
    fil = r.statusCode === 200 && /html|image|manifest/.test(typ);
  rad(`${vem} ${method} ${url}${payload === undefined ? "" : " " + JSON.stringify(payload)}`, `${r.statusCode}${r.headers.location ? " till " + r.headers.location : ""} ${fil ? `sidan (${r.body.includes("Ägarens kod") && r.body.length < 6000 ? "kodfrågan" : "appen"})` : r.body.length > 700 ? r.body.slice(0, 700) + " ..." : r.body}`);
  return r;
}
/** En telefon på ws. fick() = det som kommit sedan sist, när servern har behandlat allt som skickats. */
async function telefon(srv, ip) {
  const c = await srv.app.injectWS("/ws", { socket: { remoteAddress: ip } }),
    post = [];
  c.on("message", (d) => {
    const m = JSON.parse(d);
    post.push(m.type === "modeChanged" ? "modeChanged:" + m.mode : m.type);
  });
  c.fick = async () => {
    await new Promise((ok) => {
      c.once("pong", ok);
      c.ping();
    });
    await new Promise((ok) => setTimeout(ok, 2));
    return post.splice(0).join(",") || "inget";
  };
  c.sag = (m) => c.send(typeof m === "string" ? m : JSON.stringify(m));
  return c;
}
const agare = await telefon(a, IP.ägare), gast = await telefon(b, IP.gäst);
{
  const c = new WebSocket(`ws://127.0.0.1:${a.app.server.address().port}/ws`),
    fick = [];
  await new Promise((ok) => c.on("message", (d) => {
    fick.push(d.toString());
    if (fick.length === 3) ok();
  }));
  c.close();
  rad("ny telefon", `fick ${fick.map((s) => JSON.parse(s).type)}; ${fick[1]}; effekter ${JSON.parse(fick[0]).effects.length}`);
}
await agare.fick();
await gast.fick();
// Configen skickas direkt, och en gång till efter 50 ms om den ändrades under tiden: en eller två räknas lika
const en = (s) => String(s).replace(/(config)(,config)+/g, "$1");
const sag = async (vem, m) => {
  const c = vem === "ägare" ? agare : gast;
  c.sag(m);
  await new Promise((ok) => setTimeout(ok, 60));
  const f = await c.fick(),
    andra = await (c === agare ? gast : agare).fick();
  rad(`${vem} säger ${typeof m === "string" ? m : JSON.stringify(m)}`, `fick ${en(f)}, den andra porten ${en(andra)}`);
};

// 1. MEDDELANDENA: rätt värde, för stort, för litet, fel sort
const TAL = ["setIntensity", "setMaster", "setSilenceHold", "setLookFade", "setFadeMin", "setMinOn", "setChMinOn", "setEnergyFloor", "setUtTak", "setUtGolv", "setVerseCeil", "setSilenceLevel"];
for (const type of TAL) for (const value of [0.4, 1e9, -1, "x", null]) await sag("ägare", { type, value });
await sag("ägare", { type: "setMaster", value: 1 });
await sag("ägare", { type: "setUtTak", value: 1 });
await sag("ägare", { type: "setUtGolv", value: 0 });
await sag("ägare", { type: "setUtGolv", value: 0.7 });
await sag("ägare", { type: "setUtTak", value: 0.5 });
for (const type of ["setDrop", "setMiniDrop", "setScenicAnchor"]) for (const value of [false, true]) await sag("ägare", { type, value });
for (const value of ["middag", "middag", "karaoke", "tartan", "fest", "finnsinte"]) await sag("ägare", { type: "setMoment", value });
for (const value of [[0, 4], [9, "x"], [], null]) await sag("ägare", { type: "setThemeColors", value });
for (const mode of ["party", "blackout", "smart", "finnsinte"]) await sag("ägare", { type: "setMode", mode });
await sag("ägare", { type: "cycleMode" });
await sag("ägare", { type: "cycleMode" });
await sag("ägare", { type: "probeDmx", channels: [1, 2], frames: 5 });
await sag("ägare", { type: "probeDmx" });
await sag("ägare", { type: "setRotation", mode: "party", value: false });
await sag("ägare", { type: "setRotation", mode: "finnsinte", value: true });
await sag("ägare", { type: "setRotationAll", value: false });
await sag("ägare", { type: "setRotationAll", value: true });
const fx = (o) => ({ name: "Par", address: 1, preset: "rgb7", ...o });
for (const fixtures of [
  [fx({ cal: { off: 0, on: 16, onR: 300, full: 85, gamma: 1.777, top: 0.9 }, plats: { stallning: "A", plats: 2 }, lage: { x: 1.4, y: 2, z: 3 }, bands: ["bass", "bass", "x"], skräp: 1 }), { name: "UV", address: 40, preset: "custom", roles: ["uv"] }, fx({ address: 8 })],
  [{ name: "UV", address: 40, preset: "custom", roles: ["uv"] }, fx({ address: 8 })], [fx({ address: 0 })], [fx({ address: 508 })], [fx({ preset: "x" })], [fx({ preset: "custom", roles: ["x"] })], [fx({ preset: "custom", roles: [] })], [null], Array.from({ length: 65 }, () => fx({})),
  [fx({ name: 7, cal: { off: 0, on: 0 }, plats: { stallning: "C", plats: 1 }, lage: { x: 1, y: "2", z: 3 } })], "x", [], [fx({}), fx({ address: 8 }), fx({ address: 15 })],
]) await sag("ägare", { type: "setFixtures", fixtures });
await sag("ägare", { type: "setLage", lage: [{ x: 1, y: 2, z: 3 }, null, { x: 9999, y: 0, z: 0 }], rum: { HV: { x: -200.4, z: 1 }, HH: { x: 1e6, z: 1 }, X: { x: 1, z: 1 } }, vinkel: { A: 45.4, B: 91 }, vanster: "B" });
await sag("ägare", { type: "setLage", lage: [{ x: 1, y: 2, z: 3 }], vanster: "C" });
await sag("ägare", { type: "setLage" });
await sag("ägare", { type: "identifyOne", index: 1 });
await sag("ägare", { type: "identifyOne", index: 9 });
await sag("ägare", { type: "identifyAll", stepMs: 60000 });
await sag("ägare", { type: "identifyStop" });
for (const m of [{ index: 1, value: 300, channel: "r" }, { index: 1, value: "x", channel: "x" }, { index: 99 }, { index: -1 }]) await sag("ägare", { type: "setCalTest", ...m });
for (const m of [{ values: [10, 300, "x"], channel: "g", colorValues: [1, 999] }, { values: [5], channel: "full" }, { values: [] }, {}]) await sag("ägare", { type: "setLevelTest", ...m });
for (const m of [{ index: 1, channel: 3 }, { index: 1, channel: 32 }, { index: -1, channel: 0 }]) await sag("ägare", { type: "setWalkTest", ...m });
for (const fog of [{ enabled: true, address: 57.6, burstMs: 1, cooldownMs: 1e9, level: 999, warmupMs: 1e9, sprayMs: 5, bursts: 5 }, { enabled: "x", address: "y", onDrop: false }, null]) await sag("ägare", { type: "setFog", fog });
await sag("ägare", { type: "setRing", ring: { maxBright: 9 } });
await sag("ägare", { type: "fogNow" });
cfg.fogTrigger = false;
bild = platt();
await sag("ägare", { type: "fogService" });
await sag("ägare", { type: "finnsinte" });
await sag("ägare", "{trasig");
await sag("ägare", "null");
// 2. GÄSTEN: bara ljusreglaget, stunderna, röken, flytten och blackout
for (const m of [{ type: "setIntensity", value: 0.5 }, { type: "setMoment", value: "middag" }, { type: "setMoment", value: "fest" }, { type: "fogNow" }, { type: "setLage", vanster: "A" }, { type: "setMode", mode: "blackout" }, { type: "setMode", mode: "smart" }, { type: "setMaster", value: 0.1 }, { type: "setFixtures", fixtures: [] }, { type: "setFog", fog: { enabled: false } }, { type: "finnsinte" }]) await sag("gäst", m);
cfg.fogTrigger = false;
bild = platt();

// 3. RUTTERNA, som ägare och som gäst
const RUTTER = [["GET", "/"], ["GET", "/setup"], ["GET", "/generate_204"], ["GET", "/hotspot-detect.html"], ["GET", "/okand/sida"], ["POST", "/okand"], ["GET", "/health"], ["GET", "/api/version"], ["GET", "/api/pin"], ["GET", "/api/debug/verbose"], ["PUT", "/api/debug/verbose", { enabled: true }], ["PUT", "/api/debug/verbose", { enabled: false }],
  ["GET", "/api/input/level"], ["GET", "/api/input/klipp.wav?s=99"], ["GET", "/api/input/klipp.wav?s=x"], ["POST", "/api/input/las", { mixer: "Aux 41" }], ["POST", "/api/input/las", { clear: true }], ["POST", "/api/input/tyst", { ms: 0 }], ["GET", "/api/niva"],
  ["GET", "/api/longrec"], ["POST", "/api/longrec", { seconds: 60 }], ["POST", "/api/longrec", { stop: true }], ["GET", "/api/longrec/senaste.wav"], ["POST", "/api/mark", { kind: "drop" }], ["POST", "/api/mark", { index: 1.7, kind: "mini" }], ["POST", "/api/mark", { index: 1, remove: true }],
  ["GET", "/api/moment"], ["POST", "/api/moment", { moment: "middag" }], ["POST", "/api/moment", { moment: "fest" }], ["POST", "/api/moment", { moment: "x" }], ["POST", "/api/moment", { moment: "karaoke" }], ["POST", "/api/audio/recover"], ["GET", "/api/config/export"],
  ["GET", "/wifi/status"], ["POST", "/wifi/hotspot", { ssid: "", password: "" }], ["POST", "/wifi/hotspot", { ssid: "Min", password: "kort" }], ["POST", "/wifi/hotspot", { ssid: "Min", password: "" }], ["POST", "/wifi/hotspot", { ssid: "Min", password: "12345678" }], ["POST", "/wifi/hotspot/connect"], ["DELETE", "/wifi/hotspot"]];
for (const vem of ["ägare", "gäst"]) for (const [m, u, p] of RUTTER) await http(vem, m, u, p);
hotspot = "Min\n";
await http("ägare", "GET", "/wifi/status");
await http("ägare", "POST", "/wifi/hotspot/connect");
frisk = false;
await http("gäst", "GET", "/health");
frisk = true;
for (const u of ["/api/perf", "/api/health-log"]) for (const vem of ["ägare", "gäst"]) {
  const r = await a.app.inject({ url: u, remoteAddress: IP[vem] });
  rad(`${vem} GET ${u}`, `${r.statusCode} fälten ${Object.keys(r.json())}`);
}

// 4. ÄGARENS KOD: slumpad, fem försök, och kakan öppnar
const kod = String(randomInt(1000, 9999)), fel = kod === "1000" ? "1001" : "1000";
pin.satt(kod);
const oppna = async (k) => {
  const r = await a.app.inject({ method: "POST", url: "/api/pin", payload: { kod: k }, remoteAddress: IP.gäst });
  return r;
};
{
  const r = await oppna(kod),
    kaka = String(r.headers["set-cookie"]).split(";")[0];
  rad("gäst skriver rätt kod", `${r.statusCode} ${r.body}`);
  await http("gäst", "GET", "/api/longrec", undefined, { cookie: kaka });
  await http("gäst", "GET", "/setup", undefined, { cookie: kaka });
  await http("gäst", "GET", "/api/longrec", undefined, { cookie: kaka.slice(0, -1) + (kaka.endsWith("0") ? "1" : "0") });
}
for (let i = 1; i <= 6; i++) {
  const r = await oppna(fel);
  rad(`gäst skriver fel kod, gång ${i}`, `${r.statusCode} ${r.body}`);
}
{
  const r = await oppna(kod);
  rad("gäst skriver rätt kod efter fem fel", `${r.statusCode} ${r.body}`);
}

// Sextio fel i timmen från alla tillsammans, även när telefonen byter adress hela tiden. Klockan flyttas en timme efteråt
{
  const fran = (n, k) => pin.oppna(k, `fd00::${n}`);
  let n = 0;
  while (n < 2000 && fran(n, fel).fel === "Fel kod") n++;
  rad("fel koder från nya adresser", `stopp ${n < 60 ? "inom" : "EFTER"} sextio, rätt kod då: ${"kaka" in fran(9999, kod) ? "öppnar" : "väntar"}`);
  const riktig = Date.now;
  Date.now = () => riktig() + 3601_000;
  rad("en timme senare", "kaka" in fran(9999, kod) ? "öppnar" : "väntar");
  Date.now = riktig;
}
// Ett jättemeddelande från en gäst stänger den förbindelsen, och servern svarar som vanligt
{
  const w = new WebSocket(`ws://127.0.0.1:${a.app.server.address().port}/ws`);
  await new Promise((ok) => { w.on("open", ok); });
  w.on("error", () => {});
  const slut = new Promise((ok) => {
    w.on("close", ok);
    setTimeout(() => ok("öppen"), 1500);
  });
  w.send(Buffer.alloc(1 << 20, 32));
  rad("gäst skickar 1 MB", `förbindelsen ${await slut}, sidan ${(await a.app.inject({ url: "/health" })).statusCode}`);
}

// En telefon som skickar tusentals meddelanden kopplas bort, och de andra får configen högst var 50:e ms
{
  let configer = 0;
  const lyssna = (d) => { if (JSON.parse(d).type === "config") configer++; };
  agare.on("message", lyssna);
  const w = new WebSocket(`ws://127.0.0.1:${a.app.server.address().port}/ws`);
  await new Promise((ok) => { w.on("open", ok); });
  w.on("error", () => {});
  const slut = new Promise((ok) => {
    w.on("close", ok);
    setTimeout(() => ok("öppen"), 1500);
  });
  for (let i = 0; i < 3000; i++) w.send('{"type":"setIntensity","value":0.5}');
  const k = await slut;
  await new Promise((ok) => setTimeout(ok, 120));
  agare.off("message", lyssna);
  rad("gäst skickar 3000 meddelanden", `förbindelsen ${k}, configer till de andra ${configer < 30 ? "få" : configer}`);
}
// Ett reglage som dras hela tiden sparas ändå
{
  const { scheduleSave, flushSave } = await imp("persist.js"),
    fil = CFG + ".drag";
  for (let i = 0; i < 56; i++) {
    scheduleSave({ fixtures: [] }, fil);
    await new Promise((ok) => setTimeout(ok, 100));
  }
  rad("sparat medan någon drar", fs.existsSync(fil) ? "ja" : "nej");
  await flushSave();
  fs.rmSync(fil, { force: true });
  fs.rmSync(fil + ".bak", { force: true });
}
// Upptagen port: startServer säger ifrån, och index.js spelar vidare och försöker igen
rad("porten är upptagen", await startServer(deps, a.app.server.address().port).then(() => "öppnades ändå", (e) => e.code));

// 5. SPARA OCH LÄSA IN: filen på kortet efteråt
const paKortet = () => fs.readdirSync(mapp).filter((f) => f !== "pin.json").sort().map((f) => f + (f === "config.json" ? `: ${fs.readFileSync(CFG, "utf8").replace(/\s+/g, "").slice(0, 260)}` : "")).join(", ");
fs.writeFileSync(CFG, '{"gammal":1}');
const bra = { fixtures: [fx({}), { name: "UV", address: 40, preset: "custom", roles: ["uv"] }], master: 0.5 };
for (const p of [{ config: { ...bra, fixtures: "x" } }, { config: { ...bra, master: "x" } }, { config: { ...bra, audio: { rate: "48000" } } }, { config: { ...bra, momentButtons: [null] } }, { config: { ...bra, fft: { size: 500 } } }, { config: { ...bra, audio: { rate: 0 } } }, { config: { ...bra, fixtures: [fx({ address: 0 })] } }, [], { config: bra }]) {
  await http("ägare", "POST", "/api/config/import", p);
  rader.push(ren(`    på kortet: ${paKortet()}`));
}
// En trasig fil på kortet: motorn startar ändå, med standardvärden där filen är fel, eller med reserven
{
  const { loadConfig } = await imp("persist.js"),
    prova = async (vad, c) => {
      fs.writeFileSync(CFG + ".t", typeof c === "string" ? c : JSON.stringify(c));
      fs.writeFileSync(CFG + ".t.bak", JSON.stringify({ fixtures: [], master: 0.3 }));
      const l = await loadConfig(CFG + ".t");
      rad(`filen på kortet: ${vad}`, JSON.stringify([l.audio, l.fft, l.modeButton, l.momentButtons, l.intensityKnob, l.fog.address, l.fixtures.length, l.master]));
    };
  for (const [vad, c] of [["hel", { ...bra, audio: { device: "hw:X", rate: 44100, channels: 1 }, momentButtons: [{ chip: "g", line: 5, moment: "tal" }] }], ["tomma delar", { ...bra, audio: {}, fft: {}, fog: {} }], ["fel sort", { ...bra, audio: "x", fft: { hop: "a" }, fog: { address: null }, master: [] }], ["trasiga ben", { ...bra, modeButton: {}, momentButtons: [null], intensityKnob: { chip: "g", clk: 1 } }], ["ingen knapp", { ...bra, modeButton: null }], ["trasig lampa", { fixtures: [null] }], ["avhuggen", '{"fixtures":[{'], ["inte ett objekt", "7"]]) await prova(vad, c);
  fs.rmSync(CFG + ".t");
  fs.rmSync(CFG + ".t.bak");
}
// En sparning som väntar när filen läses in, och en ändring strax efteråt, får inte skriva över den inlästa filen
{
  const { scheduleSave, flushSave } = await imp("persist.js"), gammal = { fixtures: [], master: 0.123 };
  for (const [vad, rutt, p] of [["inläsning", "/api/config/import", { config: bra }], ["fabriksåterställning", "/factory-reset"]]) {
    scheduleSave(gammal, CFG, 60000);
    await http("ägare", "POST", rutt, p);
    scheduleSave(gammal, CFG, 60000);
    await flushSave();
    rad(`gamla inställningar sparade efter ${vad}`, paKortet().includes("0.123") ? "ja" : "nej");
  }
}
await http("gäst", "POST", "/api/config/import", { config: bra });
await http("gäst", "POST", "/factory-reset");
await http("ägare", "POST", "/factory-reset");

// 6. MÄTARNA TILL SIDAN: ramen, och en långsam telefon som får högst en config i kö och aldrig gamla ramar
{
  const ut = [],
    seg = { readyState: 1, bufferedAmount: 9999, send: (s) => ut.push(JSON.parse(s).type) };
  const post = [];
  agare.on("message", (d) => post.push(JSON.parse(d)));
  a.app.websocketServer.clients.add(seg);
  frame = { level: 0.123456, energy: 0.2, kick: true, gain: 1, bpm: 120, bpmConfidence: 0.5, intensity: 0.5, dropCount: 3, buildUp: 0, inRiser: false, levelInZone: true, profile: { punch: 0.11111, bass: 1, bright: 0, beat: 0 } };
  await new Promise((ok) => setTimeout(ok, 160));
  agare.sag({ type: "setMaster", value: 0.9 });
  agare.sag({ type: "setMaster", value: 0.8 });
  await agare.fick();
  const iKo = ut.length;
  seg.bufferedAmount = 0;
  await new Promise((ok) => setTimeout(ok, 160));
  a.app.websocketServer.clients.delete(seg);
  const ram = post.find((m) => m.type === "frame");
  rad("sidans ram", JSON.stringify(ram));
  rad("långsam telefon", `skickat medan den är full ${iKo}, sedan ${[...new Set(ut)].join(" och ")}, configer ${((n) => n === 1 || n === 2 ? "en eller två" : n)(ut.filter((t) => t === "config").length)}`);
}

const nu = rader.join("\n") + "\n";
if (process.argv.includes("--skriv")) {
  fs.writeFileSync(FACIT, nu);
  skriv(`skrev ${FACIT}`);
  process.exit(0);
}
const f = fs.readFileSync(FACIT, "utf8").replaceAll("\r\n", "\n").split("\n"),
  n = nu.split("\n"),
  olika = [];
for (let i = 0; i < Math.max(f.length, n.length); i++) if (f[i] !== n[i]) olika.push(`FEL   rad ${i + 1}, efter "${(n[i - 1] ?? "").slice(0, 110)}"\n      facit ${String(f[i]).slice(0, 400)}\n      nu    ${String(n[i]).slice(0, 400)}`);
if (olika.length) skriv(olika.slice(0, 12).join("\n"));
skriv(`${olika.length ? "RÖTT " : "GRÖNT"}  webbservern: ${rader.length} prov, ${olika.length} rader skiljer mot facit, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
process.exit(olika.length ? 1 : 0);
