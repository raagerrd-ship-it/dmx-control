/** LJUDINGÅNGEN: ljudkortets analoga väg (alsactl och amixer), och vad motorn gör när inspelningen (audio.ts) krånglar. */
import { spawn } from "node:child_process";
import type { AudioCapture } from "./audio.js";
import type { EngineConfig } from "./config.js";
import { logHealth } from "./healthLog.js";
import { noteOverrun } from "./runtimeHealth.js";

// The card-level jack switches (Onboard MIC / MIC Jack / AUX Jack) are NOT
// captured by alsactl and reset to defaults (room mic ON) on every restore —
// they must be set explicitly after each state load.
// KLAR när kommandona är körda, och senast efter ROUTING_MAX_MS: motorn väntar på det före första inspelningen (index.ts), och en
// hängd amixer får aldrig hålla kvar en tyst rigg.
const ROUTING_MAX_MS = 2000;
export function applyInputRouting(input: "aux" | "mic"): Promise<void> {
  // Hela analoga kedjan sätts explicit — restore tappar även Aux-amp/mixins.
  const sw = input === "aux"
    ? "amixer -c Zero -q set 'AUX Jack' on; amixer -c Zero -q set 'Onboard MIC' off; amixer -c Zero -q set 'MIC Jack' off; " +
      // INGANGSNIVA (ladan 2026-10-07, agaren: "mycket battre nu"): Aux 53 (0 dB) + Mixin PGA +6/+3 dB overstyrde - 22-29 % av
      // samplen klippta, nastan varje sekund i 0 dBFS, nivaskillnaderna nadde aldrig analysatorn. Aux 49 = -6 dB, PGA 3 = 0 dB.
      // 10-08: klippte FORTFARANDE vid -6 dB (live niva 0,71-0,86, ~2,5 dB spann); 12 dB lagre gav 16,5 dB fall och ~9 dB spann
      // => klippningen satt i kodekens forstarkning, inte i mixern. Aux 41 = -18 dB STANDARD (agaren i ladan 10-08).
      "amixer -c Zero -q set 'Aux' 41 on; amixer -c Zero -q set 'Mixin PGA' 3; amixer -c Zero -q set 'Mixin Left Aux Left' on; amixer -c Zero -q set 'Mixin Right Aux Right' on"
    : "amixer -c Zero -q set 'Onboard MIC' on; amixer -c Zero -q set 'AUX Jack' off; amixer -c Zero -q set 'MIC Jack' off; " +
      "amixer -c Zero -q set 'Aux' 0 off; amixer -c Zero -q set 'Mixin Left Aux Left' off; amixer -c Zero -q set 'Mixin Right Aux Right' off";
  return new Promise((klar) => {
    const t0 = performance.now();
    const slut = (hur: string): void => {
      clearTimeout(tak);
      console.error(`[audioInput] ${hur} ${Math.round(performance.now() - t0)} ms`);
      klar();
    };
    const tak = setTimeout(() => slut("svarar inte, går vidare efter"), ROUTING_MAX_MS);
    spawn("sh", ["-c", `alsactl restore Zero -f /etc/alsa/codec-zero-${input}.state 2>/dev/null; ${sw}`], { stdio: "ignore" })
      .on("error", (e) => slut(`spawn: ${(e as Error).message}`))   // annars kraschar ett spawn-fel hela root-processen
      .on("exit", () => slut("inställd på"));
  });
}

/** Ingången som är vald i inställningarna. */
export const valdIngang = (cfg: EngineConfig): "aux" | "mic" => cfg.audioInput === "mic" ? "mic" : "aux";

/** INSPELNINGENS HÄNDELSER till loggen, och omdirigeringen av ingången i återhämtningstrappan. */
export function vaktaInspelningen(capture: AudioCapture, cfg: EngineConfig): void {
  // LOGGTAK för overruns: en dålig ALSA-minut kan ge hundratals identiska rader,
  // och på SD-kort kostar journald-skrivningarna mer än felet de beskriver — de
  // dränker dessutom de rader man faktiskt behöver läsa. Vi räknar varje overrun
  // (syns exakt i /api/health-log) men skriver högst en rad per 10 s, med antalet.
  let overrunSinceLog = 0;
  let lastOverrunLogAt = 0;
  capture.on("stderr", (s) => {
    if (/overrun|underrun/i.test(s)) {
      noteOverrun();
      overrunSinceLog++;
      const now = performance.now();
      if (now - lastOverrunLogAt < 10_000) return;
      lastOverrunLogAt = now;
      console.error(`[arecord] overrun ×${overrunSinceLog} (senaste 10s)`);
      overrunSinceLog = 0;
      return;
    }
    console.error("[arecord]", s);
  });

  capture.on("stall", (gap: number) => logHealth("warn", "audio", `tyst i ${gap}ms — startar om capturen`));

  capture.on("exit", (code) => console.error("[arecord] exited", code));

  // ── ÅTERHÄMTNINGSTRAPPAN (se audio.ts) ────────────────────────────────────────
  // Steg 3–4: ren respawn hjälpte inte → sätt om ALSA-rutten. codec-zero kan hamna
  // i fel ingång när jacket rörs, och då levererar arecord tystnad hur många gånger
  // vi än startar om den.
  capture.on("rebind", (n: number) => {
    logHealth("warn", "audio", `återhämtning ${n}: sätter om ALSA-ingången (${valdIngang(cfg) === "mic" ? "mik" : "aux"})`);
    applyInputRouting(valdIngang(cfg));
  });
  // Trappan slut → SÄKERT LÄGE. Riggen står svart via den befintliga uttoningen,
  // men nu står det i hälsologgen VARFÖR, och vi slutar bränna CPU på respawn-jakt.
  capture.on("safe", (n: number) => logHealth("err", "audio", `ingen ljudinfångning efter ${n} försök — säkert läge, nytt försök var 3:e sekund`));
  capture.on("recovered", () => logHealth("info", "audio", "ljudinfångningen tillbaka — säkert läge avslutat"));
}
