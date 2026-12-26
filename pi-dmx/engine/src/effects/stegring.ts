import type { EffectDef } from "./types.js";
import { vaxel } from "./rig.js";
import { hsv } from "./color.js";

// STEGRING (build, 2026-09-21): spanningen stiger med sektionens alder. Borjar morkt och mattat i en farg, smalnar
// mot vitt och lyfter mot taket ju langre uppbyggnaden pagatt (antagen langd ~16 s, klamp), takten markeras med en
// allt tatare puls (var fjarde -> varannan -> varje slag), UV och hazer foljer med. Nar dropen landar (dropEnv) onskas
// blinder. Dirigenten valjer den vid 'build'-gransen (section-tagg) och haller den till refrangen.
export const stegring: EffectDef = {
  key: "stegring", label: "Stegring", tier: "fart", modulate: { energy: true, pulse: false }, section: ["build"],
  desc: "Uppbyggnad: morkt till vitt, tatare puls och UV ju narmare dropen.",
  drives: ["uv", "hazer", "blinder"],
  render(c) {
    // FORUTSEDD REFRANG (2026-09-23): nar analysatorn vantar en refrang (expectHighInMs > 0) driver nedrakningen spanningen -
    // 8 takter fore = 0, pa slaget = 1 - i stallet for bara sektionens alder/riser. Storsta av de tva vinner.
    const bpm = c.frame.bpm;
    const barMs = bpm > 0 ? 240000 / bpm : 2000;
    const uEx = c.expectHighInMs > 0 ? Math.max(0, 1 - c.expectHighInMs / (8 * barMs)) : 0;
    const u = Math.min(1, Math.max(uEx, (c.sectionAgeMs / 16000) + c.buildUp * 0.5));   // 0 = borjan, 1 = strax fore dropen
    const every = u < 0.35 ? 4 : u < 0.7 ? 2 : 1;                                  // pulsen tatnar
    const onBeat = c.hasBeat && c.beatIdx % every === 0;
    const pulse = onBeat ? Math.exp(-c.beatFrac / 0.12) : 0;
    const hue = c.mixedSector(Math.floor(c.hueIdx / 16)) / 6;   // kulören per fras (var c.t/9)
    // Uppbyggnaden bars av ljuset (base), av hur manga lampor som ar med (spatial) och av att pulsen tatnar
    // (every). Att OCKSA dra mattnaden till 0,15 gjorde hela stegringen vit. 0,85 -> 0,35.
    const sat = 1 - u * 0.35;                                                       // bleknar nagot, men behaller kuloren
    const base = 0.12 + 0.55 * u * u;                                               // lyfter mot taket
    // EFFEKTGENOMGÅNGEN 10-13 (effectDyn: spridning 0,00 - motorns grundnivå (FX_FLOOR) lyfte de 'dämpade' kanterna till nästan
    // fullt, och u når 0,5 på några sekunder): mitten bär ljuset; kanterna är mörka och blixtrar bara på pulsen, vänster och höger
    // kant varannan puls - när pulsen tätnar studsar den allt fortare mellan kanterna (högst en blixt per slag och lampa).
    const e = Math.abs((c.lamp + 0.5) / c.count - 0.5) * 2;                        // 0 mitten .. 1 kanten
    const side = c.lamp < c.count / 2 ? 0 : 1;
    // 1an-3an-stilen (11-20): varje slag = växeln (vänster 1 och 4, höger 2 och 3)
    const edgeHit = onBeat && (every === 1 ? vaxel(c.beatIdx) : Math.floor(c.beatIdx / every) & 1) === side;
    c.want.uv = u;
    c.want.hazer = 0.3 + 0.7 * u;
    if (c.dropEnv > 0.7) c.want.blinder = c.dropEnv;
    const v = e < 0.5 || c.count < 3 ? base + pulse * (0.3 + 0.5 * u) : (edgeHit ? pulse * (0.5 + 0.5 * u) : 0.02);
    return hsv(hue, sat, Math.min(1, v + c.dropEnv * 0.6));
  },
};
