/** INSTÄLLNINGARNA VID START: läser config.json och rättar det som inte får följa med från förra gången (gamla lägesnamn, kvällens stund,
 *  reglaget efter en kallstart, rökens uppvärmningsklocka). Efter det här är cfg samma objekt i hela motorn. */
import { readFileSync } from "node:fs";
import type { EngineConfig, Mode } from "./config.js";
import { EFFECT_MAP } from "./effects/registry.js";
import { pressMoment } from "./moment.js";
import { migrateFromMoods, maxOnColdBoot } from "./moods.js";
import { loadConfig, scheduleSave } from "./persist.js";

/** Migrera BORTTAGNA lägesnamn (pulse är ett RIKTIGT nuvarande läge → ej här). */
const LEGACY_MODES: Record<string, Mode> = { auto: "wave", comet: "wave", spectrum: "eq", vu: "gravity" };

export async function startConfig(): Promise<EngineConfig> {
  const cfg = await loadConfig();
  if (migrateFromMoods(cfg)) {
    scheduleSave(cfg);
    console.error('[config] stämningarna borttagna 2026-10-11: vredet på max (ljustak 1)');
  }
  if (maxOnColdBoot(cfg)) scheduleSave(cfg);   // kallstart -> reglaget på max (moods.ts)
  // BRÖLLOPSLÄGET: starta alltid i fest (ägaren) - en stund som lämnats på t.ex. 'tal' får inte följa med till nästa uthyrning.
  // pressMoment: taket tillbaka på festens 100 %
  if (cfg.moment && cfg.moment !== "fest") { pressMoment(cfg, "fest"); scheduleSave(cfg); }
  if (LEGACY_MODES[cfg.mode as string]) cfg.mode = LEGACY_MODES[cfg.mode as string];
  if (cfg.mode !== "smart" && cfg.mode !== "blackout" && !EFFECT_MAP.has(cfg.mode)) cfg.mode = "smart";
  cfg.fft.hop = 128;   // analys 375 Hz (beprövad tuning); render och DMX separat 200 Hz
  // LED-RINGEN (WS2812B) ÄR AVSTÄNGD TILLS VIDARE (ägaren). Fältet nollas så att /setup döljer ringkortet. Koden finns i taggen
  // backup/fore-dodkod-20261214.
  cfg.intensityRing = null;
  glomGammalUppvarmning(cfg);
  return cfg;
}

/**
 * RÖKENS UPPVÄRMNINGSKLOCKA FÅR INTE ÖVERLEVA EN STRÖMCYKEL. cfg.fog.warmStartMs sparas med flit, så att en omstart av MOTORN inte
 * påstår "10 min kvar" om en maskin som stått varm. Men stängs hela lådan av över natten är tiden från igår, och sidan skulle säga
 * "Redo" om en kall maskin. Därför räknas det fram NÄR boxen startade, och tiden kastas bara om den sattes FÖRE det. En omstart av
 * motorn 3 min efter boxens start bevaras alltså, vilket en enkel gräns på drifttiden hade missat.
 */
function glomGammalUppvarmning(cfg: EngineConfig): void {
  try {
    const upSec = Number(readFileSync("/proc/uptime", "utf8").split(" ")[0]);
    const bootMs = Date.now() - upSec * 1000;
    if (cfg.fog?.warmStartMs && cfg.fog.warmStartMs < bootMs) {
      cfg.fog.warmStartMs = 0;   // kallstart → nedräkningen börjar om vid första render
      console.log("[fog] kallstart — uppvärmningen räknas om");
    }
  } catch { /* /proc saknas (ej Linux) → behåll det persisterade värdet */ }
}
