// KALIBRERING AV LJUDET - mätsidan. 2026-12-10: mätningen. 2026-12-13: förslagen (forslag.mjs) och mixerns nio band över USB (mixer.mjs).
//   node kalibrering/server.mjs [aplay-enhet]
// Sidan (public/index.html) spelar in med telefonens mikrofon medan den här spelar svepet, och får kurvan tillbaka.
// Telefonen släpper bara fram mikrofonen på en säker sida, därför https med eget certifikat (cert.pem + key.pem
// bredvid den här filen; saknas de går bara http på den egna datorn, för prov).
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { analysera, svep, svepSek, wav, BAND } from "./analys.mjs";
import { forslag, MAL_STANDARD } from "./forslag.mjs";
import { hittaMixer, stallBand, stallNiva, stallBegransare } from "./mixer.mjs";

const HAR = path.dirname(fileURLToPath(import.meta.url));
const SVEPFIL = path.join(HAR, "svep.wav"), SPAR = path.join(HAR, "matningar"), MALFIL = path.join(HAR, "mal.json");
const UT_ENHET = process.argv[2];   // Pi:n: mixerns kort, t.ex. plughw:FLOW8. Utan = datorns vanliga utgång
fs.writeFileSync(SVEPFIL, wav(svep()));
fs.mkdirSync(SPAR, { recursive: true });

// Prov hemma utan mixer (2026-12-10, datorns högtalare trasiga): `sonos:<adress>` spelar svepet i ett Sonos-rum.
// Sonos hämtar filen själv över vanlig http (se "vidare" nedan) och får tillbaka sin kö efteråt. Volymen rörs inte.
const SONOS = UT_ENHET && UT_ENHET.startsWith("sonos:") ? UT_ENHET.slice(6) : null;
async function sonos(act, args = "") {
  const r = await fetch(`http://${SONOS}:1400/MediaRenderer/AVTransport/Control`, {
    method: "POST", headers: { "content-type": "text/xml; charset=utf-8", soapaction: `"urn:schemas-upnp-org:service:AVTransport:1#${act}"` },
    body: `<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:${act} xmlns:u="urn:schemas-upnp-org:service:AVTransport:1"><InstanceID>0</InstanceID>${args}</u:${act}></s:Body></s:Envelope>` });
  const t = await r.text();
  if (!r.ok) throw new Error("Sonos svarade " + r.status + " på " + act);
  return t;
}
const falt = (xml, namn) => (xml.match(new RegExp(`<${namn}>([^<]*)`)) || [])[1] || "";
const vanta = (ms) => new Promise((r) => setTimeout(r, ms));
async function spelaSonos() {
  const min = Object.values(os.networkInterfaces()).flat().find((a) => a.family === "IPv4" && !a.internal).address;
  const fore = await sonos("GetMediaInfo");   // fälten läggs tillbaka som de kom (redan XML-kodade)
  await sonos("SetAVTransportURI", `<CurrentURI>http://${min}:8443/svep.wav</CurrentURI><CurrentURIMetaData></CurrentURIMetaData>`);
  try {
    await sonos("Play", "<Speed>1</Speed>");
    let borjat = false;
    for (const slut = Date.now() + 25000; Date.now() < slut; await vanta(200)) {
      const lage = falt(await sonos("GetTransportInfo"), "CurrentTransportState");
      if (lage === "PLAYING") borjat = true; else if (borjat) return;
    }
    throw new Error(borjat ? "Sonos slutade aldrig spela" : "Sonos började aldrig spela");
  } finally {
    await sonos("Stop").catch(() => {});
    await sonos("SetAVTransportURI", `<CurrentURI>${falt(fore, "CurrentURI")}</CurrentURI><CurrentURIMetaData>${falt(fore, "CurrentURIMetaData")}</CurrentURIMetaData>`).catch(() => {});
  }
}

