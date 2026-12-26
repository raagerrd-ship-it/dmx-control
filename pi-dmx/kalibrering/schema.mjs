// KVÄLLENS VOLYMSCHEMA (2026-12-26, ägaren: "så hyraren kan bygga ett schema. tex fram till 22.00 0 dB, fram till 24.00 -10 dB
// efter det -20 dB"). Schemat ändrar bara Main-vaktens gräns; vakten (mainvakt.mjs) gör sänkningen. Ägarens gräns gäller alltid.
//   schema.json = { rader: [{ till, db }], efter, slut }: högst `db` fram till tiden `till`, sedan `efter`, och vid `slut` (klockan 12 dagen
//   efter) finns schemat inte mer, så att nästa hyrare inte får det. Tiderna är hela tidpunkter (ms) som telefonen räknat ut: midnatt och
//   sommartid behöver ingen egen räkning här.
// KLOCKAN: boxen har ingen klockkrets (12-26: "RTC time: n/a"). Utan internet står den efter en start på tiden den stängdes av. Då gäller
//   telefonens tid, som sidan skickar när den öppnas. Den sparas mot boxens gångtid och boxens egen klocka rörs inte, så ljuset märker inget.
//   Är tiden okänd (ny start utan internet, ingen har öppnat sidan) vilar schemat tills någon öppnar Ljudet. Main står då på -35 (mainstart.sh).
// TA BORT: radera den här filen, prov-schema.mjs, rutten /api/schema i server.mjs, kortet `schema` i public/index.html, och ge vakten lasGrans() rakt av.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NIVA } from "./mixer.mjs";

const HAR = path.dirname(fileURLToPath(import.meta.url)), KOR = process.platform === "linux" ? "/run" : os.tmpdir();
const FIL = path.join(HAR, "schema.json"), GRANSFIL = path.join(HAR, "mainvakt.json"), KLOCKFIL = path.join(KOR, "pi-dmx-klocka.json"), NTP = "/run/systemd/timesync/synchronized";
export const GRANS_STANDARD = 0, LAGST = -40, RADER = 6, DYGN = 36 * 3600e3;
const json = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")); } catch { return null; } };
const skriv = (f, o) => { fs.writeFileSync(f + ".ny", JSON.stringify(o)); fs.renameSync(f + ".ny", f); };

/** Ägarens gräns i dB (mainvakt.json). Saknas den gäller GRANS_STANDARD. */
export function lasGrans(fil = GRANSFIL) { const j = json(fil); return j && Number.isFinite(j.grans) && j.grans >= NIVA.min && j.grans <= NIVA.max ? j.grans : GRANS_STANDARD; }

/** null = schemat går att använda, annars vad som är fel. */
export function schemaFel(s, agarens, nu) {
  if (!s || !Array.isArray(s.rader) || s.rader.length < 1 || s.rader.length > RADER) return `1 till ${RADER} tider krävs`;
  const db = [...s.rader.map((r) => r && r.db), s.efter];
  if (db.some((d) => !Number.isFinite(d) || d < LAGST || d > agarens)) return `Volymen ska vara mellan ${LAGST} och ${agarens} dB.`;
  const t = [...s.rader.map((r) => r.till), s.slut];
  if (t.some((x) => !Number.isFinite(x)) || t.some((x, i) => i && x <= t[i - 1])) return "Tiderna ska komma i ordning.";
  if (s.slut <= nu || s.slut > nu + DYGN) return "Schemat gäller en kväll i taget.";
  return null;
}
/** Schemats gräns vid tiden `nu`, eller null när inget schema gäller. */
export function schemaNu(s, nu) {
  if (!s || nu === null || nu >= s.slut) return null;
  const r = s.rader.find((x) => nu < x.till);
  return r ? r.db : s.efter;
}
/** Tiden nu i ms, eller null när boxen inte vet. `upp` = boxens gångtid i ms. */
export function tidNu({ ntp, klocka, egen, upp }) { return ntp ? egen : klocka && Number.isFinite(klocka.tid) && upp >= klocka.upp ? klocka.tid + upp - klocka.upp : null; }

const ntp = () => process.platform !== "linux" || fs.existsSync(NTP);
export const nuTid = () => tidNu({ ntp: ntp(), klocka: json(KLOCKFIL), egen: Date.now(), upp: os.uptime() * 1000 });
/** Telefonens tid: används bara när boxen inte har fått tiden från internet. En gästs telefon ger den bara om den saknas; den som är inloggad rättar den. */
export function telefonTid(tid, inloggad) { if (Number.isFinite(tid) && (inloggad ? !ntp() : nuTid() === null)) skriv(KLOCKFIL, { tid, upp: os.uptime() * 1000 }); }
export const lasSchema = () => { const s = json(FIL); return s && Array.isArray(s.rader) ? s : null; };
export const sparaSchema = (s) => skriv(FIL, { rader: s.rader.map((r) => ({ till: r.till, db: r.db })), efter: s.efter, slut: s.slut });
export const tabortSchema = () => fs.rmSync(FIL, { force: true });
/** Det vakten ska hålla just nu: ägarens gräns, eller schemats om den är lägre. */
export function gransNu() { const a = lasGrans(), s = schemaNu(lasSchema(), nuTid()); return s === null ? a : Math.min(a, s); }
/** Till sidan. Ett schema som gått ut lämnas inte. */
export function schemaLage() { const nu = nuTid(), s = lasSchema(), galler = schemaNu(s, nu) !== null; return { ok: true, hogst: lasGrans(), lagst: LAGST, nu, schema: galler ? s : null, grans: gransNu() }; }
