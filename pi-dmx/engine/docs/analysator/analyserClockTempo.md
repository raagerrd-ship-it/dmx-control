# analyserClockTempo.ts - TEMPOT, anteckningar

Flyttade ordagrant ur `analyserClock.md` när klockan delades i fyra (12-25). Översikten står där. Nya anteckningar om tempot skrivs här.

Anslagsringen (`OnsetRing`) ligger också här. `RISE_HOPS` hette `FEED_RISE_HOPS`.

## Namnen före 12-25

Anteckningarna nedan använder de gamla namnen. Konstanterna heter som förr.

| förr | nu |
|---|---|
| `onT` | `time` |
| `onV` | `bass` |
| `hiV` | `high` |
| `onPos` | `pos` |
| `onN` | `count` |
| `phV` | `bands` |
| `onHalf` | `halfDone` |
| `onPrev` | `bassPrevious` |
| `hiPrev` | `highPrevious` |
| `phA` | `bandHistory` |
| `phP` | `bandPrevious` |
| `riseDb` | `bassDbHistory` |
| `risePos` | `historyPos` |
| `fullS` | `foldBass` |
| `fullN` | `foldCount` |
| `tgH` | `foldHigh` |
| `tgK` | `lapStep` |
| `tgN` | `foldSize` |
| `tgHalfR` | `foldHalfRatio` |
| `tgAcc` | `memSlow` |
| `tgAccF` | `memFast` |
| `tgAccL` | `memSong` |
| `tgLN` | `songLaps` |
| `tgSw` | `switchLaps` |
| `tgF` | `lapScore` |
| `tgW` | `lapNearTop` |
| `tgQ` | `lapLogScore` |
| `tgD` | `holdEvidence` |
| `tgR` | `holdStep` |
| `tgHl` | `holdLead` |
| `tgLk` | `lockLaps` |
| `tgLkK` | `lockStep` |
| `brkAt` | `breakAt` |
| `brkArm` | `breakArmed` |
| `brkFrom` | `breakFrom` |
| `hvRun` | `voteRun` |
| `hvAge` | `voteAge` |
| `hvVoted` | `voteGiven` |
| `hvKeep` | `voteKept` |
| `hvEver` | `voteEver` |
| `hvT0` | `voteFrom` |
| `hvBest` | `voteFor` |
| `hvSwitches` | `voteSwitches` |
| `octN` | `octaveLaps` |
| `octHi` | `octaveHigh` |
| `octLoN` | `octaveLowLaps` |
| `octR` | `octaveRatio` |
| `pwE` | `simBass` |
| `pwH` | `simHigh` |
| `pwT` | `simTime` |
| `pwPos` | `simPos` |
| `pwN` | `simCount` |
| `pwWn` | `simWindow` |
| `pwDt` | `simHopMs` |
| `pwCand` | `simCandidate` |
| `pwRun` | `simRun` |
| `pwQuietAt` | `simMutedTo` |
| `pwVetos` | `simVetos` |
| `pwFixes` | `simFixes` |
| `tgClear` | `clarity` |
| `tgSwitches` | `tempoSwitches` |
| `sure` | `boundarySure` |
| `first` | `firstPick` |
| `tgScore` | `foldScore` |
| `tgStep` | `searchStep` |
| `peakVote` | `voteTempo` |
| `peakScore` | `voteScore` |
| `pwSib` | `isSibling` |
| `pwCorr` | `simCorr` |
| `pwAt` | `slowAt` |
| `pwSim` | `simScore` |
| `pwJudge` | `simJudge` |
| `pwReal` | `simRepeats` |
| `tgReset` | `reset` |

### FEED_RISE_HOPS

```text
 BASENS STIGNING (STANDARD i ladan 10-27, ägaren: 'ser bra ut'; backup-tagg backup/fore-feed-rise-2026-10-27; gallop-felet i videon 10-26):
 onset.kick är klampad 0/1 (fynd 10-22) och mättar på hela bas-svallet i pumpande musik - vikningen lade då rutnätet där ettorna var
 tätast, mätt +120..170 ms efter kickens ansats (gallop: grupp A tändes +130 ms, B:s 0,75-slag på kicken). Nu viks basens (sub+kick,
 specAbs) STIGNING i dB över FEED_RISE_HOPS hop (omättad, toppar på ansatsen): gridet -32 ms (showLead före), taktKorpus 67,1 -> 83,2 %.
```

