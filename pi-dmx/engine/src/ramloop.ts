/**
 * RAMARNA: när motorn räknar en ruta, och vad lamporna får när ljudet är borta.
 *   RASTRET       en ruta var RENDER_MS så länge ljudet är färskt
 *   KICKEN        en egen ruta direkt, utan att vänta på rastret
 *   RESERVTICKEN  utan ljud: sista ramen hålls, tonas ned och blir svart
 * Klassen äger det senaste hoppets svar (frame) och den senast skickade ramen. Själva rutan räknas av motorn (kedjan/motor.ts), som
 * skickar den och anropar efter().
 */
import type { Frame } from "./analyser.js";
import type { EngineConfig } from "./config.js";
import type { DmxSond } from "./dmxsond.js";
import { gcWhenDark } from "./gcDark.js";
import { logHealth } from "./healthLog.js";
import type { DmxSandare } from "./kedjan/output.js";
import { renderBegin, renderEnd } from "./perfStats.js";
import { isLogOn } from "./quiet.js";
import { noteRender, noteSlowCall } from "./runtimeHealth.js";

const RENDER_MS = 5;   // 200 Hz — halverar rastrets bidrag till latens (5 ms → 2,5 ms i snitt)
const FALLBACK_AFTER_MS = 40;   // så länge utan ljud: ljudet driver inte längre rutorna
const FALLBACK_FADE_MS = 400;   // uttoning till svart när ljudet är borta
const FEL_GE_UPP = 200;   // så många rutor i rad får gå fel (1 s) innan motorn startas om
const FALLBACK_HOLD_MS = 250;   // korta ljudluckor: hall ramen, dampa inte

export class Ramloop {
  /** Analysatorns svar på det senaste hoppet, null innan något ljud har kommit. */
  frame: Frame | null = null;
  /** Antal DMX-kanaler som skickas. */
  slots = 0;
  private lastChunkAt = Date.now();   // hälsokoll: uppdateras varje ljud-chunk
  private lastRenderMs = 0.5;
  private nextRenderAt = 0.5;
  /** Kopia av senast SÄNDA ramen. Fallback-ticken tonar ned den vid ljudavbrott —
   *  den gissar aldrig fram en ny bild, för den har ingen giltig indata att gissa ur. */
  private lastUniverse: Uint8Array | null = null;
  private fadeUniverse = new Uint8Array(0);
  private felIRad = 0;
  private renderDiag = false;   // halsomatningen bara vid felsokning; satt per rendering, läst i efter()

  /** tick = motorns ruta, morkMs = hur länge riggen varit mörk av tystnad (gcDark.ts). */
  constructor(private readonly cfg: EngineConfig, private readonly dmx: DmxSandare, private readonly sond: DmxSond,
    private readonly tick: () => void, private readonly morkMs: () => number) {}

  start(): void {
    this.nextRenderAt = performance.now() + RENDER_MS;
    setTimeout(this.raster, RENDER_MS);
    setInterval(this.reserv, 20);
  }

  /** Ett hopp är analyserat. */
  ljud(frame: Frame): void { this.frame = frame; this.lastChunkAt = Date.now(); }
  /** Så länge sedan ljudet kom (ms). */
  utanLjud(): number { return Date.now() - this.lastChunkAt; }

  /** KICK-BYPASS: vänta inte på nästa rasterruta för en bastransient — den är exakt det ögonblick ögat jämför mot örat. Kör motorn
   *  direkt och flytta fram rasterdeadlinen så vi inte får två rutor på 1 ms. */
  kick(): void { this.rendera(); this.nextRenderAt = performance.now() + RENDER_MS; }

  /** RENDER + SÄND — den ENDA vägen ut till lamporna när ljudet är friskt: rastret och kicken. */
  private rendera(): void {
    if (!this.frame) return;   // inget ljud har någonsin kommit — inget att rendera
    this.lastRenderMs = performance.now();   // FUNKTIONELL (fallback-ticken laser den) - alltid
    renderBegin();   // perfStats (skräpfritt)
    this.renderDiag = isLogOn();
    if (this.renderDiag) noteRender(this.lastRenderMs, RENDER_MS);
    try {
      // MOTORN (kedjan/motor.ts): INPUT → DIRIGENT → EFFEKT (effects.render) → HEARTBEAT → OUTPUT (kedjan/output.ts: dmx.send)
      this.tick();
      this.felIRad = 0;
    } catch (e) {
      // ETT FEL I EN RUTA: lamporna står kvar på förra ramen och nästa ruta räknas som vanligt. En omstart vore 4 s mörker.
      if (this.felIRad++ === 0) logHealth("err", "ljus", `fel i en ruta: ${(e as Error)?.stack ?? e}`.slice(0, 400));
      if (this.felIRad >= FEL_GE_UPP) throw e;
    }
  }

