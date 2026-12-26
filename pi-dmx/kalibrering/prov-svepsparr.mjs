// Prov av gästens gränser, svepspärren och bandens tak, i låtsad tid och mot den riktiga servern (svepet låtsas, inget ljud):  node kalibrering/prov-svepsparr.mjs
import cp from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import { EventEmitter } from "node:events";
import { syncBuiltinESMExports } from "node:module";
import { SVEP_ANTAL, SVEP_MS, sparrText, svepsparr } from "./svepsparr.mjs";
let roda = 0;
const prov = (namn, ok, sa = "") => { if (!ok) roda++; console.log(`${ok ? "OK   " : "FEL  "} ${namn}${ok ? "" : ": " + sa}`); };

{
  let t = 0;
  const s = svepsparr(SVEP_ANTAL, SVEP_MS, () => t);
  let vantat = 0;
  for (let i = 0; i < 6; i++) { vantat += s.kvar(); s.spelat(); t += 15_000; }
  prov("två omgångar på tre platser i rad utan väntan", vantat === 0, `${vantat} s`);
  prov("den sjunde får vänta tills den första är tio minuter gammal", s.kvar() === 510, `${s.kvar()} s`);
  t = SVEP_MS;
  prov("sedan går det igen", s.kvar() === 0, `${s.kvar()} s`);
  const u = svepsparr(1, SVEP_MS, () => t), angra = u.spelat();
  angra();
  prov("ett svep som aldrig spelades räknas inte", u.kvar() === 0);
  prov("texten", sparrText(510) === "Ljudet har mätts många gånger på kort tid. Vänta 9 minuter." && sparrText(30).endsWith("Vänta 30 sekunder."), sparrText(510));
}

// Servern: uppspelningen, motorn och portarna är låtsade. Gästen kommer från en annan adress, ägaren har kakan.
let kod = 0, handler = null;
const svep = [];
cp.spawn = () => { const p = new EventEmitter(); svep.push(1); setImmediate(() => p.emit("exit", kod)); return p; };
http.createServer = (f) => { handler ??= f; return Object.assign(new EventEmitter(), { listen() {} }); };
net.createServer = () => ({ listen() {} });
syncBuiltinESMExports();
globalThis.fetch = async (u, o) => ({ json: async () => (u.endsWith("/api/pin") ? { agare: o.headers.cookie === "agare=ratt" } : {}) });
const logg = console.log;
console.log = () => {};
await import("./server.mjs");
const fraga = async (metod, url, kaka = "", kropp) => {
  let svar, status;
  const req = Object.assign(new EventEmitter(), { method: metod, url, headers: { cookie: kaka }, socket: { remoteAddress: "10.0.0.7" } });
  if (kropp) setImmediate(() => { req.emit("data", Buffer.from(JSON.stringify(kropp))); req.emit("end"); });
  await handler(req, { writeHead(k) { status = k; }, end(b) { svar = JSON.parse(b); } });
  return { status, ...svar };
};
const sedan = [];
kod = 1;
sedan.push((await fraga("POST", "/api/svep")).status);
kod = 0;
for (let i = 0; i < 7; i++) sedan.push((await fraga("POST", "/api/svep")).status);
const nekad = await fraga("POST", "/api/svep"), lage = await fraga("GET", "/api/lage"), agaren = await fraga("POST", "/api/svep", "agare=ratt"), fel = await fraga("POST", "/api/svep", "agare=fel");

// Banden: en låtsad mixer tar emot kommandona, och minnesfilen skrivs inte.
const skickat = [], akta = { readFileSync: fs.readFileSync, readdirSync: fs.readdirSync, openSync: fs.openSync, writeFileSync: fs.writeFileSync };
fs.readFileSync = (f, ...a) => (f === "/proc/asound/cards" ? " 1 [FLOW8 ]: USB-Audio - FLOW 8" : akta.readFileSync(f, ...a));
fs.readdirSync = (f, ...a) => (f === "/dev/snd" ? ["midiC1D0"] : akta.readdirSync(f, ...a));
fs.openSync = (f, ...a) => (f === "/dev/snd/midiC1D0" ? -1 : akta.openSync(f, ...a));
fs.writeSync = (fd, b) => skickat.push(b[2]);
fs.closeSync = () => {};
fs.writeFileSync = () => {};
const band = async (db, kaka) => { skickat.length = 0; const s = await fraga("POST", "/api/band", kaka, { db: [0, 0, 0, 0, db, 0, 0, 0, -9] }); return { ...s, skickat: skickat.length }; };
const tre = await band(3), over = await band(3.5), femton = await band(15), felKod = await band(15, "agare=fel"), agarens = await band(6, "agare=ratt");
console.log = logg;
prov("gästen får sex svep, sedan nej", sedan.join() === "500,200,200,200,200,200,200,429", sedan.join());
prov("svaret säger hur länge", /^Ljudet har mätts många gånger på kort tid\. Vänta \d+ minuter\.$/.test(nekad.fel), nekad.fel);
prov("sidan får veta det före omgången", lage.svepVanta > 590 && lage.svepVanta <= 600 && lage.svepText === nekad.fel, JSON.stringify([lage.svepVanta, lage.svepText]));
prov("ägaren spärras inte", agaren.status === 200 && fel.status === 429, `${agaren.status} ${fel.status}`);
prov("de nekade spelades aldrig", svep.length === 8, `${svep.length}`);
prov("gästen får lyfta ett band 3 dB", tre.status === 200 && tre.skickat === 9, JSON.stringify(tre));
prov("mer än 3 dB nekas och når aldrig mixern", [over, femton, felKod].every((s) => s.status === 400 && s.skickat === 0), JSON.stringify([over, femton, felKod]));
prov("svaret säger varför", over.fel === "Högst +3 dB per band utan ägarens kod.", over.fel);
prov("ägaren får lyfta mer", agarens.status === 200 && agarens.skickat === 9, JSON.stringify(agarens));
console.log(roda ? `RÖTT   ${roda} fel` : "GRÖNT  gästens gränser");
process.exit(roda ? 1 : 0);
