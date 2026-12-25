# Analysatorn - karta

Uppdelad 2026-11-14 (ägaren: "bryt ut del för del, flytta ut alla kommentarer"). Samma beteende som före uppdelningen, bevisat
ruta för ruta. Koden har bara korta etiketter; allt som stod i kommentarerna ligger ordagrant i `<fil>.md` här bredvid.

## Delarna

| fil | klass, fält på analysatorn | vad den gör | steg | rader (2026-12-19) |
|---|---|---|---|---|
| `analyser.ts` | `Analyser` | ordningen: vilka steg som körs, i vilken tråd, ramen ut, delningen snabb/långsam | `process`, `fillFrame` | 708 |
| `analyserFack.ts` | | facken: rattarna, de delade konstanterna, `stabilise`, typerna och facken (`HopOut`; flytten 2026-11-21) | | 196 |
| `analyserProfileBas.ts` | | rattarnas gemensamma värden (12-24); `analyserProfile.ts` per system har bara prefixet och `latgransUrLjudet` | | 60 |
| `analyserClock.ts` | `BeatFeed` | TAKT: kör klockans fyra delar, låtgräns och tystnad (delad 12-25) | `update` | 94 |
| `analyserClockTempo.ts` | `OnsetRing` `ring`, `TempoSearch` `tempo` | TAKT 1: anslagen och tempot | `push`, `tgStep` | 347 |
| `analyserClockPhase.ts` | `PhaseLock` `phase` | TAKT 2: fasen | `onsetStep` | 181 |
| `analyserClockBar.ts` | `BarCount` `bar` | TAKT 3: ettan | `barStep` | 86 |
| `analyserClockTrust.ts` | `BeatTrust` `trust` | TAKT 4: tilliten | `leak`, `kick`, `confidence`, `smooth` | 121 |
| `boundaryDetector.ts` | `BoundaryDetector` | LÅTBYTE: tystnad och låtens form (bara DMX) | `tick`, `pushSpectrum` | 310 |
| `analyserDrop.ts` | `DropDetector`, `drop` | DROP: flanken, slam-kandidaten, minidrop, lyft/nästan-drop/stopp | `dropStep` | 318 |
| `analyserSection.ts` | `SectionTracker`, `sections` | sektioner: block, rang, upprepning, förutsägelse | `sectionHop`, `sectionAggStep` | 315 |
| `analyserSpectrum.ts` | `SpectrumBands`, `bands` | snabba banden per hopp, stor-FFT:ns band, flöde, onsets, trumkittets hi-hat och virvel | `fastBandStep`, `bigStep`, `rates` | 187 |
| `analyserFft.ts` | `SmallFft`, `fft` | lilla FFT:n: fönstrets rms, energi, flöde, kickflöde, centroid (utjämnade), snabba bandens magnitud | `hopStep`, `init` | 120 |
| `analyserLevel.ts` | `LevelTracker`, `levels` | nivå: AGC, tystnad, intensitet, nivåtak och topp-zon | `hopStep`, `rates` | 122 |
| `analyserKick.ts` | `KickDetector`, `kicks` | anslag i snabba vägen och kickens förfining | `hopStep` | 111 |
| `analyserRiser.ts` | `RiserDetector`, `riser` | uppbyggnad: riser och buildUp (låg prio, ägaren 11-14) | `riserStep` | 38 |
| `analyserBass.ts` | `BassTracker`, `bass` | basenergin per slag, basgången | `bassEnergyStep`, `stepBassline` | 68 |
| `analyserCharacter.ts` | `CharacterProfile`, `character` | låtens långsamma karaktärsprofil | `profileStep` | 53 |
| `split.ts`, `slowWorker.ts` | | rörledningen mellan snabba tråden och arbetstråden | | 310 |

En del läser de andra delarnas fack via konstruktorns `r` (ett `<Del>Reads`, t.ex. `SectionReads`: bara det som står där går att nå) och
lämnar ut i sitt eget fack `o` (t.ex. `SectionOut`); facken står i `analyserFack.ts`. Det som står i `<Del>Reads` ÄR delens insignaler.
(Förr `this.a`; borta sedan flytten 2026-11-21.)

## Gå igenom en analys för sig

1. Läs filen (kort, utan historik) och `docs/analysator/<fil>.md` för varför talen är som de är.
2. Kör den ensam på en inspelning - en tappning av insignalerna, sedan uppspelning på en dryg sekund:

       node tools/ensam.mjs tappa drop dropStep tools/ladan-2026-11-13/lang-20261113T160345.wav .arena/tap/drop-160345.tap --ut dropCount,miniDropCount
       node tools/ensam.mjs kor .arena/tap/drop-160345.tap --marks tools/ladan-2026-11-13/lang-20261113T160345.marks-fin.json
       node tools/ensam.mjs kor .arena/tap/drop-160345.tap --set FLANK_ROOF_BEATS=12 --marks ...

   Utan `--set` ska uppspelningen säga IDENTISK med hela analysatorn. `--set` byter en konstant i en tillfällig kopia (src och dist
   rörs inte). Återkoppling genom andra delar följer inte med: bekräfta ett valt värde med en hel körning.
3. Livstecken för alla signaler i ramen (död signal = aldrig ändrad efter insvängningen):

       node tools/livstecken.mjs tools/ladan-2026-11-13/lang-20261113T160345.wav [...]

## Ändra

- Beteendeändringar görs som förr (en i taget, mätt mot samma baslinje). Skriv varför i `docs/analysator/<fil>.md`, inte i koden.
- Ren omflyttning ska bevisas: `bash tools/refaktor/bevis.sh` jämför varje fält i varje ruta mot ett fryst bygge
  (`.arena/ref/dist0`, taggen `backup/fore-uppdelning-20261114`) och DMX-utgångens md5; `bash tools/refaktor/kommentarbevis.sh`
  visar att bara kommentarer/blanktecken ändrats. Bryta ut mer: `tools/refaktor/brytut.mjs` med en fil i `tools/refaktor/delar/`.
- Filerna är gemensamma med lotus-light-link (`pi/src/audio-analyser/`, samma byte, 20 filer i `ANALYSER_SHARED.md5`).
  DMX är källan; lotus portas efteråt. Anteckningarna finns bara här.

## Struket 2026-12-19 (död last, ägaren: "gör dessa rensningar")

- Ramfältet `midHiDb` och bandens `fbDbRaw` (analyser.md, analyserSpectrum.md).
- Sektionens fem särdrag med vikt 0 och upprepningsminnet v2 bakom `SECTION_REPEAT` (analyserSection.md).
- Tempoväxlingen i `boundaryDetector.ts` (boundaryDetector.md).
- Tre profilrader utan läsare i `analyserProfile.ts` (DMX): `SECTION_AGG`, `SIL_CLEAR_PENDING`, `FAST_BANDS`. `SIL_CLEAR_PENDING` stod kvar i väntan på
  ägarens val om nollningen; raden hade ingen verkan (läsaren borttagen 11-12). Lotus profil saknade dem redan.
- Bevisat mot det frysta bygget `.arena/ref/dist-fore-dodlast` (taggen `backup/fore-dodlast-20261219`); `midHiDb` står i provens `BORT`-lista.

## Mätt vid uppdelningen

- 537 981 hopp på tre inspelningar: varje fält i varje ruta lika, odelad och delad analysator; DMX-md5 lika; lotus-bygget lika (odelad).
- Tid per hopp på PC:n oförändrad (66-95 us beroende på last, samma före och efter i varje parvis mätning). EJ mätt på Pi:n.
