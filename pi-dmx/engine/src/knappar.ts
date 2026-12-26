/** KNAPPARNA OCH VREDET på boxen: lägesknappen, kvällens stundknappar och ljusvredet. Samma väg in i inställningarna som sidans knappar. */
import { Button } from "./button.js";
import type { EngineConfig, Mode } from "./config.js";
import { EFFECT_KEYS } from "./effects/registry.js";
import { IntensityKnob } from "./intensityKnob.js";
import { ljudprogram } from "./ljudprogram.js";
import { isMoment, pressMoment } from "./moment.js";
import { applyIntensity } from "./moods.js";

// Physical button cycles through the fun modes (skips blackout so the button never kills the show).
// Härlett ur effekt-registret (samma ordning) → ingen lista att hålla i synk.
const MODE_CYCLE: Mode[] = ["smart", ...EFFECT_KEYS];

/** Nästa läge i cykeln: den fysiska knappen och sidans "cycleMode" går samma väg. */
export function nastaLage(cfg: EngineConfig): Mode {
  // Filter to modes the user has enabled in rotation; fall back to the full
  // list if they disabled everything so the button never becomes a no-op.
  const enabled = MODE_CYCLE.filter((m) => cfg.rotation?.[m] !== false);
  const list = enabled.length > 0 ? enabled : MODE_CYCLE;
  const cur = list.indexOf(cfg.mode);
  cfg.mode = list[(cur + 1) % list.length];
  return cfg.mode;
}

// Physical mode button — short press cycles modes, long press toggles AGC
// aggressiveness between "Lugn" (a=0.1) and "Aggressiv" (a=0.8).
const AGC_CALM = 0.1;
const AGC_AGGRESSIVE = 0.8;
const applyAggressiveness = (cfg: EngineConfig, a: number) => {
  cfg.detection.tauUp   = 180 * Math.pow(10 / 180, a);
  cfg.detection.tauDown = 60  * Math.pow(2  / 60,  a);
};

/** Startar det som är inkopplat (config.ts modeButton, momentButtons, intensityKnob). andrat = spara och säg till sidorna. */
export function startaKnappar(cfg: EngineConfig, andrat: () => void): { synkaVredet(): void; stop(): void } {
  const startade: { stop(): void }[] = [];

  if (cfg.modeButton) {
    const button = new Button({ chip: cfg.modeButton.chip, line: cfg.modeButton.line });
    button.on("press", () => {
      const next = nastaLage(cfg);
      andrat();
      console.log(`[button] mode → ${next}`);
    });
    button.on("longPress", () => {
      // Decide from current tauUp which side we're on and flip.
      const isAggressiveNow = cfg.detection.tauUp < 60;
      const next = isAggressiveNow ? AGC_CALM : AGC_AGGRESSIVE;
      applyAggressiveness(cfg, next);
      console.log(`[button] AGC → ${next === AGC_CALM ? "Lugn" : "Aggressiv"} (tauUp=${cfg.detection.tauUp.toFixed(1)}s)`);
      andrat();
    });
    button.on("stderr", (s) => console.error("[gpiomon]", s));
    button.on("exit", (code) => console.error("[gpiomon] exited", code));
    button.start();
    startade.push(button);
    console.log(`mode-button on ${cfg.modeButton.chip} line ${cfg.modeButton.line} (short=mode, long=AGC)`);
  }

  // BRÖLLOPSLÄGET (moment.ts): fysiska knappar för kvällens stunder - samma väg som gästsidans knappar (pressMoment; tryck på aktiv
  // stund = fest). Långt tryck räknas som tryck (toastmastern ska inte behöva tänka). null/saknas = inga knappar.
  for (const mb of cfg.momentButtons ?? []) {
    if (!isMoment(mb.moment)) continue;
    const b = new Button({ chip: mb.chip, line: mb.line, activeHigh: !!mb.activeHigh });
    const fire = () => {
      if (!ljudprogram.stundGar(cfg, mb.moment)) return;
      const now = pressMoment(cfg, mb.moment);
      console.log(`[stund] knapp ${mb.line} -> ${now}`);
      andrat();
    };
    b.on("press", fire);
    b.on("longPress", fire);
    b.on("stderr", (s) => console.error("[gpiomon]", s));
    b.start();
    startade.push(b);
    console.log(`moment-button on ${mb.chip} line ${mb.line} -> ${mb.moment}${mb.activeHigh ? " (activeHigh)" : ""}`);
  }

  // KY-040 stämnings-vred → applyIntensity → samma kod-väg som WS "setIntensity".
  // UI-slidern och vredet är alltså exakt samma "input" — vem som än rör den
  // senast vinner, och båda syns hos alla klienter via `activeIntensity` i frame.
  let knob: IntensityKnob | null = null;
  if (cfg.intensityKnob) {
    const k = cfg.intensityKnob;
    knob = new IntensityKnob({
      chip: k.chip, clk: k.clk, dt: k.dt,
      initial: cfg.activeIntensity ?? 0.5,
    });
    knob.on("change", (v: number) => {
      applyIntensity(cfg, v);
      andrat();
    });
    knob.on("stderr", (s: string) => console.error("[knob]", s));
    knob.start();
    startade.push(knob);
    console.log(`intensity-knob on ${k.chip} CLK=${k.clk} DT=${k.dt}${k.sw != null ? ` SW=${k.sw}` : ""}`);

    // Push-knapp på vredet: kort tryck = hoppa till närmaste bucket-mitt
    // (0/0.5/1); långt tryck = blackout-toggle.
    if (k.sw != null) {
      const knobSw = new Button({ chip: k.chip, line: k.sw });
      knobSw.on("press", () => {
        const x = cfg.activeIntensity ?? 0.5;
        const next = x < 1 / 3 ? 0.5 : x < 2 / 3 ? 1 : 0;
        applyIntensity(cfg, next);
        knob?.set(next);
        andrat();
        console.log(`[knob-sw] intensity → ${next.toFixed(2)}`);
      });
      knobSw.on("longPress", () => {
        cfg.mode = cfg.mode === "blackout" ? "smart" : "blackout";
        andrat();
      });
      knobSw.start();
      startade.push(knobSw);
    }
  }

  return {
    /** WS "setIntensity" från UI: håll vredets interna värde synkat så nästa
     *  detent-vridning fortsätter från rätt position (och inte hoppar tillbaka). */
    synkaVredet: () => knob?.set(cfg.activeIntensity ?? knob.get()),
    stop: () => { for (const x of startade) x.stop(); },
  };
}
