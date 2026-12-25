// node lappa.mjs <dist in> <mapp ut>: lägger mätraderna i motorns audio.js, dmx.js och index.js och skriver de fyra filerna till <mapp ut>.
// Bara hela rader läggs till, alla märkta. Tas de bort ska filen vara byte för byte som förut, annars stannar skriptet.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from "node:fs";
import { dirname, join } from "node:path"; import { fileURLToPath } from "node:url";
const M = " // LATENS-MATNING", IMP = 'import * as latens from "./latens.js";';
/** [ankarrad (börjar med, efter indrag), rad att lägga till, före/efter, antal ankaren som ska finnas] */
const LAPP = {
  "audio.js": [
    ["this.firstDataAt = 0;", "latens.segment();", "efter", "spawnArecord() {"],
    ['p.stdout.on("data", (buf) => {', "latens.batch(buf.length, buf);", "efter"]],
  "index.js": [
    ["const frame = ljudprogram.efter(hopp.analys(", "latens.hoppStart();", "fore"],
    ["hopp.koppla(frame);", "latens.hoppKlar(frame.kick);", "efter"],
    ["if (frame.kick) {", "latens.kickRuta();", "efter"],
    ["lastRenderMs = performance.now();", "latens.ruta(lastRenderMs);", "efter", "function renderAndSend() {"]],
  "dmx.js": [
    ["if (this.sock.writableLength > 0)", "latens.sandare(this.sock.writableLength);", "fore"],
    ["this.sock.write(this.outView);", "latens.fore(this.outView);", "fore"],
    ["this.sock.write(this.outView);", "latens.efter();", "efter"]],
};
export function lappa(namn, text) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n", sluttom = text.endsWith(nl);
  const L = (sluttom ? text.slice(0, -nl.length) : text).split(nl), ut = [...L];
  for (const [ank, rad, var_, efterRad] of LAPP[namn]) {
    let fran = 0;
    if (efterRad) { fran = ut.findIndex((l) => l.trim().startsWith(efterRad)); if (fran < 0) throw new Error(`${namn}: hittar inte "${efterRad}"`); }
    let tr = ut.map((l, i) => (i >= fran && l.trim().startsWith(ank) ? i : -1)).filter((i) => i >= 0);
    if (efterRad) tr = tr.slice(0, 1);
    if (tr.length !== 1) throw new Error(`${namn}: ankaret "${ank}" finns ${tr.length} gånger, ska vara 1. Bygget har ändrats, lägg inte ut.`);
    ut.splice(tr[0] + (var_ === "efter" ? 1 : 0), 0, ut[tr[0]].match(/^\s*/)[0] + rad + M);
  }
  ut.push(IMP + M);
  if (ut.filter((l) => !l.endsWith(M)).join(nl) + (sluttom ? nl : "") !== text) throw new Error(`${namn}: originalet är inte orört`);
  return ut.join(nl) + (sluttom ? nl : "");
}
if (process.argv.length === 4) {
  const [inn, ut] = process.argv.slice(2); mkdirSync(ut, { recursive: true });
  for (const f of Object.keys(LAPP)) writeFileSync(join(ut, f), lappa(f, readFileSync(join(inn, f), "utf8")));
  copyFileSync(join(dirname(fileURLToPath(import.meta.url)), "latens.js"), join(ut, "latens.js"));
  console.log("lappat: " + Object.keys(LAPP).join(", ") + " + latens.js, originalets rader orörda");
}
