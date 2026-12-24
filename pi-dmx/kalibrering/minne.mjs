// DET DELADE MINNET (2026-12-14, ägaren: ljudprogrammet ska bara vara aktivt när det används). Tre fristående program läser här:
// kalibreringen (server.mjs, den enda som skriver lage.json), karaoke (karaoke.mjs) och diskantvakten (diskantvakt.mjs).
//   lage.json   = rummets nio band, hyrarens diskantratt, festnivån och mikrofonernas ingångar. Ligger bredvid programmen.
//   vaktens läge = diskantvaktens sänkning just nu och musikens nivå. Skrivs av vakten varannan sekund, därför i /run (minnet, inte kortet).
//   sveplåset   = finns medan kalibreringen spelar ett svep: då rör vakten inte banden.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BAND } from "./analys.mjs";
import { INGANGAR } from "./mixer.mjs";
import { STEG } from "./diskant.mjs";

const HAR = path.dirname(fileURLToPath(import.meta.url));
export const LAGEFIL = path.join(HAR, "lage.json");
const KOR = process.platform === "linux" ? "/run" : os.tmpdir();   // systemd skapar och tar bort mapparna (RuntimeDirectory); motorn ser på dem om programmen går
export const VAKTFIL = path.join(KOR, "pi-dmx-diskant", "lage.json"), SVEPLAS = path.join(KOR, "pi-dmx-ljud", "svep");

export const nioTal = (v) => Array.isArray(v) && v.length === BAND.length && v.every((x) => Number.isFinite(x));
export const godaMikar = (v) => Array.isArray(v) && v.every((m) => Number.isInteger(m) && m >= 0 && m < INGANGAR.length);
/** Minnet ur filen. Saknas den, eller är något fält trasigt, gäller grundvärdet för det fältet. */
export function lasMinne(fil = LAGEFIL) {
  try { const m = JSON.parse(fs.readFileSync(fil, "utf8")); return { rum: nioTal(m.rum) ? m.rum : null, manuell: STEG.includes(m.manuell) ? m.manuell : 0, fest: Number.isFinite(m.fest) ? m.fest : null, mikar: godaMikar(m.mikar) ? m.mikar : [] }; }
  catch { return { rum: null, manuell: 0, fest: null, mikar: [] }; }
}
export const sparaMinne = (minne, fil = LAGEFIL) => fs.writeFileSync(fil, JSON.stringify(minne));

const FARSK_MS = 10000;   // vakten skriver varannan sekund; äldre än så = vakten går inte
/** Diskantvaktens läge { auto, hort }, eller null om vakten inte går. */
export function lasVakt(fil = VAKTFIL) {
  try { if (Date.now() - fs.statSync(fil).mtimeMs > FARSK_MS) return null; const v = JSON.parse(fs.readFileSync(fil, "utf8")); return Number.isFinite(v.auto) ? { auto: v.auto, hort: Number.isFinite(v.hort) ? v.hort : null } : null; }
  catch { return null; }
}
export function skrivVakt(v, fil = VAKTFIL) { try { fs.mkdirSync(path.dirname(fil), { recursive: true }); fs.writeFileSync(fil, JSON.stringify(v)); } catch {} }
export function tabortVakt(fil = VAKTFIL) { try { fs.unlinkSync(fil); } catch {} }

const SVEP_MS = 30000;   // ett svep med marginal; ett lås som blivit liggande efter en krasch gäller inte längre än så
export function svepLas(pa, fil = SVEPLAS) { try { if (pa) { fs.mkdirSync(path.dirname(fil), { recursive: true }); fs.writeFileSync(fil, ""); } else fs.unlinkSync(fil); } catch {} }
export function svepPagar(fil = SVEPLAS) { try { return Date.now() - fs.statSync(fil).mtimeMs < SVEP_MS; } catch { return false; } }
