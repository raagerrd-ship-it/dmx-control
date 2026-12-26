import type { EffectDef } from "./types.js";
import { hsv } from "./color.js";

// Flödande FÄRGVÅG: varje lampa har sin egen rena färg och hela regnbågen glider
// över riggen. Full rigg tänd med en mjuk ljusvåg ovanpå — handlar om FÄRG i
// rörelse, till skillnad från sweep (en färg) och chase (gles). + diskant-glitter:
// hi-hat/cymbal-ANSLAGET (onset.treble ur dubbel-FFT:n) ger en skarp ljusflick
// ovanpå vågen — pigg tick i stället för det utsmetade diskantbandet.
export const wave: EffectDef = {
  key: "wave", label: "Våg", tier: "fart", modulate: { energy: true, pulse: false }, section: ["low", "build"],
  desc: "Flödande färgvåg som rullar över hela riggen.",
  flat: true,   // statiskt svep → kortare dwell
  render(c) {
    // Diskant-nivån (spec.treble) lägger en snabb krusning på vågfasen → en slät
    // sinus blir TAGGIG och vibrerar när hi-hats/cymbaler piskar på. onset.treble
    // ger dessutom en skarp ljusflick ovanpå (glitter).
    const ripple = c.trebleEnv * Math.sin(c.t * 22 + c.idx * 3);   // mjukad diskant (10-10: ra spec.treble ryckte fasen = fladder)
    // FRASPERIOD (2026-09-23): med takt rullar vagen EN gang per tva takter (8 slag) ur gridet - den vander pa taktgransen
    // i stallet for att glida ur fas pa klocktid. Utan takt: motorns wavePhase (klocktid + niva) som forr.
    const phase = c.hasBeat ? (2 * Math.PI * (c.beatIdx + c.beatFrac)) / 8 : c.wavePhase;
    const base = 0.55 + 0.45 * Math.sin(phase - c.ipos * 1.3 * c.phaseSpread + ripple * 0.8);
    // KULOR PA HELA TAKTER (ladan 2026-10-09, sidokanal-fladder): floor(phase*0.4) ur slag + BRAKDEL kunde vicka over en grans nar takten
    // justerades -> kuloren slog fram och tillbaka (bank: wave 446 korta sidoblink). Med takt: ny kulor per takt ur heltalsslaget.
    // en klocka (beatIdx stegar pa grid eller kick), inget hopp nar laset fladdrar
    const hue = c.mixedSector(c.idx + Math.floor(c.hueIdx / 4)) / 6;
    // Vågen BÄR på basen (spec.bass), inte på bredbandsbrus → den tystnar inte av
    // diskant/sång. onset.treble-glitter ligger ovanpå + en snabbare luft-shimmer
    // (onset.air) bara på udda lampor → shimmer-topp utan att flödet tappas.
    const shimmer = c.idx % 2 === 1 ? c.airEnv * 0.25 : 0;   // mjukad luft (10-10: ra onset gav fladder)
    const v = c.shaped(0.12, base * (0.35 + c.frame.spec.bass * 0.7) + c.kickEnv * 0.2 + c.trebleEnv * 0.4 + shimmer) + c.punch * 0.3;
    return hsv(hue, 1 - c.punch * 0.25, Math.min(1, v));   // riktig dunk lyfter hela vågen kort
  },
};
