/** EFFEKTMOTORN (ladan): läser rutans information och dirigentens val, kör effekten per lampa och lämnar ljuset (DmxLjus) till motorn.
 *  LAMPKONTRAKTET (ägaren 2026-11-07): ljuset är 0..1 per kanal och lampa. Ingen lampfysik här: kurva, tak, tändpunkt och minsta tända
 *  nivå finns bara i kedjan/output.ts. Behövs lampans ljus frågas output (lampLevel, lampShare, sameLight).
 *  Ordningen i en ruta står i render, sist i filen. Skäl, mätningar och historik: docs/effekter/effects.md */

import { isLogOn } from "./quiet.js";
import type { ChannelRole, EngineConfig, Mode } from "./config.js";
import { antalLampor } from "./config.js";
import { lampLevel, lampShare, lampTakDmx, lampOnDmx, sameLight, testlage, type SpecialtyValues } from "./kedjan/output.js";   // frågor om lampans ljus, och testlägena
import { Rok } from "./rok.js";   // rökbeslutet
import { beatPhase, beatMs as beatPeriod, beatIndex, hasBeat as beatLocked, GRID_EARLY_MS } from "./beatClock.js";
import { Slagstart } from "./kedjan/slagstart.js";   // när pulsens slag startar
import { SILENCE_LEVEL, BASS_SPAN_DB, type Frame } from "./analyser.js";
import { Energi, B_SPAN_DB } from "./kedjan/energi.js";
import { EFFECT_MAP, modulateOf } from "./effects/registry.js";
import { setPalette, currentPalette, mixedSector, familySector } from "./effects/palette.js";
import type { DmxInfo } from "./kedjan/input.js";   // rutans information
import type { DmxVal } from "./kedjan/dmxDirigent.js";   // dirigentens val
const MINI_LIFT_FALL_MS = 1500;   // energin glider tillbaka efter en minidrop (lyftets längd är dirigentens)
const DROP_LIFT_FALL_MS = 3000;   // och efter en drop
/** SEKTIONENS TAK på den ljusaste lampan: vers, intro och break 0,65, uppbyggnaden stiger till 0,85, refräng och drop fullt (ägaren 10-12:
 *  "i refräng vill man ha takten så den känns så mycket som möjligt"). */
const SEC_CEIL = 0.65, SEC_CEIL_BUILD = 0.85;
import { hsvToRgb, hsv as hsvFx } from "./effects/color.js";
import { slotSize } from "./effects/rig.js";
import { MomentLayer } from "./moment.js";
import { RaData } from "./effects/radata.js";   // rå data i effektdelen
const ZERO3: [number, number, number] = [0, 0, 0];   // ingen effekt: svart (kopieras, ändras aldrig)
/** TALFÄLTEN SOM DECIMALTAL FRÅN START: ett fält som startar som heltal och senare får ett decimaltal byter objektets form, och då kastar
 *  V8 all optimerad kod som läser det. Varje tal skrivs en gång som decimaltal; värdet är orört. */
export function doubleFields(o: object): void {
  const r = o as Record<string, unknown>;
  for (const k of Object.keys(r)) { const v = r[k]; if (typeof v === 'number') { r[k] = 0.5; r[k] = v; } }
}
import type { EffectDef } from "./effects/types.js";
import { EffektRam } from "./kedjan/effektram.js";   // ÖVERGÅNGEN MELLAN EFFEKTER
import type { EffectContext } from "./effects/types.js";

/** LJUSET SOM EFFEKTEN LÄMNAR: motorn för det till heartbeat och output. Samma objekt varje ruta, inget skräp. */
export class DmxLjus {
  lage = 0;   // 0 = lamporna, 1 = blackout, 2 = testläge (output kör det)
  n = 0;   // Antal lampor
  rgb: [number, number, number][] = [];   // färgen per lampa, 0..1 (samma array som effektmotorns lampRgb)
  svart = new Uint8Array(64);   // 1 = lampan släcks nu: uttoningen och golvet mot strobe börjar om
  snabb = false;   // effekten bygger på korta blixtar: heartbeat hoppar över hålltiderna
  e = new Uint8Array(64);   // 1 = låtens energi läggs på lampan i heartbeat
  own = false;   // effekten äger ljuset (types.ts own)
  m0 = new Float64Array(64);   // effektens starkaste kanal per lampa, före energin och ljusformen
  sprid = new Uint8Array(64);   // 1 = inte basnotens ledare: dämpas mellan basslagen
  md = 0.5; bp = 0.5; grind = 0.5; drive = 0.5;   // energin: andel av lampans ljus, basens kropp i kvadrat, ingången (0 = av), släckgränsen (0 = tyst)
  mw = 0.5; stund = new Float64Array(192);   // stundens vikt och ljus per lampa (moment.ts)
  specialty: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  nu = 0.5; vagg = 0.5; dt = 0.5; dtT = 0.5;   // performance.now, Date.now, rutans längd (s), show-tidens steg (s)
  drop = 0.5;   // full drop öppnar lampans sista topp
  rokVill = 0; rokNara = 0;   // knippor som vill röka, och knippor vars anledning finns (rok.ts)
}

const INPUT_OFF_MS = 2000;   // tyst så länge = ingången är av. Kortare: ett break i låten

