// DISKANTEN SÄNKS AV SIG SJÄLV - EGEN MODUL (2026-12-14, ägaren: "går inte den lägga under setup som toggle?" - "som också ren modul").
// Går bara när den är påslagen från boxens /setup (tjänsten pi-dmx-diskant, engine/src/ljudprogram.ts). Samma logik som förr låg i
// kalibreringens två timrar (12-13): varannan sekund frågas motorn om musikens nivå (analysatorns, GET /api/niva), var tionde sekund
// tas ett litet steg mot den sänkning nivån motiverar (autoMal/autoSteg här nedan). Rummets band, hyrarens ratt och festnivån läses
// ur minnet (lage.json) vid varje steg, så det kalibreringen ändrar gäller direkt. Stängs vakten av läggs banden tillbaka utan sänkning.
// KRÄVER MIXERN (ägaren 12-14: "skall ju bara fungera om den har kontakt med Flow 8 ... även diskantautomatiken"): utan mixer i USB
// gör vakten ingenting, den frågar inte ens motorn, och väntar tills mixern syns igen. Då läggs den sänkning som gällde tillbaka en gång.
// TA BORT automatiken: radera den här filen, prov-diskantvakt.mjs och systemd/pi-dmx-diskant.service, raderna om pi-dmx-diskant i install.sh, rutten
// POST /api/ljud/diskant i motorns ljudprogram.ts och reglaget tLjudDiskant på boxens sida. Kalibreringen och karaoke rörs inte.
import { fileURLToPath } from "node:url";
import { hittaMixer, stallBand } from "./mixer.mjs";
import { total, jamna } from "./diskant.mjs";
import { lasMinne, skrivVakt, tabortVakt, svepPagar } from "./minne.mjs";


const AUTO_MAX = -4;      // mest som sänks av sig själv
const UNDER = 6, OVER = 6;   // från 6 dB under festnivå (ingen sänkning) till 6 dB över (full sänkning); vid festnivå -2 dB
const TYST = 30;          // så här långt under festnivå räknas som paus: då står sänkningen kvar till nästa låt
const TAKT = 0.5;         // högst så här många dB per steg (ett steg var tionde sekund): ingen ska höra klangen ändras

/** Dit sänkningen ska, i dB (0..-4, halva steg). null = paus i musiken, rör inget. */
export function autoMal(niva, fest) {
  if (niva < fest - TYST) return null;
  const x = Math.max(0, Math.min(1, (niva - (fest - UNDER)) / (UNDER + OVER)));
  return Math.round(AUTO_MAX * x * 2) / 2 + 0;   // + 0: aldrig -0
}
/** Ett steg mot målet. */
export const autoSteg = (nu, mal) => nu + Math.max(-TAKT, Math.min(TAKT, mal - nu));

const FRAGA_MS = 2000, STEG_VAR = 5;   // frågan varannan sekund, steget var femte fråga (var tionde sekund)

/** Vakten utan klocka och utan omvärld, så att den går att prova: `niva()` ger motorns svar { db, tyst }, `minne()` ger minnet,
 *  `stall(band)` ställer mixern, `svep()` säger om ett mätsvep pågår, `mixer()` om mixern sitter i USB. */
export function skapaVakt({ niva, minne, stall, svep, mixer }) {
  const v = { auto: 0, hort: null, effekt: null, n: 0, hade: true,
    /** Var tionde sekund: ett litet steg mot den sänkning som nivån motiverar. Inte under ett svep, inte utan festnivå. */
    async steg() {
      const m = minne();
      if (m.fest === null) {   // festnivån borttagen: inget sänks av sig självt
        if (v.auto !== 0) { const fore = Math.min(m.manuell, v.auto); v.auto = 0; if (m.rum && m.manuell !== fore) await stall(total(m.rum, m.manuell, 0)); }
        return;
      }
      if (svep() || v.hort === null || !m.rum) return;
      const mal = autoMal(v.hort, m.fest);
      if (mal === null) return;
      const fore = Math.min(m.manuell, v.auto);
      v.auto = autoSteg(v.auto, mal);
      if (Math.min(m.manuell, v.auto) !== fore) await stall(total(m.rum, m.manuell, v.auto));
    },
    /** Varannan sekund. Steget tas före frågan, som när de två timrarna gick var för sig (steget såg nivån från förra frågan). */
    async tick() {
      if (!mixer()) { v.hade = false; v.effekt = null; v.hort = null; return; }   // ingen mixer: ingenting görs, ingenting frågas
      if (!v.hade) { v.hade = true; const m = minne(); if (m.rum && Math.min(m.manuell, v.auto) !== m.manuell) await stall(total(m.rum, m.manuell, v.auto)).catch((e) => console.log("diskanten kunde inte ställas: " + e.message)); }   // mixern är tillbaka
      if (v.n % STEG_VAR === STEG_VAR - 1) await v.steg().catch((e) => console.log("diskanten kunde inte ställas: " + e.message));
      v.n++;
      try { const n = await niva(); if (!n.tyst && Number.isFinite(n.db)) { v.effekt = jamna(v.effekt, n.db, 2 / 30); v.hort = Math.round(100 * Math.log10(v.effekt)) / 10; } else if (n.db === null) { v.effekt = null; v.hort = null; } }
      catch { v.effekt = null; v.hort = null; }
    },
    /** Vakten stängs av: banden tillbaka utan sänkningen. */
    async slut() { const m = minne(); if (mixer() && m.rum && Math.min(m.manuell, v.auto) !== m.manuell) await stall(total(m.rum, m.manuell, 0)); v.auto = 0; },
  };
  return v;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const MOTOR = "http://127.0.0.1";
  const vakt = skapaVakt({
    niva: async () => (await fetch(MOTOR + "/api/niva", { signal: AbortSignal.timeout(1500) })).json(),
    minne: lasMinne, svep: svepPagar,
    stall: stallBand, mixer: () => !!hittaMixer(),
  });
  const t = setInterval(async () => { await vakt.tick(); skrivVakt({ auto: vakt.auto, hort: vakt.hort }); }, FRAGA_MS);
  const sluta = async () => { clearInterval(t); await vakt.slut().catch(() => {}); tabortVakt(); process.exit(0); };
  process.on("SIGTERM", sluta); process.on("SIGINT", sluta);
  console.log("diskantvakten går");
}
