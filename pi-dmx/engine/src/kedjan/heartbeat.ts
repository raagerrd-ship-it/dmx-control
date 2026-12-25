/**
 * HEARTBEAT (ladan, ritningen steg 7 och 7b, 2026-11-30): ligger EFTER effekten - ägaren: "Hjärtslaget ligger efter effekten, och
 * effekten får stänga av den", och 11-30: "effekten skall köra fullt, sen heartbeat på output, så vi får med när låten går upp och ner
 * i energi". Heartbeat är alltså ENERGILAGRET: effekten lämnar sitt fulla ljus, och här läggs låtens energi på, per lampa.
 *
 * Ordningen per lampa (ordagrant den som låg i effects.ts renderLamps och effects/toning.ts: DMX-md5-identiskt):
 *   ENERGIN      k = ingången x (energin på: md som lampans nivå | effekten äger ljuset: m0 som nivå | annars: släckgränsen)
 *   BASPRIDNING  lamporna som inte är basnotens ledare dämpas: k *= 1 - SPREAD_D x (1 - basens kropp^2)
 *   STUNDEN      bröllopsläget blandas in efter energin med vikten mw (stunden följer inte energin eller släckgränsen)
 *   KEEPLIT      en tänd lampa hålls på lampans lägsta tända nivå (output.ts keepLit: lampans kalibrering)
 *   UTTONINGEN   upp direkt, ner med fallets tid (cfg.fadeMinS) + minsta på-tid och "stiger aldrig i ljus" (se nedan)
 * "Nej"-vägen: effektens energi per lampa (ljus.e = modulate.energy / want.energy) 0 = ingen energi (bara släckgränsen och
 * ingången). Uttryckligt svart (ljus.svart) = lampan släcks nu och uttoningen börjar om från noll.
 *
 * ENERGIN RÄKNAS INTE HÄR ÄN: md och basens kropp (B_LO_S, E_TOP, E_RELEASE_MS, kurva, golv, lyft) räknas i effects.ts stepEnergy,
 * före effekterna, för tio effekter och stunderna läser basens kropp (c.bassBody) och uv-kanalen md i samma ruta. Räknat här (efter
 * effekten) skulle de få förra rutans värde och ljuset ändras. Här läggs energin PÅ.
 *
 * KVAR I UTTONINGEN, INTE I OUTPUT (diod- och lampfysik, men inte bit-identiskt flyttbart ur uttoningen): MINSTA PÅ-TID (cfg.minOnMs),
 * MINSTA PÅ-TID PER FÄRGKANAL (cfg.chMinOnMs) och UTTONINGEN STIGER ALDRIG I LJUS (sameLight). Alla tre ändrar själva fallet. Hela
 * uttoningen är sista steget här och kan flyttas som en helhet först i output (bit-identiskt) om ägaren vill det.
 *
 * DMX:S EGET BLOCK (ägaren 11-30: "jag tror heartbeat bäst hör hemma i DMX"): inte delad med lotus (motor.ts behåller platsen; lotus
 * effekter tar alltid Nej-vägen). SKILLNADEN MOT LOTUS heartbeat.ts: lotus har ett tal (ljus.form), DMX en färg per lampa; lotus heartbeat är bara
 * fallet (tid i ms ur tempot x dirigentens vikt, direkt på nivån), DMX lägger dessutom på energin, stunden och keepLit och har fallet i
 * sekunder i lampans LJUS (output.ts lampFadeK per lampas gamma); lotus pa glider 0..1 och skalar fallets tid (0 = orört förbi), DMX
 * pa x e[i] är 0 eller 1 och slår av energin (fallet går ändå); DMX har hålltiderna och sameLight (lotus inte); tickens längd: lotus
 * info.tickMs, DMX ljus.dt (effektmotorns ruta).
 */
import type { EngineConfig, FixtureConfig } from "../config.js";
import type { DmxLjus } from "../effects.js";
import type { DmxInfo } from "./input.js";
import type { HeartbeatBlock } from "./motor.js";
import type { DmxVal } from "./skal.js";
import { keepLit, lampLevel, lampFadeK, sameLight, FADE_MIN_S, MIN_ON_MS, CH_MIN_ON_MS } from "./output.js";

/** BASEN SPRIDS (BASGANG, flyttad ur effects.ts): lamporna som inte är basnotens ledare faller tillbaka mellan basslagen. */
const SPREAD_D = 0.7;

const tal = (v: unknown, d: number, lo: number, hi: number): number => (typeof v === 'number' && v === v ? Math.max(lo, Math.min(hi, v)) : d);

