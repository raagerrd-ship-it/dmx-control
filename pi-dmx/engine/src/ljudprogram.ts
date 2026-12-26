/**
 * LJUDPROGRAMMETS KROKAR I MOTORN (samlade 2026-12-14, ägaren: "rena moduler som enkelt går att ta bort").
 * Ljudprogrammet bredvid motorn (kalibrering/) behöver två saker av ljuset: tystnad i ingången medan mätsvepet spelas, och
 * musikens nivå ur analysatorn. Allt det ligger här: tillståndet, de två anropen i den heta vägen och de två rutterna.
 *
 * TA BORT: radera filen, byt `ljudprogram.efter(hopp.analys(ljudprogram.fore(samples)))` mot `hopp.analys(samples)` i index.ts,
 * ta bort `ljudprogram.rutter(app, deps.cfg)`, fältet `mainDb` i sidans ram och de två `ljudprogram.stundGar(...)` i server.ts, den i index.ts (fysiska knappar), och importraderna. På sidan (public/index.html): kortet `ljudCard`
 * och `kollaLjud`.
 *
 * Heta vägen (fore, efter): en jämförelse och två additioner per hopp, inget skräp.
 *
 * PÅ BEGÄRAN (2026-12-14, ägaren: "den bara är aktiv när den används", "karaoken som en egen modul som aktiveras av sin knapp",
 * diskanten "under setup som toggle"): ljudprogrammet är tre fristående program som inte går av sig själva. Motorn vet bara
 * deras tjänstenamn och startar dem med systemctl (utanför ljudets och lampans takt, fel skrivs bara i loggen):
 *   pi-dmx-ljud          kalibreringen. Startas från /setup, avslutar sig själv efter tio minuter utan besök.
 *   pi-dmx-karaoke@pa/av körs en gång när kvällens stund blir eller slutar vara karaoke (mikrofonernas effekt i mixern).
 *   pi-dmx-diskant       diskanten sänks av sig själv. Av som standard, slås på och av från /setup och minns det över omstart.
 *   pi-dmx-monitor       mixerns Monitor (boxens ingång) ställs av sig själv mot den låsta ingångsnivån (12-22, monitorvakt.mjs). Som diskanten.
 *   pi-dmx-main          Main på mixern avläses ur ljudet (12-25, main.mjs). En mätning per start, startas medan sidan är öppen (mainNu, fältet mainDb i sidans ram).
 * Om de går syns på mapparna systemd skapar åt dem under /run (ingen process startas för att fråga).
 * KRÄVER MIXERN (ägaren 12-14: "karaoke skall ju bara fungera om den har kontakt med Flow 8", "även diskantautomatiken"): utan mixer
 * i USB går stunden karaoke inte att välja (stundGar) och diskanten inte att slå på. Försvinner mixern medan karaoke gäller ändras
 * inget: ljuset är festens och stunden står kvar tills någon trycker.
 */
import type { FastifyInstance } from "fastify";
import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { access, readFile } from "node:fs/promises";
import type { Frame } from "./analyser.js";

const systemctl = (...a: string[]): void => {
  execFile("systemctl", a, (e) => { if (e) console.warn(`[ljudprogram] systemctl ${a.join(" ")}: ${e.message}`); });
};
const finns = (p: string): Promise<boolean> => access(p).then(() => true, () => false);
/** Mixern sitter i USB: samma test som ljudprogrammets hittaMixer (kalibrering/mixer.mjs). */
const FLOW = /^\s*(\d+)\s+\[[^\]]*\]:.*FLOW/im;
const mixerFinns = (): Promise<boolean> => readFile("/proc/asound/cards", "utf8").then((k) => FLOW.test(k), () => false);
// vid ett knapptryck, aldrig i ljudets takt
const mixerNu = (): boolean => {
  try { return FLOW.test(readFileSync("/proc/asound/cards", "utf8")); } catch { return false; }
};
let stundVakt: ReturnType<typeof setInterval> | null = null, karaoke = false;