// PULSENS FORM i andelar av slaget, så att den känns lika i alla tempon: kort attack, utklingning, vila, och en liten dipp före nästa slag.
const BEAT_ATTACK_FRAC = 0.12;
const BEAT_ATTACK_MIN_MS = 30;
const BEAT_ATTACK_MAX_MS = 70;
const BEAT_DECAY_FRAC = 0.32;
const BEAT_PREDIP_FRAC = 0.12;   // dippen: slaget får något att sticka upp ur
const BEAT_PREDIP_MIN_MS = 25;
const BEAT_PREDIP_MAX_MS = 60;
const BEAT_PREDIP_DEPTH = 0.35;
const BEAT_DOWNBEAT_ACCENT = 0.25;   // ettan och trean så mycket starkare
const EFFECT_HEART = 1.4;   // djupet i effekternas egen puls, c.heart (ägaren i ladan 10-06: "mycket battre knyck")
const SPREAD_SKIP = new Set(['tryckvag', 'ljudvag', 'mote', 'grannar', 'gallop', 'varannan', 'duel', 'twin', 'sangare', 'dansparet', 'minnet', 'sokljus', 'linjalen']);   // looks med egen rumslig figur: basen sprids inte (heartbeat SPREAD_D)
const MINI_DROP_ENV = 0.9;   // minidropen lyfter de tända lamporna så långt mot fullt
export const SHOW_LEAD_DEFAULT = 50;   // showens försprång mot slaget i ljudet (ms). Dirigenten läser takten med samma. Höjs aldrig för att dölja latens
const HUE_GLIDE_MS = 400;   // en tänd lampa glider till sin nya kulör (ägaren i ladan 10-14: "känns mer polerat nu")
const PULSE_IDX_INIT = -2e9;   // pulsklockan har inte startat
const LEVEL_RAMP = 2, LEVEL_RAMP_FALL_S = 2;   // fullt ljus vid 2 x släckgränsen, nivån sjunker på 2 s
const E_NORM_S = 2;   // effektens topp följs så här länge och blir 100 %
const E_NORM_MAX = 6;   // men lyfts högst så många gånger
const FX_FLOOR = 0.6;   // grundnivå mellan slagen för tända lampor. Släckt förblir släckt
const B_SPAN_K = BASS_SPAN_DB / B_SPAN_DB;   // ljuset använder de översta B_SPAN_DB av analysatorns basspann
const BAND_IDX = { bass: 0, mid: 1, treble: 2, kick: 3, low: 4 } as const;
const clamp255 = (x: number) => x < 0 ? 0 : x > 255 ? 255 : Math.round(x);
const drivesHas = (drives: readonly ChannelRole[] | undefined, r: ChannelRole) => drives ? drives.includes(r) : false;
const exactHas = (effect: { exact?: readonly ChannelRole[] } | undefined, r: ChannelRole) => !!effect?.exact?.includes(r);

export class EffectEngine {
  readonly ljus = new DmxLjus();
  /** Showens försprång i ms, läst varje ruta så att ratten biter direkt. Rutnätet ligger redan GRID_EARLY_MS före. */
  private get showLead(): number { return (this.cfg.showLeadMs ?? SHOW_LEAD_DEFAULT) - GRID_EARLY_MS; }
  private beatTrust = 0;   // analysatorns tillit till takten (bara loggen)
  private lage: DmxInfo["lage"] = new Float64Array(0); private hog = this.lage; private granne = this.lage;   // placeringen i rummet
  private lampor: DmxInfo["lampor"] = [];   // rutans lampor i riggens ordning
  private onskat: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  private specBuf: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  private lastKickSeen = 0;   // kickräknaren: en räknare i stället för en flagga, så att ingen kick missas mellan rutorna
  private showTime = 0;   // mönstrens klocka (s): fortare under uppbyggnad och vid kick
  private lastKickBoost = 0;   // senaste kicken (ms)
  private showVel = 0;   // kickarnas knuff på show-tiden
  private chasePos = 0;   // chase: lampan som är tänd
  private chaseDir = 1;
  private lastChaseAdvance = 0;
  private lastBeatIdx = -1;   // senaste hela slaget
  private beatCounter = 0; private gridCounting = false; private gridK = 0;   // taktens räknare: rutnätets index, backar aldrig
  private lastPulseIdx = PULSE_IDX_INIT;   // pulsens slag: följer med bakåt utan en ny puls
  private readonly slag = new Slagstart();   // slaget börjar på klockan med takt, på kicken utan
  private pulseFloorMs = 0;

  private dropPos = 0;   // drops: tändtid och kulör per lampa
  private dropSector = 0;
  private dropCount = 0;
  private lastDropAdvance = 0;
  private dropFired: number[] = [];
  private dropHue: number[] = [];
  private wavePhase = 0;   // vågens fas, integrerad så att farten kan ändras utan hopp
  private stegIdx = 0; private stegK = 0; private stegHalv = false;   // stegräknaren effekterna ser: halv fart i vers och intro
  private lampRgb: [number, number, number][] = Array.from({ length: 64 }, () => [0.5, 0.5, 0.5] as [number, number, number]);   // en egen färgarray per lampa: effektens svar kopieras hit och ändras bara här
  private lampColor(i: number, src: [number, number, number]): [number, number, number] {
    const o = this.lampRgb[i]; o[0] = src[0]; o[1] = src[1]; o[2] = src[2]; return o;
  }
  /** KULÖRTONING: kulören glider kortaste vägen runt färghjulet med samma ljus på lampan. Går det inte, eller vid drop, vitt, släckt lampa och
   *  fastLight, byts den direkt. */
  private hueGlide(i: number, rgb: [number, number, number], skarp: boolean): void {
    const dtSec = this.rDt;
    const r = rgb[0], g = rgb[1], b = rgb[2], v = r > g ? (r > b ? r : b) : (g > b ? g : b), mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
    const prevV = this.glV[i]; this.glV[i] = v;
    if (v <= 0) return;
    if (v - mn < 0.5 * v) { this.glOn[i] = 0; return; }
    const d = v - mn; let h = r === v ? (g - b) / d : g === v ? 2 + (b - r) / d : 4 + (r - g) / d; h = ((h / 6) % 1 + 1) % 1;
    if (skarp || !this.glOn[i] || prevV < 0.08 * v) { this.glH[i] = h; this.glOn[i] = 1; return; }
    let dh = h - this.glH[i]; if (dh > 0.5) dh -= 1; else if (dh < -0.5) dh += 1;
    if (Math.abs(dh) < 0.002) { this.glH[i] = h; return; }
    this.glH[i] = ((this.glH[i] + dh * (1 - Math.exp(-dtSec / (HUE_GLIDE_MS / 3000)))) % 1 + 1) % 1;
    if (!sameLight(this.lampor[i], rgb, hsvToRgb(this.glH[i], 1, v))) this.glH[i] = h;
  }

