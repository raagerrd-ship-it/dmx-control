// Inställningarna som analysatorn får i respektive system, och nivån som ljudet läggs på (niva = högsta sekundens rms, osatt = som inspelat).
import { readFileSync } from "node:fs"; import { pathToFileURL } from "node:url"; import { join, resolve } from "node:path";
export const SYSTEM = {
  /** Ladan: boxens config (tools/ladanCfg.json) ovanpå byggets standard, som motorn. */
  ladan: async (mapp) => {
    const { defaultConfig } = await import(pathToFileURL(resolve(join(mapp, "config.js"))).href), cfg = structuredClone(defaultConfig), o = JSON.parse(readFileSync(new URL("../ladanCfg.json", import.meta.url), "utf8"));
    for (const k of Object.keys(o)) if (k !== "_") cfg[k] = o[k];
    return { cfg };
  },
  /** Lotus: micAnalys.ts ANALYSER_CFG, och ingångens gain (autogain.ts) som lägger låtens högsta nivå på AG_NIVA. Låtgränsen från Sonos finns inte här. */
  lotus: async () => ({ cfg: { sampleRate: 48000, hopSize: 128, noiseFloor: 0.0015, silenceLevel: 0.025 * 0.16 }, niva: 0.16 }),
};
