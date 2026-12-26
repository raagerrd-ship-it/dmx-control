// KALIBRERING AV LJUDET - mätsidan. 2026-12-10: mätningen. 2026-12-13: förslagen (forslag.mjs) och mixerns nio band över USB (mixer.mjs).
// 2026-12-14: går bara medan man kalibrerar. Startas från boxens /setup (tjänsten pi-dmx-ljud) och avslutar sig efter vilotiden (vila.mjs).
// Karaoke (karaoke.mjs) och diskantens sänkning av sig själv (diskantvakt.mjs) är egna program; här finns inga löpande timrar.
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
import { analysera, svep, svepSek, wav } from "./analys.mjs";
import { forslag, LYFT_MAX, MAL_STANDARD } from "./forslag.mjs";
import { hyrarkod } from "./hyrarkod.mjs";
import { lasGrans, nuTid, schemaFel, schemaLage, sparaSchema, tabortSchema, telefonTid } from "./schema.mjs";
import { hittaMixer, stallBand, stallNiva, stallBegransare, stallKaraoke } from "./mixer.mjs";
import { total, jamna, STEG, RAKT } from "./diskant.mjs";
import { lasMinne, sparaMinne, lasVakt, svepLas, nioTal, godaMikar } from "./minne.mjs";
import { vila } from "./vila.mjs";
import { sparrText, svepsparr } from "./svepsparr.mjs";

const HAR = path.dirname(fileURLToPath(import.meta.url));
const SVEPFIL = path.join(HAR, "svep.wav"), SPAR = path.join(HAR, "matningar"), MALFIL = path.join(HAR, "mal.json");
const UT_ENHET = process.argv[2];   // för prov: en annan utgång, eller sonos:<adress>. Utan = mixern om den sitter i USB, annars datorns vanliga utgång
// MOTORN BREDVID (port 80 på boxen). Tre saker går dit, och bara dit: "nu spelas ett svep" (ingången lämnar tystnad till analysatorn
// så länge, annars blir svepet kickar, en minidrop och en låtgräns i ljuset - bänk 12-13), musikens nivå och kvällens stund.
// Nivån och stunden frågas bara när sidan frågar (12-14), aldrig av sig själv.
// Finns ingen motor (prov på datorn) händer inget.
const MOTOR = "http://127.0.0.1";
const motor = async (vag, kropp) => (await fetch(MOTOR + vag, { signal: AbortSignal.timeout(1500), ...(kropp ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(kropp) } : {}) })).json();
/** ÄGARENS KOD (12-25, motorns pin.ts): kakan från boxens /setup följer med hit, och motorn säger om den gäller. Den egna datorn slipper. */
const agare = async (req) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress)
  || await fetch(MOTOR + "/api/pin", { headers: { cookie: req.headers.cookie || "" }, redirect: "error", signal: AbortSignal.timeout(1500) }).then((r) => r.json()).then((p) => p.agare === true, () => false);
