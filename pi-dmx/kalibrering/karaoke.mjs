// KARAOKE SOM EGEN MODUL (2026-12-14, ägaren: "karaoken som en egen modul som aktiveras av sin knapp"). Körs en gång och avslutas:
//   node karaoke.mjs pa     mikrofonernas ingångar skickas till mixerns effekt 1
//   node karaoke.mjs av     effekten tas bort
// Motorn startar den när kvällens stund blir eller slutar vara karaoke (engine/src/ljudprogram.ts, tjänsten pi-dmx-karaoke@pa / @av).
// Vilka ingångar: minnet (lage.json, väljs under kalibreringens /setup). Finns ingen mixer, eller är ingen ingång vald, händer inget.
import { fileURLToPath } from "node:url";
import { hittaMixer, stallKaraoke } from "./mixer.mjs";
import { lasMinne } from "./minne.mjs";

/** Svar: vad som gjordes, som text till loggen. `stall` och `mixer` kan bytas i ett prov. */
export async function karaoke(lage, { mikar = lasMinne().mikar, mixer = hittaMixer, stall = stallKaraoke } = {}) {
  if (lage !== "pa" && lage !== "av") throw new Error("pa eller av krävs");
  if (!mikar.length) return "ingen ingång är vald, inget ändrat";
  if (!mixer()) return "ingen mixer ansluten, inget ändrat";
  await stall(mikar, lage === "pa");
  return `effekten ${lage === "pa" ? "på" : "av"} för ingång ${mikar.join(", ")}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) karaoke(process.argv[2]).then((s) => console.log("karaoke: " + s), (e) => { console.log("karaoke kunde inte ställas: " + e.message); process.exitCode = 1; });
