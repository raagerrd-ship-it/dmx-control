/**
 * INPUT (ladan, ritningen steg 5, 2026-11-30): linjeingången genom analysatorn. audio.ts ger ett hopp i taget och hopp.ts kör den
 * delade analysatorn och kopplingen. Blocket läser analysatorns senaste frame (som lotus getLatestFrame) och lämnar den
 * OFÖRÄNDRAD till motorn. Takten ligger i ramen (frame.bpm, bpmConfidence, beatPhaseMs, steg 4) - motorn har ingen egen klocka.
 * Ramen (index.ts) ger sin senaste frame; verktygen (bänken) ger sitt senaste hopp.
 *
 * STEG 8 (dirigenten ut, 2026-11-30): dirigenten och effekten är två block som båda behöver RUTANS KLOCKA och KICKEN, så de ligger
 * i informationen (som lotus info.dtMs/tickStart), räknade en gång per ruta här - ordagrant det som låg först i EffectEngine.render:
 *   nu/vagg   performance.now() och Date.now(), lästa en gång (EN KLOCKA PER RUTA, 10-16)
 *   dt        rutans längd i s, aldrig negativ, högst 0,1 (första rutan: sedan blocket skapades)
 *   dtT       show-tidens steg: 0 så länge förra rutans nu var 0 (första rutan), annars dt
 *   kicks     kickräknaren (monoton): kopplingen (hopp.ts) anropar kick() på varje frame.kick i full 375 Hz, så ingen kick missas
 *   kickPuff  kickarnas styrka sedan förra rutan (summan, högst 1,5 per kick), som show-tidens knuff
 *   lampor    LAMPANS KALIBRERING (ritningen steg 10, 12-01): lamporna i RIGGENS ordning (lampkartan, config.ts lampOrdning; lampa i = plats i från vänster) och master, som effekten lägger sin ljusform med (sektionens
 *             tak och rampen i lampans DMX-steg, effects.ts LJUSFORMEN). cfg sätts av motorn (skal.ts byggMotor)
 */
import type { Frame } from "../analyser.js";
import { lampLagen, lampOrdning, type EngineConfig, type FixtureConfig } from "../config.js";
import type { InputBlock } from "./motor.js";

export interface DmxInfo {
  /** Analysatorns senaste frame (aldrig null när motorn kör: då lämnar input null). */
  frame: Frame | null;
  /** Rutans klocka: nu = performance.now(), vagg = Date.now(), dt = rutans längd (s, 0..0,1), dtT = show-tidens steg (s, 0 första rutan). */
  nu: number; vagg: number; dt: number; dtT: number;
  /** Kicken: räknaren (monoton) och styrkorna sedan förra rutan. */
  kicks: number; kickPuff: number;
  /** Lampans kalibrering: lamporna i riggens ordning (lampor[i] = enheten som effektens lampa i lyser på, specialenheterna sist) och
   *  master (cfg.master, standard 1). ord[i] = samma lampas plats i cfg.fixtures. Effekten, stunden, heartbeat och output läser alla härifrån. */
  lampor: FixtureConfig[]; ord: number[]; master: number;
  /** PLACERINGEN (ägaren 12-25: "ingång och effekter får placering och dirigenten grundinfon"). lage[i] = lampa i:s läge längs raden i
   *  lampsteg, 0 = längst till vänster .. antal - 1 = längst till höger, efter verkliga avstånd (jämna avstånd = lampans nummer).
   *  delad = riggens form till dirigenten: ett mellanrum är bredare än LUCKA_CM, så publiken ser två grupper och inte en rad. */
  lage: Float64Array; delad: boolean;
  /** hog[i] = avståndet över golvet till närmaste högtalare, 0 = närmaste lampan .. 1 = den längst bort. granne[i] = vilken grupp av
   *  lampor som sitter nära varandra den hör till (från vänster), grannar = antal grupper. */
  hog: Float64Array; granne: Float64Array; grannar: number;
  /** Kvällens stund (cfg.moment, moment.ts): 0 = fest (och karaoke: festens ljus, bara ljudet skiljer), 1 = förfest, 2 = en stund som täcker showen (första dansen, tårtan ...), 3 = middag (showen, lugnt). */
  stund: number;
}

/** Bredaste mellanrummet (cm) som räknas fullt: står ställningarna längre isär skulle ett svep annars mest lysa i luckan. */
const LUCKA_CM = 100;

