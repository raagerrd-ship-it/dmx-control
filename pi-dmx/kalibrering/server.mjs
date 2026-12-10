// KALIBRERING AV LJUDET - mätsidan. Första versionen (2026-12-10): bara mätningen, inget ställs i mixern.
//   node kalibrering/server.mjs [aplay-enhet]
// Sidan (public/index.html) spelar in med telefonens mikrofon medan den här spelar svepet, och får kurvan tillbaka.
// Telefonen släpper bara fram mikrofonen på en säker sida, därför https med eget certifikat (cert.pem + key.pem
// bredvid den här filen; saknas de går bara http på den egna datorn, för prov).
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { analysera, svep, svepSek, wav } from "./analys.mjs";

const HAR = path.dirname(fileURLToPath(import.meta.url));
const SVEPFIL = path.join(HAR, "svep.wav"), SPAR = path.join(HAR, "matningar");
const UT_ENHET = process.argv[2];   // Pi:n: mixerns kort, t.ex. plughw:FLOW8. Utan = datorns vanliga utgång
fs.writeFileSync(SVEPFIL, wav(svep()));
fs.mkdirSync(SPAR, { recursive: true });

let spelar = false;
function spelaSvep() {
  return new Promise((klar, fel) => {
    const p = process.platform === "win32"
      ? spawn("powershell", ["-NoProfile", "-Command", `(New-Object System.Media.SoundPlayer '${SVEPFIL}').PlaySync()`])
      : spawn("aplay", ["-q", ...(UT_ENHET ? ["-D", UT_ENHET] : []), SVEPFIL]);
    p.on("error", fel);
    p.on("exit", (kod) => (kod === 0 ? klar() : fel(new Error("uppspelningen slutade med kod " + kod))));
  });
}

function kropp(req, max) {
  return new Promise((klar, fel) => {
    const bitar = []; let n = 0;
    req.on("data", (b) => { n += b.length; if (n > max) { fel(new Error("för stor")); req.destroy(); } else bitar.push(b); });
    req.on("end", () => klar(Buffer.concat(bitar)));
    req.on("error", fel);
  });
}
const json = (res, kod, o) => { res.writeHead(kod, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }); res.end(JSON.stringify(o)); };

async function svara(req, res) {
  try {
    const url = req.url.split("?")[0];
    if (req.method === "GET" && (url === "/" || url === "/index.html")) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
      return res.end(fs.readFileSync(path.join(HAR, "public", "index.html")));
    }
    if (req.method === "POST" && url === "/api/svep") {
      if (spelar) return json(res, 409, { ok: false, fel: "ett svep spelas redan" });
      spelar = true;
      try { await spelaSvep(); } finally { spelar = false; }
      return json(res, 200, { ok: true, sek: svepSek() });
    }
    if (req.method === "POST" && url === "/api/matning") {   // rå 16-bitars mono, takten i x-rate
      const b = await kropp(req, 4 << 20), rate = Number(req.headers["x-rate"]);
      if (!(rate >= 8000 && rate <= 96000)) return json(res, 400, { ok: false, fel: "x-rate saknas" });
      const y = new Float64Array(b.length >> 1);
      for (let i = 0; i < y.length; i++) y[i] = b.readInt16LE(i * 2) / 32768;
      const svar = analysera(y, rate);
      const namn = new Date().toISOString().replace(/[-:.]/g, "").slice(0, 18);
      let telefon = null; try { telefon = JSON.parse(decodeURIComponent(req.headers["x-telefon"] || "null")); } catch {}
      fs.writeFileSync(path.join(SPAR, namn + ".pcm"), b);   // rå inspelning sparas, så att mätningen går att räkna om
      fs.writeFileSync(path.join(SPAR, namn + ".json"), JSON.stringify({ rate, telefon, ...svar }, null, 1));
      return json(res, 200, { namn, ...svar });
    }
    json(res, 404, { ok: false, fel: "finns inte" });
  } catch (e) {
    json(res, 500, { ok: false, fel: String(e.message || e) });
  }
}

const logg = (s, vad) => console.log(new Date().toTimeString().slice(0, 8), (s.remoteAddress || "?").replace("::ffff:", ""), vad);
const medLogg = (req, res) => { logg(req.socket, req.method + " " + req.url); return svara(req, res); };

http.createServer(medLogg).listen(8442, "127.0.0.1", () => console.log("prov på egna datorn: http://localhost:8442"));
const cert = path.join(HAR, "cert.pem"), key = path.join(HAR, "key.pem");
if (fs.existsSync(cert) && fs.existsSync(key)) {
  // EN port för telefonen. Skriver man adressen utan https:// provar telefonen vanlig http, och en ren https-port
  // svarar då med tystnad ("sidan kan inte nås"). Första byten avgör: 22 = https, annars skickas man vidare till https.
  const saker = https.createServer({ cert: fs.readFileSync(cert), key: fs.readFileSync(key) }, medLogg);
  saker.on("tlsClientError", (e, s) => logg(s, "https misslyckades: " + (e.code || e.message)));
  const vidare = http.createServer((req, res) => {
    logg(req.socket, "http, skickas till https");
    res.writeHead(301, { location: "https://" + (req.headers.host || "").replace(/:\d+$/, "") + ":8443" + req.url }); res.end();
  });
  net.createServer((s) => {
    s.on("error", () => {});
    s.once("data", (b) => { s.pause(); s.unshift(b); (b[0] === 22 ? saker : vidare).emit("connection", s); process.nextTick(() => s.resume()); });
  }).listen(8443, () => console.log("telefonen: https://<adress>:8443"));
} else console.log("cert.pem och key.pem saknas - ingen https, telefonen kan inte mäta");