export class DmxHeartbeat implements HeartbeatBlock<DmxInfo, DmxVal, DmxLjus> {
  /** Fallets tidskonstant denna tick (s, i lampans ljus): cfg.fadeMinS, aldrig under FADE_MIN_S. */
  fallS = FADE_MIN_S;
  private lvl = new Float32Array(64); private peakAt = new Float64Array(64); private chOnAt = new Float64Array(192); private ratio = new Float32Array(192);   // ljusstyrka + senaste kulör
  private prev = new Float32Array(192); private fo: [number, number, number] = [0, 0, 0]; private fn: [number, number, number] = [0, 0, 0];   // förra rutans färg per lampa
  private minOn = MIN_ON_MS; private chMinOn = CH_MIN_ON_MS; private now = 0.5; private dt = 0.5;   // rutans klocka (ms) och längd (s): 0,5 = flyttal från start
  constructor(private readonly cfg: EngineConfig) {}

  steg(ljus: DmxLjus, pa: number, info: DmxInfo, _val: DmxVal): DmxLjus {
    // Blackout/testläge: inga lampor. Släck är släck: uttoningen börjar om från noll, så inget gammalt ljus kommer tillbaka när läget släpps.
    if (ljus.lage !== 0) { for (let i = 0; i < this.lvl.length; i++) this.cut(i); return ljus; }
    const cfg = this.cfg, fxs = info.lampor, rgb = ljus.rgb, svart = ljus.svart, fast = ljus.snabb, e = ljus.e, sprid = ljus.sprid, m0s = ljus.m0, st = ljus.stund;
    const own = ljus.own, md = ljus.md, bp = ljus.bp, grind = ljus.grind, drive = ljus.drive, mw = ljus.mw;
    this.tune(cfg, ljus.nu, ljus.dt);
    for (let i = 0; i < ljus.n; i++) {
      if (svart[i] === 1) { this.cut(i); continue; }   // uttryckligt svart: ljuset är redan 0, uttoningen börjar om
      const fx = fxs[i], c = rgb[i], m0 = m0s[i], useE = pa * e[i] !== 0;
      // ENERGIN (om effekten tillåter, Nej-vägen annars): andel ljus -> lampans nivå (output.ts lampLevel); ingångsgränsen gäller alltid.
      // EFFEKTEN ÄGER LJUSET (types.ts own): värdet är andel av lampans ljus -> lampans nivå, kulören bevarad; inget annat läggs på.
      let k = grind * (useE ? lampLevel(fx, md) : own ? (m0 > 0 ? lampLevel(fx, m0) / m0 : 0) : drive);
      if (sprid[i] === 1) k *= 1 - SPREAD_D * (1 - bp);   // BASEN SPRIDS (se BASGANG i effects.ts)
      c[0] *= k; c[1] *= k; c[2] *= k;
      // STUNDEN (bröllopsläget, moment.ts): festens ljus efter energin * (1 - w) + stundens ljus * w - stunden följer inte släckgränsen/ingången.
      if (mw > 0) { const o = i * 3, w = mw, u = 1 - w; c[0] = c[0] * u + st[o] * w; c[1] = c[1] * u + st[o + 1] * w; c[2] = c[2] * u + st[o + 2] * w; }
      // ENERGIN SLÄCKER ALDRIG (ägaren 2026-10-10: "energi skall aldrig slacka om effekten vill ha pa en lampa"): vill effekten ha lampan
      // tänd (m0 > 0) och ingången är på (k > 0) hålls den på lampans lägsta tända nivå (output.ts keepLit). Inte när en stund äger ljuset helt.
      if (m0 > 0 && k > 0 && mw < 0.999 && !own) keepLit(fx, c);
      this.step(i, fx, c, fast);   // UTTONINGEN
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
      if (sc > 0 && sameLight(fx, fo, fn)) {   // fo = den nya kulören med den gamla kulörens ljus
        // Snabbt upp: ber effekten om mer ljus än så får den det direkt (rgb orörd). Nivån och hålltiden går som förut.
        if (!(mT > fo[0] && mT > fo[1] && mT > fo[2])) { rgb[0] = fo[0]; rgb[1] = fo[1]; rgb[2] = fo[2]; }
      }
      else { rgb[0] = fn[0]; rgb[1] = fn[1]; rgb[2] = fn[2]; }                              // den nya har mindre ljus: som förr
    }
    this.prev[o] = rgb[0]; this.prev[o + 1] = rgb[1]; this.prev[o + 2] = rgb[2];
  }
}
