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
 *   lampor    LAMPANS KALIBRERING (ritningen steg 10, 12-01): cfg.fixtures och master, som effekten lägger sin ljusform med (sektionens
 *             tak och rampen i lampans DMX-steg, effects.ts LJUSFORMEN). cfg sätts av motorn (skal.ts byggMotor)
 */
import type { Frame } from "../analyser.js";
import type { EngineConfig, FixtureConfig } from "../config.js";
import type { InputBlock } from "./motor.js";

export interface DmxInfo {
  /** Analysatorns senaste frame (aldrig null när motorn kör: då lämnar input null). */
  frame: Frame | null;
  /** Rutans klocka: nu = performance.now(), vagg = Date.now(), dt = rutans längd (s, 0..0,1), dtT = show-tidens steg (s, 0 första rutan). */
  nu: number; vagg: number; dt: number; dtT: number;
  /** Kicken: räknaren (monoton) och styrkorna sedan förra rutan. */
  kicks: number; kickPuff: number;
  /** Lampans kalibrering: lamporna (cfg.fixtures) och master (cfg.master, standard 1). */
  lampor: FixtureConfig[]; master: number;
  /** Kvällens stund (cfg.moment, moment.ts): 0 = fest (och karaoke: festens ljus, bara ljudet skiljer), 1 = förfest, 2 = en stund som täcker showen (första dansen, tårtan ...), 3 = middag (showen, lugnt). */
  stund: number;
}

export class DmxInput implements InputBlock<DmxInfo> {
  /** Samma objekt varje tick (inget skräp per tick). Talfälten är decimaltal från start (formen, GC-jakten 10-16). */
  readonly info: DmxInfo = { frame: null, nu: 0.5, vagg: 0.5, dt: 0.5, dtT: 0.5, kicks: 0, kickPuff: 0.5, lampor: [], master: 0.5, stund: 0 };
  private lastNu = performance.now();   // förra rutans nu (första rutan: när blocket skapades)
  private lastShow = 0.5;               // förra rutans nu för show-tiden (0 = ingen ruta än)
  private kicks = 0;
  private puff = 0.5;
  /** Systemets inställningar (lampornas kalibrering): sätts av motorn (skal.ts byggMotor). */
  cfg: EngineConfig | null = null;
  /** senaste = analysatorns senaste frame, null innan något ljud har kommit. */
  constructor(private readonly senaste: () => Frame | null) { this.lastShow = 0; this.puff = 0; this.info.kickPuff = 0; }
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
    i.nu = nu; i.vagg = vagg;
    i.dt = Math.max(0, Math.min(0.1, (nu - this.lastNu) / 1000));   // aldrig negativt (klockhopp)
    this.lastNu = nu;
    i.dtT = this.lastShow === 0 ? 0 : i.dt;   // show-tiden startar på 0 första rutan (som förr)
    this.lastShow = nu;
    i.kicks = this.kicks; i.kickPuff = this.puff; this.puff = 0;
    const cfg = this.cfg; if (cfg) { i.lampor = cfg.fixtures; i.master = cfg.master ?? 1; const m = cfg.moment; i.stund = m === undefined || m === "fest" || m === "karaoke" ? 0 : m === "forfest" ? 1 : m === "middag" ? 3 : 2; }
    return i;
  }
}
