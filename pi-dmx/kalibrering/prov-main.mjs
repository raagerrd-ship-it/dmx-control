// Prov av Main-avläsningen utan mixer och motor:  node kalibrering/prov-main.mjs   (tas bort tillsammans med main.mjs)
import { raknaMain, rmsSamlare, KONST_DB } from "./main.mjs";
let fel = 0;
const lika = (vad, fick, vill) => { const ok = JSON.stringify(fick) === JSON.stringify(vill); if (!ok) fel++; console.log((ok ? "ok   " : "FEL  ") + vad + (ok ? "" : "\n       fick " + JSON.stringify(fick) + "\n       vill " + JSON.stringify(vill))); };
const bra = (rmsDb) => ({ state: "bra", rmsDb });
lika("ladan 12-25 15:55: Main -45", raknaMain({ usbDb: -63.8, ing: bra(-22.2), monitor: -5.24 }), { db: -45, skal: null });
lika("ladan 12-25 15:57: Main -35", raknaMain({ usbDb: -53.8, ing: bra(-21.9), monitor: -5.24 }), { db: -35, skal: null });
lika("Monitor flyttad 3 dB av vakten: ingången följer, svaret står kvar", raknaMain({ usbDb: -53.8, ing: bra(-18.9), monitor: -2.24 }), { db: -35, skal: null });
lika("halva dB: -35,3 blir -35,5", raknaMain({ usbDb: -50.0, ing: bra(-20.0), monitor: -5.3 - KONST_DB }).db, -35.5);
lika("monitorvakten av: okänt", raknaMain({ usbDb: -53.8, ing: bra(-21.9), monitor: null }), { db: null, skal: "monitorvakten av" });
lika("tyst", raknaMain({ usbDb: -110, ing: { state: "tyst", rmsDb: -80 }, monitor: -5 }), { db: null, skal: "tyst" });
lika("mätaren vilar", raknaMain({ usbDb: -50, ing: { state: "vilar", rmsDb: -120 }, monitor: -5 }).skal, "tyst");
lika("ingången klipper", raknaMain({ usbDb: -30, ing: { state: "klipper", rmsDb: -3 }, monitor: -5 }).skal, "ingången klipper");
lika("musik i ingången men inget på USB (Main av)", raknaMain({ usbDb: -130, ing: bra(-22), monitor: -5 }).skal, "ingen signal på USB");
lika("motorn svarar inte", raknaMain({ usbDb: -50, ing: null, monitor: -5 }).skal, "motorn svarar inte");
// rms: full skala fyrkant = 0 dBFS, halv = -6,02; delade bitar mitt i ett sampel ger samma svar
const b = Buffer.alloc(4 * 1000); for (let i = 0; i < 1000; i++) b.writeInt32LE((i % 2 ? -1 : 1) * 1073741824, i * 4);
const a = rmsSamlare(); a.ta(b); const d = rmsSamlare(); d.ta(b.subarray(0, 1001)); d.ta(b.subarray(1001, 2503)); d.ta(b.subarray(2503));
lika("rms av halv skala", Math.round(a.db() * 100) / 100, -6.02);
lika("rms när bitarna delar ett sampel", Math.round(d.db() * 100) / 100, -6.02);
lika("rms utan ljud", Number.isNaN(rmsSamlare().db()), true);
console.log(fel ? `\n${fel} FEL` : "\nPROV OK"); process.exit(fel ? 1 : 0);