  /** EFFEKTENS NIVÅ, lika för alla effekter: toppen blir 100 %, tända lampor får en grundnivå (inte i toggle-effekter: den mörka gruppen ska
   *  vara mörk), en minidrop lyfter tända lampor mot fullt i sin egen kulör och en full drop lägger på dropfärgen. */
  private effektNiva(rgb: [number, number, number], ctx: EffectContext, toggle = false): [number, number, number] {
    let m = rgb[0] > rgb[1] ? (rgb[0] > rgb[2] ? rgb[0] : rgb[2]) : (rgb[1] > rgb[2] ? rgb[1] : rgb[2]);
    if (m > this.fxPeakNow) this.fxPeakNow = m;
    { const n = this.fxNorm; rgb[0] = Math.min(1, rgb[0] * n); rgb[1] = Math.min(1, rgb[1] * n); rgb[2] = Math.min(1, rgb[2] * n); m = Math.min(1, m * n); }
    if (!toggle && m > 0.001 && m < 1) { const k = (m + FX_FLOOR * (1 - m) * Math.min(1, m / 0.1)) / m; rgb[0] *= k; rgb[1] *= k; rgb[2] *= k; m *= k; }
    const liftK = this.dropEnv - this.dropColEnv;
    if (liftK > 0.005 && m > 0.002 && m < 1) { const g = 1 + (1 / m - 1) * liftK; rgb[0] *= g; rgb[1] *= g; rgb[2] *= g; }
    if (this.dropColEnv > 0.005) this.dropFarg(rgb, ctx.idx);
    return rgb;
  }
  /** FULL DROP: dropfärg per lampa och vit kärna i toppen (ägaren 10-08). Gäller alla lampor, också mittlamporna som står still. */
  private dropFarg(rgb: [number, number, number], idx: number): void {
    const d = hsvToRgb(familySector(this.dropSector + idx) / 6, 1, 1), vit = Math.max(0, (this.dropColEnv - 0.6) / 0.4), k = this.dropColEnv;
    for (let c = 0; c < 3; c++) rgb[c] += ((d[c] + (1 - d[c]) * vit) - rgb[c]) * k;
  }
  private rd = new RaData();   // rå data till effekterna
  private rok = new Rok();   // rökbeslutets nyckelknippor
  private tickNow = false; private rNowP = 0; private rNowWall = 0; private rDt = 0; private rDtT = 0; private rBeatMs = 0; private rBeatEnv = 0; private rMd = 0; private rT = 0; private rAnchorHue = 0; private rDrive = 0; private rInputGate = 0;   // rutans tal: fält i stället för argument, ett decimaltal som argument blir skräp på heapen
  private secCeil = 1; private rampLvl = 0; private levelRamp = 1; buildProg = 0;   // sektionens tak, rampen vid släckgränsen, uppbyggnadens förlopp
  private miniColEnv = 0;   // minidropen (0..1): kulörbyten slår direkt
  private dropEnv = 0;   // drop och minidrop (0..1): ljusstyrkan
  private dropColEnv = 0;   // bara full drop: dropfärgen och det vita
  eSimple = 0; private eBass = 0; private readonly energi = new Energi(B_SPAN_K); private fxPeak = 0; private fxPeakNow = 0; private fxNorm = 1; private spreadM0 = new Float64Array(64);   // basens energi, effektens topp, förra rutans ljus per lampa
  private belowSince = 0;   // tystnadsgrindens klocka
  private glH = new Float32Array(64); private glV = new Float32Array(64); private glOn = new Uint8Array(64);   // kulörtoningen per lampa
  private readonly ram = new EffektRam<Mode>(undefined, 0.001);   // övertoningen mellan effekter (samma fil som lotus)
  private blackOn = new Uint8Array(64); private blackAt = new Float64Array(64);   // uttryckligt svart per lampa

  private inputLowSince = 0;   // tyst sedan (ms)
  private inputOff = false;   // ingången bedöms avstängd → riggen mörk
  private moment = new MomentLayer(); private rMw = 0;   // stunden och dess vikt, 0 = fest
  private silenceGate = 1;
  /** Hur länge riggen varit mörk av tystnad (ms). Läses av gcDark.ts, påverkar inte ljuset. */
  darkForMs(): number { return this.inputOff ? 1e9 : this.silenceGate === 0 && this.belowSince > 0 ? performance.now() - this.belowSince : 0; }
  private lowLogAt = 0;
  private static readonly ANCHOR_MODES = new Set<Mode>(["party", "snap", "bounce", "chase", "wave"]);   // looks där mittlamporna kan stå still (scenicAnchor)
  private activeMode: Mode = "smart";

  /** Det effekterna läser: ett objekt, fyllt om varje ruta. */
  private ctx: EffectContext = {
    cfg: null as any, frame: null as any, t: 0, idx: 0, lamp: 0, pos: 0.5, ipos: 0.5, hog: 0.5, granne: 0.5, grannar: 1, count: 0, want: {},
    audio: 0, kickEnv: 0, bassBody: 0, trebleEnv: 0, airEnv: 0, punch: 0, dropEnv: 0, band: 0, gravLevel: 0, gravPeak: 0, drum: null as any, expectHighInMs: -1, levelVsHighDb: 0, section: 'intro', sectionAgeMs: 0, sectionIndex: 0, sectionEntry: 0, sectionTier: 1, repeatSim: 0,
    sectionBars: 0, bassline: 0, bassNoteIdx: 0, bassNoteAge: 9,
    beatIdx: 0, hueIdx: 0, beatFrac: 0, beatPulse: 0, beatHit: false, hasBeat: false,
    wavePhase: 0, buildUp: 0, phaseSpread: 0, punchFloor: 0, chasePos: 0,
    dropFired: this.dropFired, dropHue: this.dropHue, now: 0,
    mixedSector,
    group: 0, grouping: 'varannan',
    heartPulse: 0,
    heart: (depth: number) => { const d = depth * EFFECT_HEART; return 1 - d + d * this.ctx.heartPulse; },
    mclk: (beatsPerStep: number, secPerStep: number) =>
      this.ctx.hasBeat ? Math.floor(this.ctx.beatIdx / beatsPerStep) : Math.floor(this.ctx.t / secPerStep),
    shaped: (floor: number, x: number) => {
      const dyn = Math.max(0, Math.min(1, this.ctx.cfg.dynamics ?? 0.6));
      const f = floor * (1 - dyn);
      return Math.min(1, f + (1 - f) * Math.pow(Math.max(0, Math.min(1, x)), 1 + dyn * 1.2));
    },
    hsv: hsvFx,
  };

  /** Effekten som spelas nu. */
  getActiveMode(): Mode { return this.activeMode; }

  private v!: DmxVal;   // dirigentens val för rutan, satt först i render

  constructor(readonly cfg: EngineConfig) { doubleFields(this); doubleFields(this.ctx); doubleFields(this.onskat); this.ljus.rgb = this.lampRgb; this.ljus.specialty = this.specBuf; doubleFields(this.ljus); }

