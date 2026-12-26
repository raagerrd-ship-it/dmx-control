/**
 * Persists the runtime config to /var/lib/audio-dmx-engine/config.json so
 * fixture changes survive reboots. Debounced saves — no thrashing when the
 * user drags sliders.
 *
 * CRASH-SAFE for a rental unit: writes are atomic (temp file + rename) so a
 * power cut mid-save can never leave a truncated/corrupt config that would
 * drop the fixture addresses. The previous good config is kept as `.bak`, and
 * load falls back main → bak → defaults if the live file is missing/corrupt.
 */

import { readFile, writeFile, mkdir, rename, copyFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { EngineConfig } from "./config.js";
import { defaultConfig, lamporForst } from "./config.js";

export const CONFIG_PATH = process.env.CONFIG_PATH ?? "/var/lib/audio-dmx-engine/config.json";

/** Parse + shallow-merge over defaults. Returns null if invalid (bad JSON or
 *  no fixtures array — a config missing its fixtures is treated as corrupt so
 *  we fall back to the backup instead of silently losing the addresses). */
function tryParse(raw: string): EngineConfig | null {
  try {
    const stored = JSON.parse(raw);
    const cfg = { ...structuredClone(defaultConfig), ...stored } as EngineConfig;
    if (!Array.isArray(cfg.fixtures)) return null;
    cfg.fixtures = lamporForst(cfg.fixtures);
    return cfg;
  } catch {
    return null;
  }
}

export async function loadConfig(path = CONFIG_PATH): Promise<EngineConfig> {
  // Try the live file, then the backup — so a corrupt/half-written main file
  // never costs the operator their fixture addresses.
  for (const p of [path, `${path}.bak`]) {
    try {
      const cfg = tryParse(await readFile(p, "utf8"));
      if (cfg) {
        if (p !== path) console.warn(`[persist] main config unreadable — restored from ${p}`);
        return cfg;
      }
      console.error(`[persist] ${p} present but invalid — trying fallback`);
    } catch {
      /* missing → try next */
    }
  }
  console.warn("[persist] no valid config found — using built-in defaults");
  return structuredClone(defaultConfig);
}

let saveTimer: NodeJS.Timeout | null = null;
let saveNow: (() => void) | null = null;   // den väntande sparningen
let saveSeq = 0;
let inFlight: Promise<void> = Promise.resolve();
let last = false;   // filen är utbytt och väntar på omstart: motorns egna inställningar får inte skrivas över den

/** Det som hör till stunden och aldrig sparas: testlägena, taktklockan och rökens engångspuff. */
export function utanOvergaende(cfg: EngineConfig): Partial<EngineConfig> {
  const { identify: _1, beat: _2, beatErr: _3, fogTrigger: _4, walkTest: _5, calTest: _6, levelTest: _7, ...kvar } = cfg;
  return kvar;
}

async function skriv(path: string, innehall: unknown): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  const data = JSON.stringify(innehall, null, 2);
  const tmp = `${path}.${process.pid}.${++saveSeq}.tmp`;
  await writeFile(tmp, data, "utf8");
  await copyFile(path, `${path}.bak`).catch(() => {});   // first save has no prior — ignore
  await rename(tmp, path);
}

export function scheduleSave(cfg: EngineConfig, path = CONFIG_PATH, delayMs = 500) {
  if (last) return;
  if (saveTimer) clearTimeout(saveTimer);
  saveNow = () => {
    saveNow = null;
    // Serialize saves: clearTimeout only cancels a PENDING timer, not a save
    // callback already awaiting slow flash I/O. Without chaining, a new save
    // could run concurrently with the in-flight one and both rename over the
    // live file. The per-save UNIQUE temp name also stops two writers clobbering
    // the same `.tmp` (the exact corruption the atomic-rename design prevents).
    inFlight = inFlight.then(() => skriv(path, utanOvergaende(cfg))).catch((e) => console.error("[persist] save failed:", e));
  };
  saveTimer = setTimeout(saveNow, delayMs);
}

/** Vid stopp (SIGTERM): skriv en väntande ändring nu, så en omstart strax efter en flytt i 3D-bilden inte tappar den. */
export function flushSave(): Promise<void> {
  if (saveTimer) clearTimeout(saveTimer);
  saveNow?.();
  return inFlight;
}

/** Filen ska bytas ut (inläsning, fabriksåterställning) och motorn startas om: släng den väntande sparningen och ta inte emot fler.
 *  Klart när en pågående skrivning är färdig. Blir det ingen omstart: slappSparning(). */
export function lasSparning(): Promise<void> {
  last = true;
  if (saveTimer) clearTimeout(saveTimer);
  saveNow = null;
  return inFlight;
}
export function slappSparning(): void { last = false; }

/** Byt hela filen mot en inläst, lika säkert som en vanlig sparning. */
export async function ersattConfig(ny: unknown, path = CONFIG_PATH): Promise<void> {
  await lasSparning();
  try { await skriv(path, ny); } catch (e) { slappSparning(); throw e; }
}
