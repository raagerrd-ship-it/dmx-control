/**
 * OUTPUT (ladan, ritningen steg 6, 2026-11-30): sista blocket i kedjan. Motorn (motor.ts) lämnar ljuset (effects.ts DmxLjus) hit
 * en gång per tick, och output gör det till ett DMX-universum och skickar det. Ägaren 11-30: "I output skall ju lampornas kalibrering
 * ligga (bara mappning mot vad lamporna klarar)" och "samma för röken i output, så är det ju bara kalibrering, tex tidsgränser mm".
 * Flyttat ordagrant ur effects.ts render (förr src/output.ts + anropen inifrån effektmotorn + dmx.send i index.ts):
 *   GOLV MOT STROBE  LampGuard per lampa (svart lampa = börjar om från noll)
 *   SKRIV LAMPAN     writeFixture: färg -> lampans kanaler genom lampans kurva
 *   KALIBRERINGEN    calibrate: tändpunkt+1 .. lampans tak, dimmern konstant (sektionstaket och rampen är effektens sedan steg 10)
 *   GOLV OCH TAK     ägarens två rattar (12-02, cfg.utGolv/utTak): inom lampans kalibrerade område mappas en tänd kanal om till
 *                    golvet..taket (i samma räkning som kalibreringen). Släckt förblir släckt: vad som lyser är effektens sak.
 *   RÖKMASKINEN      rokmaskin.ts: maskinens gränser (längsta puff, paus, hunger-pausen, ledig, värmebudget, uppvärmning, på/av) och
 *                    rökkanalen. BESLUTET om när det ska röka (knipporna) ligger i rok.ts och kommer hit i ljuset (rokVill/rokNara).
 *   TESTLÄGEN        testlagen.ts: identifiera, kalibrering, stegtest, walk-test (rå DMX förbi showen)
 *   SÄNDNINGEN       sandare.send (index.ts: DmxSender; bänken: universumet tillbaka)
 * Reservvägen (ljudet borta: tona ner sista ramen) ligger kvar i ramen (index.ts), utanför kedjan, som lotus mic-safe-mode.
 * keepLit, lampLevel, lampFadeK och sameLight är lampans kalibrering som effekten och heartbeat frågar om (de ligger här, anropen där).
 *
 * OUTPUT-TJÄNSTEN — översätter ljus till inkopplade lampor.
 *
 * LAMPKONTRAKTET (ägaren 2026-11-07: 'effekterna skall inte veta något om hur mina specifika lampor är mappade - det skall göras i
 * output' + 'köper jag andra lampor vill jag bara kalibrera dom, och det skall användas av output'): effekterna, dirigenten och stunderna
 * bestämmer fritt hur ljuset ser ut i 0..1 per kanal och lampa; den här filen gör det rätt på JUST DEN lampan. Allt som är lampfysik
 * finns BARA här och i lampans kalibrering (cfg.fixtures[i].cal: on/onR..onW = tändpunkt, full, gamma = kurva, top = tak):
 * kurvan (gamma), taket, tändpunkt/dödzon, minsta tända nivå (keepLit), ljusmatchning mellan kulörer (sameLight) och
 * översättningen andel ljus <-> nivå (lampLevel, lampFadeK). En ny lampa = ny kalibrering, ingen annan kod.
 *
 * Här bor också vilken kanal som är färg, dimmer eller specialroll (strobe/hazer/uv/blinder/laser/co2) och rökmaskinens skydd.
 */

import type { EngineConfig, FixtureConfig } from "../config.js";
import { fixtureRoles } from "../config.js";
import { doubleFields } from "../doubleFields.js";
import type { DmxLjus } from "../effects.js";
import type { DmxInfo } from "./input.js";
import type { OutputBlock } from "./motor.js";
import { nollstallDrift, RokMaskin, type FogStatus } from "./rokmaskin.js";
import { testa } from "./testlagen.js";

/** Specialsignaler som inte är färg: rök, UV, blinder osv. Motorn sätter dem,
 *  output-tjänsten placerar dem på rätt kanal. */
export interface SpecialtyValues {
  hazer: number; uv: number; blinder: number; strobe: number; laser: number; co2: number;
}

/** Standardkurva och standardtak för en lampa utan cal.gamma/cal.top. Effektens 0..1 -> DMX som v^GAMMA (1,6, ladan 10-09);
 *  taket MAP_TOP = 95 % - bara en FULL drop öppnar de sista 5 %. */
