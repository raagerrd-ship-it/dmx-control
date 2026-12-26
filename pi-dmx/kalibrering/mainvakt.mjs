// MAIN-VAKTEN: VOLYMTAKET - EGEN MODUL (2026-12-26, ägaren: "du behöver inte sätta limitern, utan justera bara ner master volymen").
// Går Main på mixern över gränsen drar boxen ner den till gränsen. Den höjer aldrig med flit.
// GRÄNSEN i dB är ett tal på ett ställe: mainvakt.json, { "grans": 0 }. Läses om varannan sekund, ingen omstart behövs.
// Saknas filen gäller GRANS_STANDARD (schema.mjs). Hyrarens schema kan sätta den lägre. Ägaren 12-26: "-30 nu som test. sen kan vi sätta den på 0 dB tillsvidare" (Main går till +10).
// SÅ GÖR DEN: mixerns USB-ljud läses hela tiden och Main räknas ut var halv sekund över 3 s, med samma räkning som main.mjs (en källa).
//   Över gränsen med mer än MARG (räkningens fel) två gånger i följd: Main ställs på gränsen. Sedan 4 s väntan medan fönstret byts ut.
// MIXERN TAR BARA ETT ABSOLUT LÄGE och svarar inte. Är räkningen fel (kanalernas reglage eller skicken till MON flyttade) kan Main i själva
//   verket stå UNDER gränsen, och då höjer kommandot. Därför jämförs USB-ljudet 1 s före och 1 s efter: blev det starkare tas höjningen
//   tillbaka direkt, och felet räknas bort tills vakten eller mixern startar om.
// GRÄNSEN SÄNKS (schemat byter): står Main över den nya tonas den ner TON dB i sekunden i mixerns egna steg (0,6 dB), inget hopp. Drar någon
//   ner själv under tiden slutar toningen. Höjs gränsen rörs inte Main.
// GÖR INGENTING när läget är okänt: tyst, ingen mixer, monitorvakten av, ingången klipper, 4 s efter att Monitor flyttats, och när ingången
//   ligger mer än ZON under den låsta nivån (svag musik, eller MON neddragen för hand).
//   MON uppdragen för hand gör räkningen för låg: då släpper vakten igenom tills monitorvakten rättat MON (en till två minuter).
// SIDANS SIFFRA: bara en i taget kan läsa mixerns USB-ljud, så vakten skriver /run/pi-dmx-main/main.json åt motorn i stället för main.mjs.
// TA BORT: radera den här filen, prov-mainvakt.mjs, systemd/pi-dmx-mainvakt.service och raderna om mainvakt i install.sh. main.mjs tar då över siffran.
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { hittaMixer, stallNiva, nivaTillCc, NIVA } from "./mixer.mjs";
import { raknaMain } from "./main.mjs";
import { gransNu } from "./schema.mjs";

const MARG = 2;          // dB över gränsen innan den griper in: räkningen har visat upp till 1,5 dB fel
const ZON = 6;           // dB under den låsta ingångsnivån som ännu går att lita på (toppen den senaste sekunden, så att en neddragen MON syns direkt)
const HOJT = 2;          // dB starkare efter kommandot = det höjde
const FRAGA_MS = 500, VANTA = 8, KOLL = 5;   // frågor: 4 s väntan efter ett kommando, kollen efter 1,5 s
const TON = 0.2;         // dB i sekunden: 10 dB tar knappt en minut
const BLOCK = 12, SEK1 = 4;                  // USB-ljudet i kvartssekunder: 3 s som ingångsmätaren, och den senaste sekunden

/** Vakten utan klocka och omvärld. `las()` ger { usbDb, usb1Db, ing, monitor }, `stall(db)` ställer Main, `grans()` ger gränsen. Svar: { db, skal } till sidan. */
export function skapaVakt({ las, stall, grans, logg = () => {} }) {
  const v = { fel: 0, over: 0, vanta: 0, stabil: 0, mon: null, fore: null, nu: [], g: null, ton: null,
    nolla() { v.fel = 0; v.over = 0; v.vanta = 0; v.stabil = 0; v.fore = null; v.ton = null; },
    async tick() {
      const l = await las(), m = raknaMain(l), mot = grans(), g = v.ton === null ? mot : Math.max(v.ton, mot);   // under toningen är gränsen på väg ner
      if (l.monitor !== v.mon) { v.mon = l.monitor; v.stabil = 0; }
      v.nu.push(l.ing && Number.isFinite(l.ing.nowDb) ? l.ing.nowDb : -120); if (v.nu.length > 3) v.nu.shift();
      if (v.vanta > 0) {
        v.vanta--;
        if (v.vanta === KOLL && v.fore && Number.isFinite(l.usb1Db) && l.usb1Db - v.fore.usb1Db > HOJT) {
          const hojt = l.usb1Db - v.fore.usb1Db, ratt = Math.max(NIVA.min, v.fore.till - hojt);
          v.fel += v.fore.db - ratt; v.vanta = VANTA; v.fore = null; v.ton = null; v.g = mot;
          logg(`räkningen var fel: Main stod på cirka ${ratt.toFixed(1)} dB, ställs tillbaka dit`);
          await stall(ratt);
        }
        return { db: null, skal: "mäter" };
      }
      if (m.db === null) { v.over = 0; v.stabil = 0; return m; }
      const db = m.db - v.fel, mal = l.ing.cal && l.ing.cal.peakDb;
      if (++v.stabil <= 8) { v.over = 0; return { db, skal: null }; }   // 4 s musik med stilla Monitor: båda fönstren är fulla
      if (!(Number.isFinite(mal) && Math.max(...v.nu) >= mal - ZON)) { v.over = 0; return { db, skal: null }; }
      if (v.g !== null && mot < v.g && v.ton === null && db > mot) {      // gränsen sänktes: första steget kollas som ett vanligt kommando
        v.ton = Math.max(mot, Math.min(db, v.g) - MARG / 2);
        logg(`gränsen sänkt till ${mot}: Main tonas ner från cirka ${db} dB`);
        v.g = mot; v.over = 0; v.vanta = VANTA; v.fore = { db, usb1Db: l.usb1Db, till: v.ton };
        await stall(v.ton); return { db, skal: null };
      }
      v.g = mot;
      if (v.ton !== null) {
        if (v.ton <= mot || db < v.ton - MARG - 1) v.ton = null;          // framme, eller någon har dragit ner själv
        else if (db <= g + MARG) { const fore = nivaTillCc(v.ton); v.ton = Math.max(mot, v.ton - TON * FRAGA_MS / 1000); v.over = 0; if (nivaTillCc(v.ton) !== fore) await stall(v.ton); return { db, skal: null }; }
      }
      if (db <= g + MARG) { v.over = 0; return { db, skal: null }; }
      if (++v.over < 2) return { db, skal: null };
      v.over = 0; v.vanta = VANTA; v.fore = { db, usb1Db: l.usb1Db, till: g };
      logg(`Main cirka ${db} dB, över ${g}: dras ner till ${g}`);
      await stall(g);
      return { db: null, skal: "mäter" };
    },
  };
  return v;
}