### TG_HOLD

```text
 HELA TEMPOOMRÅDET (2026-10-30, ägaren: 'få rutnätet att ha rätt tempo'): effektklockans andra sökcentrum var analysatorns bpm, som
 i en mix står fel länge efter ett låtbyte (tempoMix: rätt 63 %, icke-harmoniskt fel 20 %, lås median 6 s). Nu viks basens stigning
 över ALLA tempon 80-160 (1 %-steg, ett tempo var FULL_EVERY:e hop = ett varv per 0,6 s, minst FULL_MIN_N värden = 3 s ljud); vinnaren
 och dess harmoniska syskon (FULL_SIBLINGS) döms sedan på basens topp x virvelns/diskantens topp (2/3- och 4/3-felen i shuffle) och
 domarens val blir andra sökcentrum (utan topp: analysatorns bpm som förr). Aldrig oktavbyte (80-160 rymmer både slaget och halvslaget:
 en låt på 160 hoppade annars 160 <-> 80), och ett tempo kring andra centrum måste slå klockans eget med FULL_MARGIN (annars hoppar
 klockan mellan harmoniska tvillingar). tempoMix --all (161 klipp, 99 min): klockan rätt 75,8 -> 84,5 %, lås efter låtbyte median
 5,1 -> 2,8 s, rätt inom 5 s 78 -> 127/161, aldrig rätt 9 -> 2, tempohopp inom låt 0,90 -> 0,57/min. taktKorpus (161 klipp var för
 sig): klockan 81,7 -> 91,3 %, tempobyten 1,29 -> 1,20/klipp. Provat och förkastat: marginal 1 (1,23 hopp/min, gridfasen på kvällen
 10-21 95 -> 27 %) och 1,25 (0,95/min, 72 %), bekräftelse två varv, 0,5 %-steg (längre varv), HMM-utjämning av varvets vinnare
 (sämre), samma tempo till analysatorns rutnät (sektion upp 2,6 -> 4,1 s, som 10-29). Analysatorns rutnät orört.
 EN TEMPOSÖKNING (arena tvavagar a1, 2026-11-08; ersätter HELA TEMPOOMRÅDET 10-30 + andra sökcentrumets skanning + klockans egen
 vandring): ETT ackumulerat tempogram i långsamma vägen som klockan läser. Förr sökte tre saker tempo var för sig - helsökningen
 (70 tempon à 1 %, ett varv utan minne, vinnaren flackade 97/145/84/126 mellan varven), andra sökcentrumet (+-2,5 % kring den) och
 klockans egen skanning (+-2,5 % kring sitt tempo var 250 ms, kunde vandra 122 -> 143 på 5 s). Nu: TG_K hypoteser på ett CIRKULÄRT
 log-rutnät över en oktav (80 * 2^(k/TG_K), 0,5 %-steg, 80 och 160 är grannar), TG_PER_HOP per hop (ett varv per ~0,37 s). Poängen per
 hypotes = BASENS vikning x VIRVELNS/DISKANTENS vikning, var och en (topp + värdet ett halvslag efter toppen) / 2 / medel: halvslaget
 (åttondelarna) är beviset som skiljer slaget från 2/3- och 4/3-fantomerna (en fantom har ingen topp mitt emellan sina slag). Poängen
 EMA:as per hypotes (TG_A per varv), vinnaren = tempogrammets topp (parabel i log-rutnätet), klämd till [80, 160). Klockan skannar
 sedan bara fint kring vinnaren (+-1,25 % i 0,25 %-steg) för fas och fintempo. Offline på basens signaler (a1/ev.mjs, 50 klipp + mixen):
 rätt tempo 88,9 -> 99,0 % (klipp) och 88,5 -> 97,8 % (mix), tempobyten i mixen 66 -> 2 (bara basens vikning: 89 / 88 %).
 KRONAN (r0): en annan topp måste slå det regerande tempots poäng med så mycket (r0/verktyg: 1,3 och 1,4 gav ned_s 2,80, 1,35 1,90 - kniveggen).
```

### TG_SIB

På raden: 4:3 och 3:2 i rutnätets steg (TG_K = 139 per oktav)

### TG_WIN_MS, TG_FULL_N, TG_FWIN_MS, TG_FFULL_N, TG_FA, TG_SW_STEPS, TG_SW_N

