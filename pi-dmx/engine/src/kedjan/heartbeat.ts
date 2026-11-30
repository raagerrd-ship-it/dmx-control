/**
 * HEARTBEAT (ladan, ritningen steg 7, 2026-11-30): ligger EFTER effekten - ägaren: "Hjärtslaget ligger efter effekten, och effekten
 * får stänga av den". Ljuset får gå upp direkt men faller högst med en tidskonstant (fallets tid). Fallets tid är en INSTÄLLNING som
 * systemet ger (ladan: cfg.fadeMinS i /setup, aldrig under outputs golv FADE_MIN_S); koden här räknar bara.
 *
 * "Nej"-vägen: effektens heartbeat (motorns pa, och per lampa ljus.hb) 0 = uttryckligt svart: lampan släcks nu och heartbeat börjar
 * om från noll (följer ljuset, som lotus). Annars: upp direkt, ner med fallets tid.
 *
 * Koden är ordagrant uttoningen ur effects/toning.ts (EffectFade, 11-12; dessförinnan output.ts LampFade och effects.ts steg 2), nu
 * körd av motorn efter effekten i stället för inne i effektmotorns lamploop: DMX-md5-identiskt. Tillstånd per lampa (64 lampor).
 *
 * KVAR HÄR, INTE I OUTPUT (diod- och lampfysik, men inte bit-identiskt flyttbart): MINSTA PÅ-TID (cfg.minOnMs: en nivå hålls innan
 * fallet börjar), MINSTA PÅ-TID PER FÄRGKANAL (cfg.chMinOnMs) och UTTONINGEN STIGER ALDRIG I LJUS (sameLight vid kulörbyte under
 * fallet). Alla tre ändrar själva fallet (hållningen stoppar fallet, kanalhållningen ändrar kulörens andelar som fallet bär vidare,
 * sameLight väljer kulören fallet fortsätter med), så de kan inte läggas på efteråt i output utan att ljuset ändras.
 *
 * SKILLNADEN MOT LOTUS heartbeat.ts (samma fil i steg 14): lotus har ett tal (ljus.form), DMX en färg per lampa; lotus fallets tid
 * i ms direkt på nivån ur tempot x dirigentens vikt, DMX i sekunder i lampans LJUS (output.ts lampFadeK per lampas gamma); lotus pa
 * glider 0..1 och skalar tiden (0 = ljuset orört förbi), DMX pa x hb[i] är 0 eller 1 (0 = svart och nollställt); DMX har
 * hålltiderna och sameLight ovan (lotus har dem inte); tickens längd: lotus info.tickMs, DMX ljus.dt (effektmotorns ruta).
 */
import type { EngineConfig, FixtureConfig } from "../config.js";
import type { DmxLjus } from "../effects.js";
import type { DmxInfo } from "./input.js";
import type { HeartbeatBlock } from "./motor.js";
import type { DmxVal } from "./skal.js";
import { lampFadeK, sameLight, FADE_MIN_S, MIN_ON_MS, CH_MIN_ON_MS } from "./output.js";

const tal = (v: unknown, d: number, lo: number, hi: number): number => (typeof v === 'number' && v === v ? Math.max(lo, Math.min(hi, v)) : d);

export class DmxHeartbeat implements HeartbeatBlock<DmxInfo, DmxVal, DmxLjus> {
  /** Fallets tidskonstant denna tick (s, i lampans ljus): cfg.fadeMinS, aldrig under FADE_MIN_S. */
  fallS = FADE_MIN_S;
  private lvl = new Float32Array(64); private peakAt = new Float64Array(64); private chOnAt = new Float64Array(192); private ratio = new Float32Array(192);   // ljusstyrka + senaste kulör
  private prev = new Float32Array(192); private fo: [number, number, number] = [0, 0, 0]; private fn: [number, number, number] = [0, 0, 0];   // förra rutans färg per lampa
  private minOn = MIN_ON_MS; private chMinOn = CH_MIN_ON_MS; private now = 0.5; private dt = 0.5;   // rutans klocka (ms) och längd (s): 0,5 = flyttal från start
  constructor(private readonly cfg: EngineConfig) {}

  steg(ljus: DmxLjus, pa: number, _info: DmxInfo, _val: DmxVal): DmxLjus {
    if (ljus.lage !== 0) return ljus;   // blackout/testläge: inga lampor (som förr: render gick ut före lamporna)
    const cfg = this.cfg, fxs = cfg.fixtures, rgb = ljus.rgb, hb = ljus.hb, fast = ljus.snabb;
    this.tune(cfg, ljus.nu, ljus.dt);
    for (let i = 0; i < ljus.n; i++) {
      if (pa * hb[i] === 0) this.cut(i);   // Nej-vägen: uttryckligt svart
      else this.step(i, fxs[i], rgb[i], fast);
    }
    return ljus;
  }

