# analyserDrop.ts - anteckningar

Kommentarerna som stod i koden fram till uppdelningen 2026-11-14, ordagrant, under den konstant, det fält eller den metod de hörde till.
Koden har bara en kort etikett kvar per deklaration. Nya anteckningar skrivs här, inte i koden.

## Namnen före 12-25

Anteckningarna nedan använder de gamla namnen. Konstanterna och nycklarna heter som förr, och `o` heter nu `out`.

| förr | nu |
|---|---|
| `h` | `hop` |
| `sp` | `spectrum` |
| `lv` | `level` |
| `ri` | `riser` |
| `sc` | `section` |
| `secBodyArmMs` | `bodyReturnAt` |
| `lastGoneSpanMs` | `bodyGoneSpanMs` |
| `lastBodyGoneMs` | `bodyGoneAt` |
| `goneEpisodeMs` | `bodyGoneEpisode` |
| `lastDropRise` | `slamRise` |
| `wasBodyOnset` | `slamOnsetBefore` |
| `dropArmUntil` | `slamArmedTo` |
| `dropArmAt` | `slamArmedAt` |
| `dropArmGoneMs` | `slamArmedEpisode` |
| `bodyHist` | `riseHistory` |
| `bodyHistPos` | `riseHistoryPos` |
| `bodyHistLen` | `riseHistoryLen` |
| `miniGoneMs` | `gapMs` |
| `lastMiniGoneMs` | `gapAt` |
| `lastEpAt` | `gapEpisodeAt` |
| `lastMiniMs` | `miniAt` |
| `miniEp` | `miniEpisode` |
| `miniEpUsed` | `miniEpisodeUsed` |
| `lastShowDropMs` | `dropAt` |
| `fdGone` | `breakS` |
| `fdSpan` | `breakSpanS` |
| `fdQuietAt` | `breakQuietAt` |
| `fdLow` | `flankLow` |
| `fdTop` | `flankTop` |
| `fdT` | `flankTime` |
| `fdV` | `flankValue` |
| `fdS0` | `flankStart` |
| `fdN` | `flankCount` |
| `nearOn` | `nearStarted` |
| `nearB` | `nearFast` |
| `liftLift` | `liftRise` |
| `liftHist` | `liftHistory` |
| `liftW` | `liftPos` |
| `liftN` | `liftCount` |
| `liftHistAt` | `liftSampleAt` |
| `hiFast` | `highFast` |
| `hiNorm` | `highNorm` |
| `hiMid` | `highMid` |
| `mbFast` | `miniBackFast` |
| `mbSlow` | `miniBackSlow` |
| `mbPre` | `miniBackBefore` |
| `mbPeak` | `miniBackPeak` |
| `mbAt` | `miniBackAt` |
| `mbDem` | `seenDemoted` |
| `mbSpaced` | `seenSpaced` |
| `mbStop` | `seenStops` |
| `mbLift` | `seenLift` |
| `mbSec` | `seenSection` |

## Filhuvudet

```text
 DROP-DETEKTORN (utbruten ur analyser.ts 2026-11-14). Baskroppens tak och frånvaro, flanken (full drop), slam-kandidaten, minidrop, klassningen och lyft/nästan-drop/stopp. Körs i långsamma vägen per stor-FFT; läser baskroppen, nivån och klockans tempo ur analysatorn (this.a) och skriver dropCount/miniDropCount m.m.
```

## Toppnivå

### BODY_PEAK_DB

På raden: BRED onset-grind (en ren edge per event)


### DROP_ARM_MS

```text
ARMERAT FONSTER: edgen ARMERAR, fyrningen sker nar fullSlam blir sann inom fonstret (mjuka pop-drops toppar
50-200 ms efter edgen). 0 = bara edge-ogonblicket.
```

### BODY_FAST_S

```text
FYR-LAGG: hela laggen ar bodyFast-filtret (tau 120 ms) som alla tre villkor laser. BODY_FAST_S sveper tau.
```

### DROP_CALM_DB

```text
 STRIKT INTRO (opt-in DROP_CALM_INTRO_STRICT=1, kraver <prefix>DROP_CALM_GATE): i 'intro' fyrar en drop bara efter riser (buildUp >= DROP_CALM_BUILD).
```

### DROP_SHORT_MS

På raden: minsta drop-avstand nar dropen ESKALERAR


### DROP_LONG_MS

På raden: annars maste sa har lang tid ga (mot falska upprepningar)


### DROP_ESCALATE_DB

På raden: tatare drops maste vara TYDLIGT starkare for att fyra


### FLANK_GONE_DB, FLANK_BREAK_S, FLANK_LAND_DB, FLANK_RISE_DB, FLANK_HOLD_S, FLANK_GRACE_S

```text
FULL DROP PÅ FLANKEN (flyttad ur effects.ts 11-09, a3 - historiken: ägarens ladan 10-12..10-30, se git-historiken för effects.ts):
baskroppens topp (bodyFast över FLANK_HOLD_S) har legat >= FLANK_GONE_DB under taket (bodyCeil) i >= FLANK_BREAK_S (eller
>= FLANK_SHORT_S med >= FLANK_SHORT_RISE_DB djup), och fyrar när bodyFast går upp till taket - FLANK_LAND_DB med >= FLANK_RISE_DB
stigning på 0,5 s. Helt tyst (lvlSmooth <= FLANK_SILENT_LV) i breaket = låtlucka, ingen drop. Samma filter som slam-kandidaten
(bodyFast 60 ms, bodyEnv 350 ms, bodyCeil -0,15 dB/s) - förr en egen kopia i effekterna.
```
2026-11-15 kväll, FLANK_LAND_DB 6 -> 1,5 (ägaren: "Lägg in"). Flanken fyrade på basens UPPGÅNG (ofta två slag före taktettan, når -5 dB)
i stället för på den fulla landningen där ägaren hör droppet: i hans genomgång av 193040 kom motorn 0,48-0,79 s för tidigt på 4 av 6 drop
(171840: 0,64 s). Svep på de fem drop-filerna (ägarens fyra genomgångna + 160345), tre starter: 6/4/3 dB -> 6 av 34 rätt, 2 och 1 dB -> 10 av
34, 0 dB -> 7. 1,5 = mitten av platån, fem starter: rätt 6 -> 10 av 34, falska 6 -> 2, minidrop som drop 3 -> 3; 193040 1 -> 4 av 6, 160345
2 -> 3 av 9, inget sämre. Säkerhetstagg: fore-flank-land-1-5.