```text
 TEMPOGRAMMETS FÖNSTER OCH MINNE (a2r entempo): 3,5 s och 0,4 per varv (förr 5 s / 0,21 = ONSET_WIN_MS). Efter en låtskarv tog
 toppen ~4 s att byta (förra låten fyllde fönstret och minnet), mätt på 10 låtpar (a2r/verktyg/par.mjs): lås median 4,1 -> 2,4 s;
 M1 (--mat, snabbt läge när fasträffarna < 0,7 = i praktiken alltid i pop): mix_las 3,49 -> 2,10, mix_hopp 0,10 -> 0,03, låtgränsen 9 -> 11 av 15.
 TVÅ MINNEN I SAMMA SÖKNING (a2f entempo): tempogrammet bär ett LÅNGSAMT minne (5 s / 0,21 = r0: stabil topp -> fasen, gridfel
 r0 15,2 mot a2r 22,1 ms) och ett SNABBT (3,5 s / 0,4 = a2r: låser om på ~2 s efter en skarv). Klockans tempo är alltid det
 långsammas topp; pekar det snabba på ett annat tempo (> TG_SW_STEPS steg, se TEMPOHOPPEN) TG_SW_N varv i följd ersätter
 det snabba minnet det långsamma, så toppen byter direkt; tills det långsamma fönstret är fullt (kallstart, relock vid låtgräns) styr
 det snabba (a2f M1 utan det: upp_s 1,35 -> 2,85 = lang1021-skiftet 2,3 s efter låtgränsen). Samma hypoteser, samma poäng - två EMA:er.
 TEMPOHOPPEN (2026-11-10, lotus i källaren: 125 -> 82-86 -> 125 inom sekunder, tilliten på golvet; backup-tagg backup/fore-tempohopp-20261110):
 bytet krävde förr bara att det snabba pekade ANNANSTANS två varv (0,74 s); kronans marginal gällde bara exakta 4:3/3:2-syskon (±1 %).
 Det snabba minnet (3,5 s) följer fills och breaks, och fantomerna ligger ofta 1,38-1,46 x eller 1-3 % bredvid 3:2: 359 av 528 tempobyten
 i 128 min ljud kom den vägen, de flesta studsade tillbaka. Nu måste det snabba minnets topp slå det regerande tempots poäng i samma
 minne med TG_HOLD (kronan) för ALLA tempon. En ny låt utan låtgräns klarar det: förra låtens poäng dör ur det snabba fönstret på ~3 s.
 Mätt (tools/natt/tempohopp-2026-11-10.md): utflykter (tempot lämnar och kommer tillbaka inom 15 s) 1,45 -> 1,00/min, tid i utflykt 4,6 -> 2,9 %.
```

### TG_NOISE, TG_NB, TG_SW_P, TG_SW_G, TG_HL_A, TG_LOCK_N, TG_LA, TG_KNOWN, SCAN_HOLD

```text
 HÅLLEN TOLKNING EFTER SÄKER LÅSNING (arena klocka2 k4, 2026-11-12; bygger på prov/flerhypotes-fh1-20261110.patch). Klockan har två
 lägen. START (tgR < 0: kallstart, efter låtgräns, tystnad eller ett bevisat byte): dagens snabba väg oförändrad (två minnen, kronan).
 När tempogrammets val stått på samma hypotes (+-2 steg) OCH över brustaket i TG_LOCK_N varv i följd (~3 s = 1-2 takter) är låsningen
 SÄKER och hypotesen blir REGENT (tgR). HÅLLET: alla TG_K hypoteser följs med var sin bevissumma (tgD); varvets bevis = log av poängen i
 det korta fönstret (bästa av grannarna +-TG_NB) minus BRUSTAKET (varvets median + TG_NOISE). Utmanarna summerar sitt bevis från ett
 golv = TG_SW_P + TG_SW_G x regentens HÄLSA (EMA av dess överskott); regenten byts först när en utmanares summa gått om = bevis över
 flera varv (takter), inte en enstaka topp i ett fill. Ett bevisat byte är en NY tolkning/låt: tempogrammet sås ur varvets poäng och
 klockan går tillbaka till START tills nästa säkra låsning. Mätning av bevis över tid, ingen utjämning av det publicerade tempot.
```

### TG_SONG_A