  /** Läs inställningarna och rutans klocka (en gång per ruta). Klockan står här och inte i step: ett flyttal som argument per lampa blir en låda på heapen. */
  private tune(cfg: { fadeMinS?: number; minOnMs?: number; chMinOnMs?: number }, now: number, dtSec: number): void {
    this.now = now; this.dt = dtSec;
    this.fallS = tal(cfg.fadeMinS, FADE_MIN_S, FADE_MIN_S, 2); this.minOn = tal(cfg.minOnMs, MIN_ON_MS, 0, 500); this.chMinOn = tal(cfg.chMinOnMs, CH_MIN_ON_MS, 0, 500);
  }
  /** UTTRYCKLIGT SVART (effects.ts, ägaren 11-13 'svart är avstängd'): lampan släcks nu - ingen uttoning, inga hålltider kvar. */
  private cut(i: number): void { const o = i * 3; this.lvl[i] = 0; this.peakAt[i] = 0; for (let c = 0; c < 3; c++) { this.chOnAt[o + c] = 0; this.ratio[o + c] = 0; this.prev[o + c] = 0; } }
  /** En lampa, en ruta: rgb (effektens färg x energin, 0..1) skrivs om på plats. Rutans klocka och längd kommer från tune. */
  private step(i: number, fx: FixtureConfig | undefined, rgb: [number, number, number], fast: boolean): void {
    const now = this.now, dtSec = this.dt;
    const mT = rgb[0] > rgb[1] ? (rgb[0] > rgb[2] ? rgb[0] : rgb[2]) : (rgb[1] > rgb[2] ? rgb[1] : rgb[2]);
    // MINSTA PA-TID (output.ts MIN_ON_MS, agaren i ladan 10-10: "kan man ge effekterna en minsta tankt 'pa' tid? nu blev det lite
    // flimrande igen"): en nivå lampan nått hålls minst MIN_ON_MS innan uttoningen börjar - korta blixtar blir en puls. Upp direkt.
    const holding = !fast && now - this.peakAt[i] < this.minOn;
    const fall = holding ? this.lvl[i] : this.lvl[i] * lampFadeK(fx, dtSec, this.fallS), o = i * 3;   // tidskonstanten i lampans ljus (output.ts översätter)
    if (mT > 0) {
      // MINSTA PA-TID PER FARGKANAL (agaren 10-10: "lyser R sa far inte B bara komma igang under 100 ms"): en kanal som tands
      // halls tand minst CH_MIN_ON_MS (output.ts) med sin senaste andel av lampans ljus, aven om effekten slacker den direkt.
      for (let c = 0; c < 3; c++) {
        const q = o + c, r = rgb[c] / mT;
        if (r > 0) { if (this.chOnAt[q] === 0) this.chOnAt[q] = now; this.ratio[q] = r; }
        else if (!fast && this.chOnAt[q] !== 0 && now - this.chOnAt[q] < this.chMinOn) rgb[c] = this.ratio[q] * mT;   // hall kvar
        else { this.chOnAt[q] = 0; this.ratio[q] = 0; }
      }
    }
    if (mT >= fall) { if (mT > this.lvl[i] + 0.005 || !holding) this.peakAt[i] = now; this.lvl[i] = mT; }
    else {
      // UTTONINGEN STIGER ALDRIG I LJUS (ägaren i ladan 11-07: 'när en effekt fadar en färg så kan den hacka i slutet av fade, snabbt
      // öka ljusstyrka'; spårat 11-08: byter effekten kulör på en lampa som tonar ut fick den NYA kulören den hållna nivån per kanal -
      // röd 40 -> magenta 40+40 = dubbla ljuset). Den nya kulören får högst den gamla kulörens ljus på den här nivån (output.ts sameLight).
      const prevL = this.lvl[i], fo = this.fo, fn = this.fn, sc = prevL > 0 ? fall / prevL : 0;
      fn[0] = this.ratio[o] * fall; fn[1] = this.ratio[o + 1] * fall; fn[2] = this.ratio[o + 2] * fall;
      fo[0] = this.prev[o] * sc; fo[1] = this.prev[o + 1] * sc; fo[2] = this.prev[o + 2] * sc;
      this.lvl[i] = fall;
      if (sc > 0 && sameLight(fx, fo, fn)) { rgb[0] = fo[0]; rgb[1] = fo[1]; rgb[2] = fo[2]; }   // samma ljus som den gamla kulören
      else { rgb[0] = fn[0]; rgb[1] = fn[1]; rgb[2] = fn[2]; }                              // den nya har mindre ljus: som förr
    }
    this.prev[o] = rgb[0]; this.prev[o + 1] = rgb[1]; this.prev[o + 2] = rgb[2];
  }
}
