/** EFFEKTMOTORN (ladan): läser rutans information och dirigentens val, kör effekten per lampa och lämnar ljuset (DmxLjus) till motorn.
 *  LAMPKONTRAKTET (ägaren): ljuset är 0..1 per kanal och lampa. Ingen lampfysik här: kurva, tak, tändpunkt och minsta tända
 *  nivå finns bara i kedjan/output.ts. Behövs lampans ljus frågas output (lampLevel, lampShare, sameLight).
 *  Ordningen i en ruta står i render, sist i filen. Skäl, mätningar och historik: docs/effekter/effects.md */

import { isLogOn } from "./quiet.js";
import type { ChannelRole, EngineConfig, Mode } from "./config.js";
import { antalLampor } from "./config.js";
// frågor om lampans ljus
import { lampLevel, lampShare, lampTakDmx, lampOnDmx, sameLight, type SpecialtyValues } from "./kedjan/output.js";
import { testlage } from "./kedjan/testlagen.js";
import { Rok } from "./rok.js";   // rökbeslutet
import { SILENCE_LEVEL, BASS_SPAN_DB, type Frame } from "./analyser.js";
import { Energi, B_SPAN_DB } from "./kedjan/energi.js";
import { EFFECT_MAP, modulateOf } from "./effects/registry.js";
import { setPalette, currentPalette, mixedSector, familySector } from "./effects/palette.js";
import type { DmxInfo } from "./kedjan/input.js";   // rutans information
import type { DmxVal } from "./kedjan/dmxDirigent.js";   // dirigentens val
import { EffektRam } from "./kedjan/effektram.js";   // övertoningen mellan effekter
import { EffektTakt } from "./effects/takt.js";   // allt som stegar på slaget eller kicken
import { RaData } from "./effects/radata.js";   // rå data till effekterna
import { hsvToRgb, hsv as hsvFx } from "./effects/color.js";
import { doubleFields } from "./doubleFields.js";
import { MomentLayer } from "./moment.js";
import type { EffectContext, EffectDef } from "./effects/types.js";

const MINI_LIFT_FALL_MS = 1500;   // energin glider tillbaka efter en minidrop (lyftets längd är dirigentens)
const DROP_LIFT_FALL_MS = 3000;   // och efter en drop
/** SEKTIONENS TAK på den ljusaste lampan: vers, intro och break 0,65, uppbyggnaden stiger till 0,85, refräng och drop fullt (ägaren:
 *  "i refräng vill man ha takten så den känns så mycket som möjligt"). */
const SEC_CEIL = 0.65, SEC_CEIL_BUILD = 0.85;
const ZERO3: [number, number, number] = [0, 0, 0];   // ingen effekt: svart (kopieras, ändras aldrig)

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
  // energin: andel av lampans ljus, basens kropp i kvadrat, ingången (0 = av), släckgränsen (0 = tyst)
  md = 0.5;
  bp = 0.5;
  grind = 0.5;
  drive = 0.5;
  // stundens vikt och ljus per lampa (moment.ts)
  mw = 0.5;
  stund = new Float64Array(192);
  specialty: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  // performance.now, Date.now, rutans längd (s), show-tidens steg (s)
  nu = 0.5;
  vagg = 0.5;
  dt = 0.5;
  dtT = 0.5;
  drop = 0.5;   // full drop öppnar lampans sista topp
  // knippor som vill röka, och knippor vars anledning finns (rok.ts)
  rokVill = 0;
  rokNara = 0;
}

const INPUT_OFF_MS = 2000;   // tyst så länge = ingången är av. Kortare: ett break i låten