```text
 LÅTENS MINNE (2026-11-13, ägaren: "lös källarväxlingen med Sonos låtgräns"). När värden har en SÄKER låtgräns (an.boundSure: lotus
 spelar ett Sonos-spår som är EN låt) är allt mellan två låtgränser samma låt, och ett nytt tempo utan låtgräns är en annan läsning av
 den - inte en ny låt. Då blir det långa minnet (tgAccL) LÅTENS: medelvärdet av varje varvs poäng sedan låtgränsen, med horisonten
 1 / TG_SONG_A varv (~60 s) i stället för ~9 s, och när det hört lika länge som sin gamla horisont (1 / TG_LA varv) väljer DET tempot.
 Hållet, kronan och de två minnena vilar - de finns för att skilja ny låt från samma, och det har låtgränsen redan sagt. Fintempo,
 oktavkant, topprösten och vittnet går som förr. Utan säker låtgräns (DMX, mixar, radio, tv) är allt som förut.
 HORISONTEN är skyddsnätet: en låt som verkligen byter tempo (eller en mix som värden tagit för en låt) följs efter 30-45 s i stället
 för aldrig (megamixen som EN låt: fel tempo 294 av 600 s utan horisont, 120 s med 60 s, 72 s med 30 s).
 Mätt på källarklippen med Sonos-låtbytena inlagda (11 klipp, 27 min, byten > 4 % utanför låtgräns): alla 2,06 -> 0,60 /min, de 7 som
 återskapar växlingen 3,34 -> 0,85 (30 s: 1,16; 120 s: 0,67; utan horisont: 0,73). Lotus 126 låtar: 117 rätt = oförändrat.
```

### TG_BRK_DB, TG_BRK_MAX_MS

```text
 BREAK OCH DROP ÄR SAMMA LÅT (2026-11-13, ägaren: "vid drop ändras väl aldrig klockan då det alltid är samma låt"). När baskroppen
 ligger DJUPT under sitt tak (an.bodyUnderDb >= TG_BRK_DB: ett riktigt break tar bort basen nästan helt, ett låtbyte bara några dB)
 och tills det långsamma fönstret (TG_WIN_MS) bara rymmer musik efteråt, VÄLJER klockan inget nytt tempo: breakets svaga rytm är
 inget bevis. Minnena fylls på som vanligt och fintempot/rutnätet följer. Högst TG_BRK_MAX_MS i sträck: längre än så är det inget
 break utan en ny låt med tyst början, och då väljer klockan som förut. Hållet armeras först när klockan varit utanför ett break
 efter kallstart eller låtgräns (tgReset), så en ny låt aldrig fryser sin första gissning.
 MÄTT (21 ladinspelningar 10-11, 36 drops utan låtgräns intill; övningsmixen 16 låtar): drops där klockan står fel >= 2 s 13 -> 3,
 tid på fel tempo -8..+10 s runt dropen 10,8 -> 2,7 %; mixen identisk med förut (lås per låt lika). Djupet svept: 8 dB 3,6 % men
 mixens lås 2,8 -> 5,8 s (en ny låt med svagare bas ser ut som ett break), 12: 2,6 % / 3,0 s, 16: 3,3 % (två låtar med baslöst
 intro 13-25 s), 20: 2,3 % (en låt 12 s), 24: 2,7 % utan kostnad, 28: 3,4 %. Längsta håll svept vid 24 dB: 8 s 4,8 %, 16 s 4,0 %,
 30 s 2,7 % (= utan gräns; djupa break före drops varar högst ~17 s + fönstret). Gränsen är bara skydd mot att klockan står kvar
 när basen försvinner länge (taket sjunker 0,15 dB/s).
```

### HV_R, HV_K, HV_N, HV_AGE, TG_OCT_LO, TG_OCT_LO_N

```text
 a3 TOPPRÖSTEN (se peakVote): syskonen, faktor, varv i följd; oktaven under kanten (se tgStep).
```

### PW_RING, PW_WIN_MS, PW_MIN, PW_Q

