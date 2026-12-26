/**
 * Persists the runtime config to /var/lib/audio-dmx-engine/config.json so
 * fixture changes survive reboots. Debounced saves — no thrashing when the
 * user drags sliders.
 *
 * CRASH-SAFE for a rental unit: writes are atomic (temp file, fsync, rename) so a
 * power cut mid-save can never leave a truncated/corrupt config that would
 * drop the fixture addresses. The previous good config is kept as `.bak`, and
 * load falls back main → bak → defaults if the live file is missing/corrupt.
 */

import { readFile, open, mkdir, rename, copyFile, unlink } from "node:fs/promises";
import { dirname } from "node:path";
import type { EngineConfig } from "./config.js";
import { defaultConfig, lamporForst } from "./config.js";

export const CONFIG_PATH = process.env.CONFIG_PATH ?? "/var/lib/audio-dmx-engine/config.json";

type Falt = Record<string, unknown>;
const sort = (v: unknown): string => Array.isArray(v) ? "lista" : v === null ? "null" : typeof v;
const arObjekt = (v: unknown): v is Falt => sort(v) === "object";
const heltal = (...v: unknown[]): boolean => v.every(Number.isInteger);

/** Fält i en inläst fil som har fel sort: fel typ mot standardvärdet, även ett steg ner (audio.rate, fog.address), ett ljudformat som
 *  motorn inte kan starta med, eller ett ben som inte går att läsa. Saknade fält är inga fel. */
export function trasigaFalt(c: Falt): string[] {
  const ut: string[] = [];
  for (const [k, std] of Object.entries(defaultConfig)) {
    const v = c[k];
    if (v === undefined || std === null || (k === "modeButton" && v === null)) continue;
    if (sort(v) !== sort(std)) ut.push(k);
    else if (arObjekt(std) && arObjekt(v)) for (const [k2, s2] of Object.entries(std)) if (v[k2] !== undefined && sort(v[k2]) !== sort(s2)) ut.push(`${k}.${k2}`);
  }
  const ljud = arObjekt(c.audio) ? c.audio : {}, fft = arObjekt(c.fft) ? c.fft : {};
  for (const [falt, v, ok] of [["audio.rate", ljud.rate, [44100, 48000, 96000]], ["audio.channels", ljud.channels, [1, 2]], ["fft.size", fft.size, [512]]] as const)
    if (typeof v === "number" && !(ok as readonly number[]).includes(v)) ut.push(falt);
  const ben = (v: unknown, ...namn: string[]) => arObjekt(v) && typeof v.chip === "string" && heltal(...namn.map((n) => v[n]));
  if (c.modeButton && !ut.some((f) => f.startsWith("modeButton")) && !ben(c.modeButton, "line")) ut.push("modeButton");
  if (c.intensityKnob && !ben(c.intensityKnob, "clk", "dt")) ut.push("intensityKnob");
  if (c.momentButtons && !(Array.isArray(c.momentButtons) && c.momentButtons.every((b) => ben(b, "line")))) ut.push("momentButtons");
  return ut;
}

/** Standardvärden där filen saknar något eller har fel sort: motorn ska alltid starta. Rotationens lista fylls inte på, den är ägarens. */
function medStandard(stored: Falt): EngineConfig {
  const std = structuredClone(defaultConfig) as unknown as Falt, c = { ...stored };
  const fel = trasigaFalt(c);
  if (fel.length) console.error(`[persist] trasiga fält, standard i stället: ${fel.join(", ")}`);
  for (const f of fel) {
    const [k, k2] = f.split(".");
    if (k2) { c[k] = { ...(c[k] as Falt) }; delete (c[k] as Falt)[k2]; } else delete c[k];
  }
  for (const k of ["audio", "fft", "detection", "fog"]) if (c[k]) c[k] = { ...(std[k] as Falt), ...(c[k] as Falt) };
  return { ...std, ...c } as unknown as EngineConfig;
}

/** Parse + merge over defaults. Returns null if invalid (bad JSON, or
 *  fixtures that aren't a list): then we fall back to the backup instead of
 *  silently losing the addresses. No fixtures at all = the default lamps. */
function tryParse(raw: string): EngineConfig | null {
  try {
    const stored = JSON.parse(raw);
    if (!arObjekt(stored) || (stored.fixtures !== undefined && !Array.isArray(stored.fixtures))) return null;
    const cfg = medStandard(stored);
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
let vantatSedan = 0;                       // när den började vänta (ms)
const SENAST_MS = 5000;                    // drar någon i ett reglage hela tiden sparas det ändå så här ofta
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
  const f = await open(tmp, "w");
  // på kortet före bytet, annars kan ett strömavbrott ge en tom fil
  try {
    await f.writeFile(data, "utf8");
    await f.sync();
  } catch (e) {
    await unlink(tmp).catch(() => {});
    throw e;
  } finally { await f.close(); }
  await copyFile(path, `${path}.bak`).catch(() => {});   // first save has no prior — ignore
  try { await rename(tmp, path); } catch (e) { await unlink(tmp).catch(() => {}); throw e; }
}

export function scheduleSave(cfg: EngineConfig, path = CONFIG_PATH, delayMs = 500) {
  if (last) return;
  if (saveTimer) clearTimeout(saveTimer);
  if (!saveNow) vantatSedan = performance.now();
  saveNow = () => {
    saveNow = null;
    // Serialize saves: clearTimeout only cancels a PENDING timer, not a save
    // callback already awaiting slow flash I/O. Without chaining, a new save
    // could run concurrently with the in-flight one and both rename over the
    // live file. The per-save UNIQUE temp name also stops two writers clobbering
    // the same `.tmp` (the exact corruption the atomic-rename design prevents).
    inFlight = inFlight.then(() => skriv(path, utanOvergaende(cfg))).catch((e) => console.error("[persist] save failed:", e));
  };
  saveTimer = setTimeout(saveNow, Math.max(0, Math.min(delayMs, vantatSedan + SENAST_MS - performance.now())));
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