  /** EFTER SÄNDNINGEN: output (kedjan/output.ts) har skickat universumet (dmx.send); ramens bokföring en gång per tick. */
  efter(universe: Uint8Array): void {
    const diag = this.renderDiag;
    this.sond.sample(universe);
    renderEnd();   // perfStats: alltid
    gcWhenDark(this.morkMs(), universe);   // (av utan --expose-gc; se gcDark.ts)
    if (diag) noteSlowCall("render+dmx", performance.now() - this.lastRenderMs);

    // Spara ramen så fallback-ticken har något att tona ned om ljudet dör.
    if (!this.lastUniverse || this.lastUniverse.length !== universe.length) {
      this.lastUniverse = new Uint8Array(universe.length);
      this.fadeUniverse = new Uint8Array(universe.length);
    }
    this.lastUniverse.set(universe);
  }

  /** Ramen lamporna har nu (utan ljud den nedtonade), null innan något har skickats. */
  skickad(): Uint8Array | null {
    return this.lastUniverse && this.utanLjud() > FALLBACK_HOLD_MS ? this.fadeUniverse : this.lastUniverse;
  }

  /**
   * RENDER-RASTER: 200 Hz på EGEN tidsaxel, inte ihop med ljudets bitar. Bitarna kommer ~375 Hz och varierar med analyslasten, så
   * rutorna skulle glida mot taktklockan. Här sätts nästa tid i förväg, så att rutan ligger på RENDER_MS oavsett vad analysen
   * gjorde.
   *
   * LJUDBEROENDET ÄR KVAR: rastret renderar bara när det finns FÄRSKT ljud. Utan ljud de senaste 40 ms lämnas ramen orörd, så att
   * reservvägen nedan tar över och tonar ned. Motorn ska aldrig rendera vidare på en gammal frame.
   */
  private readonly raster = (): void => {
    const now = performance.now();
    this.nextRenderAt += RENDER_MS;
    // Låg vi efter (GC, tung chunk)? Hoppa fram i stället för att köra igen en
    // skur av inhämtningsrutor — lamporna vinner inget på att få gammal ljus.
    if (this.nextRenderAt < now) this.nextRenderAt = now + RENDER_MS;
    if (Date.now() - this.lastChunkAt <= FALLBACK_AFTER_MS) this.rendera();
    setTimeout(this.raster, Math.max(0, this.nextRenderAt - performance.now()));
  };

  /**
   * FALLBACK-TICK — riggen får inte FRYSA om ljudet tystnar i utgången.
   * Renderingen drivs av ljud-chunkar: ingen chunk ⇒ ingen render() ⇒ ingen
   * dmx.send(), och lamporna står kvar på sista ramen. Mitt i en drop kan det vara
   * full vit, och den står kvar tills någon startar om tjänsten. Tystnadsgrinden
   * kan inte rädda det, för den bor INUTI render.
   *   MÄTT: noll "[arecord] exited" på sju dagar (mot 46 overruns, som
   *   är något annat — tappat ljud, inte död process). Det här är alltså försäkring
   *   mot ett sällsynt men elakt fel, inte en lagning av något som händer i drift.
   * Ramen TONAS NED i stället för att frysa, så den BEFINTLIGA input-off-vägen
   * (nivå under 0,02 i 2 s → allt släckt) mörklägger riggen av sig själv. Inget
   * nytt beteende, ingen andra sanning om när det ska vara mörkt.
   */
  private readonly reserv = (): void => {
    // Normal drift: renderingen är alltid färsk → vi avslutar direkt.
    if (performance.now() - this.lastRenderMs < FALLBACK_AFTER_MS) return;
    const last = this.lastUniverse, fade = this.fadeUniverse;
    if (!last) return;    // inget har någonsin lyst — inget att tona ned
    // MATA ALDRIG MOTORN MED PÅHITTADE, AVTAGANDE RAMAR under ett avbrott: när den påhittade nivån sjunker stängs grinden som
    // håller ljustaket, och utgången rampar till full vit i stället för mörker (mätt i ladan, 27 till 225). Effektmotorn har ingen
    // giltig indata och rörs inte. Vi tonar bara ned DET SOM REDAN LYSTE och håller svart tills ljudet är tillbaka.
    // HÅLL FÖRST, TONA SEN: ljudblock som kommer i klump ger annars en mörkare ram mellan två normala, och det syns som flimmer
    // över hela riggen. Oförändrad ram i FALLBACK_HOLD_MS, sedan uttoning.
    const k = Math.max(0, 1 - Math.max(0, Date.now() - this.lastChunkAt - FALLBACK_HOLD_MS) / FALLBACK_FADE_MS);
    for (let i = 0; i < last.length; i++) fade[i] = (last[i] * k + 0.5) | 0;
    // röken hålls inte och tonas inte: utan rutor vakar ingen över puffens längd
    if (this.cfg.fog?.enabled) fade[this.cfg.fog.address - 1] = 0;
    this.sond.sample(fade);
    this.dmx.send(fade, this.slots);
  };
}