const GAMMA = 1.6;
const MAP_TOP = 0.95;
/** MINSTA PÅ-TID (lampfysik, EN plats - DUBBLA KÄLLOR 6, 11-09; värdena orörda, DMX-md5-identiskt): tre hålltider mot diodflimmer.
 *  De är olika för att de håller olika saker - en gemensam tid ändrar ljuset:
 *   MIN_ON_MS 150: lampans nivå hålls innan uttoningen börjar (kedjan/heartbeat.ts, ägaren 10-10) - korta blixtar blir en puls;
 *   CH_MIN_ON_MS 100: en tänd färgkanal hålls med sin senaste andel av lampans ljus (kedjan/heartbeat.ts, ägaren 10-10);
 *   HOLD_MS 120: monokrom dimmer - sista värdet hålls över enstaka nollor (calibrate nedan).
 *  fastLight-effekter hoppar över de två första (effects/types.ts fastLight). */
// FADE_MIN_S = outputs golv mot strobe (LampGuard nedan) och effekternas snabbaste uttoning; de två hålltiderna är standardvärden för
// heartbeat (kedjan/heartbeat.ts)
export const FADE_MIN_S = 0.25, MIN_ON_MS = 150, CH_MIN_ON_MS = 100;
const HOLD_MS = 120;

/** Kalibrering per lampa: cal.gamma (1..3) och cal.top (0,5..1); saknas/utanför = standard. */
const lampGamma = (fx: FixtureConfig | undefined): number => {
  const g = fx?.cal?.gamma;
  return g !== undefined && g >= 1 && g <= 3 ? g : GAMMA;
};
const lampTopOf = (fx: FixtureConfig | undefined): number => {
  const t = fx?.cal?.top;
  return t !== undefined && t >= 0.5 && t <= 1 ? t : MAP_TOP;
};
const invOf = (fx: FixtureConfig | undefined): number => 1 / lampGamma(fx);
/** Gamma-tabell per kurva (1024 steg), byggs en gång per gamma. */
const LUTS = new Map<number, Uint8Array>();
function lutFor(g: number): Uint8Array {
  let l = LUTS.get(g);
  if (!l) {
    l = new Uint8Array(1024);
    for (let i = 0; i < 1024; i++) l[i] = Math.round(Math.pow(i / 1023, g) * 255);
    LUTS.set(g, l);
  }
  return l;
}

/* LAMPANS SPRÅK FÖR MOTORN OCH STUNDERNA: ljus uttrycks som ANDEL av lampans ljus (0..1) eller som en tidskonstant i ljus; funktionerna
 * nedan översätter till effektens 0..1-skala för JUST DEN lampan (cal.gamma). Ingen annan fil räknar med gamman. fx saknas = GAMMA. */

/** Nivån (effektens 0..1, före lampans kurva) som ger andelen `share` av lampans ljus. */
export function lampLevel(fx: FixtureConfig | undefined, share: number): number {
  return Math.pow(share, invOf(fx));
}
/** Uttoningens faktor för en ruta på dtSec: lampans LJUS faller med tidskonstanten tauS (i nivå blir tidskonstanten tauS x gamma). */
export function lampFadeK(fx: FixtureConfig | undefined, dtSec: number, tauS: number): number {
  return Math.exp(-dtSec / (tauS / invOf(fx)));
}
/** LAMPANS TAK OCH TÄNDPUNKT I DMX-STEG (ritningen steg 10, 2026-12-01): det calibrate mappar mot, så att effekten kan lägga sin
 *  ljusform (sektionens tak, rampen ovanför släckgränsen) i lampans DMX-steg (effects.ts LJUSFORMEN). Bara kalibreringen.
 *  lampTakDmx: lampans tak (cal.top x master; en full drop öppnar resten upp till 100 %), oavrundat, för andelen tak av lampans topp
 *  (1 = lampans eget tak, det calibrate använder). lampOnDmx: färgkanalens tändpunkt (k 0..2 = r/g/b), -1 = okalibrerad lampa. */