export class DmxInput implements InputBlock<DmxInfo> {
  /** Samma objekt varje tick (inget skräp per tick). Talfälten är decimaltal från start (formen, GC-jakten 10-16). */
  readonly info: DmxInfo = { frame: null, nu: 0.5, vagg: 0.5, dt: 0.5, dtT: 0.5, kicks: 0, kickPuff: 0.5, lampor: [], ord: [], master: 0.5, lage: new Float64Array(0), delad: false, hog: new Float64Array(0), granne: new Float64Array(0), grannar: 1, stund: 0 };
  private lastNu = performance.now();   // förra rutans nu (första rutan: när blocket skapades)
  private lastShow = 0.5;               // förra rutans nu för show-tiden (0 = ingen ruta än)
  private kicks = 0;
  private puff = 0.5;
  /** Systemets inställningar (lampornas kalibrering): sätts av motorn (skal.ts byggMotor). */
  cfg: EngineConfig | null = null;
  /** LAMPKARTAN räknas om bara när lamplistan eller ställningarnas ordning ändras: vad den räknades för. */
  private ordFor: FixtureConfig[] | null = null;
  private ordV: "A" | "B" | undefined = undefined;
  private ordR: EngineConfig["rum"] = undefined;
  /** senaste = analysatorns senaste frame, null innan något ljud har kommit. */
  constructor(private readonly senaste: () => Frame | null) {
    this.lastShow = 0;
    this.puff = 0;
    this.info.kickPuff = 0;
  }
  /** KICKEN (kopplingen, hopp.ts, per hopp): strength ~0.4..1.0 (skalas av basens styrka). */
  kick(strength: number): void {
    this.puff += Math.min(1.5, Math.max(0, strength));
    this.kicks++;
  }
  /** null = inget ljud har någonsin kommit: motorn gör ingenting. */
  las(): DmxInfo | null {
    const f = this.senaste();
    if (f === null) return null;
    const i = this.info;
    i.frame = f;
    const nu = performance.now(), vagg = Date.now();
    i.nu = nu;
    i.vagg = vagg;
    i.dt = Math.max(0, Math.min(0.1, (nu - this.lastNu) / 1000));   // aldrig negativt (klockhopp)
    this.lastNu = nu;
    i.dtT = this.lastShow === 0 ? 0 : i.dt;   // show-tiden startar på 0 första rutan (som förr)
    this.lastShow = nu;
    i.kicks = this.kicks;
    i.kickPuff = this.puff;
    this.puff = 0;
    const cfg = this.cfg;
    if (cfg) {
      if (this.ordFor !== cfg.fixtures || this.ordV !== cfg.stallningVanster || this.ordR !== cfg.rum) this.karta(cfg, i);
      i.master = cfg.master ?? 1;
      const m = cfg.moment;
      i.stund = m === undefined || m === "fest" || m === "karaoke" ? 0 : m === "forfest" ? 1 : m === "middag" ? 3 : 2;
    }
    return i;
  }
  private karta(cfg: EngineConfig, i: DmxInfo): void {
    const fxs = cfg.fixtures;
    this.ordFor = fxs;
    this.ordV = cfg.stallningVanster;
    this.ordR = cfg.rum;
    i.ord = lampOrdning(fxs, cfg.stallningVanster);
    i.lampor = [...i.ord.map((f) => fxs[f]), ...fxs.slice(i.ord.length)];
    const cm = lampLagen(fxs, cfg.stallningVanster), n = cm.length, l = new Float64Array(n);
    i.delad = false;
    for (let p = 1; p < n; p++) {
      const d = Math.max(0, cm[p] - cm[p - 1]);
      if (d > LUCKA_CM) i.delad = true;
      l[p] = l[p - 1] + Math.min(LUCKA_CM, d);
    }
    const bredd = l[n - 1];
    for (let p = 0; p < n; p++) l[p] = bredd > 0 ? l[p] * (n - 1) / bredd : p;
    i.lage = l;
    // HÖGTALARNA: ur 3D-bilden, annars dess startläge (2 m åt var sida om raden, lamporna 40 cm bakom)
    const satt = i.ord.every((f) => fxs[f].lage),
      mitt = satt ? 0 : (cm[0] + cm[n - 1]) / 2,
      hv = cfg.rum?.HV ?? { x: -200, z: 0 },
      hh = cfg.rum?.HH ?? { x: 200, z: 0 };
    const d = cm.map((x, p) => {
      const z = satt ? fxs[i.ord[p]].lage!.z : -40;
      return Math.min(Math.hypot(x - mitt - hv.x, z - hv.z), Math.hypot(x - mitt - hh.x, z - hh.z));
    });
    const nara = Math.min(...d), bort = Math.max(...d) - nara;
    i.hog = Float64Array.from(d, (v) => bort > 0 ? (v - nara) / bort : 0);
    // GRANNARNA, på verkliga avstånd i cm (i rummet när alla är placerade, så att två lampor över varandra inte blir noll isär):
    // ett mellanrum tydligt bredare än det smalaste, eller över LUCKA_CM, skiljer två grupper. Jämna avstånd = par.
    const mellan = (p: number): number => {
      if (!satt) return cm[p] - cm[p - 1];
      const a = fxs[i.ord[p - 1]].lage!, b = fxs[i.ord[p]].lage!;
      return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    };
    let smal = Infinity;
    for (let p = 1; p < n; p++) if (mellan(p) > 0) smal = Math.min(smal, mellan(p));
    const g = new Float64Array(n);
    let k = 0;
    for (let p = 1; p < n; p++) {
      if (mellan(p) > Math.min(LUCKA_CM, smal * 1.3)) k++;
      g[p] = k;
    }
    if (k === 0) for (let p = 0; p < n; p++) g[p] = p >> 1;
    i.granne = g;
    i.grannar = n > 0 ? g[n - 1] + 1 : 1;
  }
}