  /** TAKTKLOCKAN: slaget gick fram (tickNow) och pulsens form (rBeatEnv). Går bara framåt: klockan rättas hela tiden åt båda håll. */
  private stepBeatClock(beat: Frame): void {
    const beatMs = this.rBeatMs, nowWall = this.rNowWall;
    let beatEnv = 0, beatTick = false;
    if (beatLocked(beat)) {
      const now2 = nowWall;
      const beatIdx = beatIndex(beat, now2 + this.showLead);
      const pulseMs = beatMs;
      const atk = Math.max(BEAT_ATTACK_MIN_MS, Math.min(BEAT_ATTACK_MAX_MS, pulseMs * BEAT_ATTACK_FRAC));
      const pulseIdx = beatIndex(beat, now2 + atk + this.showLead);
      if (this.lastPulseIdx === PULSE_IDX_INIT) this.lastPulseIdx = pulseIdx;
      if (pulseIdx > this.lastPulseIdx) {
        this.lastPulseIdx = pulseIdx;
        this.pulseFloorMs = 0;
      } else if (pulseIdx < this.lastPulseIdx) {
        this.lastPulseIdx = pulseIdx;
      }
      let tSince = beatPhase(beat, now2, atk + this.showLead) * beatMs;
      if (tSince < this.pulseFloorMs) tSince = this.pulseFloorMs; else this.pulseFloorMs = tSince;
      const dec = pulseMs * BEAT_DECAY_FRAC;
      beatEnv = tSince < atk ? tSince / atk : Math.exp(-(tSince - atk) / dec);
      const dipMs = Math.max(BEAT_PREDIP_MIN_MS, Math.min(BEAT_PREDIP_MAX_MS, pulseMs * BEAT_PREDIP_FRAC));
      const dipStart = pulseMs - dipMs;
      if (tSince > dipStart) {
        const w = (tSince - dipStart) / dipMs;
        beatEnv -= BEAT_PREDIP_DEPTH * w * w;
      }
      if (beatIdx > this.lastBeatIdx) { this.lastBeatIdx = beatIdx; beatTick = true; }
      else if (beatIdx < this.lastBeatIdx) this.lastBeatIdx = beatIdx;
      if (beatIdx % 2 === 0) beatEnv *= 1 + BEAT_DOWNBEAT_ACCENT;
    }
    this.tickNow = beatTick; this.rBeatEnv = beatEnv;
  }

  /** ENERGIN: hur mycket av lampans ljus låten släpper fram, ur basen. Räknas före effekterna, som läser basens kropp; läggs på i heartbeat. */
  private stepEnergy(frame: Frame): void {
    const dtSec = this.rDt, nowWall = this.rNowWall, drive = this.rDrive;
    let md: number;
    {
      const dropLeft = this.v.dropLiftUntil - nowWall, inDropLift = dropLeft > -DROP_LIFT_FALL_MS;
      const dropW = !inDropLift ? 0 : dropLeft >= 0 ? 1 : 1 + dropLeft / DROP_LIFT_FALL_MS;
      const eFloor = Math.max(0, Math.min(0.5, this.cfg.energyFloor ?? 0.2));
      let lift = this.dropEnv;
      if (nowWall < this.v.miniLiftUntil + MINI_LIFT_FALL_MS) { const left = this.v.miniLiftUntil - nowWall; lift = Math.max(lift, left >= 0 ? 1 : 1 + left / MINI_LIFT_FALL_MS); }
      md = drive * this.energi.steg(frame.bassEnergy ?? 0, frame.bassEnergyShort ?? 0, frame.bassLevel ?? 1, dtSec, dropW, eFloor, lift);
      this.eBass = this.energi.eBass; this.eSimple = this.eBass;
    }
    this.rMd = md;
  }

  /** LJUSFORMEN: sektionens tak och rampen ovanför släckgränsen, i lampans egna DMX-steg. Rampen sänker taket, inte pixlarna: annars studsar
   *  svaga lampor mellan släckt och tänd. */
  private ljusform(info: DmxInfo, count: number, tak: number, ramp: number, drop: number): void {
    const lampor = info.lampor, master = info.master, rgb = this.lampRgb;
    for (let i = 0; i < count; i++) {
      const fx = lampor[i], c = rgb[i];
      const k = c[0] > c[1] ? (c[0] > c[2] ? 0 : 2) : (c[1] > c[2] ? 1 : 2);
      if (!(c[k] > 0)) continue;
      const T0 = Math.round(lampTakDmx(fx, master, drop, 1)), TC = Math.round(lampTakDmx(fx, master, drop, tak));
      const mxOn = lampOnDmx(fx, k);
      if (mxOn < 0) {
        const top = lampShare(fx, c[k]), f = Math.min(ramp < 1 ? ramp : 1, TC / 255 / top);
        for (let j = 0; j < 3; j++) if (c[j] > 0) c[j] = lampLevel(fx, lampShare(fx, c[j]) * f);
        continue;
      }
      const lampTop = ramp >= 1 || TC <= mxOn + 1 ? TC : mxOn + 1 + Math.round((TC - mxOn - 1) * ramp);
      for (let j = 0; j < 3; j++) {
        if (!(c[j] > 0)) continue;
        const A = lampOnDmx(fx, j) + 1, r = 255 * lampShare(fx, c[j]);
        if (T0 <= A || r < 0.5) continue;
        const q = lampTop > A ? (lampTop - A) / (T0 - A) : 0;
        c[j] = lampLevel(fx, (1 + q * (r - 1)) / 255);
      }
    }
  }