### FLANK_ROOF_BEATS (BORTTAGEN 2026-11-14 kväll)

```text
BREAK-TAKET (2026-11-14, ur arenan drop1 a7; ägarens facit i ladan 11-13): har basen varit borta i FLANK_ROOF_BEATS slag eller mer
(2 takter, räknat i klockans tempo) är återkomsten en ny sektion som börjar, inte en drop. Mätt på ägarens två markerade inspelningar:
hans egna drop har basen borta högst 6 slag, återkomsterna han INTE kallar drop (omarkerade, "inte drop", låtbyte) minst drygt 8.
Samma dom för tak 6-9 slag. Slam-kandidaten kan fortfarande göra återkomsten till minidrop.
```

BORTTAGEN samma kväll, efter ny musik i ladan (lang-20261114T193040, 4 markerade drop): ägarens drop där kommer efter break på
20-48 slag. Med taket 8 slag: 1 av 4 drop kvar; 24 slag: 2 av 4; 32: 3 av 4; först vid 48 eller mer 4 av 4. Gårdagens falska drop
har break på 12-32 slag, så inget tak går mellan dem. Breakets längd skiljer alltså INTE drop från icke-drop; taket var trimmat på
två inspelningar av samma sorts musik. Utan taket: 4 av 4 på den nya inspelningen (plus två omarkerade, 245 och 316 s), och på
160345 tillbaka till de 10 drop motorn gav före taket (ägarens 1 av 9 där). Vad som skiljer hans drop från andra basåterkomster
är fortfarande olöst; nästa försök döms på fler inspelningar än två.

### SHOW_DROP_GAP_MS

På raden: spärr mellan full drops (ägaren 10-12): flank inom spärren = minidrop (dropSpaced)


### NEAR_RISE_DB, NEAR_DIP_DB, LIFT_DB, STOP_MINI_S

```text
LYFT/NÄSTAN-DROP/STOPP (flyttade ur effects.ts stepLifts 11-09): kroppen 120 ms (nearB), normalnivån 8 s, historik i 25 ms-rutor.
```

### DOUBLE_FROM_START

```text
 Talfält som ska vara flyttal från start (se stabiliseringen i analyser.ts).
```

## DropDetector

### a

```text
 analysatorn som äger den här delen (delade signaler läses via den)
```

### bodyEnv

```text
 BASKROPPEN — (sub+kick+bas)/3, utjämnad. Det är HÄR en drop syns.
 MÄTT över 15 min av ägarens egen musik: `level` ligger i sin övre tredjedel
 67 % av tiden (dynamik p90/p10 = 2.1) — den kan omöjligt peka ut ett särskilt
 ögonblick. Baskroppen ligger högt bara 9 % av tiden (dynamik 5.6). Sång och
 synth håller uppe nivån hela låten; det som FÖRSVINNER i en breakdown och
 SLÅR TILLBAKA i dropen är basen.
 Nivå-baserad zon gav 172 flanker på 15 min (en var 5:e sekund) för ~19 drops.
 Baskropps-zonen ger 46 (en var 20:e sekund) — rätt storleksordning.
```

### bodyFast

```text
 Snabb envelopp (0.12 s) ENBART for stigningstakten. Den langsammare
 bodyEnv (0.35 s) styr tak och franvaro. Blandar man ihop dem dampas
 stigningen och trosklarna slutar motsvara det som mattes i banken.
```

### bodyCeil

På raden: dB


### bodyPeak

På raden: SEG topp (loud-referens i minuter) for landa-hogt


### lastDropRise

På raden: -0 = HeapNumber: Double-falt fran start (typstabilt), beter sig som 0


### bodyHist

```text
 ANSLAGSDETEKTION. En tröskel som ska NÅS korsas först när basen redan
 kommit — uppmätt 2.5 s efter anslaget. STIGNINGSTAKTEN fyrar när den
 börjar: uppmätt 0.1 s. Ringbuffert med 0.5 s historik (förallokerad).
```

### bodyGoneMs

```text
 Ihållande bas-FRÅNVARO. Det som gör en drop till en drop är att basen
 varit BORTA. Utan varaktighetskrav räcker en trumfill, och då är villkoret
 uppfyllt nästan jämt — då blir 8-takters-spärren det enda som begränsar
 takten och detektorn förvandlas till en METRONOM. Uppmätt live: den fyrade
 var 15:e sekund (= spärren) och användarens riktiga drops låg 9-15 s FEL,
 blockerade av den föregående falska avfyrningen.
```

### dropArmGoneMs

På raden: armerat drop-fonster (DROP_ARM_MS)


### calmHoldRise

På raden: DROP_CALM_LAND_MS: kandidat som halls for verifierad landning


### goneEpisodeMs

På raden: (double fran start, se dropArmGoneMs) gone-episodens START (lastBodyGoneMs uppdateras varje hop och duger INTE som id)


### dropCount

På raden: monoton drop-räknare (edge-säker för konsumenter) - full drop på flanken


### dropCand

På raden: slam-kandidaterna (förr dropCount): sektionens drop-evidens och minidrop utan flank


### fdN

På raden: (tid, bodyFast) för toppens fönster


### lastDropMs

På raden: utanfor Smi-intervallet -> Double fran start (typstabilt)


### dropStep()

```text
 Drop-detektionen (baskropp, franvaro, stigning, armering, minidrop, lugn-grind, kick-las, fyrning). Manga kalla grenar: egen funktion sa att en deopt bara kostar den har, inte hetslingan.
```
Vid `const bodyPeek = this.bodyFast;`:

```text
(DROP_PEEK forkastad 09-08: ra-min oppnade falska klassen)   // 0.06 testat men gav falsklarm live utan att fixa beat-lagget (det sitter i lamp-vagen/energin, inte har)
TAKET SJUNKER I dB PER SEKUND, inte i procent. Kroppen ar nu ett dB-tal
(negativt), och "1,5 % av ett negativt tal" gor taket STORRE, inte mindre —
den gamla raden var matematiskt omvand sa fort skalan blev logaritmisk.
```
Vid `this.bodyPeak = Math.max(this.bodyEnv, this.bodyPeak - dtHop * 0.04);`:

```text
~0.04 dB/s ≈ haller loud-referensen i minuter
```
Vid `const flank = this.flankStep(nowWallA, dtHop);`:

```text
EN DROPDETEKTOR: flanken på samma filter (se FLANK_GONE_DB)
```
Vid `if (this.bodyEnv < this.bodyCeil - BODY_GONE_DB) {`:

```text
BAS-FRÅNVARO med VARAKTIGHETSKRAV: under 40 % av taket i ≥2 s i sträck.
FRANVARO = ETT AVSTAND I dB, inte en kvot. En kvot mellan tva logaritmer
betyder ingenting fysiskt.
```
Vid `if (this.bodyGoneMs >= BODY_GONE_MIN_MS) {`:

```text
BODY_GONE_MIN_MS: hur LÄNGE kroppen måste ha varit borta för att räknas
som en riktig breakdown. En 2s sidechain-dipp i en megamix är inte en
drop-förberedelse; en riktig breakdown varar flera sekunder. Env-tunbar
så den kan svepas mot referens offline.
```
Vid `if (this.bodyGoneMs - dtHop * 1000 < BODY_GONE_MIN_MS) this.goneEpisodeMs = nowWallA;`:

```text
NY episod (korsningen), oforandrad tills nasta
```
Vid `const hist = this.bodyHist, HL = hist.length;`:

```text
STIGNINGSTAKT över 0.5 s (ringbuffert, ingen allokering).
```
Vid `{ const pos = this.bodyHistPos, len = this.bodyHistLen; let mn = oldest;`:

```text
MINIMUM UTAN MODULO (a7): fönstret pos-1 .. pos-len läses som högst två raka bitar (var en heltalsdivision per varv,
~188 varv per hop). Samma mängd värden -> samma minimum.
```
Vid `const n1 = len < pos ? len : pos;`:

```text
pos-1 .. pos-n1
```
Vid `for (let j = HL - (len - n1); j < HL; j++) { const v = hist[j]; if (v < mn) mn = v; }`:

```text
resten från slutet
```
Vid `let bodyRise = bodyPeek - riseRef;`:

```text
let: CALMLAND/KICKLOCK bar kandidatens lyft vidare till fyrningen
```
Vid `const landsHigh = bodyPeek > this.bodyPeak - BODY_PEAK_DB;`:

```text
Anslaget: basen stiger snabbt OCH den var nyss borta på riktigt.
TROSKLARNA ar svepta mot 15 min av agarens musik (20 varianter). Ett
STORRE stigningskrav vann i tre av fyra franvaro-varianter — riktningen
ar alltsa robust, aven om decimalerna inte ar det (n=17 referenspunkter).
40 %/2 s slar 30 %/3 s: verkliga drops kommer ofta efter en DELVIS
nedgang, inte total tystnad — 10 av 11 missade drops foll pa just det.
Precision 46 -> 56 %, recall 35 -> 53 %.
MÅSTE LANDA HÖGT, inte bara stiga. bodyRise är i dB, så en liten uppgång från
nära-tystnad (en djup breakdown) ger ett STORT dB-lyft trots att den landar på
en fortfarande LÅG nivå → falsk drop "där energin knappt gått upp" (ägaren i
ladan 2026-09-03). Kräv att kroppen landar inom BODY_PEAK_DB av den senaste
toppen (bodyCeil) — en riktig drop når nästan sitt eget tak; en uppgång i ett
tyst parti gör det inte.
Mot SEGA toppen (bodyPeak), inte snabba taket: en falsk drop i ett tyst parti
landar lagt (fast ~10) medan riktiga landar hogt (fast ~34+); den sega toppen
haller loud-referensen (~44) sa den laga landningen avvisas aven om taket tillf. sjunkit.
```
Vid `const sinceDrop = nowWallA - this.lastDropMs;`:

```text
EN DROP MASTE LANDA I HOG ENERGI. Villkoren ovan tittar bara pa LOKALA
nivasprang (svacka -> topp-zon) och vet inget om var i laten vi ar, sa varje
liten variation i ett tyst parti raknades som en drop.
  MATT: 4.7 drops/minut, varav 71% vid intensitet under 0.45. Uppmatta
  drop-intensiteter: 0.39 0.32 0.81 0.34 0.40 0.37 0.51 - bara EN av sju
  lag i genuint hog energi.
En drop ar per definition ett sprang IN i hog energi, inte bara ett sprang.
intensity ar nu en levande signal (se 4392f61) och raknas fram i samma
funktion, sa gransen kostar ingenting.
TVA VAGAR IN I EN DROP, inte en. Villkoret krävde tidigare att nivan FALLIT
(breakAtMs inom 3.5s) fore zonintradet - alltsa breakdown -> drop. Men en
modern EDM-uppbyggnad STIGER rakt in i dropen utan att forst falla, och da
blockerades den.
  MATT vid atta zonintraden: ett hade energi 1.00 OCH aktiv riser - ett
  solklart drop - men blockerades for att senaste svackan lag 8.0s bort.
Nu racker antingen en svacka (klassisk breakdown) ELLER en riser (modern
uppbyggnad) strax innan. Riser-signalen ar bekraftat levande: den fyrar
9.8% av tiden och buildUp nar 0.61.
ENERGIGOLVET (intensity > 0.45) och svacka/riser-fönstren är BORTA som villkor
sedan flanken flyttades till baskroppen: de mättes fram mot den gamla
nivå-zon-detektorn och grindade signaler som inte längre bär beslutet.
Innan något av dem återinförs måste det mätas om mot bodyOnset.
```
Vid `const sinceDrop = nowWallA - this.lastDropMs;`:

```text
REFRAKTARPERIOD. Det fanns ingen alls: en drop kunde folja pa en annan
inom brakdelen av en sekund. MATT i drop-intervall-loggen: tva av tio
intervall lag pa 0.2 och 0.5 TAKTER, dvs dubbelfyrningar - resten lag pa
8-40 takter. En drop ar en sektionsgrans; tva sadana kan inte ligga en
halv sekund isar. 2s ar valdigt lagt satt mot narmaste akta intervall
(8 takter = ~13s vid 150 BPM), sa den kan inte kapa nagot verkligt.
SPARRAS I TAKTER, INTE SEKUNDER. Musik raknas inte i millisekunder: 2s var
drygt EN takt vid 150 BPM. Uppmatta AKTA drop-intervall lag pa 8-40 takter,
dar 8 var det kortaste. En drop kan alltsa omojligt folja pa en annan inom
8 takter (32 taktslag). Gransen skalar nu med tempot: ~13s vid 150 BPM,
~21s vid 90 BPM.
REFRAKTAR = 32 taktslag (8 takter). MATT: verkliga drop-avstand 8-40 takter.
TESTAT 2026-09-02 att korta till 16: F1 45 -> 33, +50 falsklarm (modern-spar
fyrar flera ggr per drop utan spärren). "Kroppen-var-borta"-kravet racker INTE
som ensamt skydd → spärren behalls. En falsk drop som lasar ute en riktig loses
med BATTRE PRECISION eller energi-gasen, inte med kortare spärr.
DROP-REFRAKTÄR 4 s (ägaren i ladan 2026-09-03: vill ha tätare lamp-drops).
Var 32 taktslag (~15 s). Röken översprutar INTE av detta — den har egen
cooldown (fog.cooldownMs = 30 s) som gatar den oberoende av lampornas drop.
OBS: kortare spärr → fler drops (och fler falska); medvetet val, agaren dömer
live. testDrops-F1 sjunker (spärren gjorde jobb där) men det är sekundärt här.
ESKALERINGS-REFRAKTÄR (ägaren i ladan 2026-09-03, mot falska drops): en drop
strax efter en annan får BARA fyra om den är TYDLIGT STARKARE (större bas-lyft)
än den förra — annars måste 20 s gå. Riktiga drops eskalerar (varje större);
falska är svagare upprepningar och sållas bort. En eskalerande drop (kvällens
stora ögonblick) släpps ändå igenom direkt (ned till 4 s).
```
Vid `const dropSpacingOk = sinceDrop > DROP_LONG_MS || (sinceDrop > DROP_SHORT_MS && stronger);`:

```text
(DROP_UPGRADE_DB matt 09-12, av: risk for dubbelsmall)
RISER-KRAVET AR AVSTANGT — men INTE for att signalen ar dod. Den gamla
motiveringen ("inRiser 0% av tiden, buildUp p99=0.31") mattes mot en
aldre riser-detektor och ar RADERAD som falsk.
  OMMATT mot novelty-baserad novRiser (tools/testDrops.mjs, 8 seeder):
  inRiser 8.8% av tiden, buildUp p50=0.00 p90=0.00 p99=0.42 max=0.85.
  p50/p90=0 ar forvantat — en riser SKA vara sallsynt. I ett brusigt rum
  fyrar den nastan aldrig (0.6%, max 0.04), sa ett hart riser-krav skulle
  sla av drop-detektionen just dar mikrofonen sitter.
Kravet ar fortfarande avstangt: risern lever igen (relativa granser, 2026-11-14)
men ser bara svep, inte breakdowns (drop1: 1 av agarens 6 uppbyggnader).
```
Vid `const bodyOnsetEdge = bodyOnset && !this.wasBodyOnset;`:

```text
FLANKEN TAS PÅ BASKROPPEN, inte på nivån. Nivå-zonen var sann 80 % av tiden
i ägarens musik → dess flanker låg godtyckligt, och 8-takters-spärren blev
i praktiken den som VALDE när en drop fyrade (första flanken efter att
fönstret löpt ut). Uppmätt resultat: 3 träffar av 19, 16 falsklarm.
STIGANDE FLANK: `bodyOnset` är sann KONTINUERLIGT i höga/pumpande partier (basen
dippar och återhämtar ~17 dB varje takt via sidechain → bodyRise ligger konstant
över tröskeln). MÄTT 2026-09-03: många kandidater/sekund. Fyra bara på den FÖRSTA
framen lyftet passerar tröskeln → ett kandidat-event per verkligt lyft, inte per
frame. Då blir eskalerings-/spärr-kravet meningsfullt (jämför distinkta lyft).
```
Vid `if (bodyOnsetEdge && this.goneEpisodeMs !== this.dropArmGoneMs) { this.dropArmUntil = n...`:

```text
Armera bara EN gang per "borta"-episod. Floden vid ARM=300 (36 mot 19 pa referens) kom fran
UPPREPADE aterhamtnings-edges i samma post-breakdown-fonster. Forsta edgen efter en ny
gone-episod armerar (fangar en mjuk drops fordrojda topp); senare edges far bara ogonblicket.
```
Vid `if (MINI_SPACING_MS > 0) {`:

```text
(KICK-FIRST forkastad 09-04: flod pa megamix; [firstkick]-sparet borttaget 09-27.)
MINIDROP-lyftet (se MINI_*). Egen svacka-raknare (kortare/grundare an gone) och egen flank.
```
2026-11-15, EN MINIDROP PER KICK-LUCKA (ägaren: "kör på det", efter miniarenan SE1 där s1, s2, s3 och s4 föreslog det var för sig;
koden är s3:s). Förut räknade svackan "bodyEnv 3 dB under taket i 800 ms" (MINI_GONE_DB/MINI_GONE_MS, borttagna) och uppdaterades
varje hopp, så sidokedjepumpen på varje slag blev en minidrop (26/min i 151659, 231 st). Nu: luckan = flankens 0,6 s-topp (fdTop)
minst FLANK_GONE_DB under taket i MINI_TOPGONE_MS = 250 ms (~2 slag utan kick), och bara första landningen per lucka räknas
(miniEp/miniEpUsed). Droppen orörda. Mätt på ägarens tre genomgångna filer: 151659 26,4 -> 4,9/min, 171840 36,0 -> 1,3/min,
172432 13,9 -> 2,0/min; träffsäkerheten 5/4/8 -> 19/50/41 %, sedda landningar 11/7/34 -> 8/4/26. Ljuset läser inte räknaren
(DMX effects.ts, lotus) - bara inspelningsloggen och domarna. Säkerhetstagg: fore-mini-per-lucka.

