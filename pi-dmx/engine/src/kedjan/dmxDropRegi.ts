/** DROP OCH MINIDROP: när de tänds i showen, och hur länge.
 *  Analysatorn säger vad som hände i låten (räknare och styrkor i ramen). Här ligger bara reaktionen: fönster i väggtid (ms) som
 *  effekten läser, och spärrarna mellan dem. Uttoningarna är effektens. Anteckningar: docs/dirigent/dmxDropRegi.md */
import type { EngineConfig } from "../config.js";
import type { Frame } from "../analyser.js";
import { doubleFields } from "../doubleFields.js";
import { isLogOn } from "../quiet.js";

const DROP_BANG_MS = 700;   // det vita i dropen. Ägarens regel: kortas aldrig
const DROP_LIFT_MS = 8000;   // energin hålls uppe efter dropen
const DROP_LIFT_TAIL_MS = 1000;   // och så länge refrängen varar, med den här marginalen mot kort fladder
const MINI_BANG_MS = 600;   // minidropens stöt
const MINI_LIFT_MS = 2000;   // minidropens energilyft
const MINI_GAP_MS = 2000;   // minst så långt mellan två minidrops
const LIFT_REFRACT_MS = 8000;   // minst så långt mellan två energilyft
const HIGH_AGAIN_MS = 8000;   // refrängen måste ha varit borta så länge för att räknas som ett nytt lyft
const NEAR_REFRACT_MS = 4000;   // minst så långt mellan två nästan-drop
const NEAR_LAND_DB = 20;   // en så stor nästan-drop är en landning (byter look)
const LONG_AGO = -1e12;

export class DropRegi {
  /** Showens fönster: dropen och minidropen lyser till Bang, energin hålls uppe till Lift. */
  dropBangUntil = 0;
  dropLiftUntil = 0;
  miniBangUntil = 0;
  miniLiftUntil = 0;
  /** Minidropens fönster som det stod före rutans lyft: effekten räknar stötens mål på det. */
  miniFore = 0;
  /** Analysatorns drop som blev minidrop, och senaste stora nästan-drop. */
  demotedAt = LONG_AGO;
  nearBigAt = -1;
  // räknare för verktygen
  nearCount = 0;
  liftCount = 0;
  dropCalmDenied = 0;

  // senast sedda värden på analysatorns räknare
  private lastDropCount = 0;
  private lastDemoted = 0;
  private lastSpaced = 0;
  private lastStopCount = 0;
  private lastMiniBack = 0;
  private lastSection = '';
  // spärrarna
  private nearAt = LONG_AGO;
  private liftAt = LONG_AGO;
  private lastMiniAt = LONG_AGO;
  private lastHighAt = LONG_AGO;

  private forra = 0;   // förra rutans klocka
  /** Så mycket ställdes klockan bakåt den här rutan (ms, 0 eller negativt). */
  bakat = 0;

  constructor(private readonly cfg: EngineConfig) { doubleFields(this); }

  /** Ställs klockan bakåt (boxen får nät) följer fönstren och spärrarna med. Annars står ett drop tänt tills klockan hunnit ikapp. */
  private foljKlockan(now: number): void {
    const d = now - this.forra;
    this.forra = now;
    this.bakat = d < 0 ? d : 0;
    if (d >= 0) return;
    this.dropBangUntil += d;
    this.dropLiftUntil += d;
    this.miniBangUntil += d;
    this.miniLiftUntil += d;
    this.demotedAt += d;
    this.nearAt += d;
    this.liftAt += d;
    this.lastMiniAt += d;
    this.lastHighAt += d;
  }

  /** En ruta. inBuildLook: en uppbyggnadslook spelar (stegringen hör till den, inget energilyft). Sant på dropens ruta. */
  steg(frame: Frame, now: number, inBuildLook: boolean): boolean {
    this.foljKlockan(now);
    // Drop eller minidrop av: pågående fönster stängs. Räknarna följs ändå, så inget gammalt fyrar när reglaget slås på igen.
    if (this.cfg.drop === false) {
      this.dropBangUntil = 0;
      this.dropLiftUntil = 0;
    }
    if (this.cfg.miniDrop === false) {
      this.miniBangUntil = 0;
      this.miniLiftUntil = 0;
    }
    const drop = this.stegDrop(frame, now);
    this.stegTillbaka(frame, now);
    this.miniFore = this.miniBangUntil;
    this.stegLyft(frame, now, now < this.dropBangUntil, inBuildLook);
    return drop;
  }

  /** En minidrop eller nästan-drop i den här rutan. */
  mini(now: number): boolean { return this.cfg.miniDrop !== false && (this.lastMiniAt === now || this.nearAt === now); }

  /** Basen föll tillbaka: minidropen släpps i förtid. */
  private stegTillbaka(frame: Frame, now: number): void {
    if (frame.dropMiniBack === this.lastMiniBack) return;
    this.lastMiniBack = frame.dropMiniBack;
    if (this.miniBangUntil > now) this.miniBangUntil = now;
    if (this.miniLiftUntil > now) this.miniLiftUntil = now;
  }

