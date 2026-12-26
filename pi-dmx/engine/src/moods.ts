/**
 * LJUSSTYRKAN (vredet KY-040 och reglaget på sidan): styr bara ljustaket (cfg.master). Släckt sköts av sidans och vredets knapp
 * (mode blackout), inte här.
 */
import { readFileSync } from "node:fs";
import type { EngineConfig } from "./config.js";

/** KALLSTART = MAX (ägaren: nästa uthyrning börjar på max). Ny boot_id = Pi:n har startats om (inte bara motorn) ->
 *  reglaget till max. En omstart av motorn mitt i kvällen behåller läget. Sant om något ändrades. */
export function maxOnColdBoot(cfg: EngineConfig): boolean {
  let id = "";
  try { id = readFileSync("/proc/sys/kernel/random/boot_id", "utf8").trim(); } catch { return false; }
  if (!id || cfg.lastBootId === id) return false;
  const first = cfg.lastBootId === undefined;
  cfg.lastBootId = id;
  if (!first) applyIntensity(cfg, 1);
  return true;
}

/** Ljustakets spann för vredet/slidern (ägaren: 30-95 %, hyraren ser inga värden). */
const MASTER_MIN = 0.3;
const MASTER_MAX = 0.95;

/** Vred/slider 0..1 -> ljustak MASTER_MIN..MASTER_MAX. Ändrar inget annat än läget (smart) och ljustaket. */
export function applyIntensity(cfg: EngineConfig, xRaw: number): void {
  const x = Math.max(0, Math.min(1, xRaw));
  cfg.mode = "smart";
  cfg.master = MASTER_MIN + (MASTER_MAX - MASTER_MIN) * x;
  cfg.activeIntensity = x;
}

/**
 * Engångsflytt av en sparad config från tiden med stämningar: activeMood tas bort och vredet ställs på max. Anropas vid start. Sant
 * om något ändrades.
 */
export function migrateFromMoods(cfg: EngineConfig): boolean {
  const c = cfg as EngineConfig & { activeMood?: unknown };
  if (c.activeMood === undefined) return false;
  delete c.activeMood;
  applyIntensity(cfg, 1);
  return true;
}