2026-11-15, DISKANTVETOT (HI_VETO_DB, hiFast/hiNorm, i dropClassify; ägaren: "ja kör på det diskantveto"; s2:s idé och kod i SE1 fas 2).
En flank som landar medan diskanten (bandDbRaw[6], 2 s-medel) ligger under sitt eget 30 s-medel blir minidrop (dropDemoted). Skälet ur
ägarens 151659: in i en vers ligger diskanten 1,3-3,2 dB lågt, in i hans drop högst 0,4 dB lågt. Flanken själv är orörd - vetot tar bara
bort drop. Mätt (dropdom2 --skak, fem starter): övning 27,7 -> 31,2, kontroll 36,0 -> 38,5, 193040 behåller 4/4. Ägarens tre genomgångna
filer (151659, 171840, 172432): drop rätt 3 -> 3 av 20, falska 9 -> 1, minidrop kallade drop 6 -> 1. Kostnad x1,00. Kvar: flanken hittar
bara 3 av hans 20 drop (breaken i den här musiken ligger 8-12 dB under taket, flanken kräver 10 dB i 4 s).
Vid `const nv = hist[(this.bodyHistPos + HL - 1) % HL]; const mnRef = nv < riseRef ? nv : ri...`:

```text
Samma fönster som riseRef plus det nyss skrivna värdet (minus inget: den äldsta platsen ingår via `oldest`) -> en jämförelse
i stället för en andra genomläsning (a7).
```
Vid `&& (DROP_UNDERPEAK_MIN <= 0 || this.bodyPeak - bodyPeek >= DROP_UNDERPEAK_MIN)) {`:

```text
INTE I TAKET galler aven minidrops (19:19: 'falsk' = minidrop med underPeak 0,6)
```
Vid `if (DROP_TRACE && bodyOnsetEdge && !(dropSpacingOk && fullSlam)) console.log('[dropedge...`:

```text
DMX_DROP_TRACE=1: logga KONSUMERADE edges (kandidat som INTE fyrade) — var ligger kroppen vid
forsta takten? Matdata for DROP_QUALITY_DB pa mjukare material (pop) dar inget referens finns.
```
Vid `const notAtCeil = DROP_UNDERPEAK_MIN <= 0 || this.bodyPeak - this.bodyFast >= DROP_UNDE...`:

```text
INTE I TAKET (opt-in DROP_UNDERPEAK_MIN, ladan 2026-09-29): en drop som fyrar nar kroppen redan ligger vid sin topp (underPeak
0,4/0,8 dB) ar en upprepning av samma small, inte en ny - agarens markeringar: ratta 2,4-6,5 dB, falska 0,4/0,8/2,9. 0 = av.
```
Vid `if (fireNow) {`:

```text
LUGN-SEKTIONS-GRINDEN (se DROP_CALM_GATE). Domen tas per kandidat-hop; den hallna kandidaten (DROP_CALM_LAND_MS) foljs nedan.
```
Vid `if (this.a.dSec === 'intro') strong = this.a.buildUp >= DROP_CALM_BUILD;`:

```text
STRIKT INTRO (ladan 09-24: 'den gjorde fortfarande drop i intro'): landning vid toppen racker inte i intro - bara en riktig riser.
```
Vid `if (this.calmHoldStart > 0) {`:

```text
verifierad landning: kroppen maste ligga kvar vid toppen hela DROP_CALM_LAND_MS
```
Vid `else if (fireNow) this.calmHoldStart = 0;`:

```text
fyrar anda (starkare bevis kom)
```
Vid `if (fireNow) {`:

```text
KICK-LASET (se DROP_KICK_LOCK_MS): kandidaten vantar in forsta kicken, hogst en halv takt / DROP_KICK_LOCK_MS.
```

### dropClassify()

```text
 EN DROPDETEKTOR - klassningen (a3): flanken är full drop (efter spärren), slam-kandidaten utan egen flank inom 2 s är minidrop.
```

### flankStep()

```text
 FULL DROP PÅ FLANKEN (se FLANK_GONE_DB): på dropStep:s egna filter (bodyFast/bodyEnv/bodyCeil), per hop.
```

### liftStep()

```text
 NÄSTAN-DROP, ENERGILYFT, STOPP (a3, förr effects.ts stepLifts): VAD + STYRKA ut i ramen; effekterna avgör reaktionen.
```
Vid `if (now - this.liftHistAt >= 25) {`:

```text
25 ms-rutor AV TID: 60 rutor = dippens botten (1,5 s), 240 = lugnet 6..2 s + lyftet 0,6 s
```
Vid `const near = rise >= NEAR_RISE_DB && dip >= NEAR_DIP_DB && floor > -80 && this.nearB >=...`:

```text
floor > -80: inspelningsavbrott
```


### BUILD_SPACING_MS, buildStartCount (2026-11-15 kväll)

```text
UPPBYGGNADEN som signal (ägaren: "Kör på nästa"; u2:s kod ur arenan UPP1, tre av fyra deltagare rekommenderade den): frame.dropBuildCount (förr buildStartCount; fackets fält heter kvar buildStartCount)
stiger när en kick-lucka börjar (samma lucka som minidroppen, miniEp) om förra luckan började minst BUILD_SPACING_MS före. En källa med
minidroppen. Ändrar inga drop eller minidrop (identiska på fem filer). Ägarens genomgångna filer: 151659 4/5 (34 skickade), 172432 13/16
(54), 171840 4/4 (8), 193040 4/4 (13) - slår vid nästan varje fill, så den är en SIGNAL, inte ett villkor för drop. Ingen effekt läser den
ännu. Delstaten: BS_BUILDSTART (split.ts). Säkerhetstagg: fore-uppbyggnad-signal.
```

## Minidropen efter energin: dropMiniBack (steg 30, ägaren 11-22: "Lägg in")

Förr räknade effektlagret (`effects.ts`, MINIDROP EFTER ENERGIN) själv på `frame.bodyDb` när baskroppen fallit tillbaka efter en minidrop.
Nu gör Drop det (`miniBackStep`, sist i `dropStep`): ett lyft öppnar ett fönster (ny `dropDemoted`/`dropSpaced`/`stopCount`, `liftDb` > 0 på
stigande flank, sektionen -> `high`); `pre` = baskroppens 1 s-medel (fryst i fönstret), toppen på 30 ms-kroppen; `dropMiniBack++` (`UT`, monoton)
när kroppen är under `pre + 0,5 × (topp − pre)`, tidigast `MINI_BACK_MIN_MS` 250, fönstret stängs senast efter `MINI_BACK_MAX_MS` 2000. Effekten
släpper stöten och lyftet när räknaren ändras. Skillnad mot förr: fönstret räknas från analysatorns händelse, inte från effektens avfyrning
(effektens spärrar ser analysatorn inte), och i hoppets takt i stället för renderns. Mätt mot dagens kod: ljusdomaren −0,4 övning / −0,0 kontroll,
dropdomaren 29,3 = 29,3. Omstart: `resume` tar räknaren och händelseräknarna ur storblocket (inget falskt fönster).