export function lampTakDmx(fx: FixtureConfig | undefined, master: number, drop: number, tak: number): number {
  const top = (255 * master + 0.5) | 0, tc = top * tak, m = lampTopOf(fx), d = Math.max(0, Math.min(1, drop));
  return tc * m + (tc - tc * m) * d;
}
export function lampOnDmx(fx: FixtureConfig | undefined, k: number): number {
  const c = fx?.cal;
  return c ? onOf(c, K_R + k, c.on || 0) : -1;
}
/** Lampans andel ljus för effektens nivå (lampLevel omvänd). */
export function lampShare(fx: FixtureConfig | undefined, level: number): number {
  return Math.pow(level, lampGamma(fx));
}
/** Håll en tänd lampa synlig: under lampans minsta tända nivå (första DMX-steget -> tändpunkt+1, ägarens 1 %) lyfts alla kanaler
 *  med samma faktor (kulören bevaras). */
export function keepLit(fx: FixtureConfig | undefined, rgb: [number, number, number]): void {
  // samma max; läsningarna först (steg 7b: annars deopt när heartbeat optimeras)
  const r = rgb[0], g = rgb[1], b = rgb[2], m = r > g ? (r > b ? r : b) : (g > b ? g : b);
  const mL = Math.pow(1 / 255, invOf(fx)) * 1.02;
  if (m < mL) {
    const g = mL / Math.max(1e-9, m);
    rgb[0] *= g;
    rgb[1] *= g;
    rgb[2] *= g;
  }
}
/** Kulörtoningen: skriv glidkulören o i rgb med SAMMA LJUS på lampan som rgb (kanalsumman efter lampans kurva). false = går inte
 *  (o skulle behöva höjas: den ger mindre ljus än rgb, eller är svart) - rgb orörd, motorn byter skarpt. o skalas alltså bara ner. */
export function sameLight(fx: FixtureConfig | undefined, rgb: [number, number, number], o: [number, number, number]): boolean {
  const r = rgb[0], g = rgb[1], b = rgb[2];
  const G = lampGamma(fx), so = o[0] ** G + o[1] ** G + o[2] ** G;
  const k = so > 0 ? ((r ** G + g ** G + b ** G) / so) ** (1 / G) : 0;
  if (k > 1.0001 || k <= 0) return false;
  rgb[0] = o[0] * k;
  rgb[1] = o[1] * k;
  rgb[2] = o[2] * k;
  return true;
}

/** Kanalens roll i calibrate (bestäms i build). */
const K_DIM = 1;                                   // dimmer på en färglampa: konstant (fullpunkten) - ljuset bärs av färgen
const K_R = 2, K_G = 3, K_B = 4, K_W = 5;          // färg
const K_MONO = 6;                                  // dimmer på en lampa utan färg: mappas som färgen

interface Lamp {
  base: number;
  roles: string[];
  hasColor: boolean;
  hasDim: boolean;
  hasW: boolean;
  lut: Uint8Array;   // lampans gamma (cal.gamma)
  chs: number[];     // kanaler calibrate rör, med roll i kinds
  kinds: number[];
}

/** OUTPUTS GOLV MOT STROBE (ägaren 11-12: 'på lotus la vi bara in ett golv för toning som gör att det inte skall bli strobe. jag
 *  tänker samma i dmx output. Sen skall det ju ligga i effekterna'): lampan får inte slockna snabbare än FADE_MIN_S (ägaren 09-29:
 *  snabbare är förbjudet), vad effekten än gör. Ett rent golv, ingen toning. Golvet är brutet först när BÅDE lampans nivå (starkaste
 *  kanalen) OCH lampans ljus (kanalsumman efter lampans kurva) fallit snabbare än tidskonstanten: uttoningen
 *  (heartbeat, kedjan/heartbeat.ts) håller alltid minst ett av dem (nivån vid skarpt kulörbyte, ljuset vid kulörtoning), så golvet griper bara in
 *  om en effekt bryter kontraktet. Då lyfts rutans kulör till golvets nivå (svart ruta: förra rutans kulör). */