/** USB-ljudets energi i kvartssekunder. */
export function usbMatare(blockN = 24000) {
  let rest = Buffer.alloc(0), sum = 0, n = 0; const ring = [];
  const db = (k) => (ring.length < k ? NaN : 10 * Math.log10(Math.max(ring.slice(-k).reduce((a, b) => a + b, 0) / (k * blockN), 1e-20)));
  return {
    ta(b) { if (rest.length) b = Buffer.concat([rest, b]); const hela = b.length - (b.length % 4);
      for (let i = 0; i < hela; i += 4) { const x = b.readInt32LE(i) / 2147483648; sum += x * x; if (++n === blockN) { ring.push(sum); if (ring.length > BLOCK) ring.shift(); sum = 0; n = 0; } }
      rest = b.subarray(hela); },
    db: () => db(BLOCK), db1: () => db(SEK1), nolla() { ring.length = 0; rest = Buffer.alloc(0); sum = 0; n = 0; },
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const HAR = path.dirname(fileURLToPath(import.meta.url)), UT = path.join("/run/pi-dmx-main", "main.json"), usb = usbMatare();
  const json = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
  let grans = null;
  const lasGrans = () => { const g = gransNu(); if (g !== grans) console.log(`gränsen är ${g} dB`); grans = g; };
  lasGrans();
  const vakt = skapaVakt({
    las: async () => {
      let ing = null; try { ing = await (await fetch("http://127.0.0.1/api/input/level", { signal: AbortSignal.timeout(400) })).json(); } catch {}
      const mon = fs.existsSync("/run/pi-dmx-monitor") ? json(path.join(HAR, "monitor.json")) : null;   // läget är bara känt medan vakten går
      return { usbDb: usb.db(), usb1Db: usb.db1(), ing, monitor: mon && Number.isFinite(mon.db) ? mon.db : null };
    },
    stall: async (db) => { console.log("Main " + (await stallNiva(db)) + " dB"); },
    grans: () => grans, logg: (t) => console.log(t),
  });
  let p = null, nasta = 0;
  const lyssna = () => {   // mixerns USB-ljud; dör den (mixern av) börjar vi om när mixern syns
    const mixer = hittaMixer(); if (!mixer) return;
    usb.nolla(); vakt.nolla();
    p = spawn("arecord", ["-q", "-D", `hw:${mixer.kort},0`, "-f", "S32_LE", "-r", "48000", "-c", "2", "-t", "raw"], { stdio: ["ignore", "pipe", "ignore"] });
    p.stdout.on("data", (b) => usb.ta(b)); p.on("error", () => { p = null; }); p.on("exit", () => { p = null; usb.nolla(); });
  };
  let gar = false, varv = 0;
  const t = setInterval(async () => {
    if (gar) return; gar = true;
    try {
      if (!p && Date.now() >= nasta) { nasta = Date.now() + 3000; lyssna(); }
      if (varv++ % 4 === 0) lasGrans();
      const svar = p ? await vakt.tick() : { db: null, skal: "ingen mixer" };
      if (varv % 4 === 0 || svar.db !== null) { fs.writeFileSync(UT + ".vakt", JSON.stringify({ ...svar, at: Date.now() })); fs.renameSync(UT + ".vakt", UT); }
    } catch (e) { console.log("Main-vakten: " + e.message); }
    gar = false;
  }, FRAGA_MS);
  const sluta = () => { clearInterval(t); if (p) p.kill(); process.exit(0); };
  process.on("SIGTERM", sluta); process.on("SIGINT", sluta);
  console.log("Main-vakten går");
}