## Nyckelknipporna (steg 34, ägaren 11-22: "kör på enligt ditt tycke")

Drop och minidrop är två DÖRRAR med var sin knippa NYCKLAR. En nyckel = ett villkor + en hålltid (nyckeln hålls så länge efter att villkoret
senast gällde), en rad var i `HOLD_MS`; villkoren står i `keysStep`. En dörr öppnas när ALLA dess nycklar hålls (ingen räkning), högst en gång
per händelse: minidroppen per kick-lucka, droppen per break (svackan förbrukas). Öppnas båda samma hopp vinner droppen och stänger minidroppen
för luckan; en minidrop tidigare i samma lucka följs av droppen (uppgradering). Saknas bara en veto-nyckel (LJUD, DISKANT, SPARR) när resten
hålls är händelsen avgjord som förut: DISKANT -> `dropDemoted`, SPARR -> `dropSpaced`, LJUD (tyst break = låtlucka) -> inget.

| nyckel | villkor | hålltid | knippa |
|---|---|---|---|
| LUCKA | flankens 0,6 s-topp >= 10 dB under taket i >= 250 ms | 4 s | drop |
| LUCKA_MINI | flankens 0,6 s-topp >= 8 dB under taket i >= 250 ms (`MINI_GAP_DB`, steg 48; minidropens händelse `miniEp`) | 4 s | mini |
| LYFT | baskroppen (60 ms) >= 10 dB över sitt 0,5 s-minimum | 0 | mini + drop |
| HOGT | baskroppen inom 10 dB från sega toppen | 0 | mini + drop |
| AKTIV | musik i > 2 s | 30 s (tystnaden i breaket nollar activeMs) | mini + drop |
| UNDER | >= 1,5 dB under sega toppen (DROP_UNDERPEAK_MIN) | 0 | mini + drop |
| SVACKA | toppen >= 6 dB under taket i >= 2 s, ELLER UPPBYGGNADEN: diskanten (2 s) >= 5 dB över sitt 30 s-medel OCH >= 2 dB över sitt 6 s-medel (`hiMid`) med obruten bas >= 5 s (steg 37) | 3 s (fillet/luckan före landningen) | drop |
| LANDNING | ANSLAGET (steg 46): den råa baskroppen (stor-FFT:n, utan 60 ms-enveloppen) inom 0,5 dB från taket och 4 dB från sega toppen i 20 ms (`LAND_RAW_DB`, `LAND_PEAK_DB`, `LAND_RAW_MS`); förr 60 ms-enveloppen inom 1,5 dB | 0 | drop |
| STIGNING | >= 12 dB över 0,5 s-minimum | 0 | bara i ramen |
| LJUD | breaket inte helt tyst de sista 8 s (`LJUD_MAX_S`, steg 47) | 0 | drop (veto) |
| DISKANT | diskanten (2 s) >= sitt 30 s-medel | 0 | drop (veto) |
| SPARR | >= 3 s sedan förra drop (steg 36; var 12 s) | 0 | drop (veto) |
| TOPP | taket högst 5 dB under sega toppen (basen har nyss varit full) | 0 | drop (steg 35) |
| UPPBYGGNAD | uppbyggnadens förlopp `buildUp` >= 0,25 (`UPPB_BUILD`, ~0,9 s av uppbyggnadens knippa, analyserRiser) | 3 s (som SVACKA: luckan före landningen) | drop efter uppbyggnad (steg 41) |

Ramen: `dropKeys` = bit per hållen nyckel (bitarna i `K`), `dropNear` bit 1 = minidropens förutsättningar (LUCKA+AKTIV) hålls, bit 2 = dropens
(+SVACKA LJUD DISKANT SPARR): knippan väntar bara på landningen. Dirigenten kan förbereda; analysatorn väljer inget åt den.
Slam-kandidaten (`dropCand`, sektionens drop-evidens) räknas som förut men är ingen dörr längre. Förr: tre minidrop-källor (kick-luckan, flank med
veto, slam utan flank) och flanken 10 dB/4 s (+ 24 dB-undantaget vid 2 s). Mätt (`.arena/nycklar`, ägarens facit, tre starter): drop rätt
10 -> 14 av 34, falska 5 -> 10, tidsfel median övning +350 -> +187 ms, minidrop rätt 32 = 32 av 56 (minidrop totalt 173 -> 139);
ljusdomaren v3 övning +0,0, kontroll +5,2.

### Slingan (en nyckel i taget, `.arena/slinga`, status i `.arena/slinga/status.md`)

- Varv 1 FÖRKASTAT: FULL (drop inom 6 dB från sega toppen vid landningen) ändrade inget: kroppen stiger vidare efter landningen och dörren
  öppnas några hopp senare.
- Varv 2, steg 35 INLAGT: TOPP = taket (sjunker 0,15 dB/s) högst 5 dB under sega toppen (0,04 dB/s). Fångar ett lugnare parti där basen inte
  varit full på länge (taket har hunnit sjunka): 151659 430 och 445 s (taket 5,7 / 7,4 dB under toppen; ägarens riktiga drop högst 3,9).
  Övning falska 8 -> 6, rätt 9 = 9, kontrollen orörd, tidsfel lika.
- Varv 3 FÖRKASTAT: KORT (sista luckan <= 8 s) tog bort 2 falska men gav ljusdomarens latensspärr (t90 30 -> 50 ms, kontrollen); ägaren: falska ner bara om gratis.
- Varv 4 FÖRKASTAT (analys): de riktiga drop som DISKANT stoppar (151659 44, 172432 107, 160345 441, 171840 49, 193040 91) går inte att skilja från de 11
  andra vetade händelserna på diskanten (2 s eller 0,25 s, vid landningen och 1 s efter), underPeak eller sektionen.