export class LampGuard {
  // rutans längd (s): 0,5 = flyttal från start
  private lvl = new Float32Array(64);
  private light = new Float32Array(64);
  private prev = new Float32Array(192);
  private dt = 0.5;
  /** Rutans längd, en gång per ruta (inte per lampa i step: ett flyttal som argument blir en låda på heapen). */
  tune(dtSec: number): void { this.dt = dtSec; }
  /** BLACKOUT/TESTLÄGE: alla lampor börjar om från noll, annars tänds nivån från före blackouten när den släpps. */
  nollstall(): void {
    this.lvl.fill(0);
    this.light.fill(0);
    this.prev.fill(0);
  }
  /** UTTRYCKLIGT SVART (effects.ts, ägaren 11-13 'svart är avstängd'): lampan släcks nu, golvet börjar om från noll. */
  cut(i: number): void {
    const o = i * 3;
    this.lvl[i] = 0;
    this.light[i] = 0;
    this.prev[o] = 0;
    this.prev[o + 1] = 0;
    this.prev[o + 2] = 0;
  }
  step(i: number, fx: FixtureConfig | undefined, rgb: [number, number, number]): void {
    const dtSec = this.dt;
    const G = lampGamma(fx), o = i * 3, l = this.lvl[i];
    let mT = rgb[0] > rgb[1] ? (rgb[0] > rgb[2] ? rgb[0] : rgb[2]) : (rgb[1] > rgb[2] ? rgb[1] : rgb[2]),
      L = rgb[0] ** G + rgb[1] ** G + rgb[2] ** G;
    const fl = l * lampFadeK(fx, dtSec, FADE_MIN_S);
    if (l > 0 && mT < fl * 0.999 && L < this.light[i] * Math.exp(-dtSec / FADE_MIN_S) * 0.999) {
      if (mT > 0) {
        const k = fl / mT;
        rgb[0] *= k;
        rgb[1] *= k;
        rgb[2] *= k;
      } else {
        const k = fl / l;
        rgb[0] = this.prev[o] * k;
        rgb[1] = this.prev[o + 1] * k;
        rgb[2] = this.prev[o + 2] * k;
      }
      mT = fl;
      L = rgb[0] ** G + rgb[1] ** G + rgb[2] ** G;
    }
    this.lvl[i] = mT;
    this.light[i] = L;
    this.prev[o] = rgb[0];
    this.prev[o + 1] = rgb[1];
    this.prev[o + 2] = rgb[2];
  }
}

export class FixtureOutput {
  /** 1 = effekten BEGÄR färgkanalen den här rutan (före kalibreringen) - mätvärde för tools/dynBench (ofrivillig blink). */
  intent = new Uint8Array(512);
  private holdVal = new Float32Array(512);
  private holdUntil = new Float64Array(512);   // Float64: performance.now() förlorar sina ms i Float32 efter några timmar
  private builtFor: unknown = null;
  private lamps: Lamp[] = [];
  private byBase = new Map<number, Lamp>();

  /** Förbered lamporna när fixture-listan byts (referensjämförelse → gratis per ruta). */
  build(fixtures: FixtureConfig[]): void {
    if (this.builtFor === fixtures) return;
    this.builtFor = fixtures;
    this.lamps = [];
    this.byBase.clear();
    // Kanalmaskerna gäller hela universet (överlappande lampor delar kanal).
    const cal = new Uint8Array(512), dimCal = new Uint8Array(512);
    const rolesOf = fixtures.map((fx) => fixtureRoles(fx));
    for (let f = 0; f < fixtures.length; f++) {
      const roles = rolesOf[f], hasColor = roles.some(isColor);
      for (let r = 0; r < roles.length; r++) {
        const ch = fixtures[f].address - 1 + r;
        if (ch < 0 || ch >= 512) continue;   // hög adress får aldrig skriva utanför universet
        if (isColor(roles[r]) || (roles[r] === "dim" && !hasColor)) cal[ch] = 1;
        else if (roles[r] === "dim") dimCal[ch] = 1;
      }
    }
    for (let f = 0; f < fixtures.length; f++) {
      const fx = fixtures[f], roles = rolesOf[f], base = fx.address - 1, chs: number[] = [], kinds: number[] = [];
      for (let r = 0; r < roles.length; r++) {
        const ch = base + r, ro = roles[r];
        if (ch < 0 || ch >= 512) continue;
        const kind = dimCal[ch] ? K_DIM : !cal[ch] ? 0 : ro === "r" ? K_R : ro === "g" ? K_G : ro === "b" ? K_B : ro === "w" ? K_W : K_MONO;
        if (kind) { chs.push(ch); kinds.push(kind); }
      }
      const lamp: Lamp = { base, roles, hasColor: roles.some(isColor), hasDim: roles.includes("dim"), hasW: roles.includes("w"), lut: lutFor(lampGamma(fx)), chs, kinds };
      this.lamps.push(lamp);
      if (!this.byBase.has(base)) this.byBase.set(base, lamp);
    }
  }