  /** Blackout och testläge: det som händer i låten under tiden är förbi när ljuset kommer tillbaka. Fönster från före löper ut som vanligt. */
  folj(frame: Frame, now: number): void {
    this.foljKlockan(now);
    this.lastDropCount = frame.dropCount;
    this.lastDemoted = frame.dropDemoted;
    this.lastSpaced = frame.dropSpaced;
    this.lastStopCount = frame.stopCount;
    this.stegTillbaka(frame, now);
    this.miniFore = this.miniBangUntil;
    this.foljSektion(frame, now);
  }

  private foljSektion(frame: Frame, now: number): void {
    const section = frame.section ?? '';
    if (section === 'high') this.lastHighAt = now;
    if (section !== '') this.lastSection = section;
  }

  /** Analysatorns tre dropräknare: full drop, och de två som blir minidrop. */
  private stegDrop(frame: Frame, now: number): boolean {
    const drop = frame.dropCount !== this.lastDropCount && this.cfg.drop !== false;   // drop av spärrar inte heller minidropen (förfest)
    this.lastDropCount = frame.dropCount;
    if (frame.dropDemoted !== this.lastDemoted) {   // smäll utan tydlig flank
      this.lastDemoted = frame.dropDemoted;
      this.miniIstallet(now);
      this.demotedAt = now;
    }
    if (frame.dropSpaced !== this.lastSpaced) {   // för tätt efter förra dropen
      this.lastSpaced = frame.dropSpaced;
      this.dropCalmDenied++;
      this.miniIstallet(now);
    }
    if (drop) this.dropLiftUntil = now + DROP_LIFT_MS;
    if (now <= this.dropLiftUntil && frame.section === 'high' && this.dropLiftUntil < now + DROP_LIFT_TAIL_MS) {
      this.dropLiftUntil = now + DROP_LIFT_TAIL_MS;
    }
    if (drop) {
      this.liftAt = now;   // dropens eget energihopp blir varken energilyft eller nästan-drop
      this.nearAt = now;
      this.dropBangUntil = now + DROP_BANG_MS;
    }
    return drop;
  }

  /** Det som är mindre än ett drop: nästan-drop, refrängen kommer, basstopp och energilyft. */
  private stegLyft(frame: Frame, now: number, dropActive: boolean, inBuildLook: boolean): void {
    if (frame.nearDropDb > 0 && now - this.nearAt > NEAR_REFRACT_MS && !dropActive) {
      this.nearAt = now;
      this.nearCount++;
      if (frame.nearDropDb >= NEAR_LAND_DB) this.nearBigAt = now;
      console.log(`[dirigent] nastan-drop: sprang ${frame.nearDropDb.toFixed(1)} dB efter dipp ${frame.nearDipDb.toFixed(1)} dB`);
    }
    if (frame.section === 'high' && this.lastSection !== '' && this.lastSection !== 'high' && now - this.lastHighAt > HIGH_AGAIN_MS && this.miniFri(now, dropActive)) {
      this.fireMini(now, true, true);
      if (isLogOn()) console.log(`[dirigent] sektionslyft: ${this.lastSection} -> high`);
    }
    this.foljSektion(frame, now);
    if (frame.stopCount !== this.lastStopCount) {   // basen stannade till och är tillbaka: bara stöten, energin står redan rätt
      this.lastStopCount = frame.stopCount;
      if (frame.section === 'high' && this.miniFri(now, dropActive)) {
        this.fireMini(now, false, false);
        if (isLogOn()) console.log(`[dirigent] stopp-mini: basen borta ${frame.stopS.toFixed(2)} s`);
      }
    }
    if (frame.liftDb > 0 && now - this.liftAt > LIFT_REFRACT_MS && this.miniFri(now, dropActive) && !inBuildLook) {
      this.fireMini(now, true, true);
      if (isLogOn()) console.log(`[dirigent] energilyft: kropp ${frame.liftDb.toFixed(1)} dB over lugnet`);
    }
  }

  private miniFri(now: number, dropActive: boolean): boolean { return now - this.lastMiniAt >= MINI_GAP_MS && !dropActive; }

  /** Analysatorns drop som inte får bli ett fullt drop. */
  private miniIstallet(now: number): void {
    if (now - this.lastMiniAt < MINI_GAP_MS) return;
    this.fireMini(now, false, true);
    if (isLogOn()) console.log('[dirigent] drop inom spärren -> minidrop');
  }

  /** Enda vägen till en minidrop. sparrLyft: energilyftets spärr räknas härifrån. lyft: energin hålls uppe. */
  private fireMini(now: number, sparrLyft: boolean, lyft: boolean): void {
    if (sparrLyft) this.liftAt = now;
    this.lastMiniAt = now;
    this.liftCount++;
    if (this.cfg.miniDrop === false) return;   // av: spärrarna räknas, inget tänds
    this.miniBangUntil = now + MINI_BANG_MS;
    if (lyft) this.miniLiftUntil = now + MINI_LIFT_MS;
  }
}
