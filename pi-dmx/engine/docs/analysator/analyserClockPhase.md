# analyserClockPhase.ts - FASEN, anteckningar

Flyttade ordagrant ur `analyserClock.md` när klockan delades i fyra (12-25). Översikten står där. Nya anteckningar om fasen skrivs här.

`ONSET_BINS` och `ONSET_RING` ligger i `analyserClockTempo.ts`, tillsammans med ringen. Fasdelen tar egna kopior av dem: V8 viker inte in konstanter som importeras ur en annan fil, och de långsammaste
hoppen blev då dyrare (p99 181 -> 245 µs på datorn, med kopiorna 176; `tools/refaktor/hoppmin.mjs`).

## Namnen före 12-25

Anteckningarna nedan använder de gamla namnen. Konstanterna heter som förr.

| förr | nu |
|---|---|
| `foldS` | `foldBass` |
| `foldN` | `foldCount` |
| `phF` | `foldBands` |
| `phC` | `foldMix` |
| `phWt` | `weightNow` |
| `phWb` | `weightBest` |
| `phWc` | `weightUsed` |
| `onNext` | `scanNextAt` |
| `scanC` | `scanIndex` |
| `scanRef` | `scanAnchor` |
| `scanNow` | `scanAt` |
| `scanC0` | `scanBpm` |
| `bestPh` | `bestPhase` |
| `scanFar` | `scanFarBpm` |
| `phLag` | `bandLagMs` |
| `lm` | `memory` |
| `lmTmp` | `memoryCopy` |
| `lmT` | `memoryTime` |
| `lmS` | `memoryScale` |
| `pmM` | `patternMemory` |
| `pmS` | `patternNow` |
| `pmN` | `patternCount` |
| `pmC` | `patternMatch` |
| `pmTo` | `patternHoldTo` |
| `pmR` | `patternShift` |
| `pmHt` | `matchTimes` |
| `pmHc` | `matchValues` |
| `pmHp` | `matchPos` |
| `pmJumps` | `patternJumps` |
| `phFold` | `foldMixed` |
| `onsetStep` | `phaseStep` |
| `pmJump` | `patternJump` |
| `lmClear` | `memoryClear` |
| `lmAt` | `memoryNear` |
| `lmTurn` | `memoryTurn` |
| `lmAdd` | `memoryAdd` |

### ONSET_WIN_MS, ONSET_EVERY_MS, ONSET_BINS, ONSET_RING, ONSET_MIN_PEAK

```text
 LÖPANDE TAKT - RUTNÄTET PÅ LJUDETS SLAG (ägaren 10-19: 'allt i bakgrunden så snabbt som möjligt, effekten får info om exakta
 takten så snabbt det går'). Mätt i bänken (showTight --step 5, pop): kickbandets anslag (frame.onset.kick) är tydligt periodiskt, men
 rutnätets slag låg 40-160 ms fel och gled (tempo 1-1,5 BPM fel) - kick-PLL:en drar 10 % per kick och 'kick' fyrar på kylningens kant.
 Här viks de senaste ONSET_WIN_MS av kickbandets anslag (sedan 10-27 basens dB-stigning, se nedan) var ONSET_EVERY_MS på tempon kring det låsta (+-2,5 %), och rutnätet sätts DIREKT på
 toppen (fas + tempo, slagindex bevaras). Sökningen sker kring rutnätets eget tempo OCH analysatorns (nytt tempo/låt); utan tydlig
 topp (< ONSET_MIN_PEAK x medel) rullar rutnätet vidare som det är. Ersatte kick-PLL:en, TEMPO_PERSIST och fasföljaren (enda vägen).
```

### scanStep

```text
Sökningen sprids över hoppen: ETT tempo per hop (Pi Zero: hela sökningen i ett anrop = 2 ms på PC:n, ~20 ms på Pi:n = stopp i slingan).
```

### onsetStep()

```text
 LÖPANDE TAKT: ett hop av sökningen - vik ringen (fönstret före sökningens start) på nästa tempo; sist läggs rutnätet på toppen.
```
Vid `if (this.scanC > this.scanEnd) {`:

```text
ingen sökning pågår
```
Vid `const cb = this.scanFar > 0 ? this.scanFar : beat.bpm; this.scanFar = 0;`:

```text
k4b BLIPPEN ÖVERHOPPAD: förra sökningens eget tempo låg utanför TG_SNAP från tempogrammets och togs inte (scanFar, se nedan). Den här
sökningen görs precis som den hade gjorts om det tagits - samma tidpunkt, samma centrum - så rutnätet efteråt är detsamma som förr.
```
Vid `if (this.tempoBpm > 0 && Math.abs(cb / this.tempoBpm - 1) > TG_SNAP) { this.scanC0 = th...`:

```text
EN TEMPOSÖKNING: klockan utanför tempogrammets topp -> dit
```
Vid `else if (this.tempoBpm > 0) { this.scanC0 = cb; this.scanStep = 0.005; this.scanEnd = 5; }`:

```text
inom: klockans egen skanning som förr (fas, fintempo; a2r M2: kring tempogrammets topp gav ettan 100 -> 93, gridfel 15 -> 26 ms)
```
Vid `else { this.scanC0 = beat.bpm; this.scanStep = 0.005; this.scanEnd = 5; }`:

```text
tempogrammet nollat (låtgräns): kring klockans tempo (inget andra sökcentrum - EN KÄLLA)
```
Vid `if (t > this.scanNow) continue;`:

```text
kom in efter sökningens start
```
Vid `const score = (mx / mean) * (c === 0 && this.scanStep === 0.005 ? SCAN_HOLD : 1);`:

```text
k4b FINTEMPOTS KRONA: i klockans egen sökning (0,5 %-steg kring sitt tempo) måste ett granntempo passa ansatserna SCAN_HOLD bättre än det
tempo klockan har - annars växlar två lika bra grannar varannan sökning (114,0 <-> 114,6) utan att musiken ändrats. Samma princip som KRONAN.
```
Vid `const a = this.foldMean(mb - 1), cc = this.foldMean(mb), d = this.foldMean(mb + 1), den...`:

```text
parabel genom toppen
```
Vid `if (this.tempoBpm > 0) this.bestBpm = Math.min(159.9, Math.max(80, this.bestBpm));`:

```text
nytt tempo med bevarat slagindex + fas, sedan fasen direkt på toppen (toppen låg på bestPh räknat från sökningens ankare)
```
Vid `if (this.tempoBpm > 0) this.bestBpm = Math.min(159.9, Math.max(80, this.bestBpm));`:

```text
samma oktavfönster som tempogrammet
k4b BLIPPEN ÖVERHOPPAD (k4:s skanningsspärr i ny form; jokern mätte 45 av 59 utflykter som sådana): klockans egen sökning (+-2,5 % kring
sitt tempo, som självt får ligga 3 % från tempogrammets) kunde ta ett tempo 3-5 % från tempogrammets topp; nästa sökning 250 ms senare
hämtade det tillbaka = en 'blipp' på 0,2-0,4 s. Ett sådant tempo tas inte: rutnätet rullar orört till nästa ordinarie sökning, som görs
som om det tagits. (Stryka kandidaterna: hämtningen uteblev, lotus fasmedian 0,91 -> 0,90. Hämta genast: sökningarnas tidpunkter flyttas.)
```
Vid `const shift = ((((beat.anchorMs - ref) % nb) + nb) % nb) / nb;`:

```text
(a8r:s barReset vid > 3 % tempohopp borttagen, a4 entempo: klockan drar inga egna slutsatser om låtbyte - det gör låtgränsen)
```
Vid `const shift = ((((beat.anchorMs - ref) % nb) + nb) % nb) / nb;`:

```text
nya ankarets fas mot sökningens ankare
```

### FRESH_MS, FRESH_TEMPO, JUMP_FRAC, LM_TAU_MS, LM_K, lmAt/lmAdd/lmTurn, freshTo, phWt/phWb/phWc - DET TRÖTTA LÅSET (a3c, inlagt 2026-11-20 d0de317)