// Målkurvan: ägarens egen om han har sparat en (en mätning av en inställning han tycker låter rätt), annars förslaget.
// Mäts målet och rummet med samma telefon tar telefonens egen kurva ut sig själv.
const nioTal = (v) => Array.isArray(v) && v.length === BAND.length && v.every((x) => Number.isFinite(x));
function lasMal() { try { const m = JSON.parse(fs.readFileSync(MALFIL, "utf8")); return nioTal(m) ? m : null; } catch { return null; } }
// Det banden står på. Mixern svarar inte över USB, så det är känt först när vi själva har ställt dem.
let stallt = null, niva = null, begr = null;   // samma sak för nivån ut och begränsaren
const lage = () => { const eget = lasMal(); return { ok: true, mixer: !!hittaMixer(), stallt, niva, begr, mal: eget || MAL_STANDARD, egetMal: !!eget }; };
// Nivån får aldrig hoppa upp: högst 5 dB per tryck, och första gången (okänt läge) högst -20 dB.
// Ett fel här hörs i högtalarna på full effekt, därför en gräns också i servern och inte bara på sidan.
const NIVA_START = -20, NIVA_STEG = 5;

let spelar = false;
function spelaSvep() {
  if (SONOS) return spelaSonos();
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
    // "/" är hyrarens enkla sida, "/setup" ägarens (ägaren 12-13: tak, mål och rattar hör hemma under /setup).
    const SIDOR = { "/": ["index.html", "text/html"], "/index.html": ["index.html", "text/html"], "/setup": ["setup.html", "text/html"], "/mat.js": ["mat.js", "text/javascript"] };
    if (req.method === "GET" && SIDOR[url]) {
      res.writeHead(200, { "content-type": SIDOR[url][1] + "; charset=utf-8", "cache-control": "no-store" });
      return res.end(fs.readFileSync(path.join(HAR, "public", SIDOR[url][0])));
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
    if (req.method === "GET" && url === "/api/lage") return json(res, 200, lage());
    if (req.method === "POST" && ["/api/forslag", "/api/band", "/api/niva", "/api/begransare", "/api/mal"].includes(url)) {
      const inn = JSON.parse((await kropp(req, 1 << 16)).toString("utf8"));
      if (url === "/api/forslag") return json(res, 200, { ...lage(), ...forslag(inn.band, lasMal() || MAL_STANDARD, stallt || undefined) });
      if (url === "/api/band") { stallt = await stallBand(inn.db); return json(res, 200, lage()); }
      if (url === "/api/niva") {
        if (inn.db > (niva === null ? NIVA_START : niva + NIVA_STEG + 0.5)) return json(res, 400, { ok: false, fel: niva === null ? `första gången högst ${NIVA_START} dB` : `höj högst ${NIVA_STEG} dB åt gången` });
        niva = await stallNiva(inn.db); return json(res, 200, lage());
      }
      if (url === "/api/begransare") { begr = await stallBegransare(inn.db); return json(res, 200, lage()); }
      if (!nioTal(inn.mal)) return json(res, 400, { ok: false, fel: "nio tal krävs" });
      fs.writeFileSync(MALFIL, JSON.stringify(inn.mal));
      return json(res, 200, lage());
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
    if (req.url === "/svep.wav") {   // Sonos hämtar svepet här; den godtar inte ett eget certifikat
      logg(req.socket, req.method + " /svep.wav " + (req.headers.range || ""));
      const fil = fs.readFileSync(SVEPFIL), m = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
      const a = m ? Number(m[1]) : 0, b = m && m[2] ? Math.min(Number(m[2]), fil.length - 1) : fil.length - 1;
      res.writeHead(m ? 206 : 200, { "content-type": "audio/wav", "accept-ranges": "bytes", "content-length": b - a + 1, ...(m ? { "content-range": `bytes ${a}-${b}/${fil.length}` } : {}) });
      return res.end(req.method === "HEAD" ? undefined : fil.subarray(a, b + 1));
    }
    logg(req.socket, "http, skickas till https");
    res.writeHead(301, { location: "https://" + (req.headers.host || "").replace(/:\d+$/, "") + ":8443" + req.url }); res.end();
  });
  net.createServer((s) => {
    s.on("error", () => {});
    s.once("data", (b) => { s.pause(); s.unshift(b); (b[0] === 22 ? saker : vidare).emit("connection", s); process.nextTick(() => s.resume()); });
  }).listen(8443, () => console.log("telefonen: https://<adress>:8443"));
} else console.log("cert.pem och key.pem saknas - ingen https, telefonen kan inte mäta");