  /** LAMPORNA: effekten, dess nivå och kulörtoningen per lampa. Energin, uttoningen och golvet mot strobe kommer efter (heartbeat, output). */
  private renderLamps(effect: EffectDef | undefined, count: number, ordSel: number, useAnchor: boolean, fxToggle: boolean, fastLight: boolean, modE: boolean): boolean {
    const t = this.rT, anchorHue = this.rAnchorHue, nowWall = this.rNowWall, inputGate = this.rInputGate, md = this.rMd, drive = this.rDrive, renderNow = this.rNowP;
    const ctx = this.ctx, bands = this.rd.band, xs = this.ram.poster, xFrom = xs.length > 1, xw = this.ram.nu ? this.ram.nu.w : 1; const lj = this.ljus, svart = lj.svart, st = lj.stund;
    let wantStrobe = 0, wantBlinder = 0, wantUv = 0, wantLaser = 0, wantHazer = 0, wantCo2 = 0, wantFogFx = false;
    const bp = this.eBass * this.eBass, sm = this.spreadM0, spreadOn = !(effect && SPREAD_SKIP.has(effect.key)); let lead = -1, leadM = 0;
    // BASEN SPRIDS: ledaren är förra rutans ljusaste lampa, bland lika ljusa den som står på tur.
    if (spreadOn) for (let j = 0; j < count; j++) { const i = (ctx.bassNoteIdx + j) % count; if (sm[i] > leadM * 1.05) { leadM = sm[i]; lead = i; } }
    const own = !!effect?.own && !xFrom;   // inte under en övertoning
    lj.own = own; lj.md = md; lj.bp = bp; lj.grind = inputGate; lj.drive = drive; lj.mw = this.rMw;
    for (let i = 0; i < count; i++) {
      const fx = this.lampor[i];
      const isAnchor = useAnchor && i > 0 && i < count - 1;
      let rgb: [number, number, number]; let lampWantE: boolean | undefined;
      if (isAnchor) {
        rgb = this.lampColor(i, hsvToRgb(anchorHue, 1, 0.4 + 0.06 * Math.sin(t * 0.5 + i)));
        if (this.dropColEnv > 0.005) this.dropFarg(rgb, i);
      } else {
        ctx.lamp = i; const x = ctx.pos = this.lage[i]; ctx.hog = this.hog[i]; ctx.granne = this.granne[i];
        // LAMPORDNINGEN (idx, ipos): framåt, bakåt, utifrån och in, inifrån och ut.
        { const n = count, e = Math.min(i, n - 1 - i), side = i < n - 1 - i ? 0 : 1;
          ctx.idx = ordSel === 0 ? i : ordSel === 1 ? n - 1 - i : ordSel === 2 ? Math.min(n - 1, 2 * e + side) : Math.max(0, n - 1 - (2 * e + side));
          const xe = Math.min(x, n - 1 - x); ctx.ipos = ordSel === 0 ? x : ordSel === 1 ? n - 1 - x : ordSel === 2 ? Math.min(n - 1, 2 * xe + side) : Math.max(0, n - 1 - (2 * xe + side)); }
        { const sg = slotSize(count), sl = Math.floor(i / sg), ns = Math.ceil(count / sg);
          ctx.group = ctx.grouping === 'innerouter' ? ((count < 3 ? i % 2 === 1 : (sl === 0 || sl === ns - 1)) ? 1 : 0) : i % 2; }
        if (fx?.bands?.length) { let mb = -Infinity; for (let k = 0; k < fx.bands.length; k++) mb = Math.max(mb, bands[BAND_IDX[fx.bands[k]]]); ctx.band = mb; }
        else ctx.band = bands[i % bands.length];
        let xo0 = 0, xo1 = 0, xo2 = 0;   // de utgående effekternas färg. Deras önskemål nollas nedan
        if (xFrom) for (let k = 0; k < xs.length; k++) { const q = xs[k], d = q === this.ram.nu ? undefined : EFFECT_MAP.get(q.effekt); if (d) { const xo = d.render(ctx); xo0 += xo[0] * q.w; xo1 += xo[1] * q.w; xo2 += xo[2] * q.w; } }
        ctx.want.strobe = undefined; ctx.want.blinder = undefined;
        ctx.want.uv = undefined; ctx.want.laser = undefined; ctx.want.fog = undefined;
        ctx.want.hazer = undefined; ctx.want.co2 = undefined; ctx.want.energy = undefined;
        rgb = effect ? this.lampColor(i, effect.render(ctx)) : this.lampColor(i, ZERO3);
        if (xFrom) { rgb[0] = rgb[0] * xw + xo0; rgb[1] = rgb[1] * xw + xo1; rgb[2] = rgb[2] * xw + xo2; }
        if (!own) rgb = this.effektNiva(rgb, ctx, fxToggle);
        // Önskemålen om specialenheter: högsta bland lamporna vinner.
        if (ctx.want.strobe !== undefined) wantStrobe = Math.max(wantStrobe, ctx.want.strobe);
        if (ctx.want.blinder !== undefined) wantBlinder = Math.max(wantBlinder, ctx.want.blinder);
        if (ctx.want.uv !== undefined) wantUv = Math.max(wantUv, ctx.want.uv);
        if (ctx.want.laser !== undefined) wantLaser = Math.max(wantLaser, ctx.want.laser);
        if (ctx.want.hazer !== undefined) wantHazer = Math.max(wantHazer, ctx.want.hazer);
        if (ctx.want.co2 !== undefined) wantCo2 = Math.max(wantCo2, ctx.want.co2);
        if (ctx.want.fog) wantFogFx = true;
        lampWantE = ctx.want.energy;
      }
      if (!own) this.hueGlide(i, rgb, fastLight || this.dropColEnv > 0.005 || this.miniColEnv > 0.005 || nowWall < this.v.miniBangUntil);
      const m0 = rgb[0] > rgb[1] ? (rgb[0] > rgb[2] ? rgb[0] : rgb[2]) : (rgb[1] > rgb[2] ? rgb[1] : rgb[2]);
      const useE = own ? false : lampWantE ?? modE;
      sm[i] = isAnchor ? 0 : m0;
      lj.m0[i] = m0; lj.e[i] = useE ? 1 : 0; lj.sprid[i] = spreadOn && !isAnchor && useE && i !== lead ? 1 : 0;
      if (this.rMw > 0) { const ml = this.moment, o = i * 3; st[o] = ml.r(i); st[o + 1] = ml.g(i); st[o + 2] = ml.b(i); }
      // SVART = SLÄCKT (ägaren i ladan 11-13: "Effekten ber ju om en släckt lampa så motorn borde bara göra det?!"): direkt, högst tre
      // gånger i sekunden per lampa.
      const ask0 = this.rMw >= 0.999 ? this.moment.r(i) === 0 && this.moment.g(i) === 0 && this.moment.b(i) === 0 : own && this.rMw === 0 && m0 === 0 && !isAnchor;
      if (ask0 && (this.blackOn[i] === 1 || renderNow - this.blackAt[i] > 333)) {
        if (this.blackOn[i] === 0) { this.blackOn[i] = 1; this.blackAt[i] = renderNow; }
        rgb[0] = 0; rgb[1] = 0; rgb[2] = 0; svart[i] = 1;
      } else {
        if (!ask0) this.blackOn[i] = 0;
        svart[i] = 0;
      }
    }
    const o = this.onskat; o.strobe = wantStrobe; o.blinder = wantBlinder; o.uv = wantUv; o.laser = wantLaser; o.hazer = wantHazer; o.co2 = wantCo2;
    return wantFogFx;
  }

  /** SHOW-TIDEN: mönstrens klocka i låtens tempo. En kick knuffar den framåt och friktionen bromsar. */
  private stepShowtid(info: DmxInfo, frame: Frame, kickHit: boolean, nowP: number, _dtT: number): void {
    const friction = Math.exp(-_dtT / 0.16);
    this.showVel = Math.min(5, this.showVel * friction + info.kickPuff * 2.0);
    this.showTime += _dtT * (beatLocked(frame) ? frame.bpm / 120 : 1) * (1 + this.buildProg * 1.5 + this.showVel);
    if (kickHit) this.lastKickBoost = nowP;
  }

