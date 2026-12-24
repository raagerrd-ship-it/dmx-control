// MONITORN STÄLLS AV SIG SJÄLV - EGEN MODUL (2026-12-22, ägaren: "har vi usb sladden kopplad. Kan den inte automatiskt justera
// volym på Monitor? så den justerar på mixern. och Gain står fast på 1 i input på pi").
// Boxens linjeingång sitter i mixerns MON 1 och MON 2, som bara går till boxen och har egen volym. Förr ställdes den för hand
// (Monitor -5,0 dB, 11-13) mot den låsta nivån i /setup Ingångsnivå. Vakten gör samma sak: varannan sekund frågas motorn om
// ingångens topp (ingångsmätaren, GET /api/input/level, det råa ljudet före allt), och Monitor flyttas så att toppen hamnar i
// zonen runt den låsta nivån (cal.peakDb, samma +-3 dB som mätaren i /setup visar). En källa: målet är ägarens låsning, inget eget tal.
//   KLIPPER ingången: ner 3 dB direkt.
//   Toppen över zonen en hel minut musik: ner till målet i ett steg.
//   Toppen under zonen en hel minut musik: upp ETT steg på mixern (0,63 dB). Långsamt med flit: en lugn låt ska inte lyftas
//   till samma nivå som en stark, då plattas ljusets dynamik till.
//   Tyst, ingen låsning eller inget svar: ingenting rörs och minuten står still.
//   EFTER VARJE FLYTT hoppas två frågor över (4 s): mätarens topp är den högsta på 3 s och bär annars med sig ljudet från före
//   flytten in i nästa minut. Mätt i ladan 12-22 19:00-19:01: samma 3,8 dB för högt drog ner Monitor två gånger.
// Motorns förstärkning rörs inte: den står fast på 1 på linjeingången (index.ts setGainLock).
// MIXERN SVARAR INTE över USB: vakten vet bara det den själv har ställt. Den börjar på -5,0 dB (eller det den senast ställde,
// monitor.json) och ställer det vid start. Drar någon i Monitor i mixerappen gäller det tills vaktens nästa steg.
// KRÄVER MIXERN i USB: utan den görs ingenting och ingenting frågas. När mixern syns igen ställs vaktens värde en gång.
// Stängs vakten av står Monitor kvar där den står.
// TA BORT: radera den här filen, prov-monitorvakt.mjs, systemd/pi-dmx-monitor.service och monitor.json, blocket MONITORNS NIVÅ sist i
// mixer.mjs, raderna om pi-dmx-monitor i install.sh, rutten POST /api/ljud/monitor och fältet monitor i GET /api/ljud i motorns
// ljudprogram.ts, och reglaget tLjudMonitor på boxens sida. Sedan ställs Monitor för hand som förr.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { hittaMixer, stallMonitor, nivaTillCc, ccTillNiva } from "./mixer.mjs";

export const START_DB = -5;          // ägarens handinställning 11-13
const GOLV = -25, TAK = 5;           // vakten går aldrig utanför. Ett första förslag.
const ZON = 3;                       // dB runt den låsta toppen, som mätaren i /setup
const NER_KLIPP = 3;                 // dB ner direkt när ingången klipper
const VANTA = 2;                     // frågor som hoppas över efter en flytt: mätarens 3 s ska hinna bli nya
const FONSTER = 30;                  // frågor med musik innan ett steg: en minut
const FRAGA_MS = 2000;
const MUSIK = new Set(["lag", "bra", "hog"]);

/** Närmaste värde mixern kan ta, inom vaktens gränser. */
export const tillSteg = (db) => Math.round(ccTillNiva(nivaTillCc(Math.max(GOLV, Math.min(TAK, db)))) * 100) / 100;
const ETT_STEG = (db) => tillSteg(ccTillNiva(nivaTillCc(db) + 1));

/** Vakten utan klocka och utan omvärld, så att den går att prova: `niva()` ger motorns svar { state, peakDb, cal },
 *  `stall(db)` ställer mixern, `mixer()` säger om mixern sitter i USB, `spara(db)` minns värdet. */
export function skapaVakt({ niva, stall, mixer, spara = () => {}, start = START_DB }) {
  const v = { db: tillSteg(start), topp: -Infinity, k: 0, hade: false, vanta: 0,
    async flytta(db) { db = tillSteg(db); v.topp = -Infinity; v.k = 0; if (db === v.db) return; v.db = db; v.vanta = VANTA; await stall(db); spara(db); },
    async tick() {
      if (!mixer()) { v.hade = false; v.topp = -Infinity; v.k = 0; return; }
      if (!v.hade) { v.hade = true; await stall(v.db); }   // start, eller mixern är tillbaka
      if (v.vanta > 0) { v.vanta--; return; }               // mätarens 3 s bär ännu ljudet från före flytten
      let n; try { n = await niva(); } catch { return; }
      const mal = n && n.cal && Number.isFinite(n.cal.peakDb) ? n.cal.peakDb : null;
      if (mal === null) return;                             // ingen låst nivå att gå mot
      if (n.state === "klipper") return v.flytta(v.db - NER_KLIPP);
      if (!MUSIK.has(n.state) || !Number.isFinite(n.peakDb)) return;
      if (n.peakDb > v.topp) v.topp = n.peakDb;
      if (++v.k < FONSTER) return;
      const fel = v.topp - mal;
      if (fel > ZON) return v.flytta(v.db - fel);
      if (fel < -ZON) return v.flytta(ETT_STEG(v.db));
      v.topp = -Infinity; v.k = 0;
    },
  };
  return v;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const MOTOR = "http://127.0.0.1", FIL = path.join(path.dirname(fileURLToPath(import.meta.url)), "monitor.json");
  let start = START_DB; try { const m = JSON.parse(fs.readFileSync(FIL, "utf8")); if (Number.isFinite(m.db)) start = m.db; } catch {}
  const vakt = skapaVakt({
    niva: async () => (await fetch(MOTOR + "/api/input/level", { signal: AbortSignal.timeout(1500) })).json(),
    stall: async (db) => { console.log("Monitor " + (await stallMonitor(db)) + " dB"); },
    mixer: () => !!hittaMixer(), spara: (db) => { try { fs.writeFileSync(FIL, JSON.stringify({ db })); } catch {} }, start,
  });
  let gar = false;
  const t = setInterval(async () => { if (gar) return; gar = true; try { await vakt.tick(); } catch (e) { console.log("Monitor kunde inte ställas: " + e.message); } gar = false; }, FRAGA_MS);
  const sluta = () => { clearInterval(t); process.exit(0); };
  process.on("SIGTERM", sluta); process.on("SIGINT", sluta);
  console.log("monitorvakten går");
}