```text
 TAKTENS SJÄLVLIKHET - ett andra vittne (arena klocka2dmx J1, 2026-11-13). Tempogrammet frågar 'ligger energin PÅ slaget?'. Vittnet
 frågar 'upprepar sig MÖNSTRET när det flyttas 2 och 4 slag?': korrelationen mellan ansatsserien och sig själv förskjuten 2 resp. 4 slag
 av kandidatens tempo, över PW_WIN_MS, basens stigning och diskanten var för sig (fyra tal, summan -4..4). Rätt tempo upprepar sig på
 båda (virveln på 2 och 4, basgången per takt); 4/3-fantomens '2 slag' är 1,5 riktiga slag, 3/2-fantomens '4 slag' är 2,67.
 Vittnet dömer bara mellan klockans tempo och dess SYSKON (4/3, 3/4, 3/2, 2/3), och bara när domen är TYDLIG: den enes mönster finns
 (>= PW_MIN) och är TG_HOLD gånger tydligare än den andres. Sond (joker-sond/analys.py A4, övningsmixen 2230 fönster): tydligt för rätt
 tempo 68,0 %, tydligt för ett syskon 0,04 % (1 fönster), otydligt 32 %; i de 51 fönster där vikningen har fel: 24 tydligt rätt, 0 fel.
 (1) VETO: vill varvets val byta till ett syskon och vittnet är tydligt för regenten står regenten kvar - men bara om regentens mönster
     också finns i fönstrets senare halva (en ny låt i syskonförhållande, övningsmixen 152 -> 102: då är det borta och bytet går som förr).
 (2) RÄTTNING: är vittnet tydligt för ett syskon mot klockans tempo HV_N varv i följd, och tempogrammet inte är säkert på regenten
     (syskonet inom kronans marginal TG_HOLD i det långsamma minnet), byter klockan dit.
 Efter ett tempobyte som INTE är ett syskonbyte (ny låt, låtgräns, kallstart) tiger vittnet i PW_WIN_MS - fönstret rymmer förra takten.
```

### onT

```text
LÖPANDE TAKT: ring med (tid, onset.kick) per hop + vikningens arbetsytor (inga allokeringar per hop)
```

### fullS

```text
HELA TEMPOOMRÅDET: egna vikningsytor, varvets bästa och förra varvets vinnare (fullBpm = andra sökcentrum, 0 = ingen topp)
```

### tgSwitches

På raden: TVÅ MINNEN (a2f)

### tgF

```text
HÅLLEN TOLKNING (k4): varvets poäng (tgF), dess log med grannar (tgW), sorteringsyta (tgQ), bevissumman (tgD), regenten (tgR, -1 = START), hälsan, låsräknaren
```

### brkFrom

På raden: BREAK-HÅLLET: senaste hop djupt borta; armerat; hållets början

### sure

På raden: LÅTENS MINNE: värdens låtgräns är säker (an.boundSure)

### tgLN

På raden: k4b (lånat av k2b): långt minne (~10 s) - har låten hört tempot?

### tempoBpm

```text
 EN TEMPOSÖKNING: tempogrammets vinnare (0 = ingen topp än) - klockans skanningscentrum.
```

### tgClear

```text
 TEMPOTS TYDLIGHET 0..1 (t1f): 1 - näst bästa tempohypotesens poäng / vinnarens, x 3, tak 1 (se tgStep).
```

### hvBest

På raden: a3 TOPPRÖSTEN (hvEver: D1, rösten har bytt sedan låset)

### pwE

```text
TAKTENS SJÄLVLIKHET (J1): egen ring (bas, diskant, tid), fönstret (antal, ms per värde), rättningens kandidat och varv i följd, tystnad till
```

### octHi

På raden: OKTAVKANTEN (r0): halvslagskvotens EMA och läget

### tgScore()

```text
 EN TEMPOSÖKNING: hypotesens poäng = basens x diskantens (topp + halvslaget efter toppen) / 2 / medel, en gemensam vikning av
 ringen (fönstret ONSET_WIN_MS bakåt från now). 0 = för lite ljud.
```
Vid `const S = this.fullS, N = this.fullN, Hs = this.tgH, oT = this.onT, oV = this.onV, oH =...`:

```text
Poängen beror inte på fasen: ringens värden ligger med jämn takt (vartannat hop), så fasen stegas fram med en addition per värde
i stället för t % period på väggklockan (3 x billigare; i realtid är ringens Date.now() dessutom ryckig - hoppens takt är exakt).
```
Vid `let lo = 0, hi = this.onN;`:

```text
n = antal värden inom fönstret (tiderna växer i ringen: binärsökning i st f att räkna)
```

### tgStep()

```text
 EN TEMPOSÖKNING: TG_PER_HOP hypoteser per hop in i tempogrammet; sist i varvet blir toppen klockans centrum.
```
Vid `const sf = this.tgScore(bk0, now, TG_FWIN_MS);`:

```text
snabba minnet först (tgN/tgHalfR ska vara det långsammas efteråt)
```
Vid `if (s > 0) acc[k] = acc[k] < 0 || this.tgN < TG_FULL_N ? s : acc[k] + TG_A * (s - acc[k]);`:

```text
minne först när fönstret är fullt (kort fönster = brusig, långsam-gynnad poäng)
```
Vid `else if (this.brkArm && this.tempoBpm > 0) {`:

```text
BREAK OCH DROP ÄR SAMMA LÅT: inget nytt tempoval
```
Vid `this.brkArm = false;`:

```text
längre än ett break: som förut tills baskroppen varit tillbaka ett fönster
```
Vid `const F = this.tgF, W = this.tgW, Q = this.tgQ, D = this.tgD;`:

```text
HÅLLEN TOLKNING (k4): varvets bevis mot brustaket; med en regent avgör bevissumman bytet
```
Vid `const song = this.sure && this.tgLN * TG_LA >= 1;`:

```text
LÅTENS MINNE väljer: ingen regent, inget snabbt byte
```
Vid `if (Math.min(d0, TG_K - d0) > 2) {`:

```text
bevisat byte: ny tolkning -> tempogrammet sås ur varvets poäng, START-läget tar vid
```
Vid `const r = this.tgR, L = this.tgAccL; let fk = -1, fv = 0; for (let i = 0; i < TG_K; i++...`:

```text
k4b (lånat av k2b) NY LÅT ELLER SAMMA? Snabba minnets byte prövas som förr (TG_HOLD i TG_SW_N varv), men tas bara om utmanarens tempo är
OKÄNT för det långa minnet (< TG_KNOWN x regentens poäng där) = nytt material, inte en annan läsning av samma låt. Då går allt som
förr och START-läget tar vid. En KÄND utmanare (hörd i låten) måste vinna på bevissumman ovan.
```
Vid `if (held || song) {`:

```text
 regenten håller / låtens minne väljer
```
Vid `else if (this.tgN < TG_FULL_N) acc.set(accF);`:

```text
TVÅ MINNEN: tills det långsamma fönstret är fullt (kallstart, efter relock) styr det snabba
```
Vid `else if (this.tempoBpm > 0) {`:

```text
TVÅ MINNEN: det snabba pekar på ett annat tempo -> det ersätter det långsamma
```
Vid `const fc = Math.max(accF[kc0], accF[(kc0 + 1) % TG_K], accF[(kc0 + TG_K - 1) % TG_K]);`:

```text
det regerande tempots poäng i det snabba
TEMPOHOPPEN (11-10): kronans marginal mot ALLA tempon, inte bara syskonen
```
Vid `if (held) { bk = this.tgR; bv = acc[bk]; for (let d = -2, c0 = bk; d <= 2; d++) { const...`:

```text
fintempot: det långsamma minnets topp kring regenten
```
Vid `{ let sv = 0;`:

```text
TEMPOTS TYDLIGHET (t1f): marginalen till NÄST BÄSTA tempohypotes = högsta andra lokala toppen i varvets tempogram (mer än
2 steg från vinnaren, så toppens egen flank räknas inte). Ett enda tydligt tempo -> 1; två lika starka (96 <-> 128,
tempot vandrar) -> 0. Två tredjedelar av vinnarens poäng eller mindre = full tydlighet. Läses av tilliten (updateInner).
(lang1021/lang1011 i f0: tydliga partier 2:a/bästa 0,24-0,50, låtskarvar och vandrande tempo 0,85-0,99.)
```
Vid `if (!held && !song && this.tempoBpm > 0) {`:

```text
KRONAN (r0): det regerande tempot behåller toppen tills en annan hypotes slår det med TG_HOLD (lang1011 490-570 s: 96 <-> 128 = 4:3
varannat varv, kickspärren och grinden bytte med -> sektionerna). Bara om det regerande tempots egen poäng finns (> 0).
```
Vid `const d = ((bk - kc) % TG_K + TG_K) % TG_K, sib = TG_SIB.some((q) => Math.abs(d - q) <=...`:

```text
bara mot ett HARMONISKT syskon (4:3, 3:2 åt båda hållen, i det cirkulära oktavrutnätet): ett annat tempo (ny låt utan låtgräns) tas som förr
```
Vid `if (!held && !song) {`:

```text
SÄKER LÅSNING: samma hypotes (+-2 steg), över brustaket, fullt fönster, TG_LOCK_N varv i följd -> regent
```
Vid `const a = A[(bk + TG_K - 1) % TG_K], c = A[(bk + 1) % TG_K], den = a - 2 * bv + c;`:

```text
parabel i log-rutnätet (cirkulärt)
```
Vid `if (!(t < 80 * TG_EDGE || t > 160 / TG_EDGE)) this.octLoN = 0;`:

```text
OKTAVKANTEN: 80 och 160 är grannar i det cirkulära rutnätet, och vikningen kan inte skilja dem (halvslagsbeviset gynnar 80).
Nära kanten avgör analysatorns oktav (lang1021 = 160: rutnätet på 80 missade varannan ansats; Cody Johnson = 80, analysatorn 104-116).
EN KÄLLA (r0): oktaven avgörs av klockans egen vikning (analysatorns tempo finns inte längre): ligger basens stigning lika starkt
mitt emellan 80-slagen som på dem är pulsen 160 (lang1021: varannan ansats), annars 80 (backbeat: virveln, inte basen, på 2 och 4).
```
Vid `this.octLoN = lo < TG_OCT_LO ? this.octLoN + 1 : 0;`:

```text
D2: halvslaget under kanten i TG_OCT_LO_N varv i följd
brusigt per varv (lang1021 0,5-1,0, Cody Johnson 0,1-0,9): EMA ~3,7 s + hysteres (upp >= TG_OCT_UP, ned < TG_OCT_DN), startläget ur första varvet
```
Vid `t = this.octHi || this.octLoN >= TG_OCT_LO_N ? 2 * lo : lo; }`:

```text
a3 OKTAVEN UNDER KANTEN: båda bänkarnas facit (och lotus BPM_MIN/MAX) bor i [80, 160) - ett slag under 80 finns inte, så ligger
halvslaget tydligt under kanten (< TG_OCT_LO) är pulsen dubbla (lotus 503: 20 'dubbla' 155-159 -> klockan 80,0 = klämd 78,x).
```
Vid `if (pj !== pc && pj !== r0 && this.tgR >= 0) { this.tgR = ((Math.round(Math.log(pj / 80...`:

```text
dmx-1b: vittnets RÄTTNING flyttar också k4b:s regent (annars drar regenten tillbaka klockan nästa varv)
```

### peakVote()

```text
 a3 TOPPRÖSTEN (EN KLOCKA FÖR BÅDA, sammanslagningen av tempovalet - båda signalerna röstar). Tempogrammet (B, rise-vikningen) dömer
 varje tempo på (topp + HALVSLAGET) / 2: halvslaget fäller 4/3- och 3/2-fantomerna (ingen topp mitt emellan), men GYNNAR 3/4-fantomen:
 på 3/4 av tempot landar de riktiga slagen på fyra jämnt fördelade faser (0, 1/4, 1/2, 3/4), så både toppen och halvslaget har slag.
 Lotus 503: klockan föll på 3/4 i 21 låtar där A (kickvikningen: alignScore/UP43, slagets topp och träffar) hade rätt - Klaas Cambodia
 130 -> 97,6 (basens topp 5,7-6,4 x medel på 130 mot 4,7-5,0 på 97,5, diskanten 7,7 mot 6,9). KICKVIKNINGENS RÖST = bara TOPPEN:
 basens topp/medel x diskantens topp/medel på samma ring. Uttalad kvotlogik: syskonen 4:3, 3:4, 3:2, 2:3, 5:4, 4:5 (vikta in i
 [80, 160)) är alla icke-heltalskvoter - de riktiga slagen sprids på 3-8 faser där, så toppen späds ut åt BÅDA hållen (oktaven och
 undertoner ingår inte: där späds toppen inte). Ett syskon tar över tempogrammets val om dess topp-poäng är minst HV_K x valets i HV_N
 varv i följd; det regerande tempot har samma faktor (hysteres). Täta ansatser ger lika toppar = tempogrammet står kvar.
```
Vid `const open = this.hvAge++ < HV_AGE;`:

```text
tempovalet: bara i låsets första HV_AGE varv (kallstart, efter låtgräns/tystnad)
```
Vid `if (!open) {`:

```text
inne i låten: tempoKLASSEN som valdes i fönstret står kvar mot ett syskon tills syskonets topp är HV_K x högre
```
Vid `if (this.hvAge === HV_AGE + 1) this.hvKeep = this.hvEver ? this.tempoBpm : 0;`:

```text
D1: klasslåset bara om rösten faktiskt bytt i fönstret
```
Vid `const v = this.peakScore(c, now) * (this.hvEver && cur > 0 && Math.abs(c / cur - 1) < 0...`:

```text
D1: hysteresen bara efter ett röstbyte
```
Vid `if (this.hvEver && cur > 0 && Math.abs(best / cur - 1) < 0.02) { this.hvRun = 0; return...`:

```text
redan bytt: står kvar (även efter fönstret)
D3: samma tempogramval OCH samma syskon i alla HV_N varv (övergångar där tempogrammet vandrar röstar inte)
```

### peakScore()

```text
 Topp-poängen på bpm: ringens basstigning och diskant (fönstret TG_WIN_MS) viks som i tgScore; basens topp/medel x diskantens
 topp/medel (utan halvslaget). 0 = för lite ljud.
```

### pwSib()

```text
 Är a ett syskon till b (4/3, 3/4, 3/2, 2/3, oktaven bortvikt, +-TG_SNAP)?
```

### pwCorr()

```text
 Seriens likhet med sig själv `lag` värden bort, över fönstret pwWn (Pearson).
```

### pwAt()

```text
 Långsamma minnets poäng kring bpm (+-2 steg, cirkulärt).
```

### pwSim()

```text
 Mönstrets självlikhet 2 och 4 slag bort på tempot bpm, bas + diskant.
```

### pwJudge()

```text
 TAKTENS SJÄLVLIKHET (se PW_RING): varvets val `cand` mot regenten -> klockans tempo.
```
Vid `if (moved && !sib) { this.pwQuietAt = now + PW_WIN_MS; this.pwRun = 0; return cand; }`:

```text
ny takt som inte är en annan läsning: som förr, vittnet tiger
```
Vid `const M = PW_RING - 1; let lo = 0, hi = this.pwN;`:

```text
fönstret: de senaste PW_WIN_MS i ringen
```
Vid `if (sib) {`:

```text
(1) VETO: tempogrammet vill till ett syskon
```
Vid `this.pwWn = lo >> 1; const sN = this.pwSim(reg);`:

```text
... och mönstret finns kvar i fönstrets SENARE halva (en ny låt i syskonförhållande: borta)
```
Vid `let bs = 0, bb = 0;`:

```text
(2) RÄTTNING: klockan står (cand = regenten, fintempot följer); är ett syskons mönster tydligt mot dess eget?
```
Vid `if (bs >= PW_MIN && bs > (sR > 0 ? sR * TG_HOLD : 0) && this.pwAt(bb) * TG_HOLD >= this...`:

```text
tydligt mönster OCH tempogrammet är inte säkert på regenten
```

### TG_Q_SIM, TG_Q_LEAD, pwReal()

```text
BEVISETS KVALITET (a6): klockan byter hållet tempo bara när utmanarens mönster faktiskt upprepar sig i självlikhets-vittnets
senare halva (pwSim >= TG_Q_SIM, samma tal som PW_MIN), eller - utan mönster - när bevissumman leder med ett helt golv
(TG_Q_LEAD, samma tal som TG_SW_P). Skälet: alla tre break-felen på övningen (t.ex. 131 -> 80 bpm en sekund före ett drop)
gick genom det snabba bytet på svagt bevis. Ett fast djup i dB (TG_BRK_DB 24 -> 20/16/12) gav inget netto; kvaliteten gör det.
Utan pwReal: 94,07 (takt 91,7 %). Utan ledningskravet: 95,62. Under 1000 hopp i vittnet svarar pwReal ja (ingen dom utan bevis).
```

### first, TG_FINE_MAX

```text
FÖRSTA VALET (a7): efter start, tystnad eller låtgräns valde klockan ibland en släkting till rätt tempo (105 i st f 141, 85 i st f
97: 3:4 och 3:2) och stod kvar 10-30 s; det hände efter var tredje omlåsning. Medan `first` gäller (tills första säkra låsningen
eller låtens minne tar över) jämför pwJudge kandidaten med sina släktingar (PW_Q) på vittnets senare halva och tar den släkting
vars mönster finns (>= PW_MIN) och är tydligt starkare (TG_HOLD). Utan: 96,49 (låstid 7,7 s).
FINTEMPOTS BAND TG_FINE_MAX = 1,25 % (förr TG_SNAP 3 %): finsökningen får bara flytta tempot så långt från registrets val;
utan: 96,50 (takten utanför låtbytena 96,1 %).
```