  /** DROPENS OCH MINIDROPENS LYFT: upp på 30 ms, kvar så länge dirigentens fönster är öppet, ner på en sekund. */
  private stepDropEnv(v: DmxVal, nowWall: number, dtNow: number): void {
    const dropActive = nowWall < v.dropBangUntil;
    const miniActive = nowWall < v.miniFore;
    const dTarget = dropActive ? 1 : miniActive ? MINI_DROP_ENV : 0;
    const dRate = dTarget > this.dropEnv ? dtNow / 0.03 : dtNow / 1.0;
    this.dropEnv += Math.max(-dRate, Math.min(dRate, dTarget - this.dropEnv));
    { const cT = dropActive ? 1 : 0, cR = cT > this.dropColEnv ? dtNow / 0.03 : dtNow / 1.0; this.dropColEnv += Math.max(-cR, Math.min(cR, cT - this.dropColEnv)); }
    { const mT = nowWall < v.miniBangUntil ? 1 : 0, mR = mT > this.miniColEnv ? dtNow / 0.03 : dtNow / 0.6; this.miniColEnv += Math.max(-mR, Math.min(mR, mT - this.miniColEnv)); }
  }

  /** CHASE: ett steg per slag, utan takt ett per kick, och ett efter 1,2 s om inget händer. */
  private stepChase(count: number, now: number, beatOk: boolean, beatTick: boolean, kickHit: boolean): void {
    const autoAdvanceMs = 1200;
    const advance = beatOk ? beatTick : kickHit;
    if (count > 0 && (advance || now - this.lastChaseAdvance > autoAdvanceMs)) {
      this.lastChaseAdvance = now;
      if (this.cfg.chaseStyle === "pingpong" && count > 1) {
        this.chasePos += this.chaseDir;
        if (this.chasePos >= count - 1) { this.chasePos = count - 1; this.chaseDir = -1; }
        else if (this.chasePos <= 0)    { this.chasePos = 0;         this.chaseDir =  1; }
      } else {
        this.chasePos = (this.chasePos + 1) % Math.max(1, count);
      }
    }
  }

  /** TYSTNADEN: ingången av, rampen vid släckgränsen och grinden. Tyst eller inte avgör analysatorn (frame.silent). */
  private stepTystnad(frame: Frame, now: number, nowP: number, dtSec: number): void {
    if (!frame.silent) this.inputLowSince = 0;
    else if (!this.inputLowSince) this.inputLowSince = now;
    this.inputOff = !!this.inputLowSince && now - this.inputLowSince > INPUT_OFF_MS;

    const silenceLevel = this.cfg.silenceLevel ?? SILENCE_LEVEL;
    { const lv = frame.levelVU; this.rampLvl = lv > this.rampLvl ? lv : this.rampLvl + (lv - this.rampLvl) * Math.min(1, dtSec / LEVEL_RAMP_FALL_S);
      const x = (this.rampLvl - silenceLevel) / Math.max(1e-4, (LEVEL_RAMP - 1) * silenceLevel); this.levelRamp = x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }
    if (!frame.silent) { this.silenceGate = 1; this.belowSince = 0; }
    else {
      const holdMs = Math.max(0, Math.min(5, this.cfg.silenceHoldS ?? 0)) * 1000;
      if (this.belowSince === 0) this.belowSince = nowP;
      if (nowP - this.belowSince >= holdMs) this.silenceGate = 0;
    }
  }

  /** DROPS: en ny lampa i en ny färg per slag, aldrig samma två gånger i rad. */
  private stepDropsEffekt(effMode: Mode, count: number, now: number, beatOk: boolean, beatTick: boolean, kickHit: boolean): void {
    const dropAdvance = beatOk ? beatTick : kickHit;
    if (effMode === "drops" && count > 0 && dropAdvance && now - this.lastDropAdvance > 140) {
      this.lastDropAdvance = now;
      this.dropCount++;
      this.dropPos = Math.floor(((this.dropCount * 0.61803398875) % 1) * count);
      this.dropSector = familySector(this.dropCount);
      this.dropFired[this.dropPos] = now;
      this.dropHue[this.dropPos] = this.dropSector / 6;
    }
  }

  /** PULSEN OCH STEGRÄKNAREN till effekterna. Svarar med taktens räknare. */
  private stepPuls(frame: Frame, v: DmxVal, nowWall: number, beatMs: number, hasBeat: boolean, kickHit: boolean): number {
    const beatFrac = beatPhase(frame, nowWall, this.showLead);
    let beatFracFx = beatFrac;
    if (hasBeat) {   // räknaren tar igen hela takter framåt när låset kommer tillbaka, så att ettan ligger kvar
      const want = this.lastBeatIdx;
      if (!this.gridCounting) this.gridK = this.beatCounter === 0 ? 0 : 4 * Math.ceil((this.beatCounter - want) / 4);
      if (!this.gridCounting || want + this.gridK > this.beatCounter) this.beatCounter = want + this.gridK;
      this.gridCounting = true;
    } else this.gridCounting = false;
    const beatIdx = this.beatCounter;
    const halv = v.fart < 1, steg = halv ? beatIdx >> 1 : beatIdx;
    if (halv !== this.stegHalv) { this.stegHalv = halv; this.stegK = 4 * Math.ceil((this.stegIdx - steg) / 4); }
    this.stegIdx = steg + this.stegK;
    // Pulsens fas: rutnätets med takt, kickens utan. Bytet glider över fem slag.
    const klocka = hasBeat && beatLocked(frame);
    const slagT = this.slag.steg(nowWall, klocka, klocka ? frame.beatPhaseMs - this.showLead : 0, beatMs, kickHit, frame.silent);
    const pf = klocka && this.slag.framme ? beatFracFx : slagT === slagT ? Math.max(0, Math.min(1, (nowWall - slagT) / beatMs)) : 1;
    const _bf = 1 - pf;
    const beatPulse = _bf * _bf;
    let heartPulse: number;
    {
      const f = pf;
      const lub = Math.exp(-f / 0.10), dub = f > 0.22 ? Math.exp(-(f - 0.22) / 0.09) * 0.55 : 0;
      heartPulse = Math.max(lub, dub) * ((beatIdx & 1) === 0 ? 1 : 0.85);
    }
    const tempoDeep = Math.max(0, Math.min(1, (beatMs - 340) / 260));
    const punchFloor = 0.5 - tempoDeep * 0.42;
    const ctx = this.ctx;
    ctx.beatFrac = klocka ? beatFracFx : pf; ctx.beatPulse = beatPulse; ctx.heartPulse = heartPulse; ctx.punchFloor = punchFloor;
    return beatIdx;
  }

