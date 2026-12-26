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
  if (migrateFromMoods(cfg)) { scheduleSave(cfg); console.error('[config] stämningarna borttagna 2026-10-11: vredet på max (ljustak 1)'); }
  if (maxOnColdBoot(cfg)) scheduleSave(cfg);   // kallstart -> reglaget på max (moods.ts)
  // BRÖLLOPSLÄGET: starta alltid i fest (ägaren 11-02) - en stund som lämnats på t.ex. 'tal' får inte följa med till nästa uthyrning.
  if (cfg.moment && cfg.moment !== "fest") { pressMoment(cfg, "fest"); scheduleSave(cfg); }   // pressMoment: taket tillbaka på festens 100 %
  if (LEGACY_MODES[cfg.mode as string]) cfg.mode = LEGACY_MODES[cfg.mode as string];
  if (cfg.mode !== "smart" && cfg.mode !== "blackout" && !EFFECT_MAP.has(cfg.mode)) cfg.mode = "smart";
  cfg.fft.hop = 128;   // analys 375 Hz (beprövad tuning); render och DMX separat 200 Hz
  // Migrera äldre intensityRing utan de nya fälten (maxBright/pulseBoost/blackoutFadeMs).
  if (cfg.intensityRing) {
    const r = cfg.intensityRing as Partial<NonNullable<typeof cfg.intensityRing>>;
    cfg.intensityRing = {
      bus: r.bus ?? 0, device: r.device ?? 0,
      maxBright: r.maxBright ?? 0.40,
      pulseBoost: r.pulseBoost ?? 0.18,
      blackoutFadeMs: r.blackoutFadeMs ?? 400,
    };
  }
  glomGammalUppvarmning(cfg);
  return cfg;
}

/** RÖKENS UPPVÄRMNINGSKLOCKA FÅR INTE ÖVERLEVA EN STRÖMCYKEL.
 *  cfg.fog.warmStartMs persisteras med flit så en MOTOR-omstart (deploy, krasch,
 *  systemd-restart) inte påstår "10 min kvar" om en maskin som stått varm. Men i
 *  en bar slås hela lådan av över natten: då bootar den, warmStartMs är från
 *  igår, och UI:t säger "✓ Redo" om en rökmaskin som stått kall i arton timmar —
 *  exakt det problem nedräkningen fanns till för att lösa.
 *  Exakt test i stället för tumregel: räkna fram NÄR Pi:n bootade och kasta
 *  tiden bara om den sattes FÖRE det. En motoromstart 3 min efter boot bevaras
 *  alltså korrekt, vilket en enkel "uptime < N"-gräns hade slarvat bort. */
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
