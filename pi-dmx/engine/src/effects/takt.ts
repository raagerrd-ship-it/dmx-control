/** TAKTEN I EFFEKTMOTORN: allt som stegar på slaget eller kicken - show-tiden, taktklockan, pulsen, stegräknaren och tillstånden för chase,
 *  drops och vågen. En gång per ruta, aldrig per lampa. Rör varken färg, energi eller kalibrering.
 *    rakna    före blackout och testläge: kicken, show-tiden, taktklockan, kickpulsen
 *    monster  efter tystnaden och rådatan: chase, vågen, drops, pulsen till effekternas kontext
 *  Säker takt är dirigentens val (v.takt). Skäl och historik: docs/effekter/effects.md */
import type { EngineConfig, Mode } from "../config.js";
import { beatPhase, beatMs as beatPeriod, beatIndex, hasBeat as beatLocked, GRID_EARLY_MS } from "../beatClock.js";
import { Slagstart } from "../kedjan/slagstart.js";
import type { Frame } from "../analyser.js";
import type { DmxInfo } from "../kedjan/input.js";
import type { DmxVal } from "../kedjan/dmxDirigent.js";
import { doubleFields } from "../doubleFields.js";
import { familySector } from "./palette.js";
import type { EffectContext } from "./types.js";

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
// showens försprång mot slaget i ljudet (ms). Dirigenten läser takten med samma. Höjs aldrig för att dölja latens
export const SHOW_LEAD_DEFAULT = 50;
const PULSE_IDX_INIT = -2e9;   // pulsklockan har inte startat

export class EffektTakt {
  // rutans tal
  tickNow = false;   // slaget gick fram
  kickEnv = 0;   // kicken eller slaget, 0..1
  buildProg = 0;   // uppbyggnadens förlopp 0..1 (sätts i effektkontexten, läses av show-tiden nästa ruta)
  private kickHit = false;
  private saker = false;
  private nu = 0;
  private vagg = 0;
  private beatMs = 0;
  private beatEnv = 0;

  private lastKickSeen = 0;   // kickräknaren: en räknare i stället för en flagga, så att ingen kick missas mellan rutorna
  showTime = 0;   // mönstrens klocka (s): fortare under uppbyggnad och vid kick
  lastKickBoost = 0;   // senaste kicken (ms)
  private showVel = 0;   // kickarnas knuff på show-tiden
  chasePos = 0;   // chase: lampan som är tänd
  private chaseDir = 1;
  private lastChaseAdvance = 0;
  lastBeatIdx = -1;   // senaste hela slaget
  // taktens räknare: rutnätets index, backar aldrig
  beatCounter = 0;
  private gridCounting = false;
  private gridK = 0;
  private lastPulseIdx = PULSE_IDX_INIT;   // pulsens slag: följer med bakåt utan en ny puls
  private readonly slag = new Slagstart();   // slaget börjar på klockan med takt, på kicken utan
  private pulseFloorMs = 0;

  private dropPos = 0;   // drops: tändtid och kulör per lampa
  dropSector = 0;
  private dropCount = 0;
  private lastDropAdvance = 0;
  readonly dropFired: number[] = [];
  readonly dropHue: number[] = [];
  wavePhase = 0;   // vågens fas, integrerad så att farten kan ändras utan hopp
  // stegräknaren effekterna ser: halv fart i vers och intro
  stegIdx = 0;
  private stegK = 0;
  private stegHalv = false;

  constructor(private readonly cfg: EngineConfig) { doubleFields(this); }

  /** Showens försprång i ms, läst varje ruta så att ratten biter direkt. Rutnätet ligger redan GRID_EARLY_MS före. */
  private get showLead(): number { return (this.cfg.showLeadMs ?? SHOW_LEAD_DEFAULT) - GRID_EARLY_MS; }

  /** Före blackout och testläge, så att takten går vidare i mörkret. */
  rakna(info: DmxInfo, frame: Frame, v: DmxVal): void {
    this.nu = info.nu;
    this.vagg = info.vagg;
    this.saker = v.takt;
    this.kickHit = info.kicks !== this.lastKickSeen;
    this.lastKickSeen = info.kicks;
    this.showtid(info, frame);
    this.beatMs = beatPeriod(frame);
    this.klocka(frame);
    this.kickEnv = Math.max(
      Math.max(0, 1 - (this.nu - this.lastKickBoost) / 250),
      this.beatEnv * 0.8,
    );
  }

  /** Effekternas mönster för rutan. Efter setPalette: drops väljer kulör ur paletten. */
  monster(info: DmxInfo, frame: Frame, v: DmxVal, count: number, audio: number, ctx: EffectContext): void {
    this.chase(count);
    if (v.effekt === "wave" || v.effekt === "sopa") this.wavePhase += info.dt * (1.6 + audio * 4);
    this.drops(v.effekt, count);
    this.puls(frame, v, ctx);
  }

  /** SHOW-TIDEN: mönstrens klocka i låtens tempo. En kick knuffar den framåt och friktionen bromsar. */
  private showtid(info: DmxInfo, frame: Frame): void {
    const _dtT = info.dtT;
    const friction = Math.exp(-_dtT / 0.16);
    this.showVel = Math.min(5, this.showVel * friction + info.kickPuff * 2.0);
    this.showTime += _dtT * (this.saker ? frame.bpm / 120 : 1) * (1 + this.buildProg * 1.5 + this.showVel);
    if (this.kickHit) this.lastKickBoost = this.nu;
  }

  /** TAKTKLOCKAN: slaget gick fram (tickNow) och pulsens form (beatEnv). Går bara framåt: klockan rättas hela tiden åt båda håll. */
  private klocka(beat: Frame): void {
    const beatMs = this.beatMs, nowWall = this.vagg;
    let beatEnv = 0, beatTick = false;
    if (this.saker) {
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
    this.tickNow = beatTick;
    this.beatEnv = beatEnv;
  }

  /** CHASE: ett steg per slag, utan takt ett per kick, och ett efter 1,2 s om inget händer. */
  private chase(count: number): void {
    const now = this.nu;
    const autoAdvanceMs = 1200;
    const advance = this.saker ? this.tickNow : this.kickHit;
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

  /** DROPS: en ny lampa i en ny färg per slag, aldrig samma två gånger i rad. */
  private drops(effMode: Mode, count: number): void {
    const now = this.nu;
    const dropAdvance = this.saker ? this.tickNow : this.kickHit;
    if (effMode === "drops" && count > 0 && dropAdvance && now - this.lastDropAdvance > 140) {
      this.lastDropAdvance = now;
      this.dropCount++;
      this.dropPos = Math.floor(((this.dropCount * 0.61803398875) % 1) * count);
      this.dropSector = familySector(this.dropCount);
      this.dropFired[this.dropPos] = now;
      this.dropHue[this.dropPos] = this.dropSector / 6;
    }
  }

  /** PULSEN OCH STEGRÄKNAREN till effekterna: skriver fas, puls och pulsgolv i kontexten. */
  private puls(frame: Frame, v: DmxVal, ctx: EffectContext): void {
    const nowWall = this.vagg, beatMs = this.beatMs, hasBeat = this.saker;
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
    const slagT = this.slag.steg(nowWall, klocka, klocka ? frame.beatPhaseMs - this.showLead : 0, beatMs, this.kickHit, frame.silent);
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
    ctx.beatFrac = klocka ? beatFracFx : pf;
    ctx.beatPulse = beatPulse;
    ctx.heartPulse = heartPulse;
    ctx.punchFloor = punchFloor;
  }
}