  /** EFFEKTKONTEXTEN: allt en effekt får läsa, en gång per ruta. */
  private fyllKontext(frame: Frame, v: DmxVal, t: number, count: number, audio: number, kickEnv: number, hasBeat: boolean, beatHit: boolean, beatIdx: number, now: number, nowP: number): void {
    const rd = this.rd;
    const ctx = this.ctx;
    ctx.cfg = this.cfg; ctx.frame = frame; ctx.t = t; ctx.count = count;
    ctx.section = frame.section || 'intro'; ctx.sectionAgeMs = frame.sectionAgeMs || 0; ctx.sectionIndex = frame.sectionIndex || 0;
    ctx.sectionEntry = Math.max(0, 1 - (frame.sectionAgeMs || 1e9) / 400); ctx.sectionTier = frame.sectionTier ?? 1; ctx.expectHighInMs = frame.expectHighInMs ?? -1; ctx.levelVsHighDb = frame.sectionLevelVsHighDb ?? 0; ctx.repeatSim = frame.repeatSim || 0;
    ctx.audio = audio; ctx.kickEnv = kickEnv; ctx.punch = rd.punch;
    ctx.bassBody = this.eBass;
    ctx.dropEnv = this.dropEnv; ctx.gravLevel = rd.gravLevel;
    ctx.gravPeak = rd.gravPeak; ctx.drum = frame.drum;
    ctx.trebleEnv = rd.trebleEnv; ctx.airEnv = rd.airEnv;
    ctx.beatIdx = this.stegIdx;
    ctx.grouping = (((v.lookNr + (beatIdx >> 5)) & 1) === 1) ? 'innerouter' : 'varannan';
    ctx.beatHit = beatHit; ctx.hasBeat = hasBeat;
    this.buildProg = frame.sectionBuildProg;
    ctx.wavePhase = this.wavePhase; ctx.buildUp = this.buildProg;
    ctx.phaseSpread = 1 + ctx.buildUp * 2.5;
    ctx.chasePos = this.chasePos; ctx.dropFired = this.dropFired;
    ctx.dropHue = this.dropHue; ctx.now = nowP;
    ctx.sectionBars = frame.sectionBars ?? 0; ctx.bassline = frame.profile?.bassline ?? 0;
    ctx.bassNoteIdx = frame.bassNoteIdx; ctx.bassNoteAge = Math.min(9, (now - frame.bassNoteAtMs) / 1000);
    ctx.want.strobe = undefined; ctx.want.blinder = undefined;
    ctx.want.uv = undefined; ctx.want.laser = undefined; ctx.want.fog = undefined;
    ctx.want.hazer = undefined; ctx.want.co2 = undefined;
  }

  /** SPECIALKANALERNA ur effektens drives och önskemål. Laser och co2 bara på önskan (ägaren 12-24). */
  private stepSpecial(effect: EffectDef | undefined, audio: number, kickEnv: number, md: number): void {
    const { strobe: wantStrobe, blinder: wantBlinder, uv: wantUv, laser: wantLaser, hazer: wantHazer, co2: wantCo2 } = this.onskat;
    const drives = effect?.drives;
    const specialty = this.specBuf;
    specialty.hazer   = drivesHas(drives, "hazer")   ? clamp255(exactHas(effect, "hazer") ? wantHazer * 255 : Math.max(140 + audio * 60, wantHazer * 255)) : 0;
    specialty.uv      = drivesHas(drives, "uv")      ? clamp255(exactHas(effect, "uv") ? wantUv * 255 : Math.max(180 * lampLevel(undefined, md), wantUv * 255)) : 0;
    specialty.blinder = drivesHas(drives, "blinder") ? clamp255(exactHas(effect, "blinder") ? wantBlinder * 255 : Math.max(kickEnv * 255, this.dropEnv > 0.6 ? 255 : 0, wantBlinder * 255)) : 0;
    specialty.strobe  = drivesHas(drives, "strobe")  ? clamp255(wantStrobe * 255) : 0;
    specialty.laser   = drivesHas(drives, "laser")   ? clamp255(wantLaser * 255) : 0;
    specialty.co2     = drivesHas(drives, "co2")     ? clamp255(wantCo2 * 255) : 0;
  }

  /** MÄTRADEN VID LÅG NIVÅ (bara loggen). */
  private loggaLagniva(frame: Frame, nowWall: number, drive: number, md: number, effMode: Mode): void {
    if (frame.level < 0.35 && nowWall - this.lowLogAt > 1500) {
      this.lowLogAt = nowWall;
      if (isLogOn()) console.log(
        `[lagniva] niva ${frame.level.toFixed(3)} ` +
        ` drive ${drive.toFixed(2)} ramp ${this.levelRamp.toFixed(2)} md ${lampLevel(undefined, md).toFixed(2)} bas ${frame.bassEnergy.toFixed(2)} drop ${this.dropEnv.toFixed(2)}/${this.dropColEnv.toFixed(2)}` +
        ` intensitet ${frame.intensity.toFixed(2)} konf ${frame.bpmConfidence.toFixed(2)}` +
        ` tillit ${this.beatTrust.toFixed(2)} effekt ${effMode}`
      );
    }
  }

  /** SEKTIONENS TAK: upp på 0,3 s, ner på 2 s. Drop och minidrop öppnar det direkt. */
  private stepSektionstak(frame: Frame, v: DmxVal, nowWall: number, dtNow: number): void {
    {
      const sec = frame.section ?? '';
      const vc = Math.max(0.3, Math.min(1, this.cfg.verseCeil ?? SEC_CEIL)), bc = Math.max(vc, SEC_CEIL_BUILD);
      let tgt = sec === 'high' || sec === '' ? 1 : sec === 'build' ? vc + (bc - vc) * this.buildProg : vc;
      if (nowWall < v.dropBangUntil) { tgt = 1; this.secCeil = 1; }
      else if (this.dropColEnv > 0.005 || nowWall < v.dropLiftUntil + DROP_LIFT_FALL_MS) tgt = 1;
      else if (nowWall < v.miniBangUntil) { tgt = 1; this.secCeil = 1; }
      else if (nowWall < v.miniLiftUntil) tgt = Math.min(1, tgt + 0.15);
      const r = tgt > this.secCeil ? dtNow / 0.3 : dtNow / 2.0;
      this.secCeil += Math.max(-r, Math.min(r, tgt - this.secCeil));
    }
  }

