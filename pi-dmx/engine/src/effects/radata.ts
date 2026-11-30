/**
 * RÅ DATA I EFFEKTDELEN (ladan, ritningen steg 9, 2026-11-30): det effekterna läser direkt ur ramens råa ljuddata (frame.level, energy,
 * spec, onset) ligger HÄR, i effektdelen, och inte i motorklassen (EffectEngine). Planens steg 9: "bassBaseline, punch, band, gravitation,
 * glitter och `audio` flyttas från motorklassen till DMX-effektdelen. Samma kod, ny plats (samma nivå som lotus accepterar)" - lotus
 * effekt läser också info.level och banden direkt. Ordagrant flyttat ur effects.ts render(), DMX-md5-identiskt.
 *
 * Effekten (EffectEngine.render) stegar blocket EN gång per ruta, efter tystnadsgrinden och före vågens fas, och för talen till
 * effekternas kontext (ctx.audio, ctx.punch, ctx.band, ctx.gravLevel/gravPeak, ctx.trebleEnv/airEnv). I blackout och testläge
 * stegas det inte (som förr: render slutade före). Ordningen i steget är den gamla:
 *   AUDIO      klippt nivå (frame.level mot AGC-målet)
 *   BASGOLVET  bassBaseline (förra rutans uppvärmning)
 *   PUNCH      bas-punchen och dess avklingning (120 ms)
 *   BANDEN     fem band (bass, mid, treble, kick, low) - lampan väljer sitt i effekten (fx.bands)
 *   GRAVITATION gravitations-VU:n med peak-håll
 *   GLITTER    diskant- och luftanslagets enveloper (120 ms)
 *   UPPVÄRMNING basgolvets uppvärmning (räknas sist, läses nästa ruta)
 *
 * KVAR SOM FÖRR (avvikelser från ritningen, egna steg i planen): det här är egna analyser på rå data (basgolvets EMA, dunk-ratio,
 * gravitationen, enveloperna). Planen godtar dem i effekten (2.3); till analysatorn flyttas de bara om ägaren vill (då ändras ljuset).
 */
import type { EngineConfig } from "../config.js";
import type { DmxInfo } from "../kedjan/input.js";

export class RaData {
  /** AUDIO (ctx.audio): frame.level normerad mot AGC-målet och klippt 0..1. Läses också av vågens fart, hazer och laser. */
  audio = 0;
  /** BANDEN (ctx.band väljs per lampa ur dessa): 0 bass, 1 mid, 2 treble, 3 kick, 4 low (se BAND_IDX i effects.ts). */
  readonly band: number[] = [0.5, 0.5, 0.5, 0.5, 0.5];
  /** PUNCH MED AVKLINGNING (ctx.punch). */
  punch = 0;
  /** GRAVITATIONS-VU (ctx.gravLevel/gravPeak) och dess hastighet. */
  gravLevel = 0; gravPeak = 0; private gravVel = 0;
  /** GLITTER-ENVELOPER (ctx.trebleEnv/airEnv). */
  trebleEnv = 0; airEnv = 0;
  private bassBaseline = 0.35;   // bas-golv (tyst basnivå) för bas-punch
  private warmMs = 0;            // uppvärmningen för basgolvet (aktiv musik i ms, nollas vid tystnad)
  /** RUTANS TAL FRÅN EFFEKTEN (fält i stället för argument - ett decimaltal som skickas till en metod packas in, GC-jakten 10-16):
   *  kickAt = senaste kicken (performance.now, effektens lastKickBoost), kickEnv = effektens kick-/taktenvelop, beatOk = tilliten
   *  till takten > 0,5, grind = tystnadsgrinden (1 = musik). Sätts av effekten före steg(). */
  kickAt = 0; kickEnv = 0; beatOk = false; grind = 0;

  /** Talfälten som decimaltal från start (formen, GC-jakten 10-16; samma som effects.ts doubleFields), värdet orört. */
  constructor() {
    const r = this as unknown as Record<string, unknown>;
    for (const k of Object.keys(r)) { const v = r[k]; if (typeof v === 'number') { r[k] = 0.5; r[k] = v; } }
  }