const EFFECT_HEART = 1.4;   // djupet i effekternas egen puls, c.heart (ägaren i ladan: "mycket battre knyck")
// looks med egen rumslig figur: basen sprids inte (heartbeat SPREAD_D)
const SPREAD_SKIP = new Set(['tryckvag', 'ljudvag', 'mote', 'grannar', 'vaggan', 'planeterna', 'synkopen', 'samtalet', 'staplaren', 'studsboll', 'karusell', 'smitta', 'gallop', 'varannan', 'sangare', 'dansparet', 'minnet', 'sokljus', 'linjalen']);
const MINI_DROP_ENV = 0.9;   // minidropen lyfter de tända lamporna så långt mot fullt
const HUE_GLIDE_MS = 400;   // en tänd lampa glider till sin nya kulör (ägaren i ladan: "känns mer polerat nu")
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
  private readonly takt: EffektTakt;
  private beatTrust = 0;   // analysatorns tillit till takten (bara loggen)
  // placeringen i rummet
  private lage: DmxInfo["lage"] = new Float64Array(0);
  private hog = this.lage;
  private granne = this.lage;
  private lampor: DmxInfo["lampor"] = [];   // rutans lampor i riggens ordning
  private onskat: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  private specBuf: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  // en egen färgarray per lampa: effektens svar kopieras hit och ändras bara här
  private lampRgb: [number, number, number][] = Array.from({ length: 64 }, () => [0.5, 0.5, 0.5] as [number, number, number]);
  private lampColor(i: number, src: [number, number, number]): [number, number, number] {
    const o = this.lampRgb[i];
    o[0] = src[0];
    o[1] = src[1];
    o[2] = src[2];
    return o;
  }
  /** KULÖRTONING: kulören glider kortaste vägen runt färghjulet med samma ljus på lampan. Går det inte, eller vid drop, vitt, släckt lampa och
   *  fastLight, byts den direkt. */
  private hueGlide(i: number, rgb: [number, number, number], skarp: boolean): void {
    const dtSec = this.rDt;
    const r = rgb[0], g = rgb[1], b = rgb[2], v = r > g ? (r > b ? r : b) : (g > b ? g : b), mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
    const prevV = this.glV[i];
    this.glV[i] = v;
    if (v <= 0) return;
    if (v - mn < 0.5 * v) { this.glOn[i] = 0; return; }
    const d = v - mn;
    let h = r === v ? (g - b) / d : g === v ? 2 + (b - r) / d : 4 + (r - g) / d;
    h = ((h / 6) % 1 + 1) % 1;
    if (skarp || !this.glOn[i] || prevV < 0.08 * v) {
      this.glH[i] = h;
      this.glOn[i] = 1;
      return;
    }
    let dh = h - this.glH[i];
    if (dh > 0.5) dh -= 1; else if (dh < -0.5) dh += 1;
    if (Math.abs(dh) < 0.002) { this.glH[i] = h; return; }
    this.glH[i] = ((this.glH[i] + dh * (1 - Math.exp(-dtSec / (HUE_GLIDE_MS / 3000)))) % 1 + 1) % 1;
    if (!sameLight(this.lampor[i], rgb, hsvToRgb(this.glH[i], 1, v))) this.glH[i] = h;
  }

  /** EFFEKTENS NIVÅ, lika för alla effekter: toppen blir 100 %, tända lampor får en grundnivå (inte i toggle-effekter: den mörka gruppen ska
   *  vara mörk), en minidrop lyfter tända lampor mot fullt i sin egen kulör och en full drop lägger på dropfärgen. */
  private effektNiva(rgb: [number, number, number], ctx: EffectContext, toggle = false): [number, number, number] {
    let m = rgb[0] > rgb[1] ? (rgb[0] > rgb[2] ? rgb[0] : rgb[2]) : (rgb[1] > rgb[2] ? rgb[1] : rgb[2]);
    if (m > this.fxPeakNow) this.fxPeakNow = m;
    {
      const n = this.fxNorm;
      rgb[0] = Math.min(1, rgb[0] * n);
      rgb[1] = Math.min(1, rgb[1] * n);
      rgb[2] = Math.min(1, rgb[2] * n);
      m = Math.min(1, m * n);
    }
    if (!toggle && m > 0.001 && m < 1) {
      const k = (m + FX_FLOOR * (1 - m) * Math.min(1, m / 0.1)) / m;
      rgb[0] *= k;
      rgb[1] *= k;
      rgb[2] *= k;
      m *= k;
    }
    const liftK = this.dropEnv - this.dropColEnv;
    if (liftK > 0.005 && m > 0.002 && m < 1) {
      const g = 1 + (1 / m - 1) * liftK;
      rgb[0] *= g;
      rgb[1] *= g;
      rgb[2] *= g;
    }
    if (this.dropColEnv > 0.005) this.dropFarg(rgb, ctx.idx);
    return rgb;
  }
  /** FULL DROP: dropfärg per lampa och vit kärna i toppen (ägaren). Gäller alla lampor, också mittlamporna som står still. */
  private dropFarg(rgb: [number, number, number], idx: number): void {
    const d = hsvToRgb(familySector(this.takt.dropSector + idx) / 6, 1, 1),
      vit = Math.max(0, (this.dropColEnv - 0.6) / 0.4),
      k = this.dropColEnv;
    for (let c = 0; c < 3; c++) rgb[c] += ((d[c] + (1 - d[c]) * vit) - rgb[c]) * k;
  }
  private rd = new RaData();   // rå data till effekterna
  private rok = new Rok();   // rökbeslutets nyckelknippor
  // rutans tal: fält i stället för argument, ett decimaltal som argument blir skräp på heapen
  private rNowP = 0;
  private rNowWall = 0;
  private rDt = 0;
  private rMd = 0;
  private rT = 0;
  private rAnchorHue = 0;
  private rDrive = 0;
  private rInputGate = 0;
  // sektionens tak, rampen vid släckgränsen
  private secCeil = 1;
  private rampLvl = 0;
  private levelRamp = 1;
  private miniColEnv = 0;   // minidropen (0..1): kulörbyten slår direkt
  private dropEnv = 0;   // drop och minidrop (0..1): ljusstyrkan
  private dropColEnv = 0;   // bara full drop: dropfärgen och det vita
  // basens energi, effektens topp, förra rutans ljus per lampa
  eSimple = 0;
  private eBass = 0;
  private readonly energi = new Energi(B_SPAN_K);
  private fxPeak = 0;
  private fxPeakNow = 0;
  private fxNorm = 1;
  private spreadM0 = new Float64Array(64);
  private belowSince = 0;   // tystnadsgrindens klocka
  // kulörtoningen per lampa
  private glH = new Float32Array(64);
  private glV = new Float32Array(64);
  private glOn = new Uint8Array(64);
  private readonly ram = new EffektRam<Mode>(undefined, 0.001);   // övertoningen mellan effekter (samma fil som lotus)
  private readonly spelar: Mode[] = [];   // effekterna i förra rutan
  /** EFFEKTENS MINNE rensas när den byts in, på det här enda stället (types.ts nolla). */
  private rensaMinnet(): void {
    const ps = this.ram.poster, sp = this.spelar;
    for (let i = 0; i < ps.length; i++) if (!sp.includes(ps[i].effekt)) EFFECT_MAP.get(ps[i].effekt)?.nolla?.();
    sp.length = ps.length;
    for (let i = 0; i < ps.length; i++) sp[i] = ps[i].effekt;
  }
  // uttryckligt svart per lampa
  private blackOn = new Uint8Array(64);
  private blackAt = new Float64Array(64);

  private inputLowSince = 0;   // tyst sedan (ms)
  private inputOff = false;   // ingången bedöms avstängd → riggen mörk
  // stunden och dess vikt, 0 = fest
  private moment = new MomentLayer();
  private rMw = 0;
  private silenceGate = 1;
  /** Hur länge riggen varit mörk av tystnad (ms). Läses av gcDark.ts, påverkar inte ljuset. */
  darkForMs(): number {
    return this.inputOff ? 1e9 : this.silenceGate === 0 && this.belowSince > 0 ? performance.now() - this.belowSince : 0;
  }
  private lowLogAt = 0;
  // looks där mittlamporna kan stå still (scenicAnchor)
  private static readonly ANCHOR_MODES = new Set<Mode>(["party", "snap", "chase", "wave"]);
  private activeMode: Mode = "smart";

  /** Det effekterna läser: ett objekt, fyllt om varje ruta. */
  private ctx: EffectContext = {
    cfg: null as any, frame: null as any, t: 0, idx: 0, lamp: 0, pos: 0.5, ipos: 0.5, hog: 0.5, granne: 0.5, grannar: 1, count: 0, want: {},
    audio: 0, kickEnv: 0, bassBody: 0, trebleEnv: 0, airEnv: 0, punch: 0, dropEnv: 0, band: 0, gravLevel: 0, gravPeak: 0, drum: null as any, expectHighInMs: -1, levelVsHighDb: 0, section: 'intro', sectionAgeMs: 0, sectionIndex: 0, sectionEntry: 0, sectionTier: 1, repeatSim: 0,
    sectionBars: 0, bassline: 0, bassNoteIdx: 0, bassNoteAge: 9,
    beatIdx: 0, hueIdx: 0, beatFrac: 0, beatPulse: 0, beatHit: false, hasBeat: false,
    wavePhase: 0, buildUp: 0, phaseSpread: 0, punchFloor: 0, chasePos: 0,
    dropFired: [], dropHue: [], now: 0,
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

  constructor(readonly cfg: EngineConfig) {
    this.takt = new EffektTakt(cfg);
    doubleFields(this);
    doubleFields(this.ctx);
    doubleFields(this.onskat);
    this.ljus.rgb = this.lampRgb;
    this.ljus.specialty = this.specBuf;
    doubleFields(this.ljus);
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
      if (nowWall < this.v.miniLiftUntil + MINI_LIFT_FALL_MS) {
        const left = this.v.miniLiftUntil - nowWall;
        lift = Math.max(lift, left >= 0 ? 1 : 1 + left / MINI_LIFT_FALL_MS);
      }
      md = drive * this.energi.steg(frame.bassEnergy ?? 0, frame.bassEnergyShort ?? 0, frame.bassLevel ?? 1, dtSec, dropW, eFloor, lift);
      this.eBass = this.energi.eBass;
      this.eSimple = this.eBass;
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
    const t = this.rT,
      anchorHue = this.rAnchorHue,
      nowWall = this.rNowWall,
      inputGate = this.rInputGate,
      md = this.rMd,
      drive = this.rDrive,
      renderNow = this.rNowP;
    const ctx = this.ctx,
      bands = this.rd.band,
      xs = this.ram.poster,
      xFrom = xs.length > 1,
      xw = this.ram.nu ? this.ram.nu.w : 1;
    const lj = this.ljus,
      svart = lj.svart,
      st = lj.stund;
    let wantStrobe = 0, wantBlinder = 0, wantUv = 0, wantLaser = 0, wantHazer = 0, wantCo2 = 0, wantFogFx = false;
    const bp = this.eBass * this.eBass, sm = this.spreadM0, spreadOn = !(effect && SPREAD_SKIP.has(effect.key));
    let lead = -1, leadM = 0;
    // BASEN SPRIDS: ledaren är förra rutans ljusaste lampa, bland lika ljusa den som står på tur.
    if (spreadOn) for (let j = 0; j < count; j++) {
      const i = (ctx.bassNoteIdx + j) % count;
      if (sm[i] > leadM * 1.05) {
        leadM = sm[i];
        lead = i;
      }
    }
    const own = !!effect?.own && !xFrom;   // inte under en övertoning
    lj.own = own;
    lj.md = md;
    lj.bp = bp;
    lj.grind = inputGate;
    lj.drive = drive;
    lj.mw = this.rMw;
    for (let i = 0; i < count; i++) {
      const fx = this.lampor[i];
      const isAnchor = useAnchor && i > 0 && i < count - 1;
      let rgb: [number, number, number];
      let lampWantE: boolean | undefined;
      if (isAnchor) {
        rgb = this.lampColor(i, hsvToRgb(anchorHue, 1, 0.4 + 0.06 * Math.sin(t * 0.5 + i)));
        if (this.dropColEnv > 0.005) this.dropFarg(rgb, i);
      } else {
        ctx.lamp = i;
        const x = ctx.pos = this.lage[i];
        ctx.hog = this.hog[i];
        ctx.granne = this.granne[i];
        // LAMPORDNINGEN (idx, ipos): framåt, bakåt, utifrån och in, inifrån och ut.
        {
          const n = count, e = Math.min(i, n - 1 - i), side = i < n - 1 - i ? 0 : 1;
          ctx.idx = ordSel === 0 ? i : ordSel === 1 ? n - 1 - i : ordSel === 2 ? Math.min(n - 1, 2 * e + side) : Math.max(0, n - 1 - (2 * e + side));
          const xe = Math.min(x, n - 1 - x);
          ctx.ipos = ordSel === 0 ? x : ordSel === 1 ? n - 1 - x : ordSel === 2 ? Math.min(n - 1, 2 * xe + side) : Math.max(0, n - 1 - (2 * xe + side));
        }
        ctx.group = ctx.grouping === 'innerouter' ? ((count < 3 ? i % 2 === 1 : (i === 0 || i === count - 1)) ? 1 : 0) : i % 2;
        if (fx?.bands?.length) {
          let mb = -Infinity;
          for (let k = 0; k < fx.bands.length; k++) mb = Math.max(mb, bands[BAND_IDX[fx.bands[k]]]);
          ctx.band = mb;
        } else ctx.band = bands[i % bands.length];
        let xo0 = 0, xo1 = 0, xo2 = 0;   // de utgående effekternas färg. Deras önskemål nollas nedan
        if (xFrom) for (let k = 0; k < xs.length; k++) {
          const q = xs[k],
            d = q === this.ram.nu ? undefined : EFFECT_MAP.get(q.effekt);
          if (d) {
            const xo = d.render(ctx);
            xo0 += xo[0] * q.w;
            xo1 += xo[1] * q.w;
            xo2 += xo[2] * q.w;
          }
        }
        ctx.want.strobe = undefined;
        ctx.want.blinder = undefined;
        ctx.want.uv = undefined;
        ctx.want.laser = undefined;
        ctx.want.fog = undefined;
        ctx.want.hazer = undefined;
        ctx.want.co2 = undefined;
        ctx.want.energy = undefined;
        ctx.want.toggle = undefined;
        rgb = effect ? this.lampColor(i, effect.render(ctx)) : this.lampColor(i, ZERO3);
        if (xFrom) {
          rgb[0] = rgb[0] * xw + xo0;
          rgb[1] = rgb[1] * xw + xo1;
          rgb[2] = rgb[2] * xw + xo2;
        }
        if (!own) rgb = this.effektNiva(rgb, ctx, fxToggle || ctx.want.toggle === true);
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
      lj.m0[i] = m0;
      lj.e[i] = useE ? 1 : 0;
      lj.sprid[i] = spreadOn && !isAnchor && useE && i !== lead ? 1 : 0;
      if (this.rMw > 0) {
        const ml = this.moment, o = i * 3;
        st[o] = ml.r(i);
        st[o + 1] = ml.g(i);
        st[o + 2] = ml.b(i);
      }
      // SVART = SLÄCKT (ägaren i ladan: "Effekten ber ju om en släckt lampa så motorn borde bara göra det?!"): direkt, högst tre
      // gånger i sekunden per lampa.
      const ask0 = this.rMw >= 0.999 ? this.moment.r(i) === 0 && this.moment.g(i) === 0 && this.moment.b(i) === 0 : own && this.rMw === 0 && m0 === 0 && !isAnchor;
      if (ask0 && (this.blackOn[i] === 1 || renderNow - this.blackAt[i] > 333)) {
        if (this.blackOn[i] === 0) { this.blackOn[i] = 1; this.blackAt[i] = renderNow; }
        rgb[0] = 0;
        rgb[1] = 0;
        rgb[2] = 0;
        svart[i] = 1;
      } else {
        if (!ask0) this.blackOn[i] = 0;
        svart[i] = 0;
      }
    }
    const o = this.onskat;
    o.strobe = wantStrobe;
    o.blinder = wantBlinder;
    o.uv = wantUv;
    o.laser = wantLaser;
    o.hazer = wantHazer;
    o.co2 = wantCo2;
    return wantFogFx;
  }

  /** DROPENS OCH MINIDROPENS LYFT: upp på 30 ms, kvar så länge dirigentens fönster är öppet, ner på en sekund. */
  private stepDropEnv(v: DmxVal, nowWall: number, dtNow: number): void {
    const dropActive = nowWall < v.dropBangUntil;
    const miniActive = nowWall < v.miniFore;
    const dTarget = dropActive ? 1 : miniActive ? MINI_DROP_ENV : 0;
    const dRate = dTarget > this.dropEnv ? dtNow / 0.03 : dtNow / 1.0;
    this.dropEnv += Math.max(-dRate, Math.min(dRate, dTarget - this.dropEnv));
    {
      const cT = dropActive ? 1 : 0,
        cR = cT > this.dropColEnv ? dtNow / 0.03 : dtNow / 1.0;
      this.dropColEnv += Math.max(-cR, Math.min(cR, cT - this.dropColEnv));
    }
    {
      const mT = nowWall < v.miniBangUntil ? 1 : 0,
        mR = mT > this.miniColEnv ? dtNow / 0.03 : dtNow / 0.6;
      this.miniColEnv += Math.max(-mR, Math.min(mR, mT - this.miniColEnv));
    }
  }

  /** TYSTNADEN: ingången av, rampen vid släckgränsen och grinden. Tyst eller inte avgör analysatorn (frame.silent). */
  private stepTystnad(frame: Frame, nowP: number, dtSec: number): void {
    if (!frame.silent) this.inputLowSince = 0;
    else if (!this.inputLowSince) this.inputLowSince = nowP;
    this.inputOff = !!this.inputLowSince && nowP - this.inputLowSince > INPUT_OFF_MS;

    const silenceLevel = this.cfg.silenceLevel ?? SILENCE_LEVEL;
    {
      const lv = frame.levelVU;
      this.rampLvl = lv > this.rampLvl ? lv : this.rampLvl + (lv - this.rampLvl) * Math.min(1, dtSec / LEVEL_RAMP_FALL_S);
      const x = (this.rampLvl - silenceLevel) / Math.max(1e-4, (LEVEL_RAMP - 1) * silenceLevel);
      this.levelRamp = x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
    }
    if (!frame.silent) { this.silenceGate = 1; this.belowSince = 0; }
    else {
      const holdMs = Math.max(0, Math.min(5, this.cfg.silenceHoldS ?? 0)) * 1000;
      if (this.belowSince === 0) this.belowSince = nowP;
      if (nowP - this.belowSince >= holdMs) this.silenceGate = 0;
    }
  }

  /** EFFEKTKONTEXTEN: allt en effekt får läsa, en gång per ruta. */
  private fyllKontext(frame: Frame, v: DmxVal, t: number, count: number, audio: number, nowP: number): void {
    const rd = this.rd, takt = this.takt;
    const ctx = this.ctx;
    ctx.cfg = this.cfg;
    ctx.frame = frame;
    ctx.t = t;
    ctx.count = count;
    ctx.section = frame.section || 'intro';
    ctx.sectionAgeMs = frame.sectionAgeMs || 0;
    ctx.sectionIndex = frame.sectionIndex || 0;
    ctx.sectionEntry = Math.max(0, 1 - (frame.sectionAgeMs || 1e9) / 400);
    ctx.sectionTier = frame.sectionTier ?? 1;
    ctx.expectHighInMs = frame.expectHighInMs ?? -1;
    ctx.levelVsHighDb = frame.sectionLevelVsHighDb ?? 0;
    ctx.repeatSim = frame.repeatSim || 0;
    ctx.audio = audio;
    ctx.kickEnv = takt.kickEnv;
    ctx.punch = rd.punch;
    ctx.bassBody = this.eBass;
    ctx.dropEnv = this.dropEnv;
    ctx.gravLevel = rd.gravLevel;
    ctx.gravPeak = rd.gravPeak;
    ctx.drum = frame.drum;
    ctx.trebleEnv = rd.trebleEnv;
    ctx.airEnv = rd.airEnv;
    ctx.beatIdx = takt.stegIdx;
    ctx.grouping = (((v.lookNr + (takt.beatCounter >> 5)) & 1) === 1) ? 'innerouter' : 'varannan';
    ctx.beatHit = takt.tickNow;
    ctx.hasBeat = v.takt;
    takt.buildProg = frame.sectionBuildProg;
    ctx.wavePhase = takt.wavePhase;
    ctx.buildUp = takt.buildProg;
    ctx.phaseSpread = 1 + ctx.buildUp * 2.5;
    ctx.chasePos = takt.chasePos;
    ctx.dropFired = takt.dropFired;
    ctx.dropHue = takt.dropHue;
    ctx.now = nowP;
    ctx.sectionBars = frame.sectionBars ?? 0;
    ctx.bassline = frame.profile?.bassline ?? 0;
    ctx.bassNoteIdx = frame.bassNoteIdx;
    ctx.bassNoteAge = Math.min(9, (nowP - frame.bassNoteAtMs) / 1000);
    ctx.want.strobe = undefined;
    ctx.want.blinder = undefined;
    ctx.want.uv = undefined;
    ctx.want.laser = undefined;
    ctx.want.fog = undefined;
    ctx.want.hazer = undefined;
    ctx.want.co2 = undefined;
  }

  /** SPECIALKANALERNA ur effektens drives och önskemål. Laser och co2 bara på önskan (ägaren). */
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
      let tgt = sec === 'high' || sec === '' ? 1 : sec === 'build' ? vc + (bc - vc) * this.takt.buildProg : vc;
      if (nowWall < v.dropBangUntil) { tgt = 1; this.secCeil = 1; }
      else if (this.dropColEnv > 0.005 || nowWall < v.dropLiftUntil + DROP_LIFT_FALL_MS) tgt = 1;
      else if (nowWall < v.miniBangUntil) { tgt = 1; this.secCeil = 1; }
      else if (nowWall < v.miniLiftUntil) tgt = Math.min(1, tgt + 0.15);
      const r = tgt > this.secCeil ? dtNow / 0.3 : dtNow / 2.0;
      this.secCeil += Math.max(-r, Math.min(r, tgt - this.secCeil));
    }
  }

  /** I MÖRKRET (blackout, testläge): grinden, energin, sektionens tak och rökens parti följer låten, annars tänds nivån från före släckningen. */
  private foljLaten(frame: Frame, v: DmxVal): void {
    this.spelar.length = 0;   // effekten börjar om efter mörkret
    this.stepTystnad(frame, this.rNowP, this.rDt);
    this.rDrive = this.silenceGate;
    this.stepEnergy(frame);
    this.takt.buildProg = frame.sectionBuildProg;
    this.stepSektionstak(frame, v, this.rNowWall, this.rDt);
    this.rok.folj(frame.section ?? '');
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
      lj.rokVill = r.vill;
      lj.rokNara = r.nara;
    }
  }

  /** EN RUTA: info = ingången, v = dirigentens val. Ordningen är en del av ljuset. */
  render(info: DmxInfo, v: DmxVal): DmxLjus {
    this.lampor = info.lampor;
    this.lage = info.lage;
    this.hog = info.hog;
    this.granne = info.granne;
    this.ctx.grannar = info.grannar;
    const frame = info.frame!;
    this.v = v;
    const takt = this.takt, nowP = info.nu, nowWall = info.vagg, dtSec = info.dt;
    this.rNowP = nowP;
    this.rNowWall = nowWall;
    this.rDt = dtSec;
    takt.rakna(info, frame, v);

    const lj = this.ljus;
    this.stepDropEnv(v, nowWall, dtSec);   // före blackout: annars står en gammal drop kvar och blixtrar när läget släpps
    if (this.cfg.mode === "blackout") {
      lj.lage = 1;
      this.foljLaten(frame, v);
      return lj;
    }

    if (testlage(this.cfg) !== 0) {
      lj.lage = 2;
      this.foljLaten(frame, v);
      return lj;
    }
    lj.lage = 0;
    this.beatTrust = frame.beatTrust ?? 0;
    const dropHit = v.drop;

    const count = antalLampor(this.cfg.fixtures);

    const effMode: Mode = v.effekt;
    this.activeMode = effMode;

    setPalette(v.palett, v.kulor);

    this.stepTystnad(frame, nowP, dtSec);
    const drive = this.silenceGate;   // efter grindens steg: rutan får sitt eget värde
    const rd = this.rd;
    rd.kickAt = takt.lastKickBoost;
    rd.kickEnv = takt.kickEnv;
    rd.beatOk = v.takt;
    rd.steg(info, this.cfg);
    const audio = rd.audio;
    takt.monster(info, frame, v, count, audio, this.ctx);

    this.rDrive = drive;
    this.stepEnergy(frame);
    const md = this.rMd;
    // MITTLAMPORNA STÅR STILL (ratt i /setup, av som standard): fasta i palettens djupaste ton medan kanterna rör sig.
    const useAnchor = this.cfg.scenicAnchor && count >= 3 && EffectEngine.ANCHOR_MODES.has(effMode);
    const anchorPal = currentPalette();
    const anchorHue = (anchorPal[anchorPal.length - 1] ?? 0) / 6;

    const effect = EFFECT_MAP.get(effMode);
    // ÖVERTONINGEN mellan effekter (0 = direkt byte). Drop och minidrop slår alltid direkt.
    this.ram.steg(effMode, dtSec * 1000, this.cfg.mode === "smart" ? Math.max(0, Math.min(3000, this.cfg.lookFadeMs ?? 0)) : 0,
      dropHit || this.dropColEnv > 0.005 || this.miniColEnv > 0.005 || nowWall < v.miniBangUntil || nowWall < v.dropBangUntil);
    this.rensaMinnet();
    this.fyllKontext(frame, v, takt.showTime, count, audio, nowP);
    const ordSel = (v.lookNr * 3 + (takt.beatCounter >> 5)) & 3;

    const mw = this.moment.step(this.cfg, frame.levelVU, nowWall, dtSec, count, info.lampor, this.ctx) ? this.moment.w : 0;
    this.rMw = mw;
    const inputGate = this.inputOff ? 0 : 1;
    this.fxPeakNow = 0;
    const fxToggle = !!effect?.toggle;
    const fastLight = !!effect?.fastLight;
    const modE = modulateOf(effMode).energy;
    this.rT = takt.showTime;
    this.rAnchorHue = anchorHue;
    this.rInputGate = inputGate;
    const wantFogFx = this.renderLamps(effect, count, ordSel, useAnchor, fxToggle, fastLight, modE);
    this.stepSpecial(effect, audio, takt.kickEnv, md);   // efter lamporna: önskemålen finns först nu
    // Ingen strobe, blinder eller hazer i en stund.
    if (mw > 0) {
      const specialty = this.specBuf;
      specialty.hazer = 0;
      specialty.uv = 0;
      specialty.blinder = 0;
      specialty.strobe = 0;
      specialty.laser = 0;
      specialty.co2 = 0;
    }

    // En effekt som äger ljuset normeras inte: toppen står kvar, annars lyfts nästa effekt upp till sex gånger.
    if (!lj.own) {
      this.fxPeak = Math.max(this.fxPeakNow, this.fxPeak * Math.exp(-dtSec / E_NORM_S));
      this.fxNorm = Math.min(E_NORM_MAX, 1 / Math.max(0.05, this.fxPeak));
    }
    this.loggaLagniva(frame, nowWall, drive, md, effMode);

    this.stepSektionstak(frame, v, nowWall, dtSec);
    lj.n = count;
    lj.snabb = fastLight;
    lj.nu = nowP;
    lj.vagg = nowWall;
    lj.dt = dtSec;
    lj.dtT = info.dtT;
    lj.drop = this.dropColEnv * (1 - mw);
    {
      const tak = this.secCeil + (1 - this.secCeil) * mw, ramp = this.levelRamp + (1 - this.levelRamp) * mw;
      if (tak < 1 || ramp < 1) this.ljusform(info, count, tak, ramp, lj.drop);
    }

    this.stepRok(info, v, frame, dropHit, wantFogFx, mw);
    return lj;
  }
}