  /** RÖKENS BESLUT (rok.ts). Maskinens gränser ligger i output. Förfest och middag röker inte av sig själva. */
  private stepRok(info: DmxInfo, v: DmxVal, frame: Frame, dropHit: boolean, wantFogFx: boolean, mw: number): void {
    const fog = this.cfg.fog, lj = this.ljus;
    if (fog) {
      const knapp = !!this.cfg.fogTrigger || this.moment.puff;
      if (this.cfg.fogTrigger) this.cfg.fogTrigger = false;
      const r = this.rok;
      const forfest = info.stund === 1 || info.stund === 3;
      r.step(!!fog.onDrop && !forfest, dropHit, v.mini, frame.section ?? '', knapp, wantFogFx && !forfest, mw > 0);
      lj.rokVill = r.vill; lj.rokNara = r.nara;
    }
  }

  /** EN RUTA: info = ingången, v = dirigentens val. Ordningen är en del av ljuset. */
  render(info: DmxInfo, v: DmxVal): DmxLjus {
    this.lampor = info.lampor; this.lage = info.lage; this.hog = info.hog; this.granne = info.granne; this.ctx.grannar = info.grannar;
    const frame = info.frame!; this.v = v;
    const kickHit = info.kicks !== this.lastKickSeen;
    this.lastKickSeen = info.kicks;
    const nowP = info.nu, nowWall = info.vagg;
    const dtSec = info.dt;
    const _dtT = info.dtT;
    this.rNowP = nowP; this.rNowWall = nowWall; this.rDt = dtSec; this.rDtT = _dtT;
    this.stepShowtid(info, frame, kickHit, nowP, _dtT);
    const t = this.showTime;

    const beatMs = beatPeriod(frame);
    const hasBeat = this.v.takt;
    this.rBeatMs = beatMs; this.stepBeatClock(frame); const beatEnv = this.rBeatEnv, beatTick = this.tickNow;
    const kickEnv = Math.max(
      Math.max(0, 1 - (nowP - this.lastKickBoost) / 250),
      beatEnv * 0.8,
    );

    const lj = this.ljus;
    this.stepDropEnv(v, nowWall, dtSec);   // före blackout: annars står en gammal drop kvar och blixtrar när läget släpps
    if (this.cfg.mode === "blackout") { lj.lage = 1; return lj; }

    if (testlage(this.cfg) !== 0) { lj.lage = 2; return lj; }
    lj.lage = 0;
    this.beatTrust = frame.beatTrust ?? 0;
    const beatOk = hasBeat;
    const dropHit = v.drop;

    const count = antalLampor(this.cfg.fixtures);

    const now = nowP;
    this.stepChase(count, now, beatOk, beatTick, kickHit);

    const effMode: Mode = v.effekt;
    this.activeMode = effMode;

    setPalette(v.palett, v.kulor);

    this.stepTystnad(frame, now, nowP, dtSec);
    const drive = this.silenceGate;   // efter grindens steg: rutan får sitt eget värde
    const rd = this.rd;
    rd.kickAt = this.lastKickBoost; rd.kickEnv = kickEnv; rd.beatOk = beatOk;
    rd.steg(info, this.cfg);
    const audio = rd.audio;
    if (effMode === "wave") this.wavePhase += dtSec * (1.6 + audio * 4);

    this.stepDropsEffekt(effMode, count, now, beatOk, beatTick, kickHit);

    this.rDrive = drive; this.stepEnergy(frame); const md = this.rMd;
    // MITTLAMPORNA STÅR STILL (ratt i /setup, av som standard): fasta i palettens djupaste ton medan kanterna rör sig.
    const useAnchor = this.cfg.scenicAnchor && count >= 3 && EffectEngine.ANCHOR_MODES.has(effMode);
    const anchorPal = currentPalette();
    const anchorHue = (anchorPal[anchorPal.length - 1] ?? 0) / 6;

    const beatIdx = this.stepPuls(frame, v, nowWall, beatMs, hasBeat, kickHit);
    const beatHit = beatTick;
    const effect = EFFECT_MAP.get(effMode);
    // ÖVERTONINGEN mellan effekter (0 = direkt byte). Drop och minidrop slår alltid direkt.
    this.ram.steg(effMode, dtSec * 1000, this.cfg.mode === "smart" ? Math.max(0, Math.min(3000, this.cfg.lookFadeMs ?? 0)) : 0,
      dropHit || this.dropColEnv > 0.005 || this.miniColEnv > 0.005 || nowWall < v.miniBangUntil || nowWall < v.dropBangUntil);
    this.fyllKontext(frame, v, t, count, audio, kickEnv, hasBeat, beatHit, beatIdx, now, nowP);
    const ordSel = (v.lookNr * 3 + (beatIdx >> 5)) & 3;

    const mw = this.moment.step(this.cfg, frame.levelVU, nowWall, dtSec, count, info.lampor, this.ctx) ? this.moment.w : 0; this.rMw = mw;
    const inputGate = this.inputOff ? 0 : 1;
    this.fxPeakNow = 0;
    const fxToggle = !!effect?.toggle;
    const fastLight = !!effect?.fastLight;
    const modE = modulateOf(effMode).energy;
    this.rT = t; this.rAnchorHue = anchorHue; this.rInputGate = inputGate;
    const wantFogFx = this.renderLamps(effect, count, ordSel, useAnchor, fxToggle, fastLight, modE);
    this.stepSpecial(effect, audio, kickEnv, md);   // efter lamporna: önskemålen finns först nu
    // Ingen strobe, blinder eller hazer i en stund.
    if (mw > 0) { const specialty = this.specBuf; specialty.hazer = 0; specialty.uv = 0; specialty.blinder = 0; specialty.strobe = 0; specialty.laser = 0; specialty.co2 = 0; }

    { this.fxPeak = Math.max(this.fxPeakNow, this.fxPeak * Math.exp(-dtSec / E_NORM_S)); this.fxNorm = Math.min(E_NORM_MAX, 1 / Math.max(0.05, this.fxPeak)); }
    this.loggaLagniva(frame, nowWall, drive, md, effMode);

    this.stepSektionstak(frame, v, nowWall, dtSec);
    lj.n = count; lj.snabb = fastLight; lj.nu = nowP; lj.vagg = nowWall; lj.dt = dtSec; lj.dtT = _dtT;
    lj.drop = this.dropColEnv * (1 - mw);
    { const tak = this.secCeil + (1 - this.secCeil) * mw, ramp = this.levelRamp + (1 - this.levelRamp) * mw;
      if (tak < 1 || ramp < 1) this.ljusform(info, count, tak, ramp, lj.drop); }

    this.stepRok(info, v, frame, dropHit, wantFogFx, mw);
    return lj;
  }
}

