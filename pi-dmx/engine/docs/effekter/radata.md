# radata.ts - anteckningar

Kommentarerna som stod i koden till 2026-12-25, ordagrant, vid deklarationen de stod närmast. **Mycket är historik**: koden och dess korta kommentarer gäller där de säger olika.

## Filhuvudet

```text
RÅ DATA I EFFEKTDELEN (ladan, ritningen steg 9, 2026-11-30): det effekterna läser direkt ur ramens råa ljuddata (frame.level, energy,
spec, onset) ligger HÄR, i effektdelen, och inte i motorklassen (EffectEngine). Planens steg 9: "bassBaseline, punch, band, gravitation,
glitter och `audio` flyttas från motorklassen till DMX-effektdelen. Samma kod, ny plats (samma nivå som lotus accepterar)" - lotus
effekt läser också info.level och banden direkt. Ordagrant flyttat ur effects.ts render(), DMX-md5-identiskt.

Effekten (EffectEngine.render) stegar blocket EN gång per ruta, efter tystnadsgrinden och före vågens fas, och för talen till
effekternas kontext (ctx.audio, ctx.punch, ctx.band, ctx.gravLevel/gravPeak, ctx.trebleEnv/airEnv). I blackout och testläge
stegas det inte (som förr: render slutade före). Ordningen i steget är den gamla:
  AUDIO      klippt nivå (frame.level mot AGC-målet)
  PUNCH      basvallen ur analysatorn (frame.bassSurge) eller kicken utan takt, och avklingningen (120 ms)
  BANDEN     fem band (bass, mid, treble, kick, low) - lampan väljer sitt i effekten (fx.bands)
  GRAVITATION gravitations-VU:n med peak-håll
  GLITTER    diskant- och luftanslagets enveloper (120 ms)

Basgolvet och dunk-ratio (information om låten) räknas i analysatorn sedan 2026-12-25 (analyserBass.ts surgeStep). Gravitationen och
enveloperna formar ljuset och ligger kvar här.
```

## RaData

### audio

```text
 AUDIO (ctx.audio): frame.level normerad mot AGC-målet och klippt 0..1. Läses också av vågens fart, hazer och laser.
```

### band

```text
 BANDEN (ctx.band väljs per lampa ur dessa): 0 bass, 1 mid, 2 treble, 3 kick, 4 low (se BAND_IDX i effects.ts).
```

### punch

```text
 PUNCH MED AVKLINGNING (ctx.punch).
```

### gravLevel

```text
 GRAVITATIONS-VU (ctx.gravLevel/gravPeak) och dess hastighet.
```

### trebleEnv

```text
 GLITTER-ENVELOPER (ctx.trebleEnv/airEnv).
```

### kickAt

```text
 RUTANS TAL FRÅN EFFEKTEN (fält i stället för argument - ett decimaltal som skickas till en metod packas in, GC-jakten 10-16):
 kickAt = senaste kicken (performance.now, effektens lastKickBoost), kickEnv = effektens kick-/taktenvelop, beatOk = tilliten
 till takten > 0,5. Sätts av effekten före steg().
```

### constructor

```text
 Talfälten som decimaltal från start (formen, GC-jakten 10-16; samma som effects.ts doubleFields), värdet orört.
```

### steg()

```text
 En ruta: info = rutans information (frame, klockan), cfg = inställningarna.
```
Vid `const audio = Math.min(1, (frame.level / Math.max(0.15, cfg.detection.autoGainTarget)) ...`:

```text
Normalize against the AGC target so "at target loudness" = full drive —
the AGC otherwise parks the level around ~0.5 and v never reaches 1.
```
Vid `const punchLocked = this.beatOk;`:

```text
"Goa slaget": den utjämnade bas-svallen (över baslinjen) OCH — för LÅG LATENS —
det SNABBA kick-anslaget från 512-detektionen (fyrar direkt vid lastKickBoost,
~15ms tidigare än det utjämnade bandet + onset.kick från dubbel-FFT:n som extra
säkring). Max av dem → punchen sitter på slaget.
LÅST: hjärtslaget ägs av beatPulse (beatEnv) — EN ren puls på slaget.
Den per-slag-bloom som kickfixen väckte la sig som en ANDRA blixt bredvid
(grid vs kick ur fas → dubbel; efter grid-retiming ett snabbt flimmer <75 ms
eftersom beatTick inte sammanfaller EXAKT med beatEnv-toppen) och gjorde
hjärtslaget otydligt. Så: ingen per-slag-bloom när låst — bloomen är kvar
för DROPS (sustained-svallet + dropEnv). Olåst: kicken är enda taktcuen,
behåll bloomen på den. (Ägaren live 2026-09-02: flimmer + otydligt slag.)
```
Vid `const perBeatPunch = punchLocked ? 0 : Math.max(kickHitFast * 0.9, frame.onset.kick * 0...`:

```text
Ogrindad onset.kick fyrar på den RÅA kicken → skulle återinföra dubbeln när
låst. Då äger grid-timade kickHitFast slaget; olåst behålls onset som säkring.
PER-SLAG-PUNCH bara när OLÅST (då kicken är enda taktcuen). Låst → 0, så
beatPulse äger slaget rent. `sustained` (bas-svallet) ligger kvar i båda
fallen → DROPS bloomar fortfarande.
```
Vid `this.punch = Math.max(bassPunch, this.punch * Math.exp(-dtSec / 0.12));`:

```text
Uniform bas-punch borttagen ur master — effekterna äger sitt slag via ctx.punch.
PUNCH MED AVKLINGNING (2026-10-10): bassPunch spikade ruta for ruta och gav fladder rakt in i ljuset (chase 39 -> 4 utan den).
Upp direkt, ~120 ms avklingning - dunken behaller sin skarpa uppgang men blir EN puls i stallet for ett flimmer.
```
Vid `const s = frame.spec;`:

```text
Per-lampa frekvensband (driver aurora/twin + fixture.bands).
NU ur dubbel-FFT:ns separerade, per-band-AGC-spektrum i stället för det grova
512-trebandet → renare, mer musikaliskt per-lampa-svar som alltid nyttjar range.
```
Vid `bands[0] = Math.max(s.kick, s.bass);`:

```text
"bass": låg-end (kick+bas)
```
Vid `bands[1] = Math.max(s.lowMid, s.mid);`:

```text
"mid": röst/synth/virvel
```
Vid `bands[2] = Math.max(s.treble, s.air);`:

```text
"treble": hi-hats/cymbaler/luft
```
Vid `bands[3] = Math.min(1, Math.max(s.kick, frame.onset.kick) * 0.6 + this.kickEnv * 0.6);`:

```text
"kick": transient
```
Vid `bands[4] = Math.max(0, (0.5 - audio) * 2) * 0.6;`:

```text
"low": lugn glöd när tyst, ur vägen när högt
DRUM-KIT onset-envelopes: nu FÄRDIGBERÄKNADE i analysern PÅ HOP-TAKT (375Hz)
→ varje anslag fångas, aldrig missat mellan två render-frames. Effekten är en
ren konsument. (Flyttat hit; tau 60/110/150ms bevarade i analyser.ts.)
GRAVITATIONS-VU: ljudet knuffar nivån UPP; sen faller den med gravitation.
En separat peak-prick håller senaste toppen och sjunker långsamt.
Knuffas UPP av låg-enden (kick-anslag + bas), inte av bred-bandsnivån →
varje kick är en fysisk knuff uppåt, sen faller den. Litet audio-golv så
sustained höga partier håller den delvis uppe.
```
Vid `if (gPush > this.gravLevel) { this.gravLevel = gPush; this.gravVel = 0; }`:

```text
knuff upp
```
Vid `else this.gravPeak = Math.max(0, this.gravPeak - 0.45 * dtSec);`:

```text
peak sjunker långsamt
```
Vid `{`:

```text
GLITTER-ENVELOPER (se types.ts trebleEnv/airEnv): upp direkt, ~120 ms avklingning
```

