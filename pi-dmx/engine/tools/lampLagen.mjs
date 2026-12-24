// LAMPKARTANS MÅTT, PROV (2026-12-21): skriver lampornas läge i cm från vänster ur kartan (config.ts lampLagen) för standardkartan,
// med ställning B till vänster, med två lampor som bytt plats, och med vända ställningar.   node tools/lampLagen.mjs [dist]
import { pathToFileURL } from "node:url"; import { resolve } from "node:path";
const { defaultConfig, lampLagen, lampOrdning } = await import(pathToFileURL(resolve(process.argv[2] || "dist")).href + "/config.js");
const fx = () => Array.from({ length: 8 }, (_, i) => ({ ...JSON.parse(JSON.stringify(defaultConfig.fixtures[0])), address: 1 + 8 * i }));   // riggens åtta lampor (standardkonfigen har fyra)
const rad = (namn, f, v) => console.log(namn.padEnd(34), "cm:", lampLagen(f, v).join(", "), "| lampa i listan:", lampOrdning(f, v).map((i) => i + 1).join(" "));
rad("standardkartan, A till vänster", fx(), "A");
rad("B till vänster", fx(), "B");
const f = fx(); f[0].plats = { stallning: "A", plats: 2 }; f[1].plats = { stallning: "A", plats: 1 };
rad("lampa 1 och 2 har bytt plats", f, "A");
const vand = (f, s) => { const i = f.map((_, k) => k).filter((k) => (k < 4 ? "A" : "B") === s); i.forEach((k, j) => { f[k].plats = { stallning: s, plats: i.length - j }; }); return f; };   // som /setup:s knapp Vänd
rad("vänd A", vand(fx(), "A"), "A");
rad("vänd B", vand(fx(), "B"), "A");
rad("vänd A och B", vand(vand(fx(), "A"), "B"), "A");
rad("vänd A och B, B till vänster", vand(vand(fx(), "A"), "B"), "B");
rad("standardkonfigens fyra lampor", JSON.parse(JSON.stringify(defaultConfig.fixtures)), "A");
