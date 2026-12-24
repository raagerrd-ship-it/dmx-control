// STYRNING AV FLOW 8 ÖVER USB (2026-12-13, ägaren: "bygg styrningen av de nio banden över USB").
// Mixern är ett vanligt USB-MIDI-kort. Linux ger det en rå port under /dev/snd, och dit skrivs kommandona
// som de är, tre byte per band. Inga beroenden.
// Kommandona ur mixerns manual, och lika i andras program på GitHub (abelroes/flow-8-midi, JamboPE/Flow8Control,
// d0xt0p/flow8-control; lästa som facit 12-13, ingen kod därifrån): huvudutgången är MIDI-kanal 8,
// CC 11-19 är de nio banden, 0-127 = -15..+15 dB med 64 = 0.
// Mixern svarar inte över USB (deras prov och manualen). Den som ställer måste alltså själv minnas vad som gäller.
import fs from "node:fs";
import { BAND } from "./analys.mjs";

const MAIN = 0xb7, CC_FORSTA = 11;   // 0xB0 = Control Change, + kanal 8 (räknad från 0: 7)
const PAUS_MS = 40;                  // mellan kommandona, som d0xt0p gör; nio band tar en tredjedels sekund

export const dbTillCc = (db) => Math.max(0, Math.min(127, Math.round(64 + db * 63 / 15)));
/** Det mixern faktiskt får: ett steg är 0,24 dB. */
export const ccTillDb = (cc) => (cc - 64) * 15 / 63;

/** Nio kommandon, ett per band, i bandens ordning. */
export function bandBytes(db) {
  if (!Array.isArray(db) || db.length !== BAND.length || db.some((v) => !Number.isFinite(v))) throw new Error("nio tal i dB krävs");
  return db.map((v, i) => Buffer.from([MAIN, CC_FORSTA + i, dbTillCc(v)]));
}

/** Var mixern sitter, eller null. `kort` är ljudkortets nummer (samma för `aplay -D plughw:<kort>`). */
export function hittaMixer() {
  let kort;
  try { kort = fs.readFileSync("/proc/asound/cards", "utf8"); } catch { return null; }   // inte Linux
  const m = /^\s*(\d+)\s+\[[^\]]*\]:.*FLOW/im.exec(kort);
  if (!m) return null;
  const port = fs.readdirSync("/dev/snd").filter((f) => f.startsWith(`midiC${m[1]}D`)).sort()[0];
  return port ? { kort: Number(m[1]), midi: "/dev/snd/" + port } : null;
}

async function skicka(bitar) {
  const mixer = hittaMixer();
  if (!mixer) throw new Error("ingen mixer ansluten");
  const fd = fs.openSync(mixer.midi, fs.constants.O_WRONLY);
  try {
    for (const b of bitar) { fs.writeSync(fd, b); await new Promise((r) => setTimeout(r, PAUS_MS)); }
  } finally { fs.closeSync(fd); }
}
const rund = (v) => Math.round(v * 100) / 100;

/** Ställer de nio banden. Svar: värdena i dB som mixern fick (rundade till dess steg). */
export async function stallBand(db) {
  const bitar = bandBytes(db);
  await skicka(bitar);
  return bitar.map((b) => rund(ccTillDb(b[2])));
}

// HUVUDUTGÅNGENS NIVÅ OCH BEGRÄNSARE (2026-12-13, ägaren: "bygg nivån ut och begränsaren också").
// Nivån är mixerns huvudreglage: CC 7, 0 = av, 1-127 = -70..+10 dB. Begränsaren är taket för hur starkt
// mixern släpper ut: CC 8, 0-127 = -30..0 dB, där 0 dB är högst upp (minst ingrepp). Samma tal i manualen och hos de tre på GitHub.
export const NIVA = { min: -70, max: 10 }, BEGR = { min: -30, max: 0 };
export const nivaTillCc = (db) => Math.max(1, Math.min(127, 1 + Math.round((db - NIVA.min) * 126 / (NIVA.max - NIVA.min))));
export const ccTillNiva = (cc) => NIVA.min + (cc - 1) * (NIVA.max - NIVA.min) / 126;
export const begrTillCc = (db) => Math.max(0, Math.min(127, Math.round((db - BEGR.min) * 127 / (BEGR.max - BEGR.min))));
export const ccTillBegr = (cc) => BEGR.min + cc * (BEGR.max - BEGR.min) / 127;
const tal = (db, g) => { if (!Number.isFinite(db) || db < g.min || db > g.max) throw new Error(`ett tal mellan ${g.min} och ${g.max} dB krävs`); return db; };
export const nivaBytes = (db) => Buffer.from([MAIN, 7, nivaTillCc(tal(db, NIVA))]);
export const begrBytes = (db) => Buffer.from([MAIN, 8, begrTillCc(tal(db, BEGR))]);

/** Svar: det mixern fick, i dB. */
export async function stallNiva(db) { const b = nivaBytes(db); await skicka([b]); return rund(ccTillNiva(b[2])); }
export async function stallBegransare(db) { const b = begrBytes(db); await skicka([b]); return rund(ccTillBegr(b[2])); }

// KARAOKE (2026-12-13, ägaren: "lite effekt på mic ingången" - "Första, och ja en fjärde knapp"): mikrofonernas ingångar
// skickas till mixerns effekt 1 (CC 16 på ingångens egen MIDI-kanal). Bara det rörs: vilken effekt som ligger i effekt 1
// väljer ägaren i mixerappen, och ingångarnas nivå, ton och förstärkning står som de står.
// Ingångarna räknas 0-5: uttag 1, 2, 3, 4, 5/6 och 7/8 (MIDI-kanal 1-6).
export const INGANGAR = ["1", "2", "3", "4", "5/6", "7/8"];
const SKICKA_DB = -10;   // hur starkt mikrofonen skickas till effekten i karaoke. Ett första förslag, ställs efter ägarens öra.
export function karaokeBytes(mikar, pa) {
  if (!Array.isArray(mikar) || mikar.some((m) => !Number.isInteger(m) || m < 0 || m >= INGANGAR.length)) throw new Error("ingångar 0-5 krävs");
  return mikar.map((m) => Buffer.from([0xb0 + m, 16, pa ? nivaTillCc(SKICKA_DB) : 0]));   // 0 = av: ingenting skickas till effekten
}
export async function stallKaraoke(mikar, pa) { await skicka(karaokeBytes(mikar, pa)); }

// MONITORNS NIVÅ (2026-12-22, ägaren: "Kan den inte automatiskt justera volym på Monitor? så den justerar på mixern"):
// boxens linjeingång sitter i MON 1 och MON 2 (ägaren 12-22: "mon 1 och 2, ja bara till boxen, monitor har separat volym").
// Bussarna är MIDI-kanal 9 och 10 (manualen), nivån CC 7 som på huvudutgången (0 = av, 1-127 = -70..+10 dB). Att CC 7 gäller
// också MON-bussarna står bara i abelroes/flow-8-midi (docs/flow8-midi-implementation.md), inte i manualens tabell: INTE PROVAT.
// Båda ställs alltid lika. Hör till monitorvakt.mjs och tas bort med den.
const MON = [0xb8, 0xb9];
export const monBytes = (db) => MON.map((k) => Buffer.from([k, 7, nivaTillCc(tal(db, NIVA))]));
/** Svar: det mixern fick, i dB. */
export async function stallMonitor(db) { const b = monBytes(db); await skicka(b); return rund(ccTillNiva(b[0][2])); }