/** MÄTSVEPET (2026-12-13, ägaren: ljudprogrammet ska inte "krocka" med lamporna): ljudprogrammet bredvid motorn (kalibrering/)
 *  säger till innan det spelar sitt svep genom mixern, och ingången lämnar tystnad så länge. Analysatorn ser en vanlig paus
 *  i stället för 22 kickar, en minidrop och en låtgräns (bänk 12-13), och lamporna tonar ner som vid tystnad.
 *  ms = hur länge från nu (0 = slut nu), högst 15 s så att ingången aldrig kan bli stående tyst. */
let tystTill = 0;
function tyst(ms: number): void { tystTill = ms > 0 ? Date.now() + Math.min(15000, ms) : 0; }

// NIVÅN TILL LJUDPROGRAMMET (12-13, en källa per storhet): analysatorns råa nivå (frame.inputRms) samlas per hopp och lämnas som
// ett medel sedan förra frågan (GET /api/niva). Två tal i en fast Float64Array: inget skräp per hopp.
const nivaSum = new Float64Array(2);   // [summan av rms i kvadrat, antal hopp]
let senaste: Frame | null = null;      // analysatorns senaste svar (för frame.silent)
const lasNiva = () => {
  const n = nivaSum[1], db = n > 0 ? Math.round(100 * Math.log10(Math.max(nivaSum[0] / n, 1e-12))) / 10 : null;
  nivaSum[0] = 0;
  nivaSum[1] = 0;
  return { db, tyst: senaste ? senaste.silent : true };
};

// MAIN PÅ MIXERN (12-25, ägaren: "veta vad main output står på just nu", "på vänster sidan på högtalarna också"): modulen main.mjs
// (kalibrering/) mäter en gång per start och skriver { db, skal, at } i /run/pi-dmx-main/main.json. Här hålls bara det senaste svaret.
// mainNu() anropas när sidans ram byggs (bara medan någon har sidan öppen): en jämförelse per anrop, och varannan sekund läses filen
// och en ny mätning startas om svaret är äldre än 4 s. Ingen sida öppen = ingenting läses och ingenting startas.
// db = Main i dB, null = okänt (mainSkal: "ingen mixer", "monitorvakten av", "tyst", "ingången klipper", "ingen signal på USB",
// "upptagen", "motorn svarar inte"). Ett svar äldre än 20 s lämnas som okänt, så att sidan aldrig visar en gammal siffra som ny.
const MAIN_FIL = "/run/pi-dmx-main/main.json", MAIN_FRAGA = 2000, MAIN_NY = 4000, MAIN_GAMMAL = 20000;
let mainDb: number | null = null, mainSkal: string | null = "mäter", mainAt = 0, mainFragad = 0;
async function mainHamta(): Promise<void> {
  if (!(await mixerFinns())) {
    mainDb = null;
    mainSkal = "ingen mixer";
    mainAt = Date.now();
    return;
  }
  try {
    const m = JSON.parse(await readFile(MAIN_FIL, "utf8")) as { db?: unknown; skal?: unknown; at?: unknown };
    if (typeof m.at === "number") {
      mainDb = typeof m.db === "number" ? m.db : null;
      mainSkal = typeof m.skal === "string" ? m.skal : null;
      mainAt = m.at;
    }
  } catch { /* ingen mätning än */ }
  if (Date.now() - mainAt > MAIN_NY) systemctl("start", "--no-block", "pi-dmx-main");
}