Ägaren 11-20: "lägg in a3c". Arenan takt13 a3 (a5:s trötta lås ovanpå a6) med lat dämpning i lmAdd. Fasrättningen var 250:e ms tar ett hopp
på >= JUMP_FRAC (0,12 slag) bara om fasminnet håller med: lm(hoppets fas) x LM_K (1,2) >= lm(nuvarande). Minnet (lm, 48 fack) är a6:s viktade
bandstigning per anslag (vikterna phWc = bästa sökningens bandvikter), vikt mot klockans fas, tau LM_TAU_MS 10 s; tas ett hopp vrids minnet
med (lmTurn). Färskt (FRESH_MS 8 s, freshTo): efter relock, nytt cfg.beat eller tempohopp > FRESH_TEMPO 4 % nollas minnet och alla hopp
passerar. jumpVetos räknar nekade hopp.
Lat dämpning (lmS): tabellen är L x lmS; dämpningen ändrar bara lmS, och lmAt jämförs bara mot lmAt, så skalan tar ut sig. Renormering under
1e-200. Replay byte-identisk med a3 (160345, 193818, 171840, 200719).
Mått: pardom övning +1,32 / mellan -0,41 / kontroll +2,66 (takt FEL 10,3 -> 9,3 %, 193818 par 72 -> 79); dropdom3 identisk; pibudget x0,95-1,02
(körs i workern); lotusbank korpus 476 = 476, syntet 6 = 6, i fas 305 -> 319, motfas 15 -> 17.
Risk: en verklig fasändring utan låtgräns och utan tempohopp > 4 % (beatmatchad övergång med fasförskjutning) tar ~5-8 s att följa i stället
för 0,25 s. Backa: tagg fore-a3c.

### PM_WIN_MS, PM_MIN, PM_GAP, PM_PRE, PM_RAT, PM_JUMP, PM_PRE0/1, PM_HOLD_MS, pmM/pmS/pmJump, pmTo - SAMMA MÖNSTER, FLYTTAT (fas1 f4, inlagt 2026-11-21)

Ägaren 11-21: "lägg in f4". Arenan fas1 (skarvprovet, tools/arena/fasdom.py) mot frågan "något vi kan göra för att minska fasförskjutning".
Ett verkligt fashopp skiljs från en kort falsk topp genom att HELA anslagsmönstret (bandstigningarna per fack, viktade per band) de senaste
PM_WIN_MS 2 s är samma mönster som minnet pmM, bara förskjutet. pmJump korskorrelerar per band mot pmM (vikt = bandets tydlighet) och tar
hoppet direkt om: förskjutning >= PM_JUMP 0,2 slag, bästa korrelation/vikt >= PM_MIN 0,55, marginal mot andra toppen >= PM_GAP 0,2, mönstret
höll i läget 0 för 1-3,5 s sedan (PM_PRE1/PM_PRE0, >= PM_PRE 0,7) och nya toppen >= PM_RAT 0,75 x det, och två fix i rad är överens inom 2 fack.
Efter ett mönsterhopp hålls fasrättningen och phLag stilla i PM_HOLD_MS (= ONSET_WIN_MS, pmTo). Annars gäller a3c:s trötta lås oförändrat.
pmM fylls i lmAdd med samma lata skala som lm, nollas i lmClear (relock, nytt cfg.beat) och vrids i lmTurn. Under freshTo (8 s efter
låtgräns/tempohopp) är pmJump av - den färska vägen gäller där.
Obs: lm och pmM vrids inte vid ett mönsterhopp, så detektorn är i praktiken av ~10 s efter ett hopp.
Mått (fasdom, följtid = första tick efter vilken alla tick inom 4 s ligger inom 0,1 slag): kontroll 193040/193818 inom 3 s 9 -> 60 %,
median 6,48 -> 2,61 s, i fas 84,7 -> 83,6, pardom FEL 13,28 -> 13,57, par 89,0 -> 87,2 (före a3c: 40 %, 3,07 s, 81,7, 13,87, 84,8).
Övning: inom 3 s 8 -> 34 %, median 7,98 -> 4,95 s, pardom identisk (FEL 9,27). dropdom3 identisk, lotusbank lika (motfas 17 -> 18),
pibudget inom bruset. klockdom ej körd (oktoberinspelningarna arkiverade). Replay byte-identisk med .arena/fas1/f4 (193040).
Risk: en DJ-övergång till ANNAN låt har inte samma mönster -> faller tillbaka på a3c (~8 s); halva slag blir inte snabbare; par-marginalen
på kontrollen tunn (87,2 mot spärren 87,0). Backa: tagg fore-fas1.