  /** Kalibreringens tal via fält, inte argument (10-18: decimaltal som argument packades in varje ruta). Sätts av motorn direkt före
   *  anropet; startvärdena är decimaltal så fälten har decimalform från början. */
  calMaster = 0.5;
  calNow = 0.5;
  calDrop = 0.5;
  calGolv = 0.5;
  calTak = 0.5;

  /** SISTA STEGET FÖRE UTGÅNG - EN mappning per kanal: 0 = släckt, 1..255 -> kanalens tändpunkt+1 .. lampans tak
   *  (cal.top x master, lampTakDmx; en full drop calDrop öppnar resten upp till 100 %). VARJE färgkanal mappas för sig
   *  (ägaren 11-07: 'varför inte köra varje kanal lika strikt R/G/B?') så ingen bikanal hamnar i diodens dödzon. Dimmern på en
   *  färglampa står konstant på fullpunkten (cal.full x master). Sektionens tak och rampen ovanför släckgränsen är effektens (ritningen
   *  steg 10, effects.ts LJUSFORMEN): ägaren 11-30 "I output skall ju lampornas kalibrering ligga (bara mappning mot vad lamporna klarar)". */
  calibrate(universe: Uint8Array, fixtures: FixtureConfig[]): void {
    const master = this.calMaster, nowMs = this.calNow, drop = this.calDrop;
    const top = (255 * master + 0.5) | 0;
    // GOLV OCH TAK (ägarens rattar): andelar av lampans kalibrerade område. 0 och 1 = hela området.
    let g = this.calGolv, t = this.calTak;
    if (!(g > 0)) g = 0; else if (g > 1) g = 1;
    if (!(t < 1)) t = 1; else if (t < g) t = g;
    for (let f = 0; f < fixtures.length; f++) {
      const fx = fixtures[f], c = fx.cal, L = this.lamps[f], chs = L.chs, kinds = L.kinds;
      const on = c ? (c.on || 0) : 0;
      const lampTop = Math.round(lampTakDmx(fx, master, drop, 1));
      const dimTop = c && c.full && c.full < 255 ? Math.round(c.full * master) : top;
      for (let k = 0; k < chs.length; k++) {
        const ch = chs[k], kind = kinds[k], raw = universe[ch];
        if (kind === K_DIM) { universe[ch] = dimTop; continue; }
        if (kind === K_MONO) {   // monokrom dimmer: samma mappning med lampans tändpunkt, sista värdet hålls HOLD_MS över enstaka nollor
          let out: number;
          if (raw > 0) {
            const sp = lampTop - on - 1, lo = on + 1 + Math.round(g * sp), hi = on + 1 + Math.round(t * sp);
            out = Math.min(lampTop, lo + Math.round((hi - lo) * (raw - 1) / 254));
            this.holdVal[ch] = out;
            this.holdUntil[ch] = nowMs + HOLD_MS;
          } else out = nowMs < this.holdUntil[ch] ? this.holdVal[ch] : 0;
          universe[ch] = out;
          continue;
        }
        if (raw === 0) continue;   // färg: noll är noll, ingen hållning
        let v: number;
        if (c) {
          const onC = onOf(c, kind, on),
            sp = lampTop - onC - 1,
            lo = onC + 1 + Math.round(g * sp),
            hi = onC + 1 + Math.round(t * sp);
          v = Math.round(lo + (hi - lo) * (raw - 1) / 254);
        }
        // okalibrerad lampa: ingen tändpunkt
        else {
          const lo = 1 + Math.round(g * 254), hi = 1 + Math.round(t * 254);
          v = Math.round(lo + (hi - lo) * (raw - 1) / 254);
        }
        universe[ch] = v > lampTop ? lampTop : v;
      }
    }
  }

  /** Rökkanalen (beslutet bor i rok.ts, maskinens gränser i rokmaskin.ts). */
  writeFog(u: Uint8Array, address: number, level: number): void {
    const ch = address - 1;
    if (ch >= 0 && ch < 512) u[ch] = Math.max(0, Math.min(255, (level + 0.5) | 0));
  }