- Varv 5, steg 36 INLAGT (ägaren i ladan 19:45: "kanske skall minska avståndet nu dock, då den kan göra en å annan predrop"): SPARR 12 -> 3 s.
  Svep 2/3/4/6 s: 2 och 3 s lika (160345 218 s, 3,6 s efter 214 s, blir drop; 225 s minidrop blir falsk). Övning rätt 9 -> 10, falska 6 -> 7, kontroll lika,
  tidsfel lika. Ljusdomaren övning −2,4 (koreografi −4,5, lampspridning 160345 +8,4 %), ingen spärr; kontroll 0.
- Steg 37 INLAGT (drop-nyckel-arenan 11-22/23, `.arena/droparena`, vinnare d1 "uppbyggnaden"): SVACKA fick ett andra villkor, en RISER: diskanten
  (band 6, 2 s) ligger >= 5 dB över sitt 30 s-medel, STIGER (>= 2 dB över sitt 6 s-medel `hiMid`) och det sker över obruten bas (ingen kick-lucka
  på 5 s). Det är det korta breakets uppbyggnad (svep/virvel 4–6 s, klipps, ~1 s lucka, landning); hålltiden 3 s täcker luckan. Utan riser krävs
  som förr den långa svackan. Alla tre delarna behövs: utan "stiger" släpps 172432 471 (diskanten hög men platt), utan "obruten bas" diskantens
  återkomst efter ett break (172432 259, 160345 350). Analysatorns egen `buildUp`/`inRiser` skiljer inte på materialet (p90 = 0).
  Mätt (dom.py, 3 starter): övning rätt 10 -> 13 av 23 (172432 562/790/838), falska 7 = 7, tidsfel +187 -> +160 ms; kontroll rätt 5 -> 6 av 11
  (193040 262, +0,9 s), falska 2 = 2; minidrop lika (29/49, 3/7). Ljusdomaren övning +0,0, kontroll −0,6, ingen spärr.
  Förkastade i arenan: d4 "toppen tystnar" (band 6–7 faller >= 2,5 dB i breaket; övning 14/23 men 8 falska, kontroll falska 2 -> 3: 171840 250),
  fusionen d1+d4 (övning 15/23, 8 falska; kontroll 3 falska), + d2 "8-takters-frasen" i DISKANT (16/23 men 10 falska), d2 ensam 11/23, d3 refrängen
  ensam 11/23 (dess räddning 838 täcks av d1).
- Steg 41 INLAGT (ägaren 11-23: "Lägg så"): DROP EFTER UPPBYGGNAD är en egen dörr, `DROP_UPP_KEYS` = drop-knippan med UPPBYGGNAD i stället för SVACKA
  (samma minidrop-nycklar, LANDNING, LJUD, DISKANT, SPARR, TOPP). Droppen utlöses när någon av de två knipporna är upplåst; vetot och "händelsen avgjord"
  räknas på den knippa där allt utom vetot hålls (de skiljer bara i SVACKA/UPPBYGGNAD), och båda nycklarna förbrukas vid avgörandet (`keyAt` = -1e12).
  `dropNear` bit 2 sätts av vilken knippa som helst (`DROP_UPP_NEAR`). Bit 12 i `dropKeys` = UPPBYGGNAD. Drop läser `buildUp` från förra hoppet
  (riser körs efter drop). Beteendet är exakt provet s41b (SVACKA || buildUp >= 0,25), dom.py lika tal.
  Mätt (dom.py, 3 starter, mot steg 40): övning rätt 13 -> 15 av 23 (172432 869 och 160345 137, de korta breaken), falska 7 -> 9 (160345 44 inne i ägarens
  uppbyggnad, 478; knapptrycksfil), dropdom3 33,2 -> 34,7, tidsfel +160 -> +125 ms; kontroll 6 = 6 av 11, falska 2,0 -> 2,3 (193040 280 i 1 av 3 starter,
  godkänt av ägaren: "falska drop stör inte i ladan"), dropdom3 52,8 -> 52,6; minidrop lika. Prov som föll: inRiser direkt i SVACKA (33 falska), tröskel 0,2
  (17 falska), 0,3 (räddar inget), DISKANT-vetot släppt efter uppbyggnad (41 falska). De DISKANT-vetade dropen (151659 44, 172432 107, 171840 49, 193040 91)
  har ingen uppbyggnad före (uppbyggnaden kräver själv DISKANT).
- Steg 46 INLAGT (ögonprovet 11-23, ägaren: "en halv/hel takt sent", "hellre fler snabba minidrop än sega riktiga DROP"): LANDNING på anslaget.
  Förr väntade dörren tills 60 ms-enveloppen nått taket - från ett 25 dB-hål tar det 100-190 ms (exponentiell ansats), ibland en halv takt om basen
  kommer i två steg (172432 166: +423 ms). Den råa baskroppen når taket vid ägarens märke (-5..+13 ms i 172432); 20 ms obruten krävs, annars öppnar en
  kort upptaktston (193040 147/190/219: en basstöt 0,9 s före, rå 22,9 mot taket 24,2) dörren för tidigt. Den gamla enveloppvägen finns inte kvar:
  en sen landning blir ingen drop - minidroppen har redan kommit (LYFT+HOGT, ~+30 ms). Sonden och simuleringen: `.arena/ogonprov1123/` (probe.mjs,
  ana1-3.py, sim1.py). Mätt (dom.py, 3 starter, mot steg 45): övning tidsfel median +125 -> +52 ms, > 100 ms sent 73 -> 29 %, rätt 15 -> 14 av 23
  (172432 166 blir minidrop +30 ms), falska 9 = 9; kontroll +105 -> +46 ms, > 100 ms sent 50 -> 0 %, rätt 6 = 6, falska 2,3 -> 3,0 (193040 279 vers: förr
  minidrop på samma hopp); minidrop som kom före droppen i samma lucka försvinner (dropen kommer samma hopp). Prov som föll: rå utan hålltid (kontroll
  3/11, för tidigt på upptakten), råa LYFT/HOGT också (fler för tidiga), 40 ms (falska upp). Ljusdomaren övning +2,4, kontroll +1,9 (lampspridningen
  info enligt ägaren; t90 l193818 30 -> 50 bara i start 0, 3 starter 30/30/10 -> 50/30/10).