export const ljudprogram = {
  /** Går stunden att välja nu? Karaoke kräver mixern i USB. Att lämna karaoke (tryck på aktiv stund = fest) går alltid. */
  stundGar(cfg: { moment?: string }, m: unknown): boolean { return m !== "karaoke" || cfg.moment === "karaoke" || mixerNu(); },
  /** Main på mixern i dB till sidans ram, null = okänt (se MAIN PÅ MIXERN ovan). Håller avläsningen igång medan någon frågar. */
  mainNu(): number | null {
    const nu = Date.now();
    if (nu - mainFragad > MAIN_FRAGA) { mainFragad = nu; void mainHamta(); }
    return nu - mainAt <= MAIN_GAMMAL ? mainDb : null;
  },
  /** Före analysatorn: hoppet nollas medan mätsvepet gäller (se tyst). Lämnar samma buffert tillbaka. */
  fore(hopp: Float32Array): Float32Array {
    if (tystTill !== 0) { if (Date.now() < tystTill) hopp.fill(0); else tystTill = 0; }   // mätsvepet (se tyst)
    return hopp;
  },
  /** Efter analysatorn: nivån till ljudprogrammet (lasNiva). Lämnar samma svar tillbaka. */
  efter(frame: Frame): Frame {
    nivaSum[0] += frame.inputRms * frame.inputRms;
    nivaSum[1]++;
    senaste = frame;
    return frame;
  },
  /** LJUDPROGRAMMET BREDVID MOTORN (kalibrering/, 12-13): POST tyst {ms} = ingången lämnar tystnad så länge (mätsvepet, se tyst);
   *  GET niva = musikens nivå ur analysatorn sedan förra frågan (db av fullt, null = inget ljud har kommit) och analysatorns tystnad.
   *  En källa: diskantautomatiken frågar här i stället för att själv lyssna på mixern. */
  rutter(app: FastifyInstance, cfg: { moment?: string }): void {
    app.post("/api/input/tyst", async (req) => {
      tyst(Math.max(0, Number((req.body as Record<string, unknown> | null)?.ms) || 0));
      return { ok: true };
    });
    app.get("/api/niva", async () => lasNiva());
    // PÅ BEGÄRAN (se filhuvudet): GET ljud = mixern syns, kalibreringen går, diskanten är på (gästsidans Karaoke-knapp och /setup);
    // POST ljud/kalibrering = starta kalibreringen; POST ljud/diskant {pa} = slå på eller av diskantens sänkning av sig själv.
    app.get("/api/ljud", async () => ({ mixer: await mixerFinns(), kalibrering: await finns("/run/pi-dmx-ljud"), diskant: await finns("/run/pi-dmx-diskant"), monitor: await finns("/run/pi-dmx-monitor") }));
    app.post("/api/ljud/kalibrering", async () => {
      systemctl("start", "--no-block", "pi-dmx-ljud");
      return { ok: true };
    });
    app.post("/api/ljud/diskant", async (req, reply) => {
      const pa = (req.body as Record<string, unknown> | null)?.pa === true;
      if (pa && !(await mixerFinns())) return reply.code(400).send({ ok: false, error: "diskanten kräver mixern (Flow 8) i USB" });
      systemctl(pa ? "enable" : "disable", "--now", "--no-block", "pi-dmx-diskant");
      return { ok: true, diskant: pa };
    });
    // MAIN PÅ MIXERN (12-25, se mainNu): samma svar som sidan får i sin ram, med skälet när värdet är okänt. För prov och felsökning.
    app.get("/api/ljud/main", async () => {
      const db = ljudprogram.mainNu();
      return { db, skal: db === null ? (Date.now() - mainAt > MAIN_GAMMAL ? "mäter" : mainSkal) : null, alder: mainAt ? Math.round((Date.now() - mainAt) / 100) / 10 : null };
    });
    app.post("/api/ljud/monitor", async (req, reply) => {
      const pa = (req.body as Record<string, unknown> | null)?.pa === true;
      if (pa && !(await mixerFinns())) return reply.code(400).send({ ok: false, error: "monitorn kräver mixern (Flow 8) i USB" });
      systemctl(pa ? "enable" : "disable", "--now", "--no-block", "pi-dmx-monitor");
      return { ok: true, monitor: pa };
    });
    // KARAOKE: en gång i sekunden ses om stunden blivit eller slutat vara karaoke (en jämförelse, inget skräp), och då körs
    // karaokemodulen en gång. Vid start är stunden alltid fest (index.ts), så inget körs då.
    if (stundVakt === null) {
      stundVakt = setInterval(() => {
        const k = cfg.moment === "karaoke";
        if (k !== karaoke) {
          karaoke = k;
          systemctl("start", "--no-block", k ? "pi-dmx-karaoke@pa" : "pi-dmx-karaoke@av");
        }
      }, 1000);
      stundVakt.unref();
    }
  },
};