  /**
   * SKRIV EN FIXTUR: abstrakt färg [r,g,b] 0..1 + specialsignaler → dess kanaler, genom lampans gammakurva.
   * RGBW: vitt = min(r,g,b) så färgkanalerna behåller sin mättnad. Dimmern på en färglampa skrivs här men calibrate sätter den
   * till fullpunkten (testlägena kör utan calibrate).
   */
  writeFixture(
    u: Uint8Array,
    fx: FixtureConfig,
    rgb: [number, number, number],
    master: number,
    strobeVal = 0,
    specialty?: SpecialtyValues,
  ): void {
    const L = this.byBase.get(fx.address - 1);
    if (!L) return;

    const base = L.base;
    const m = clamp01(master);
    const r = rgb[0], g = rgb[1], b = rgb[2];
    const w = Math.min(r, g, b);
    const dim = Math.max(r, g, b);
    const colorScale = L.hasDim ? 1 : m;
    const lut = L.lut;

    for (let i = 0; i < L.roles.length; i++) {
      const ch = base + i;
      if (ch < 0 || ch >= 512) continue;

      switch (L.roles[i]) {
        case "r": {
          const x = clamp01((r - (L.hasW ? w : 0)) * colorScale);
          u[ch] = lut[(x * 1023) | 0];
          this.intent[ch] = x > 0 ? 1 : 0;
          break;
        }
        case "g": {
          const x = clamp01((g - (L.hasW ? w : 0)) * colorScale);
          u[ch] = lut[(x * 1023) | 0];
          this.intent[ch] = x > 0 ? 1 : 0;
          break;
        }
        case "b": {
          const x = clamp01((b - (L.hasW ? w : 0)) * colorScale);
          u[ch] = lut[(x * 1023) | 0];
          this.intent[ch] = x > 0 ? 1 : 0;
          break;
        }
        case "w":       u[ch] = lut[(clamp01(w * colorScale) * 1023) | 0]; break;
        case "dim":     u[ch] = lut[(clamp01(L.hasColor ? m : dim * m) * 1023) | 0]; break;
        case "strobe":  u[ch] = Math.max(0, Math.min(255, Math.max(strobeVal, specialty?.strobe ?? 0))); break;
        case "hazer":   u[ch] = specialty?.hazer   ?? 0; break;
        case "uv":      u[ch] = specialty?.uv      ?? 0; break;
        case "blinder": u[ch] = specialty?.blinder ?? 0; break;
        case "laser":   u[ch] = specialty?.laser   ?? 0; break;
        case "co2":     u[ch] = specialty?.co2     ?? 0; break;
      }
    }
  }
}

const isColor = (ro: string): boolean => ro === "r" || ro === "g" || ro === "b" || ro === "w";
/** Färgkanalens tändpunkt: egen (onR..onW) om satt, annars lampans `on`. */
const onOf = (c: NonNullable<FixtureConfig["cal"]>, kind: number, on: number): number =>
  (kind === K_R ? c.onR : kind === K_G ? c.onG : kind === K_B ? c.onB : c.onW) ?? on;
const clamp01 = (x: number) => x < 0 ? 0 : x > 1 ? 1 : x;

/** Sändaren: DmxSender i index.ts (send(universum, antal kanaler)), i bänken en som tar emot universumet. */
export interface DmxSandare { send(universe: Uint8Array, slots: number): void }

/* ─────────────────────────────── OUTPUT-BLOCKET (ritningen steg 6) ─────────────────────────────── */

const MORK: [number, number, number] = [0, 0, 0];

export class DmxOutput implements OutputBlock<DmxInfo, DmxLjus> {
  /** Universumet som skickas (samma array varje tick). */
  readonly universe = new Uint8Array(512);
  /** Lampornas kalibrering och kanaler (intent: mätvärde för tools/dynBench). */
  readonly fix = new FixtureOutput();
  /** Golvet mot strobe per lampa. */
  private readonly guard = new LampGuard();
  /** Rökmaskinens gränser. */
  readonly rok = new RokMaskin();
  /** Golvet och taket som gäller nu (glider mot cfg.utGolv/utTak, -1 = första rutan). */
  private golvNu = -1;
  private takNu = -1;
  /** cfg = systemets inställningar (samma objekt som effektmotorns); sandare + slots = sändningen; efter = ramens bokföring efter
   *  sändningen (index.ts: sonden, perf, gc, reservvägens kopia). */
  constructor(private readonly cfg: EngineConfig, private readonly sandare: DmxSandare, private readonly slots: () => number,
    private readonly efter: (universe: Uint8Array) => void) { doubleFields(this.rok); }

