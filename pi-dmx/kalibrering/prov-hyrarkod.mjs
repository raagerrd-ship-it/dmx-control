// Prov av hyrarens kod, även genom servern över nätet:  node kalibrering/prov-hyrarkod.mjs   (tas bort tillsammans med hyrarkod.mjs)
// Servern körs i en kopia med eget certifikat, och provet ringer datorns nätadress: från 127.0.0.1 räknas alla som ägaren.
import fs from "node:fs"; import https from "node:https"; import os from "node:os"; import path from "node:path";
import { spawn, spawnSync } from "node:child_process"; import { fileURLToPath } from "node:url";
import { hyrarkod } from "./hyrarkod.mjs";
let fel = 0;
const lika = (vad, fick, vill) => { const ok = JSON.stringify(fick) === JSON.stringify(vill); if (!ok) fel++; console.log((ok ? "ok   " : "FEL  ") + vad + (ok ? "" : "\n       fick " + JSON.stringify(fick) + "\n       vill " + JSON.stringify(vill))); };
const HAR = path.dirname(fileURLToPath(import.meta.url)), rot = fs.mkdtempSync(path.join(os.tmpdir(), "hyrarkod-"));
let nu = 1e12, tid = 1e12; const fil = path.join(rot, "k.json"), ny = () => hyrarkod(fil, () => nu, () => tid), kaka = (s) => (s.kaka || "").split(";")[0]; let h = ny();
lika("ingen kod: ingen är inne", [h.satt(), !!h.oppna("1234", "a").fel, h.inne("hyrare=")], [false, true, false]);
lika("dåliga koder nekas", ["123", "123456789", "12a4", 1234, null].map((k) => !!h.skapa(k).fel), Array(5).fill(true));
tid = null; lika("okänd tid: ingen kod skapas", !!h.skapa("4711").fel, true); tid = 1e12;
const k1 = kaka(h.skapa("4711"));
lika("den som skapar är inne, påhittad kaka är det inte", [h.inne("x=1; " + k1), h.inne("hyrare=" + "0".repeat(64)), h.inne(undefined)], [true, false, false]);
lika("finns en kod går det inte att skapa en till, men att logga in", [!!h.skapa("9999").fel, !!h.oppna("9999", "a").fel, kaka(h.oppna("4711", "a")) === k1], [true, true, true]);
lika("koden står inte i filen", fs.readFileSync(fil, "utf8").includes("4711"), false);
for (let i = 0; i < 5; i++) h.oppna("0000", "b");
lika("fem fel: även rätt kod får vänta, andra telefoner inte", [!!h.oppna("4711", "b").fel, !!h.oppna("4711", "c").kaka], [true, true]);
nu += 301_000; lika("efter fem minuter går det igen", !!h.oppna("4711", "b").kaka, true);
h = ny(); tid = null; lika("omstart utan internet, tiden okänd: koden gäller än", [h.inne(k1), !!h.skapa("9999").fel], [true, true]);
tid = 1e12 + 12 * 3600e3 - 1; lika("strax före 12 timmar: gäller", h.inne(k1), true);
tid += 1; lika("efter 12 timmar: utloggad, och en ny går att skapa", [h.inne(k1), !!h.skapa("8822").kaka, h.inne(k1), !!h.oppna("4711", "d").fel], [false, true, false, true]);
h.bort(); lika("ägaren nollställer: en ny går att skapa direkt", !!h.skapa("1111").kaka, true);

const IP = Object.values(os.networkInterfaces()).flat().find((a) => a.family === "IPv4" && !a.internal)?.address, S = path.join(rot, "s");
fs.cpSync(HAR, S, { recursive: true, filter: (f) => !/matningar|\.pem$|\.wav$|schema\.json|hyrarkod\.json|lage\.json/.test(f) });
spawnSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-keyout", "key.pem", "-out", "cert.pem", "-days", "1", "-nodes", "-subj", "/CN=prov"], { cwd: S, env: { ...process.env, MSYS_NO_PATHCONV: "1" } });
const p = spawn(process.execPath, ["server.mjs"], { cwd: S, stdio: "ignore" });
const ring = (vag, o, cookie = "") => new Promise((klar, nej) => { const q = https.request({ host: IP, port: 8443, path: vag, method: "POST", rejectUnauthorized: false, headers: { cookie, "content-type": "application/json" } }, (r) => { let t = ""; r.on("data", (d) => (t += d)); r.on("end", () => klar({ kod: r.statusCode, svar: JSON.parse(t), kaka: (r.headers["set-cookie"] || [""])[0].split(";")[0] })); }); q.on("error", nej); q.end(JSON.stringify(o)); });
try {
  for (let i = 0; ; i++) try { await ring("/api/schema", {}); break; } catch (e) { if (i > 40) throw e; await new Promise((r) => setTimeout(r, 200)); }
  const T = Date.now(), schema = { rader: [{ till: T + 3600e3, db: 0 }, { till: T + 7200e3, db: -10 }], efter: -20, slut: T + 10 * 3600e3 };
  const oppen = await ring("/api/schema", { tid: T });
  lika("gästen ser gränsen men är inte inne", [oppen.kod, oppen.svar.inne, oppen.svar.grans], [200, false, 0]);
  lika("gästen kan inte spara eller ta bort", [(await ring("/api/schema", { schema })).kod, (await ring("/api/schema", { bort: true })).kod], [401, 401]);
  const inne = await ring("/api/hyrare", { kod: "4711", ny: true, tid: T });
  lika("en gäst kan inte skapa en till", (await ring("/api/hyrare", { kod: "5555", ny: true })).kod, 401);
  const sparat = await ring("/api/schema", { schema }, inne.kaka);
  lika("hyraren sparar", [inne.kod, sparat.kod, sparat.svar.schema.efter], [200, 200, -20]);
  lika("över ägarens gräns nekas", (await ring("/api/schema", { schema: { ...schema, efter: 5 } }, inne.kaka)).kod, 400);
  lika("hyraren når inget av ägarens", await Promise.all(["/api/hyrarkod", "/api/niva", "/api/mal", "/api/begransare"].map((v) => ring(v, { kod: "9999", db: -40 }, inne.kaka).then((r) => r.kod))), [401, 401, 401, 401]);
} finally { p.kill(); await new Promise((r) => p.once("exit", r)); fs.rmSync(rot, { recursive: true, force: true }); }
console.log(fel ? `\n${fel} FEL` : "\nPROV OK"); process.exit(fel ? 1 : 0);