- 12-26, UFO (Vigiland, ägarens facit: två drop, "de andra får gärna vara minidrop men inte riktig drop"): båda dropen nekades av TOPP. Taket hade
  sjunkit 8,2 och 5,3 dB under sega toppen i det lugna partiet före. En ensam basduns 7,3 s före andra dropen gav däremot drop, för LANDNING mättes bara mot
  det sjunkna taket. INLAGT: LANDNING kräver också högst 4 dB till sega toppen (`LAND_PEAK_DB`). Saknas bara TOPP när basen når sega toppen väntar
  knippan på ett andra basslag 250 till 700 ms senare, minst 2,5 dB över sega toppen (`AGAIN_*`). Minidropen tänds som förr på första slaget.
  Att bara släppa TOPP gav fyra falska drop till i 151659, och AGAIN_DB 1,5 gav ett.
- 12-27, ägaren i ladan: "1.38 körde den som drop, och 1:46 körde den som drop men en takt sent". Inspelningen: basdunsen 01:38 låg 1,5 dB under sega toppen
  (4 dB släpptes igenom), och `AGAIN_*` väntade 0,3 s på andra slaget 01:46. INLAGT, ersätter `AGAIN_*`: ett basslag minst 3 dB över sega toppen (`OVER_DB`)
  efter ett break är dropen direkt, utan TOPP, UNDER och LANDNING (de riktiga dropen i UFO ligger 4 till 17 dB över). Ett fullt drop kräver annars högst 1,5 dB till
  sega toppen (`FULL_PEAK_DB`). Når landningen inte dit får basen 1 s (`WEAK_MS`), sedan är breaket förbrukat och det blev bara minidrop. Utan den sekunden
  kom 193040 261,89 (ägarens märke) 1,3 s sent, nu 261,94. LAND_PEAK_DB sänkt rakt av gav ett nytt falskt drop i UFO (00:16), för vetot förbrukade inte breaket.
  De fyra märkta: 14 av 25 drop, 2 falska, 28 av 45 minidrop, lika som förut. Marginalen vid 01:38 är liten (1,5 dB).
- 12-27 kväll, UFO en gång till (ägaren: "nu satt den"): 01:38 och 01:46 rätt, men 00:31 blev minidrop och därför 00:46 drop (SPARR hade inget drop att räkna från).
  Partiet före var så lugnt att taket låg 6 dB under sega toppen och luckan (LUCKA) aldrig blev 10 dB djup. INLAGT: ett basslag minst 10 dB över sega toppen (`FAR_OVER_DB`)
  bevisar också LUCKA. 00:31 låg 13,8 dB över. Med 3 dB-gränsen kom ett nytt falskt drop i 151659 (143,95 s, 3,3 dB över).
- 12-26, ägaren: falska minidrop är okej, falska drop inte, riktiga drop ska sitta. Ett kort stopp (under 2 s) i en bas som nyss var full är ingen ny
  början: SPARR är då 20 s i stället för 3 s, och stoppet blir minidrop. Full = taket under 1,2 dB från sega toppen. De tre dropen efter kort break
  och uppbyggnad: falska 0,5 dB (193040 278,96) och 0,6 dB (UFO 241,68), ägarens drop 1,8 dB (172432 868,51). Utan villkoret om full bas blev
  också 868,51 minidrop. Underlaget är bara de tre.
- Steg 47 INLAGT (ögonprovet 11-23 varv 2, tvärstoppet): LJUD räknar tystnaden bara de sista 8 s av breaket (`LJUD_MAX_S`). Förr fällde en
  tystnad var som helst i breaket droppen: 160345 282 är en låtgräns (131 bpm slutar, tyst 262,8-264,8, ny låt 120 bpm) följd av 17 s intro utan bas;
  breaket (27 s) innehöll låtluckan och ägarens drop vetades. Nu: drop +70..+80 ms (knapptrycksfil, filens övriga drop +70..+150). Ägarens regel
  "samma tempo genom tystnaden" provades inte: klockans tillit faller till 0 inom ~5 s utan kick (sonden 257,6-259 s), och tvärstoppet i ladan
  14:52:54 finns inte inspelat. Mätt (dom.py mot steg 46): övning rätt 14 -> 15, falska 9 = 9, tidsfel +52 -> +55 ms (> 100 ms sent 29 -> 27 %);
  kontroll identisk. Ljusdomaren övning -1,5 (l160345: 282 blir drop), kontroll 0,0, ingen spärr.
- Steg 48 INLAGT (ögonprovet 11-23 varv 3, ägaren: minidrop "generöst och snabbt"; ladan 14:53:49 missad med dipp 9,4 dB): minidroppen har en egen
  kick-lucka LUCKA_MINI 8 dB (händelsen `miniEp` räknas på den), dropen behåller LUCKA 10 dB, uppbyggnadens `gap`/`buildStartCount` som förut.
  Mätt (dom.py mot steg 47): drop identisk; minidrop rätt övning 26 -> 28 av 49, kontroll 3 -> 4 av 7, alla minidrop 101 -> 119 / 16,7 -> 20,7
  (falska +16 / +3), tidsfel +27 -> +23 ms (kontroll +38 -> -11). 7 dB gav samma rätt med fler falska. Ljusdomaren övning +1,3, kontroll 0,0, ingen spärr.

## calmHold borta (2026-12-24)

`DROP_CALM_LAND_MS` var 0, så den hållna landningen (`calmHoldStart`, `calmHoldRise`, loggens HALLS/SLAPPT/CALMLAND) kunde aldrig köra.

## Kommentarer före rensningen 12-25

Raderna som de stod, med stegnummer, datum och gamla namn.

```ts
/**  DROP-DETEKTORN (utbruten ur analyser.ts 2026-11-14). Anteckningar (kommentarerna som stod i koden): docs/analysator/analyserDrop.md */
const NEAR_HOLD_N = 20;   // NÄSTAN-DROPEN ÄR EN HÄNDELSE (11-28): dippen ska hålla ~1 slag (20 prov à ~25 ms): golvet = lägsta av toppen över 500 ms, inte dalen mellan två kickar
section:  Ser<'L', 'section', 'section' | 'levelVsHighDb'>;   // sektionen direkt i workern (kedjan steg 6, knut 1)
```