const AGARENS = new Set(["/setup", "/api/mikar", "/api/karaoke", "/api/fest", "/api/niva", "/api/begransare", "/api/mal", "/api/hyrarkod"]);   // resten behöver hyrarens sida
const hyrare = hyrarkod();   // öppnar volymschemat (schema.mjs) och inget annat
const tystILjuset = (ms) => motor("/api/input/tyst", { ms }).catch(() => {});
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
function lasMal() { try { const m = JSON.parse(fs.readFileSync(MALFIL, "utf8")); return nioTal(m) ? m : null; } catch { return null; } }
// Det banden står på. Mixern svarar inte över USB, så det är känt först när vi själva har ställt dem.
// Minnet ligger i en fil (minne.mjs), så att en omstart av programmet inte glömmer rummets inställning:
//   rum = rummets nio band (null = aldrig ställda härifrån), manuell = hyrarens diskantratt i dB, fest = festnivån i dB av fullt,
//   mikar = ingångarna mikrofonerna sitter i (0-5), för karaoke. Bara det här programmet skriver filen.
const minne = lasMinne();
const spara = () => sparaMinne(minne);
// Nivån ut och begränsaren minns vi INTE över en omstart: står nivån fel i minnet kan ett tryck på +5 bli ett stort hopp.
let niva = null, begr = null;
let karaoke = false;   // om mikrofonerna just nu skickas till effekten: det senaste vi ställde här, och vid start boxens stund (karaoke.mjs ställde den)
motor("/api/moment").then((m) => { karaoke = m.moment === "karaoke"; }, () => {});
// Diskantens sänkning av sig själv (dB) kommer från diskantvakten när den går (minne.mjs lasVakt), annars 0.
const autoNu = () => lasVakt()?.auto ?? 0;
// Hur starkt musiken spelas nu (dB av fullt, null = motorn hör inget). Går vakten är det dess utjämnade nivå (en källa, en frågare).
// Annars frågas motorn när sidan frågar (var tredje sekund medan /setup är öppen) och jämnas här över cirka en halv minut;
// har ingen frågat på en halv minut börjar utjämningen om.
let effekt = null, fragadAt = 0;
async function hortNu() {
  const v = lasVakt(); if (v) return v.hort;
  const nu = Date.now(); if (nu - fragadAt > 30000) effekt = null;
  if (nu - fragadAt < 500) return effekt === null ? null : Math.round(100 * Math.log10(effekt)) / 10;   // två frågor tätt ihop: motorn har inget nytt medel än
  const k = Math.min(1, (fragadAt ? nu - fragadAt : 30000) / 30000); fragadAt = nu;
  try { const n = await motor("/api/niva"); if (!n.tyst && Number.isFinite(n.db)) effekt = jamna(effekt, n.db, k); else if (n.db === null) effekt = null; }
  catch { effekt = null; }
  return effekt === null ? null : Math.round(100 * Math.log10(effekt)) / 10;
}
const stallAllt = (rum = minne.rum, auto = autoNu()) => stallBand(total(rum, minne.manuell, auto));
const lage = async () => { const eget = lasMal(); return { ok: true, mixer: !!hittaMixer(), stallt: minne.rum, niva, begr, mal: eget || MAL_STANDARD, egetMal: !!eget, diskant: STEG.indexOf(minne.manuell), auto: autoNu(), fest: minne.fest, hort: await hortNu(), mikar: minne.mikar, karaoke, svepVanta: sparr.kvar(), svepText: sparr.kvar() ? sparrText(sparr.kvar()) : "" }; };
const stallLjudlage = async (pa) => { await stallKaraoke(minne.mikar, pa); karaoke = pa; };
// Nivån får aldrig hoppa upp: högst 5 dB per tryck, och första gången (okänt läge) högst -20 dB.
// Ett fel här hörs i högtalarna på full effekt, därför en gräns också i servern och inte bara på sidan.
const NIVA_START = -20, NIVA_STEG = 5;

/** Råljudet är knappt 1 MB per mätning: de senaste hundra ligger kvar så att de går att räkna om. Svaren (json) sparas alla. */
const RAA_KVAR = 100;
const gallra = () => fs.readdirSync(SPAR).filter((f) => f.endsWith(".pcm")).sort().slice(0, -RAA_KVAR).forEach((f) => fs.unlinkSync(path.join(SPAR, f)));

