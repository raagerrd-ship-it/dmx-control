/** IDENTIFIERA: tänder lamporna i tur och ordning, eller en, så att man ser vilken som är vilken. Tillståndet ligger i cfg.identify, som
 *  effektmotorn läser nästa ruta. Blinkningen är en och samma för sidorna på port 80 och 443. */
import type { EngineConfig } from "./config.js";
import { broadcastConfig } from "./webbSandning.js";

let timer: NodeJS.Timeout | null = null;

export function stopIdentify(cfg: EngineConfig): void {
  if (timer) { clearInterval(timer); timer = null; }
  cfg.identify = null;
  broadcastConfig(cfg);
}

export function identifyAll(cfg: EngineConfig, stepMs = 700): void {
  stopIdentify(cfg);
  if (cfg.fixtures.length === 0) return;
  let i = 0;
  cfg.identify = { index: 0 };
  broadcastConfig(cfg);
  timer = setInterval(() => {
    i++;
    if (i >= cfg.fixtures.length) { stopIdentify(cfg); return; }
    cfg.identify = { index: i };
    broadcastConfig(cfg);
  }, stepMs);
}

export function identifyOne(cfg: EngineConfig, index: number, holdMs = 1500): void {
  stopIdentify(cfg);
  if (index < 0 || index >= cfg.fixtures.length) return;
  cfg.identify = { index };
  broadcastConfig(cfg);
  timer = setTimeout(() => stopIdentify(cfg), holdMs);
}