  steg(ljus: DmxLjus, info: DmxInfo): void {
    const u = this.universe, cfg = this.cfg, fix = this.fix;
    u.fill(0);
    if (ljus.lage !== 0) {   // blackout/testläge: inget från före får komma tillbaka när läget släpps
      this.guard.nollstall();
      this.rok.avbryt(info.dt * 1000);
      if (cfg.fogTrigger) cfg.fogTrigger = false;   // "Rök nu" gäller nu, inte när läget släpps
    }
    if (ljus.lage === 2) testa(u, cfg, fix);         // testläge: rå DMX förbi showen
    else if (ljus.lage === 0) {                   // lamporna (lage 1 = blackout: mörkt)
      const guard = this.guard, rgb = ljus.rgb, svart = ljus.svart, specialty = ljus.specialty;
      guard.tune(ljus.dt);
      // LAMPKARTAN (12-19): effektens lampa i hamnar på lampan som står på plats i i riggen (vänster till höger):
      // info.ord, räknad i input.ts (samma karta som effekten och heartbeat tar lampans kalibrering ur).
      const ord = info.ord;
      for (let i = 0; i < ljus.n; i++) {
        const f = ord[i], fx = cfg.fixtures[f], c = rgb[i];
        // GOLV MOT STROBE (LampGuard, per fysisk lampa); uttryckligt svart: golvet börjar om från noll
        if (svart[i] === 1) guard.cut(f); else guard.step(f, fx, c);
        fix.writeFixture(u, fx, c, 1, 0, specialty);
      }
      // SPECIALENHETERNA (sist i listan, config.ts lamporForst): inget lampljus, bara specialvärdena.
      for (let f = ljus.n; f < cfg.fixtures.length; f++) fix.writeFixture(u, cfg.fixtures[f], MORK, 1, 0, specialty);
      // Bygg strobe-masken bara när fixtures ändras (inte varje frame). Efter lamporna, som förr (första rutan skriver inga lampor).
      fix.build(cfg.fixtures);
      // KALIBRERINGEN sist (talen via fält). Sektionens tak och rampen lade effekten på (ritningen steg 10).
      fix.calMaster = cfg.master ?? 1;
      fix.calNow = ljus.nu;
      fix.calDrop = ljus.drop;
      this.glidGolvTak(ljus.dt);
      fix.calibrate(u, cfg.fixtures);
      // RÖKEN: beslutet kom i ljuset (rok.ts), maskinens gränser här, sist i universumet (vinner över en lampa på samma adress).
      const fog = cfg.fog;
      if (fog) {
        const r = this.rok;
        r.now = ljus.nu;
        r.vagg = ljus.vagg;
        r.dt = ljus.dtT * 1000;
        const spraying = r.step(fog, ljus.rokVill, ljus.rokNara);
        if (fog.enabled) fix.writeFog(u, fog.address, spraying ? fog.level : 0);
      }
    }
    // SÄNDNINGEN
    this.sandare.send(u, this.slots());
    this.efter(u);
  }

  /** GOLV OCH TAK GLIDER (12-02): ett nytt värde (reglaget, eller en stund som sätter golvet och taket, moment.ts STUND_RATTAR) nås
   *  på högst 2,5 s, som stundernas övertoning - ljuset hoppar inte. Stilla värden = exakt cfg:s tal. */
  private glidGolvTak(dtSec: number): void {
    const g = this.cfg.utGolv ?? 0, t = this.cfg.utTak ?? 1, st = dtSec / 2.5;
    this.golvNu = this.golvNu < 0 || Math.abs(g - this.golvNu) <= st ? g : this.golvNu + (g > this.golvNu ? st : -st);
    this.takNu = this.takNu < 0 || Math.abs(t - this.takNu) <= st ? t : this.takNu + (t > this.takNu ? st : -st);
    this.fix.calGolv = this.golvNu;
    this.fix.calTak = this.takNu;
  }

  /** För sidan: rökmaskinens läge, och nollställda drifträknare efter underhåll. */
  getFogStatus(): FogStatus | null { return this.rok.status(this.cfg); }
  resetFogService(): void { nollstallDrift(this.cfg); }
}