let spelar = false;
const sparr = svepsparr();   // gästens gräns; ägaren går förbi den
function spelaSvep() {
  if (SONOS) return spelaSonos();
  return new Promise((klar, fel) => {
    const p = process.platform === "win32"
      ? spawn("powershell", ["-NoProfile", "-Command", `(New-Object System.Media.SoundPlayer '${SVEPFIL}').PlaySync()`])
      : spawn("aplay", ["-q", ...(UT_ENHET ? ["-D", UT_ENHET] : hittaMixer() ? ["-D", "plughw:" + hittaMixer().kort] : []), SVEPFIL]);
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
    const SIDOR = { "/": ["index.html", "text/html"], "/index.html": ["index.html", "text/html"], "/setup": ["setup.html", "text/html"], "/mat.js": ["mat.js", "text/javascript"], "/stil.css": ["stil.css", "text/css"] };
    if (AGARENS.has(url) && !(await agare(req))) {
      if (req.method !== "GET") return json(res, 401, { ok: false, fel: "Ägarens kod krävs. Öppna boxens sida /setup först." });
      res.writeHead(302, { location: "http://" + (req.headers.host || "").replace(/:\d+$/, "") + "/setup", "cache-control": "no-store" }); return res.end();   // koden skrivs på boxens sida
    }
    if (req.method === "GET" && SIDOR[url]) {
      res.writeHead(200, { "content-type": SIDOR[url][1] + "; charset=utf-8", "cache-control": "no-store" });
      return res.end(fs.readFileSync(path.join(HAR, "public", SIDOR[url][0])));
    }
    if (req.method === "POST" && url === "/api/svep") {
      const s = sparr.kvar();
      if (s && !(await agare(req))) return json(res, 429, { ok: false, fel: sparrText(s) });
      if (spelar) return json(res, 409, { ok: false, fel: "ett svep spelas redan" });
      spelar = true;
      const angra = sparr.spelat();
      // Rummet mäts alltid utan diskantsänkningen, annars räknas den in i rummets kurva.
      const sankt = minne.rum && Math.min(minne.manuell, autoNu()) < 0 && hittaMixer();
      // Motorn får veta före (hela svepet och lite till) och efter (en halv sekund efterklang, sedan lyssnar ljuset igen).
      svepLas(true);   // diskantvakten rör inte banden under svepet
      try { if (sankt) await stallBand(minne.rum); await tystILjuset((svepSek() + 3) * 1000); await spelaSvep(); } catch (e) { angra(); throw e; } finally { spelar = false; svepLas(false); await tystILjuset(500); if (sankt) await stallAllt().catch(() => {}); }
      return json(res, 200, { ok: true, sek: svepSek() });
    }
    if (req.method === "POST" && url === "/api/matning") {   // rå 16-bitars mono, takten i x-rate
      const b = await kropp(req, 2 << 20), rate = Number(req.headers["x-rate"]);
      if (!(rate >= 8000 && rate <= 96000)) return json(res, 400, { ok: false, fel: "x-rate saknas" });
      const y = new Float64Array(b.length >> 1);
      for (let i = 0; i < y.length; i++) y[i] = b.readInt16LE(i * 2) / 32768;
      const svar = analysera(y, rate);
      const namn = new Date().toISOString().replace(/[-:.]/g, "").slice(0, 18);
      let telefon = null; try { telefon = JSON.parse(decodeURIComponent(req.headers["x-telefon"] || "null")); } catch {}
      fs.writeFileSync(path.join(SPAR, namn + ".pcm"), b);   // rå inspelning sparas, så att mätningen går att räkna om
      fs.writeFileSync(path.join(SPAR, namn + ".json"), JSON.stringify({ rate, telefon, ...svar }, null, 1));
      gallra();
      return json(res, 200, { namn, ...svar });
    }
    if (req.method === "POST" && url === "/api/schema") {   // hyrarens volymschema (schema.mjs). Bara `tid` = sidan öppnades: alla får se vad som gäller
      const inn = JSON.parse((await kropp(req, 1 << 16)).toString("utf8"));
      const inne = hyrare.inne(req.headers.cookie) || await agare(req);
      if ((inn.bort || inn.schema) && !inne) return json(res, 401, { ok: false, fel: "Logga in först." });
      telefonTid(inn.tid, inne);
      if (inn.bort) tabortSchema();
      if (inn.schema) { const f = schemaFel(inn.schema, lasGrans(), nuTid()); if (f) return json(res, 400, { ok: false, fel: f }); sparaSchema(inn.schema); }
      return json(res, 200, { ...schemaLage(), inne, kodSatt: hyrare.satt() });
    }
    if (req.method === "POST" && url === "/api/hyrare") {   // hyraren loggar in, eller skapar koden när ingen gäller
      const inn = JSON.parse((await kropp(req, 1 << 10)).toString("utf8")); telefonTid(inn.tid);
      const s = inn.ny ? hyrare.skapa(inn.kod) : hyrare.oppna(inn.kod, req.socket.remoteAddress);
      if (s.fel) return json(res, 401, { ok: false, fel: s.fel });
      res.setHeader("set-cookie", s.kaka); return json(res, 200, { ok: true });
    }
    if (req.method === "POST" && url === "/api/hyrarkod") {   // ägaren (AGARENS): gäller en kod, och nollställ den
      const inn = JSON.parse((await kropp(req, 1 << 10)).toString("utf8"));
      if (inn.bort) hyrare.bort();
      return json(res, 200, { ok: true, satt: hyrare.satt() });
    }
    if (req.method === "GET" && url === "/api/lage") return json(res, 200, await lage());
    if (req.method === "POST" && ["/api/forslag", "/api/band", "/api/diskant", "/api/mikar", "/api/karaoke", "/api/fest", "/api/niva", "/api/begransare", "/api/mal"].includes(url)) {
      const inn = JSON.parse((await kropp(req, 1 << 16)).toString("utf8"));
      if (url === "/api/forslag") return json(res, 200, { ...(await lage()), ...forslag(inn.band, lasMal() || MAL_STANDARD, minne.rum || undefined) });
      if (url === "/api/band") {
        if (!nioTal(inn.db)) return json(res, 400, { ok: false, fel: "nio tal krävs" });
        // En gäst får inte lyfta mer än förslaget självt gör: ett fel här hörs i högtalarna på full effekt.
        if (Math.max(...inn.db) > LYFT_MAX && !(await agare(req))) return json(res, 400, { ok: false, fel: `Högst +${LYFT_MAX} dB per band utan ägarens kod.` });
        await stallAllt(inn.db); minne.rum = inn.db; spara(); return json(res, 200, await lage());
      }
      if (url === "/api/diskant") {   // hyrarens ratt. Har banden aldrig ställts härifrån utgår vi från raka.
        if (!(inn.steg in STEG)) return json(res, 400, { ok: false, fel: "steg 0, 1 eller 2" });
        const fore = minne.manuell; minne.manuell = STEG[inn.steg];
        try { await stallAllt(minne.rum || RAKT); } catch (e) { minne.manuell = fore; throw e; }
        minne.rum ||= RAKT; spara(); return json(res, 200, await lage());
      }
      if (url === "/api/mikar") {     // ägaren: vilka ingångar mikrofonerna sitter i
        if (!godaMikar(inn.mikar)) return json(res, 400, { ok: false, fel: "ingångar 0-5 krävs" });
        if (karaoke && hittaMixer()) await stallLjudlage(false);   // de gamla ingångarna ska inte bli kvar med effekt
        minne.mikar = [...new Set(inn.mikar)].sort(); spara(); return json(res, 200, await lage());
      }
      if (url === "/api/karaoke") { await stallLjudlage(!!inn.pa); return json(res, 200, await lage()); }   // prov från /setup; annars sköter boxens knapp det
      if (url === "/api/fest") {      // ägaren: "så här starkt är fest". Utan festnivå sänks inget av sig självt.
        if (inn.bort) { minne.fest = null; spara(); if (minne.rum && hittaMixer()) await stallAllt(minne.rum, 0); return json(res, 200, await lage()); }   // vakten nollar sin sänkning vid nästa steg
        const hort = await hortNu();
        if (hort === null) return json(res, 400, { ok: false, fel: "boxen hör ingen musik" });
        minne.fest = hort; spara(); return json(res, 200, await lage());
      }
      if (url === "/api/niva") {
        if (inn.db > (niva === null ? NIVA_START : niva + NIVA_STEG + 0.5)) return json(res, 400, { ok: false, fel: niva === null ? `första gången högst ${NIVA_START} dB` : `höj högst ${NIVA_STEG} dB åt gången` });
        niva = await stallNiva(inn.db); return json(res, 200, await lage());
      }
      if (url === "/api/begransare") { begr = await stallBegransare(inn.db); return json(res, 200, await lage()); }
      if (!nioTal(inn.mal)) return json(res, 400, { ok: false, fel: "nio tal krävs" });
      fs.writeFileSync(MALFIL, JSON.stringify(inn.mal));
      return json(res, 200, await lage());
    }
    json(res, 404, { ok: false, fel: "finns inte" });
  } catch (e) {
    json(res, 500, { ok: false, fel: String(e.message || e) });
  }
}

const logg = (s, vad) => console.log(new Date().toTimeString().slice(0, 8), (s.remoteAddress || "?").replace("::ffff:", ""), vad);
// VILOTIDEN (vila.mjs): varje besök skjuter fram slutet. Under ett svep avslutas inget.
const besok = vila(() => { if (spelar) return besok(); console.log("ingen har varit här på en stund - avslutar"); process.exit(0); });
const medLogg = (req, res) => { besok(); logg(req.socket, req.method + " " + req.url); return svara(req, res); };

http.createServer(medLogg).listen(8442, "127.0.0.1", () => console.log("prov på egna datorn: http://localhost:8442"));
const cert = path.join(HAR, "cert.pem"), key = path.join(HAR, "key.pem");
if (fs.existsSync(cert) && fs.existsSync(key)) {
  // EN port för telefonen. Skriver man adressen utan https:// provar telefonen vanlig http, och en ren https-port
  // svarar då med tystnad ("sidan kan inte nås"). Första byten avgör: 22 = https, annars skickas man vidare till https.
  const saker = https.createServer({ cert: fs.readFileSync(cert), key: fs.readFileSync(key) }, medLogg);
  saker.on("tlsClientError", (e, s) => logg(s, "https misslyckades: " + (e.code || e.message)));
  const vidare = http.createServer((req, res) => {
    besok();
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
    s.setTimeout(10000, () => s.destroy());   // en uppkoppling som aldrig säger något
    s.once("data", (b) => { s.setTimeout(0); s.pause(); s.unshift(b); (b[0] === 22 ? saker : vidare).emit("connection", s); process.nextTick(() => s.resume()); });
  }).listen(8443, () => console.log("telefonen: https://<adress>:8443"));
} else console.log("cert.pem och key.pem saknas - ingen https, telefonen kan inte mäta");
