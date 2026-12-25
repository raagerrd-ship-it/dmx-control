/** RÅ DATA TILL EFFEKTERNA: talen effekterna läser ur analysatorns ram, formade för ljuset. Stegas en gång per ruta, efter tystnadsgrinden,
 *  och inte i blackout eller testläge. Basvallen (information om låten) räknas i analysatorn (frame.bassSurge); här bara avklingningen.
 *  Skäl och historik: docs/effekter/radata.md */
import type { EngineConfig } from "../config.js";
import type { DmxInfo } from "../kedjan/input.js";

export class RaData {
  audio = 0;   // volymen 0..1 mot målnivån
  readonly band: number[] = [0.5, 0.5, 0.5, 0.5, 0.5];   // bas, mellan, diskant, kick, låg (BAND_IDX i effects.ts)
  punch = 0;   // dunken: direkt upp, 120 ms ner
  gravLevel = 0; gravPeak = 0; private gravVel = 0;   // nivå som basen knuffar upp och som faller, och dess topp
  trebleEnv = 0; airEnv = 0;   // diskantens och luftens anslag, 120 ms ner
  kickAt = 0; kickEnv = 0; beatOk = false;   // sätts av effektmotorn före steg: senaste kicken (ms), kick- och taktpulsen, säker takt

  /** Talfälten som decimaltal från start (effects.ts doubleFields). */
  constructor() {
    const r = this as unknown as Record<string, unknown>;
    for (const k of Object.keys(r)) { const v = r[k]; if (typeof v === 'number') { r[k] = 0.5; r[k] = v; } }
  }

  /** En ruta. */
  steg(info: DmxInfo, cfg: EngineConfig): void {
    const frame = info.frame!, dtSec = info.dt, nowP = info.nu;
    const audio = Math.min(1, (frame.level / Math.max(0.15, cfg.detection.autoGainTarget)) * (0.35 + cfg.sensitivity * 0.5));
    this.audio = audio;
    // Med säker takt äger pulsen slaget. En egen puls per kick bredvid den gav dubbelslag och flimmer (ägaren i ladan 09-02).
    const punchLocked = this.beatOk;
    const kickHitFast = Math.max(0, 1 - (nowP - this.kickAt) / 180);
    const perBeatPunch = punchLocked ? 0 : Math.max(kickHitFast * 0.9, frame.onset.kick * 0.85);
    const bassPunch = Math.max(0, Math.min(1, Math.max(frame.bassSurge, perBeatPunch)));
    this.punch = Math.max(bassPunch, this.punch * Math.exp(-dtSec / 0.12));
    const s = frame.spec;
    const bands = this.band;
    bands[0] = Math.max(s.kick, s.bass);
    bands[1] = Math.max(s.lowMid, s.mid);
    bands[2] = Math.max(s.treble, s.air);
    bands[3] = Math.min(1, Math.max(s.kick, frame.onset.kick) * 0.6 + this.kickEnv * 0.6);
    // Låg: lugn glöd när det är tyst.
    bands[4] = Math.max(0, (0.5 - audio) * 2) * 0.6;
    const gPush = Math.max(frame.onset.kick, frame.spec.sub, frame.spec.bass * 0.9, audio * 0.4);
    if (gPush > this.gravLevel) { this.gravLevel = gPush; this.gravVel = 0; }
    else { this.gravVel -= 2.8 * dtSec; this.gravLevel = Math.max(0, this.gravLevel + this.gravVel * dtSec); }
    if (this.gravLevel > this.gravPeak) this.gravPeak = this.gravLevel;
    else this.gravPeak = Math.max(0, this.gravPeak - 0.45 * dtSec);
    {
      const gk = Math.exp(-dtSec / 0.12), o = frame.onset;
      this.trebleEnv = Math.max(o?.treble ?? 0, this.trebleEnv * gk); this.airEnv = Math.max(o?.air ?? 0, this.airEnv * gk);
    }
  }
}