  /** En ruta: info = rutans information (frame, klockan), cfg = inställningarna. */
  steg(info: DmxInfo, cfg: EngineConfig): void {
    const frame = info.frame!, dtSec = info.dt, nowP = info.nu;
    // Normalize against the AGC target so "at target loudness" = full drive —
    // the AGC otherwise parks the level around ~0.5 and v never reaches 1.
    const audio = Math.min(1, (frame.level / Math.max(0.15, cfg.detection.autoGainTarget)) * (0.35 + cfg.sensitivity * 0.5));
    this.audio = audio;
    // BAS-PUNCH: en hård/utdragen basstöt (drop) saknar transient, och på en
    // komprimerad signal svänger bas-energin lite. Så spåra ett bas-GOLV = den
    // TYSTA basnivån (sjunker mot tystnad på ~0.4s, stiger mkt långsamt ~5s). En
    // drop ligger då tydligt ÖVER golvet → punch som HÅLLER tills golvet hinner ikapp.
    // LÅTSTART: bas-golvet har spårat TYSTNADEN (~0). Utan detta skulle bassPunch
    // pinnas på max i ~5s när låten drar igång (golvet kryper ikapp på 0.004) →
    // md-boost plattar hela introt till ett ljust svep. Under warmup
    // (~första 3s aktiv musik) låter vi golvet snabb-komma-ikapp så punchen bara
    // fyrar på VERKLIGA basstötar över den etablerade nivån, inte på hela introt.
    const bassRise = this.warmMs < 3000 ? 0.05 : 0.004;
    if (frame.energy < this.bassBaseline) this.bassBaseline += (frame.energy - this.bassBaseline) * 0.05;
    else this.bassBaseline += (frame.energy - this.bassBaseline) * bassRise;
    // "Goa slaget": den utjämnade bas-svallen (över baslinjen) OCH — för LÅG LATENS —
    // det SNABBA kick-anslaget från 512-detektionen (fyrar direkt vid lastKickBoost,
    // ~15ms tidigare än det utjämnade bandet + onset.kick från dubbel-FFT:n som extra
    // säkring). Max av dem → punchen sitter på slaget.
    // LÅST: hjärtslaget ägs av beatPulse (beatEnv) — EN ren puls på slaget.
    // Den per-slag-bloom som kickfixen väckte la sig som en ANDRA blixt bredvid
    // (grid vs kick ur fas → dubbel; efter grid-retiming ett snabbt flimmer <75 ms
    // eftersom beatTick inte sammanfaller EXAKT med beatEnv-toppen) och gjorde
    // hjärtslaget otydligt. Så: ingen per-slag-bloom när låst — bloomen är kvar
    // för DROPS (sustained-svallet + dropEnv). Olåst: kicken är enda taktcuen,
    // behåll bloomen på den. (Ägaren live 2026-09-02: flimmer + otydligt slag.)
    const punchLocked = this.beatOk;
    const kickHitFast = Math.max(0, 1 - (nowP - this.kickAt) / 180);
    // DUNK-RATIO (Gemini): anslag/energi i låg-enden — hög = knivskarp kick, låg =
    // smetig ihållande basnot. Grinda den UTJÄMNADE bas-svallen mjukt av den så bara
    // riktiga transienter driver punch (de snabba kick-delarna fyrar ändå).
    const dunkRatio = (frame.onset.kick + frame.onset.sub) / (frame.spec.kick + frame.spec.sub + 0.01);
    const sustained = Math.max(0, (frame.energy - this.bassBaseline - 0.05) * 4) * Math.min(1, dunkRatio / 0.4);
    // Ogrindad onset.kick fyrar på den RÅA kicken → skulle återinföra dubbeln när
    // låst. Då äger grid-timade kickHitFast slaget; olåst behålls onset som säkring.
    // PER-SLAG-PUNCH bara när OLÅST (då kicken är enda taktcuen). Låst → 0, så
    // beatPulse äger slaget rent. `sustained` (bas-svallet) ligger kvar i båda
    // fallen → DROPS bloomar fortfarande.
    const perBeatPunch = punchLocked ? 0 : Math.max(kickHitFast * 0.9, frame.onset.kick * 0.85);
    const bassPunch = Math.max(0, Math.min(1, Math.max(sustained, perBeatPunch)));
    // Uniform bas-punch borttagen ur master — effekterna äger sitt slag via ctx.punch.
    // PUNCH MED AVKLINGNING (2026-10-10): bassPunch spikade ruta for ruta och gav fladder rakt in i ljuset (chase 39 -> 4 utan den).
    // Upp direkt, ~120 ms avklingning - dunken behaller sin skarpa uppgang men blir EN puls i stallet for ett flimmer.
    this.punch = Math.max(bassPunch, this.punch * Math.exp(-dtSec / 0.12));
    // Per-lampa frekvensband (driver aurora/twin + fixture.bands).
    // NU ur dubbel-FFT:ns separerade, per-band-AGC-spektrum i stället för det grova
    // 512-trebandet → renare, mer musikaliskt per-lampa-svar som alltid nyttjar range.
    const s = frame.spec;
    const bands = this.band;
    bands[0] = Math.max(s.kick, s.bass);                                       // "bass": låg-end (kick+bas)
    bands[1] = Math.max(s.lowMid, s.mid);                                      // "mid": röst/synth/virvel
    bands[2] = Math.max(s.treble, s.air);                                      // "treble": hi-hats/cymbaler/luft
    bands[3] = Math.min(1, Math.max(s.kick, frame.onset.kick) * 0.6 + this.kickEnv * 0.6);  // "kick": transient
    bands[4] = Math.max(0, (0.5 - audio) * 2) * 0.6;                           // "low": lugn glöd när tyst, ur vägen när högt
    // DRUM-KIT onset-envelopes: nu FÄRDIGBERÄKNADE i analysern PÅ HOP-TAKT (375Hz)
    // → varje anslag fångas, aldrig missat mellan två render-frames. Effekten är en
    // ren konsument. (Flyttat hit; tau 60/110/150ms bevarade i analyser.ts.)
    // GRAVITATIONS-VU: ljudet knuffar nivån UPP; sen faller den med gravitation.
    // En separat peak-prick håller senaste toppen och sjunker långsamt.
    // Knuffas UPP av låg-enden (kick-anslag + bas), inte av bred-bandsnivån →
    // varje kick är en fysisk knuff uppåt, sen faller den. Litet audio-golv så
    // sustained höga partier håller den delvis uppe.
    const gPush = Math.max(frame.onset.kick, frame.spec.sub, frame.spec.bass * 0.9, audio * 0.4);
    if (gPush > this.gravLevel) { this.gravLevel = gPush; this.gravVel = 0; }   // knuff upp
    else { this.gravVel -= 2.8 * dtSec; this.gravLevel = Math.max(0, this.gravLevel + this.gravVel * dtSec); }
    if (this.gravLevel > this.gravPeak) this.gravPeak = this.gravLevel;
    else this.gravPeak = Math.max(0, this.gravPeak - 0.45 * dtSec);   // peak sjunker långsamt
    {   // GLITTER-ENVELOPER (se types.ts trebleEnv/airEnv): upp direkt, ~120 ms avklingning
      const gk = Math.exp(-dtSec / 0.12), o = frame.onset;
      this.trebleEnv = Math.max(o?.treble ?? 0, this.trebleEnv * gk); this.airEnv = Math.max(o?.air ?? 0, this.airEnv * gk);
    }
    // Warmup-räknare för baslinjen: ackumulera medan aktiv, nollställ vid tystnad.
    if (this.grind > 0.5) this.warmMs += dtSec * 1000; else this.warmMs = 0;
  }
}
