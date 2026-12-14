// Prov av diskantvakten utan mixer, motor och klocka:  node kalibrering/prov-diskantvakt.mjs   (tas bort tillsammans med diskantvakt.mjs)
import { total, jamna, RAKT } from "./diskant.mjs";
const dv = await import("./diskantvakt.mjs");
let fel = 0;
const lika = (vad, fick, vill) => { const ok = JSON.stringify(fick) === JSON.stringify(vill); if (!ok) fel++; console.log((ok ? "ok   " : "FEL  ") + vad + (ok ? "" : "\n       fick " + JSON.stringify(fick) + "\n       vill " + JSON.stringify(vill))); };
lika("mål: 6 dB under fest 0, vid fest -2, 6 dB över -4, och aldrig mer", [dv.autoMal(-26, -20), dv.autoMal(-20, -20), dv.autoMal(-14, -20), dv.autoMal(0, -20), dv.autoMal(-40, -20)], [0, -2, -4, -4, 0]);
lika("paus i musiken: rör inget", dv.autoMal(-55, -20), null);
let a2 = 0, steg2 = 0; while (a2 !== -4 && steg2 < 99) { a2 = dv.autoSteg(a2, -4); steg2++; }
lika("full sänkning tar åtta steg (80 s), ett halvt dB i taget", [steg2, dv.autoSteg(-1, -1), dv.autoSteg(-3, 0)], [8, -1, -2.5]);
// FACIT: de två timrarna som de stod i server.mjs till 12-14 (bd97e5a4), ordagrant, körda på en låtsad klocka. Frågan varannan sekund,
// steget var tionde; vid 10, 20, 30 s har stegets timer redan gått när frågans svar kommer, så steget ser nivån från förra frågan.
async function gamla(svar, minne, spelarVid = () => false) {
  let effekt = null, hort = null, auto = 0; const stallt = [], spar = [];
  const stallAllt = async () => { stallt.push(total(minne.rum, minne.manuell, auto)); };
  for (let i = 0; i < svar.length; i++) {
    const t = 2 * (i + 1), spelar = spelarVid(i);
    if (t % 10 === 0) await (async () => {
      if (spelar || minne.fest === null || hort === null || !minne.rum) return;
      const mal = dv.autoMal(hort, minne.fest);
      if (mal === null) return;
      const fore = Math.min(minne.manuell, auto);
      auto = dv.autoSteg(auto, mal);
      if (Math.min(minne.manuell, auto) !== fore) await stallAllt();
    })();
    try { const n = svar[i]; if (n === "fel") throw new Error("motorn svarar inte"); if (!n.tyst && Number.isFinite(n.db)) { effekt = jamna(effekt, n.db, 2 / 30); hort = Math.round(100 * Math.log10(effekt)) / 10; } else if (n.db === null) { effekt = null; hort = null; } }
    catch { effekt = null; hort = null; }
    spar.push([auto, hort]);
  }
  return { stallt, spar };
}
async function nya(svar, minne, { spelarVid = () => false, mixerVid = () => true } = {}) {
  let i = 0, fragor = 0; const stallt = [], spar = [];
  const v = dv.skapaVakt({ niva: async () => { fragor++; if (svar[i] === "fel") throw new Error("motorn svarar inte"); return svar[i]; }, minne: () => minne, stall: async (b) => { stallt.push(b); }, svep: () => spelarVid(i), mixer: () => mixerVid(i) });
  for (i = 0; i < svar.length; i++) { await v.tick(); spar.push([v.auto, v.hort]); }
  return { stallt, spar, fragor, v };
}
// En kväll i korthet (en fråga = 2 s): svagt, upp till festnivå, över festnivå, paus mellan låtar, motorn borta, inget ljud alls, svagt igen.
const svar = [];
const lagg = (n, s) => { for (let k = 0; k < n; k++) svar.push(typeof s === "function" ? s(k) : s); };
lagg(40, { db: -32, tyst: false }); lagg(120, (k) => ({ db: -32 + k * 0.15, tyst: false })); lagg(150, { db: -12, tyst: false });
lagg(20, { db: -70, tyst: true }); lagg(60, { db: -13, tyst: false }); lagg(3, "fel"); lagg(40, { db: -15, tyst: false });
lagg(8, { db: null, tyst: true }); lagg(200, { db: -34, tyst: false }); lagg(30, { db: -80, tyst: false });
const rum = [1, 0, -2, 0, 0, -1, 0, 2, 0];
for (const [namn, minne, spelarVid] of [
  ["ratten normal", { rum, manuell: 0, fest: -20 }, undefined],
  ["ratten mjukare (-2 dB)", { rum, manuell: -2, fest: -20 }, undefined],
  ["ett svep pågår en stund", { rum, manuell: 0, fest: -20 }, (i) => i >= 150 && i < 170],
  ["ingen festnivå satt", { rum, manuell: 0, fest: null }, undefined],
  ["banden aldrig ställda", { rum: null, manuell: 0, fest: -20 }, undefined],
]) {
  const g = await gamla(svar, minne, spelarVid), n = await nya(svar, minne, { spelarVid });
  lika(`samma steg som de gamla timrarna, ${namn}: ${svar.length} frågor, ${g.stallt.length} ställningar av mixern, lägst ${Math.min(0, ...g.spar.map((s) => s[0]))} dB`, [n.stallt, n.spar], [g.stallt, g.spar]);
}
// UTAN MIXER: ingenting frågas, ingenting ställs, inga fel. När mixern syns går vakten som vanligt.
const m0 = { rum, manuell: 0, fest: -20 };
let r = await nya(svar, m0, { mixerVid: () => false });
lika("utan mixer hela tiden: motorn frågas aldrig, mixern ställs aldrig, ingen sänkning, ingen nivå", [r.fragor, r.stallt.length, r.spar.every((s) => s[0] === 0 && s[1] === null)], [0, 0, true]);
await r.v.slut(); lika("utan mixer: avstängning ställer inget", r.stallt.length, 0);
r = await nya(svar, m0, { mixerVid: (i) => i >= 100 }); const sent = await nya(svar.slice(100), m0);
lika("mixern sätts i efter 200 s: därifrån samma steg som en vakt som startar då, och inget ställs i samma stund", [r.fragor, r.stallt, r.spar.slice(100)], [svar.length - 100, sent.stallt, sent.spar]);
// Mixern dras ur mitt i festen (sänkningen står på -4 dB) och sätts i igen: under tiden rörs inget, sedan läggs sänkningen tillbaka en gång.
r = await nya(svar.slice(0, 310), m0, { mixerVid: (i) => i < 250 || i >= 280 });
const fore = (await nya(svar.slice(0, 250), m0));
lika("mixern urdragen 60 s vid full sänkning: inget ställs under tiden, sänkningen står kvar och läggs tillbaka en gång när den är i igen",
  [fore.spar[249][0], r.spar.slice(250, 280).every((s) => s[0] === -4 && s[1] === null), r.stallt.length - fore.stallt.length, r.stallt[r.stallt.length - 1]],
  [-4, true, 1, total(rum, 0, -4)]);
// Avstängning: banden tillbaka utan sänkningen. Festnivån borttagen: sänkningen nollas vid nästa steg.
r = await nya(svar.slice(0, 250), m0); await r.v.slut();
lika("vakten stängs av vid -4 dB: banden läggs tillbaka utan sänkning", [r.stallt[r.stallt.length - 1], r.v.auto], [total(rum, 0, 0), 0]);
r = await nya(svar.slice(0, 250), m0); m0.fest = null; await r.v.steg();
lika("festnivån tas bort vid -4 dB: sänkningen nollas och banden läggs tillbaka", [r.stallt[r.stallt.length - 1], r.v.auto], [total(rum, 0, 0), 0]);
console.log(fel ? "PROV FEL" : "PROV OK"); process.exit(fel ? 1 : 0);
