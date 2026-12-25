# effects.ts - anteckningar

Kommentarerna som stod i koden till 2026-12-25, ordagrant, vid deklarationen de stod närmast. **Mycket är historik**: koden och dess korta kommentarer gäller där de säger olika.

Borttaget som ändå beskrivs nedan: lyft + språng = drop, konsertläget, DROP_LIFT_FLOOR, FULL öppnar riggen, pulshalveringen, DMX_DIM_PULS, lamptrappan, vänteläget, loudness portad från lotus, låtstartens drop-spärr, rökens värmebudget (ligger i output.ts), novelty-detektorn, dramaturgin ur låtminnet, riser-stroben, volymfönstret.

Motsades av koden och är rättat där: pulsen kräver låst takt (inte bara bpm > 40), tillitsgolvet finns inte, effektens nivå normerar, ger grundnivå och dropfärg (trots "TRE STEG FÖR LJUSET"), och uppbyggnaden läser bara `frame.sectionBuildProg`.

## Namnen före 12-25

`effects/takt.ts` (EffektTakt) bröts ut ur effects.ts 12-25. Anteckningarna nedan har de gamla namnen.

| förr i effects.ts | nu i takt.ts |
|---|---|
| stepShowtid | showtid |
| stepBeatClock | klocka |
| stepPuls | puls |
| stepChase | chase |
| stepDropsEffekt | drops |
| rBeatEnv, rBeatMs | beatEnv, beatMs |

## Filhuvudet

```text
Effect engine: consume Frames from the analyser, leave the light (DmxLjus) to the motor. Since ritningen steg 6 (2026-11-30)
output (kedjan/output.ts: golvet mot strobe, writeFixture, kalibreringen, rökmaskinen, testlägena, sändningen) makes the
512-byte DMX universe.

Each fixture in cfg.fixtures gets rendered based on its index. Fixture
channel-layout is honored (RGB / RGBW / dimmer).

LAMPKONTRAKTET (ägaren 2026-11-07): dirigenten (lookvalet, fit.ts), effekterna och motorns steg 1-2 (effektens nivå, kulörtoning,
energi, uttoning) bestämmer fritt hur ljuset ser ut i 0..1 per kanal och lampa. Ingen lampfysik här: kurva/gamma, tak, tändpunkt,
minsta tända nivå, ljusmatchning mellan kulörer och diodgrind finns bara i kedjan/output.ts (efter cfg.fixtures[i].cal). Där motorn menar
ljus (energins DMX-procent, uttoningens tidskonstant) frågar den output per lampa: lampLevel, lampFadeK, keepLit, sameLight.
```

## Toppnivå

### import

På raden: lampans kalibrering (output) + testlägena


### import

På raden: rökbeslutet (knipporna); maskinens gränser i output


### import

På raden: när pulsens slag startar: klockan eller kicken, glidningen emellan (delad med lotus)


### import

På raden: rutans information (INPUT): frame, klockan, kicken


### import

På raden: dirigentens val (ritningen steg 8): looken, paletten, drop- och minidropfönstren


### MINI_LIFT_FALL_MS

```text
 KONSERTLÄGET (DMX_CONCERT=1, ägaren i ladan 2026-10-11: "konsert-mode skall ju vara show, inte lite lätt pulserande i samma färg på alla
 lampor" + "får vi till det så är det det enda mode vi skall ha"): EN brytare = hela konsertpaketet (sektionspalett, frasbyten, lamptrappa,
 kulör per fras, full öppnar 0,6) + dirigenten väljer ALDRIG en enhetlig effekt (UNIFORM: alla fyra lamporna lika, mätt med
 tools/effectDyn.mjs - spridning < 0,1 i båda mixarna). Build-effekterna (stegring, sug, forvarning) är enhetliga med avsikt och får vara kvar.
 MINIDROPS SOM SHOW (agaren 10-11: 'mindre drops ... sa att alla lampor da lyser lika'): hogst en per MINI_GAP_MS (bänken: 11-58/min
 = brus), och minidropen lyfter de TÄNDA lamporna till fullt i sin egen kulör (liftK i effektNiva; släckta förblir släckta - ägaren
 11-01: 'hoppar till och sen tillbaka' när alla fyra gjordes lika, miniColEnv-looken borttagen).
 (LYFT + SPRÅNG = DROP, 10-11 kväll -> 10-12: BORTTAGEN. Ägaren i ladan 10-12 13:13/13:14: 'drop, kunde vart mini', 'fel drop skulle
   vara mini' - båda var lyft+språng-drops (32 dB); 'hellre öka gränsen till riktig drop, bara minidrops kör vidare'. Lyften är minidrops.)
```
På raden: fallet tillbaka efter minidropens lyft (lyftets längd MINI_LIFT_MS och kommentaren ligger i dirigenten, kedjan/dirigent.ts)


### DROP_LIFT_FALL_MS

```text
(EFFEKTEN LEDER/CONCERT_E_FLOOR, VARJE SLAG/CONCERT_BEAT, BASSLAGEN/CONCERT_KICK och BASSLAGEN I ENERGILAGRET/KICK_E borttagna 10-12:
 ersatta av BASENERGIN, se B_CURVE.)
 LYFTETS GOLV (ägaren i ladan 11-01: 'precis efter en drop ... nästan monoton'): lyftet låste energifaktorn på 1 i 8+ s efter dropen, så
 effekter som lever på basen (pulse av, energy på) slutade pulsa. Nu ett golv på 70 %: energin hålls uppe, bastrycket pulsar ovanför.
(DROP_LIFT_FLOOR - lyftet som golv efter en drop - 0 sedan STANDARD 2026-11-08 (drop-trion, förr 0,7), raden borttagen 11-09 som död kod.)
```
På raden: energin glider tillbaka efter dropens lyft (lyftets längd DROP_LIFT_MS och kommentaren ligger i dirigenten, kedjan/dirigent.ts)


### SEC_CEIL, SEC_CEIL_BUILD

```text
 KULÖREN FÖLJER PARTIET (12-16, ägaren valde "Kulören följer partiet"; backup/fore-kulor-parti-20261216): dirigenten ger varje sorts
 parti en kulör ur låtens familj (DmxVal.kulor, stepPalette) och mixedSector utgår från den. Kulörklockan ctx.hueIdx står därför på 0
 (förr KULÖR PER FRAS 10-11: den stegade var 16:e slag oavsett parti). Rörelse och puls följer fortfarande beatIdx.
(FULL OPPNAR RIGGEN / DMX_TIER_OPEN borttagen 10-12: ett golv på energin - sektionstaket och basenergin tar det, se B_CURVE.)
 REFRÄNGEN LYSER STARKAST OCH SLÅR HÅRDAST (ägaren 10-12: "i refräng vill man ha takten så den känns så mycket som möjligt" +
 "lampor skall lysa olika och inte alla vara tända - justera hur vi beräknar ljusstyrkan i sektionerna"). Måttet är den LJUSASTE
 lampan (inte medel över riggen - det belönade att tända fler lampor). Före: toppen ~0,78 i alla sektioner. Nu: tak per sektion
 på den ljusaste lampan (SEC_CEIL vers/intro/break, builden stiger mot SEC_CEIL_BUILD, refräng/drop fullt), djupare taktdipp i
 refrängen (KICK_E_HIGH 0,6) och energigolv 0,8 där (dippen och golvet ersatta av BASENERGIN 10-12, taket kvar). Replay 22 ladan-filer: topp refräng 0,76 / build 0,66 / vers 0,62,
 slagdjup refräng 68 % (djupast), tända lampor oförändrade (2,4). Grundton på mörka lampor och kickblixt på alla förkastade.
```

### import

På raden: rå data i effektdelen (ritningen steg 9): audio, basgolvet, punch, banden, gravitationen, glittret


### doubleFields()

```text
 TALFÄLTEN SOM DECIMALTAL FRÅN START (10-16, GC-jakten): ett fält som startar som heltal (`= 0`) och senare får ett decimaltal byter
 objektets form (V8 'map') - då kastas all optimerad kod som läser objektet ('wrong map'-deopt) och det hände fält för fält, minut för
 minut (render optimerades om 32 ggr på 10 min). Varje talfält skrivs här en gång som decimaltal och tillbaka: formen är rätt från
 början, värdet orört.
```
På raden: ingen effekt: svart (kopieras, muteras aldrig)

Vid `export function doubleFields(o: object): void {`:

```text
(används också av dirigenten, kedjan/dirigent.ts)
```

### import

På raden: ÖVERGÅNGEN MELLAN EFFEKTER: effektramen, samma fil som lotus (ritningen steg 14)


### DmxLjus

```text
 LJUSET SOM EFFEKTEN LÄMNAR (ritningen steg 6, 2026-11-30): motorn för det vidare till heartbeat och output (kedjan/output.ts).
 Samma objekt varje ruta (inget skräp per ruta); talfälten är decimaltal från start (doubleFields).
```

## DmxLjus

### lage

```text
 0 = lamporna (showen), 1 = mörkt (läget blackout), 2 = testläge (output kör det: identifiera, kalibrering, stegtest, walk-test).
```

### n

```text
 Antal lampor (config.ts antalLampor).
```

### rgb

```text
 Färgen per lampa, 0..1 (effektmotorns egen array per lampa, lampRgb).
```

### svart

```text
 Uttryckligt svart per lampa: 1 = lampan släcks nu (heartbeat, uttoningen och golvet börjar om), 0 = vanligt ljus.
```

### snabb

```text
 Effekten bygger på korta blixtar (types.ts fastLight): heartbeat hoppar över hålltiderna.
```

### e

```text
 HEARTBEAT = ENERGIN (ritningen steg 7b, ägaren 11-30: "effekten skall köra fullt, sen heartbeat på output, så vi får med när låten
 går upp och ner i energi"). e per lampa: 1 = energin läggs på (effektens modulate.energy / want.energy), 0 = Nej-vägen.
```

### own

```text
 Effekten äger ljuset (types.ts own): andelen av lampans ljus blir lampans nivå, inget annat läggs på.
```

### m0

```text
 Effektens starkaste kanal per lampa, före energin (keepLit och own).
```

### sprid

```text
 Basspridningen (BASGANG) dämpar lampan: 1 = inte basnotens ledare.
```

### md

```text
 Energins tal för rutan (räknade i effects.ts stepEnergy): md = andel av lampans ljus, bp = basens kropp i kvadrat, grind = ingången
 (0 = avstängd), drive = släckgränsen (tystnad = 0).
```

### mw

```text
 Stunden (bröllopsläget, moment.ts): vikt och ljus per lampa (blandas in efter energin, följer inte släckgränsen).
```

### specialty

```text
 Specialkanalerna (hazer/uv/blinder/strobe/laser/co2).
```

### nu

```text
 Rutans klocka: nu = performance.now(), vagg = Date.now(), dt = rutans längd (s), dtT = show-tidens steg (s, 0 första rutan).
```

### drop

```text
 Kalibreringens tal från effekten: drop = full drop öppnar lampans sista topp. (Sektionens tak och rampen lägger effekten själv
 på färgen sedan ritningen steg 10: LJUSFORMEN.)
```

### rokVill

```text
 Rökbeslutet (rok.ts): knippor som vill röka, och knippor vars anledning finns (bit i = KNIPPOR[i]).
```

## Toppnivå

### INPUT_OFF_MS

```text
HJÄRTSLAGETS FORM, SKALAD MED TEMPOT.
En fast utklingning ger olika känsla i olika tempon: 130 ms är ett tätt dunk vid
159 BPM men en gles blink vid 90. Skalas båda mot taktperioden upptar pulsen samma
ANDEL av takten oavsett tempo (~45 %), och resten är vila — då känns det som att
ljuset följer musiken i stället för att gå i sin egen takt.
Attacken har ett golv och ett tak: under ~30 ms läses den som ett steg (blixt),
över ~70 ms tappar den anslaget.
 TYSTNAD (a7): EN tröskel i analysatorn (frame.silent = level <= cfg.silenceLevel). INPUT_OFF_LEVEL 0,02 borttagen: ingången räknas
 som avstängd när ramen varit tyst så länge -
 ...men först när den legat där så länge — ett break i låten ska inte släcka showen.
```

### BEAT_ATTACK_FRAC

```text
 HARD INGANGSGRANS (agaren i ladan 2026-10-07: "lagsta input till analysatorn ... dar gor vi hard grans som vi kan justera. Inga
 starttider mm"; STANDARD 2026-10-08): analysatorns niva (frame.level) under Slackgransen (/setup) = svart,
 over = tant - direkt. Ingen hålltid, ingen ton in/ut, ingen gain-skalning, och gransens flank startar ingen 'ny lat'
 (gamla grinden med SILENCE_MS/SILENCE_RELEASE_S borttagen). Analysatorn hor fortfarande allt.
```

### BEAT_PREDIP_FRAC

```text
 PRE-DIP: en kort nedgang strax FORE anslaget, sa slaget far nagot att sticka
 upp ur. Uttryckt i TID (andel av takten, klamd) och inte i ramar — den ska
 folja tempot, inte renderns takt. Djupet ar avsiktligt modest: dippen ska
 kannas som andning, inte som ett andra blink.
```

### BEAT_DOWNBEAT_ACCENT

```text
 Ettan i varje fyrtakt pulserar så här mycket starkare än övriga slag.
 25 % är tydligt men inte ett eget effektläge.
```

### EFFECT_HEART

```text
 PULSHALVERINGEN ÄR BORTTAGEN (ägaren i ladan 2026-11-12: 'av'): pulsen och effektklockan går på varje slag, alltid. Förr halverades
 de i lugna partier (frame.intensity under 0,30 i 8 s) och över 170 BPM (kunde aldrig inträffa: klockan ligger i 80-160). Utredningen
 (.arena/pulshalv/RAPPORT.md) visade att regeln hittade lugna partier, inte halvtakt.
 DMX_EFFECT_HEART: skalar effekternas EGNA hjartpuls (c.heart). 1 = som effektfilerna sager, 0 = av (A/B i ladan 09-27).
STANDARD 1,4 sedan 2026-10-06 (live-prov i ladan 22:41, agaren: "mycket battre knyck, satt det som standard").
Bakgrund: nar det additiva hjartslagslyftet togs bort samma kvall foll riggens topp 5-9 % (matt med
tools/riseProbe.mjs: mono 184 -> 168, drift 155 -> 143) och agaren laste det som "riggen ar 100 ms efter".
Fordrojningen var MATT OFORANDRAD (170 -> 170 ms); det var styrkan som foll, inte tidpunkten. Lyftet gav bade
ljus OCH vithet, sa att lagga tillbaka ljus hade tagit tillbaka vitheten. I stallet fordjupas effekternas EGEN
puls: c.heart ger morkare MELLAN slagen, alltsa mer upplevd knyck utan att addera ljus och utan att rora
kuloren - och den bor inne i effekterna, dar agarens kontrakt sager att den hor hemma.
```

### SPREAD_SKIP

```text
 BASGÅNGEN I EFFEKTERNA (STANDARD 2026-11-08, ladan 11-07 'perfekt'; förr PROV DMX_BASGANG; vinnaren i dmx-arenan puls1 = a8 + a7, kontrollmängden +14,1 mot
 basenv: takt +29 %, koreografi +11,6 (jitter lang 33 ms), ljus -11,8 %; ägaren: 'basgång (det man dansar till) skall kännas i ögonen' +
 'inte mer ljus överlag'). Två delar:
 (a8) tryckvåg/gallopp/varannan/duell/tvilling tar slagets STYRKA ur basens kropp (ctx.bassBody = eBass), rutnätet bara VEM och NÄR; de
 uniforma punch/kickEnv-mattorna (lika ljus på alla lampor) borta - se effektfilerna.
 (a7) BASEN SPRIDS i övriga looks: EN lampa leder (förra rutans ljusaste; lika ljusa inom 5 % -> den vars tur det är, en lampa per basnot)
 och står kvar; de andra faller tillbaka MELLAN basslagen: k *= 1 - SPREAD_D * (1 - eBass^2) i energisteget - bara dämpning (golv 0,3,
 aldrig över 1, kulören orörd), uttoningen orörd. Gäller inte a8:s looks (dubbeldämpning släckte off-beat-gruppen).
SPREAD_D (dämpningen) ligger i heartbeat sedan ritningen steg 7b (kedjan/heartbeat.ts).
```
På raden: + labbets favoriter: egen rumslig figur


### MINI_DROP_ENV

```text
 EFFEKTERNAS PULS UR BASEN (PROV 2026-11-07, ägaren: 'basgång (det man dansar till) skall kännas i ögonen' + 'granskade vi inte lågpassfilter
 för effektfiltret'): låst takt ger effekternas puls (c.heart/heartPulse, c.beatPulse, c.kickEnv) ur RUTNÄTET (beatFrac) och punchens per-slag-del
 stängs av - basgången själv når aldrig effekterna. (PROV DMX_FX_BASS/_PUNCH/_CURVE - basens kropp in i pulsen -
 stod på 0 = av och togs bort 11-09.)
 TVAGRUPPERINGEN vaxlar jamn/udda <-> inre/yttre per look och var 32:e slag (av-brytaren DMX_GROUP_ALT borttagen 10-10).
 MINIDROP-REAKTION (agaren 2026-09-12: "minidrops borde markas — effektbyte eller intensitet"): analysatorns
 frame.miniDropCount (monoton) ger look-byte (om looken hallits MIN_HOLD) + en kort stot pa MINI_DROP_ENV av
 en full drop-small (dropEnv), ingen rok, ingen blackout.
```
På raden: 0,35 -> 0,9 STANDARD 2026-10-08 (agaren i ladan; lyfter bara ljusstyrkan, se dropColEnv)


### SHOW_LEAD_DEFAULT

```text
 HELA SHOWENS FÖRSPRÅNG mot musiken — hjärtslag, grid-byten, takträknare.
 Analysatorns eget ankare (`frame.beatPhaseMs`, förr `cfg.beat.anchorMs`) är och förblir sanningen om var
 slaget ligger i LJUDET; den dömer kickar och drops mot det och får aldrig
 förskjutas. Men LJUSET är trögare än ljudet, så allt på showsidan läser klockan
 som om den låg `SHOW_LEAD_MS` fram. Då kommer inte bara pulsen tidigare utan
 också effektbyten och takträknaren — hela riggen känns tightare, inte bara dunken.
 0 = allt exakt på slaget. 50 = hela showen 50 ms före.
 Hjärtslaget lägger dessutom till sin egen attacktid, så dess TOPP landar rätt.
```
På raden: (dirigenten läser takten med samma försprång, kedjan/dirigent.ts)


### HUE_GLIDE_MS

```text
 KULÖRTONING (opt-in DMX_HUE_GLIDE_MS > 0, ägaren i ladan 10-14: "fada snyggt mellan färger hela tiden när det inte skall vara skarpt
 färgskifte" - "vissa gör det snyggt idag ... oftast inte huvudfärgen"). STEG 1 (effektens färg, före energin): byter en TÄND lampa kulör
 glider kulören runt färghjulet (kortaste vägen, aldrig mot vitt) på ~GLIDE_MS; ljusstyrkan är effektens, direkt - attacken och slagen
 rörs inte, och glidkulören har alltid effektens totala ljus (kanalsumman) - går det inte blir bytet skarpt. Skarpt som förr: drop- och minidrop-looken, lampa som var släckt (< 8 % av nya ljuset), vitt (mättnad < 0,5, hsvToRgb snäpper
 ändå) och fastLight-effekter. DMX_HUE_GLIDE_MS=0 = av (som före 10-14).
```
På raden: STANDARD 400 sedan 10-14 (ägaren i ladan: 'känns mer polerat nu', 'gör det till standard direkt')


### PULSE_IDX_INIT

```text
 Sentinel: pulsklockan ännu inte initierad (första framen sätter den utan tick).
```

### LEVEL_RAMP, LEVEL_RAMP_FALL_S

```text
Loudness-portens konstanter = Lotus DEFAULT_CAL (piEngine.js:166-239).
SHAPE-SMOOTHING 25/150 -> 300/350. Ägaren i ladan 2026-09-03: ljuset flimrade på
RÖSTEN — mid+diskant-drivningen (vikt 1.3) följde enskilda sångstavelser (~100-
250 ms). Långsammare smoothing gör loudness till en SEKTIONS-envelope (vers/
refräng, sekundskala) i stället för en stavelse-följare. En refräng gasar fortf.
upp (rise ~1-2 s > 300 ms), men syllaberna medelvärdesbildas bort.
DMX_LIVE_LEVEL (2026-09-21): lotus nivakanal - se blocket i render(). Rattar bara for A/B.
```
På raden: fullt ljus vid 2 x släckgränsen (3 x dämpade versen 40 %, 2 x 19 %, refrängen 3 %); nivån sjunker mjukt på 2 s (se RAMPEN OVANFÖR SLÄCKGRÄNSEN)


### E_NORM_S

```text
 FULL DROP PÅ FLANKEN (STANDARD sedan 10-13 efter ägarens öga i ladan: 'droparna känns bra, på smällen'; DMX_FLANK_DROP=0 = gamla vägen. Infördes 10-12 efter ägarens 'bara var 3:e träffar rätt' och 'hellre öka gränsen till riktig drop,
 bara minidrops kör vidare'). Mätt (tools/dropTiming.mjs + dropTimingStat.mjs, 23 ladan-inspelningar, 141 min): analysatorns drop kräver
 20 dB stigning på 0,5 s och kroppen inom 3 dB från toppen -> den fyrar på DJUPA HACK som återhämtar sig (sidechain-pump, 1 s-avbrott,
 ett pumpslag sekunder efter att takten kommit tillbaka: edgeAgo 13 653 ms), sent på flanken (stigningen når 20 dB först vid toppen) och
 missar drops efter halvtyst break (12-15 dB lyft). Showens drops: 15/46 rätt (33 %), 11 sena, 17 utan baslyft.
 HÄR: motorn själv på frame.bodyDb. Riktig drop = baskroppen (toppen över FLANK_HOLD_S, så pumpande bas räknas som närvarande) har legat
 >= FLANK_GONE_DB under taket i >= FLANK_BREAK_S, och fyrar på FLANKEN: när kroppen (60 ms) går upp till taket - FLANK_LAND_DB med
 >= FLANK_RISE_DB stigning på 0,5 s. Analysatorns drop utan egen flank (inom 2 s) blir minidrop. Bänk: 55 drops (0,39/min), 96 % på
 ihållande baslyft, 43 rätt / 6 sena / 4 tidiga (<= 54 ms) / 2 falska, fördröjning p50 24 ms (var 91). Tidsbaserat (render går 200 Hz live, 40 Hz i bänken).
(FLANK_* - flankens trösklar - flyttade till analysatorn 11-09, a3: EN dropdetektor, frame.dropCount; se analyser.ts FLANK_GONE_DB)
 KORT BREAK MED STOR SMÄLL (opt-in DMX_FLANK_SHORT_S > 0, natt 10-15 ur ägarens 13 markeringar 10-14: 5 av 8 'Drop!' låg på
 analysatorns drop efter bara 1,1-2,0 s basbreak (en takt) med 26-46 dB stigning - 4 s-kravet gjorde dem till minidrop). Ett kortare
 break räcker när breaket är minst FLANK_SHORT_RISE_DB under taket (taket - lägsta kroppen 0,5 s; inte stigningen vid korsningen, som
 beror på renderstegets översläng - live 200 Hz ger mindre än bänkens 40 Hz, mätfälla 46). 0 = av (som före).
 LÅTSTART ÄR INGEN DROP (ladan 10-30: 'den gör nästan alltid en drop när ny låt börjar'): har hela ljudet (frame.level) varit nere på
 brusgolvet någon gång i breaket är det en låtlucka/paus, inte ett basbreak - ingen drop. Bänken 10-11 (70 flank-drops): golvet 0,003 i 5,
 därefter >= 0,007 (riktiga break har kvar resten av musiken). 'Nära släckgränsen' (2 x 0,015) tog bort 43/64 - för grovt.
(SHOW_DROP_GAP_MS 12 s i analysatorn sedan 11-09: flank inom spärren = frame.dropSpaced)
 ENERGIN (agarens modell, STANDARD 2026-10-08 i ladan: "mycket battre nu"): ingangens VOLYM (frame.levelVU, ~200 ms) i dB i ett
 FOLJANDE FONSTER - topp: direkt upp, glider ner; botten: direkt ner, glider upp, tidskonstant E_WIN_S, minst E_MIN_DB brett - sa hela
 0..1 anvands oavsett lat och mixerniva. Direkt upp, E_RELEASE_MS ner, upphojd till E_CURVE (ogat ar logaritmiskt), och blir EN
 dampningsfaktor 0..1 pa effektens RGB - aldrig over 1 (effekten styr max). Drop slapper dampningen. Slackgransen galler for tystnad.
 Ersatte 10-08: sektionsenergin (frame.intensity, for trog: "svanger lite och ratt morkt") och en fast fullniva (passade aldrig).
 10-12: ljuset drivs av BASENERGIN (se B_CURVE). Volymfonstret (eSm, E_WIN_S 10 s, E_MIN_DB 4, tystnad raknades inte) stod kvar bara
 i felsokningsloggen och ar borttaget 11-29 (motorn raknar ingen latinformation; analysatorn ger basen).
(värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
 ENERGIN AGER SPANNET (opt-in DMX_E_NORM_S, ladan 2026-10-09: "mycket mer dynamik i energi-lagret ... jobba mellan 1-95 %"). MATT pa
 ladans inspelningar: vid full energi lyste riggen bara ~20 % - effekternas egen niva efter gamman 2,2 (v 0,5 -> 22 %) och monster med
 slackta lampor - sa energin (som bara far sanka) hade 5 -> 20 % att jobba med, ~2 steg. Med E_NORM_S > 0 skalas effektens bild sa
 dess TOPP (alla lampor, foljd med direkt upp och avklingning E_NORM_S) blir 100 %: slagpulser och skillnad mellan lampor finns kvar,
 kuloren bevaras (alla kanaler lika), och energin ger sedan hela spannet golv+1..95 %. Hogst x E_NORM_MAX. 0 = av.
 OBS: detta LYFTER effektens niva (agarens regel 1) - darfor bara som prov, agaren avgor i ladan.
```
På raden: 0 -> 2 (ladan 10-09, standard 10-10)


### FX_FLOOR

```text
 ENERGIN I DMX-PROCENT (ladan 2026-10-09, STANDARD 10-10). Energin multiplicerades FORE utgangens gamma (2,2), sa kurvan blev i
 praktiken e^(E_CURVE x 2,2) = e^6,6 med kurva 3: energi 0,9 -> ~50 % ljus, 0,7 -> 10 %. Med E_LIN tas gamman ut ur dampningen
 (output.ts lampLevel: md^(1/lampans gamma) fore gamman) - e^E_CURVE blir rak andel av DMX-utgangen.
 GRUNDNIVA MELLAN SLAGEN (opt-in DMX_FX_FLOOR 0..0,8, ladan 2026-10-09: "hoj grundnivan mellan slagen sa pulsen blir grundare").
 En TAND lampa (effektens starkaste kanal > 0) lyfts mot golvet: m' = m + FLOOR x (1 - m) x min(1, m / 0,1) - kulorens forhallanden
 bevaras, en slackt lampa forblir slackt (agaren: "dom far garna slackas om effekten vill det"), och lyftet rampar in under 10 % sa
 en lampa som tonar ut inte hoppar. Lagt efter E_NORM (effektens topp = 1). 0 = av.
```
På raden: 0 -> 0,6 (ladan 10-09, standard 10-10)


### B_SPAN_K

```text
(DMX_DIM_PULS - dimmern pa fullt - forkastad i ogat 10-09, borttagen 10-10.)
 ENERGINS TOPP (DMX_E_TOP 0,5..1, ladan 2026-10-09: "dra upp till 95 % sa energi har nagot att dampa"). Fonstrets tak foljer varje
 enskild ljudtopp direkt, sa ett vanligt starkt parti lag pa e ~0,9 - med kurva 7 bara ~50 % ljus. e / E_TOP (klampat till 1): starka
 partier nar full energi (= effektens 95 %), och kurvan dampar allt under. 1 = som forr.
(värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
 BASENERGIN (ägaren 10-12: "följa basgången mer än diskant. Samma känsla som man får i magen av en sub vill jag ha i ögonen av ljuset.
 De får gärna svänga mycket, bara att sänka taket beroende på var i låten man är" + "kör inte energilagret på två ställen - då dämpas
 allt bara"). MÄTNINGEN LIGGER I ANALYSATORN sedan arenan basenergi 11-11 (frame.bassEnergy/bassEnergyShort: bastrycket med slaget som tidsenhet;
 analyser.ts bassEnergyStep = basens nivå mot frasens/taktens tak över ett fast dB-spann) - här LJUSETS FORM: pulsens dal (B_LO_S,
 B_MIN_SPAN: följer FÄLTET direkt ner och är tillbaka på B_LO_S, så varje bastryck svänger från sin egen dal - hur fort ljuset släpper
 efter ett slag; fade-down låst: aldrig under 0,25 s), E_TOP, uttoningen och kurvan. Förr ett eget fönster här: topp direkt upp, glider ner på E_WIN_S; dal
 direkt ner, glider upp på B_LO_S (1 s) - energin följer bastrycken och basgången över hela skalan i stället för att parkera högt i en
 tät refräng. Minst B_MIN_DB brett, E_TOP, upp direkt / ner E_RELEASE_MS (uttoningen som förr), upphöjd till B_CURVE (3; förr E_CURVE
 10 = nästan av/på). Golvet = "Lägsta nivå" (cfg.energyFloor). Sektionen sätter bara TAKET (secCeil), effekten mönstret, drops och
 minidrops lyfter. ERSATTE (bänk tools/energiMatt.mjs, 23 ladan-filer): konsertgolvet 0,4, refränggolvet 0,8, buildladdningen och
 TIER_OPEN (golv som gjorde energin verkningslös), taktdippen KICK_E/KICK_E_HIGH på kickEnv (dubbel kickmodulering ovanpå effektens
 egen c.heart), SPOT-regeln och UNIFORM:s ovalda par (förbivägar runt energin).
(värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
 PARTIET DÄMPAR NIVÅN (arenan basenergi 11-11, a4:s del i fusionen; ägaren 10-12: "sänka taket beroende på var i låten man är"):
 analysatorn mäter frame.bassLevel = partiets bastak mot refrängens (1 i refrängen, 0,5 = 6 dB under). Ljuset x (1 - B_PART_DIM x
 (1 - bassLevel)): en vers med svagare bas lyser svagare med samma relativa slag. 0 = varje parti fyller skalan (som förr). Nivån
 byts bara MELLAN pulserna (eBass under B_PART_AT) - ett byte mitt i en puls flyttar ljusets topp. Dropläget dämpar inte.
(värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
 LJUSETS SPANN (arenan basenergi 11-11, fusionen): analysatorn mäter basens nivå över BASS_SPAN_DB (36 dB) under taket; ljuset använder
 de översta B_SPAN_DB. 24 = bäst i bänken och på kontrollmängden (+3,4 / +3,3) men riggen mörknar i baslösa partier (megamix släckt
 +1,6 pe); 36 = robustare (+1,9 / +1,5). Låst till 24 sedan 12-14 (provratten DMX_B_SPAN_DB är borta; ögonprovet mot 36 kräver en kodändring här).
```

### BAND_IDX

```text
(värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
 (LAMPKONTRAKTET 2026-11-08: motorn räknar i ANDEL AV LAMPANS LJUS och output.ts översätter per lampa - energins DMX-procent
 lampLevel(fx, md), golvet mot strobe LampGuard (uttoningen och minsta på-tiden är heartbeat: kedjan/heartbeat.ts), minsta tända nivå keepLit(fx), kulörtoningens ljus
 sameLight(fx). Ingen gamma här - se output.ts.)
LOGGEN: index.ts tystar console.log vid start. Periodiska diagnosrader byggs da inte alls (skrapjakten 10-01).
(brytaren under drift: quiet.ts / PUT /api/debug/verbose)
SKRAPJAKTEN 10-01 (render 200 Hz): hjalpare och konstanter som forr skapades PER RENDER (closures, objektliteraler) ligger
har en gang. Samma varden, samma ordning - bara utan allokering i render-loopen.
```

## EffectEngine

### ljus

```text
 Ljuset som render lämnar till motorn (samma objekt varje ruta).
```

### showLead

```text
 Utjamnad tilltro till takten (0..1) — styr beatPulse-djupet.
 Showens försprång i ms — läses ur config varje frame så ratten biter live.
 Försprånget räknas mot rutnätet; effektklockan ligger GRID_EARLY_MS före vikningstoppen (beatClock.ts) -> lika mycket kortare.
```

### lage

```text
SKRAPJAKTEN 10-01: objekt/arrayer som render() fyller i stallet for att skapa nya varje ruta (200 Hz). Lases bara synkront.
 Effekternas önskemål om specialkanaler den här rutan (0..1), högsta bland lamporna. renderLamps samlar, stepSpecial läser.
```

### granne

På raden: placeringen (info.lage, hog, granne)


### lampor

På raden: rutans lampor i riggens ordning (info.lampor), satt först i render


### lastKickSeen

```text
 EDGE-SÄKER KICK. frame.kick är en enframs-boolean på analysatorns 375 Hz
 medan render kör 100 Hz → en direkt läsning missar ~73 % av kickarna.
 Räknaren (info.kicks) matas i INPUT (kedjan/input.ts kick, 375 Hz) och konsumeras som en flank i
 render — samma monotona mönster som frame.dropCount.
```

### showTime

På raden: ackumulerad "show-tid" — accelererar under uppbyggnaden (riser)


### showVel

```text
lotus-porten (se LOCK_BEATS)
```
På raden: extra show-tids-hastighet från bastransienter (akustisk tröghet)


### chasePos

```text
 Chase mode: fixture-index of the currently lit head. Advanced on kick and slow-time.
```

### lastBeatIdx

```text
 Beat clock: last whole-beat index seen (för beatTick-flanken).
```

### beatCounter

```text
 Takt-räknare som effekterna ser (beatIdx): stegar på grid-slaget när BPM är
 låst, annars på verkliga kicks → grid-effekter fryser aldrig utan BPM-lås.
```

### gridK

På raden: EN TAKTRÄKNARE (r0): räknaren följer rutnätets index


### lastPulseIdx

```text
 Monoton pulsklocka (rotfix mot hjärtslags-fladder): pulsens index och paritet
 får bara gå framåt, och tSince hålls icke-avtagande inom en puls, så PLL:ens
 fasrättningar inte kan re-attackera eller flippa pariteten mitt i ett slag.
```

### slag

```text
 PULSENS SLAGSTART (12-19): klockans slag med takt, kickens utan, förskjutningen glider över 5 slag (kedjan/slagstart.ts).
```

### dropPos

```text
 Drops mode: per-lamp fire time + hue; advanced on each beat/kick.
```

### wavePhase

```text
 Wave mode: integrated phase — speed may vary per frame without the
 wave jumping (t*speed would re-scale all elapsed time on every change).
```

### stegHalv

På raden: FART PER PARTI: effekternas stegräknare (se render)


### lampRgb

```text
 STEG 1 forts. - EFFEKTENS NIVA (agaren 2026-10-10: "gor sa effekterna kor ratt"). Delen av effektens ljus som ar gemensam for alla
 effekter: (a) DROP-LOOKEN - kolsvart i den dramaturgiska tystnaden fore smallen (blackout), och vid full drop blandas drops-effektens
 dropfarg per lampa + vit karna i toppen in med dropColEnv; (b) topp-normering - effektens topp over lamporna (foljd E_NORM_S) blir
 100 %; (c) grundniva FX_FLOOR for tanda lampor (slackt forblir slackt); (d) minidrop/nastan-drop lyfter mot fullt med kuloren kvar.
 KULÖRTONING (se HUE_GLIDE_MS): rgb skrivs om på plats; skarp = byt direkt.
 FÄRGBUFFERT PER LAMPA (10-16, GC-jakten): effektens färg kopieras till lampans egen array, så resten av kedjan (effektNiva,
 kulörtoningen, energin, uttoningen) muterar en och samma sorts array (inga 'wrong map'-deopt av blandade array-sorter) och
 effekternas returvärden (färgringen i color.ts) aldrig muteras eller sparas av motorn.
```

### hueGlide()

Vid `if (v - mn < 0.5 * v) { this.glOn[i] = 0; return; }`:

```text
vitt/omättat: som förr
```
Vid `if (Math.abs(dh) < 0.002) { this.glH[i] = h; return; }`:

```text
framme: effektens egen färg, orörd
```
Vid `if (!sameLight(this.lampor[i], rgb, hsvToRgb(this.glH[i], 1, v))) this.glH[i] = h;`:

```text
SAMMA LJUS SOM EFFEKTEN (ägaren 10-14: 'i en effekt påverkade den även energin ... fade är bara när det går'): glidkulören skalas
till effektens kanalsumma efter gamman (det lamporna faktiskt lyser); skulle någon kanal då gå över effektens starkaste kanal går det inte -> skarpt byte som förr.
```
Vid `if (!sameLight(this.lampor[i], rgb, hsvToRgb(this.glH[i], 1, v))) this.glH[i] = h;`:

```text
samma ljus på lampan (output.ts), annars skarpt
```

### effektNiva()

Vid `let m = rgb[0] > rgb[1] ? (rgb[0] > rgb[2] ? rgb[0] : rgb[2]) : (rgb[1] > rgb[2] ? rgb[...`:

```text
(LAMPTRAPPAN borttagen 2026-11-08, ägaren i ladan: 'Bara effekten får som den vill och vi inte gör något annat' - motorn tvingade
 ett lamppar till 0 i low/intro för icke-sparsamma effekter. Dirigentens val av sparsamma looks finns kvar; släcka gör bara effekten.)
```
Vid `if (!toggle && m > 0.001 && m < 1) { const k = (m + FX_FLOOR * (1 - m) * Math.min(1, m ...`:

```text
TOGGLE-EFFEKTER UTAN GRUNDNIVA (ladan 10-10, agaren: parvisa effekter i takt syns inte): golvet lyfte 'av'-gruppen till ~55 % -
parbanken (tools/pairBench.mjs) matte kontrast (max-min)/max 0,03-0,12. Den morka gruppen i en toggle-effekt ska vara mork.
```
Vid `const liftK = this.dropEnv - this.dropColEnv;`:

```text
minidrop/nastan-drop: ljusstyrka mot fullt, kuloren kvar
```
Vid `if (this.dropColEnv > 0.005) this.dropFarg(rgb, ctx.idx);`:

```text
MINIDROPEN TÄNDER BARA DE AKTIVA LAMPORNA TILL FULLT (ägaren i ladan 11-01: 'tänder alla aktiva lampor till fullt istället för att köra
de lika - känns inte naturligt när den hoppar till och sen tillbaka'): liftK ovan lyfter de tända lamporna mot fullt i sin egen kulör,
släckta förblir släckta och mönstret står kvar. (Förr 10-13: alla lampor kopierade den tända lampans kulör, miniColEnv.)
```

### dropFarg()

```text
 FULL DROP: dropfärg per lampa och vit kärna i toppen (ägaren 10-08), blandas in med dropColEnv. Gäller alla lampor, också de som står still (scenicAnchor).
```

### rd

```text
 RÅ DATA I EFFEKTDELEN (effects/radata.ts, ritningen steg 9): audio, basgolvet och punchen, banden, gravitationen, glittret.
```

### rok

På raden: rökbeslutets nyckelknippor (rok.ts); maskinens gränser i output (kedjan/output.ts RokMaskin)


### rInputGate

På raden: RUTANS TAL (se EN KLOCKA PER RUTA): fält i stället för argument - ett decimaltal som skickas till en metod packas in (GC-jakten 10-16)


### buildProg

På raden: BUILD SOM HÅLLER OCH LANDAR


### miniColEnv

På raden: MINIDROPS SOM SHOW: minidropens kulör (minidropens fönster är dirigentens, kedjan/dirigent.ts)


### dropEnv

På raden: drop-envelope: full attack → håll → mjuk fade


### dropColEnv

På raden: BARA full drop: dropfarg + vit karna (minidrop/nastan-drop lyfter bara ljusstyrkan)


### spreadM0

På raden: ENERGIN (se B_CURVE); spreadM0 = BASGANG


### belowSince

På raden: tystnadsgrindens klocka (glitter-enveloperna och punchen ligger i effektdelen, effects/radata.ts)


### glOn

På raden: KULÖRTONING per lampa (visad kulör, förra ljuset)


### ram

På raden: ÖVERTONING MELLAN EFFEKTER: effektramen (se stegets kommentar vid EFFECT_MAP.get); en utgående look under 0,1 % släpps


### blackAt

På raden: uttryckligt svart per lampa (se SVART = SLÄCKT)


### inputLowSince

```text
TERMISK BUDGET. En fast cooldown vet inte skillnad på en 0.5s-puff och en
3s-puff — den räknar TIDEN MELLAN, inte ARBETET. Ibiza LSM1500PRO orkar
40–50 s sammanhängande rök innan värmeblocket måste hämta igen, så vi för
ett värmekonto i millisekunder: det fylls medan den rökar och rinner av i
vila. Då kostar en lång puff mer än en kort, precis som i fysiken.
→ 1 s rök ≈ 6,7 s återhämtning
(själva starttiden bor i cfg.fog.warmStartMs → överlever omstart)
NOVELTY-UPPBYGGNADS-DETEKTOR: spektral novelty leder dropen (mätt validerat).
(DRAMATURGI UR LÅTMINNET - mem*-fälten - borttagen 11-09: latminnet togs ur driften 09-23 och fälten sattes aldrig.)
LÅTSTART: tona in, och tig om drops.
En låt börjar aldrig i fullt ljus — introt är låtens tystaste parti och
publiken ska mötas av något som växer, inte av en vägg. Och en "drop" i de
första sekunderna är nästan alltid att LJUDET slogs på, inte att musiken
gjorde något: nivån går från noll till full på ett ögonblick, vilket är
exakt vad en drop-detektor letar efter.
(songStartAt/noteSongStart/START_DROP_MUTE_MS och DMX_DROP_SONG_HOLD_S borttagna 10-16: noteSongStart anropades aldrig, spärren var
 standard 0 - ägaren 10-11 'inga timrar på riktig drop'.)
```
```text
(GRAVITATIONS-VU:n - gravLevel, gravVel, gravPeak - ligger i effektdelen sedan ritningen steg 9, effects/radata.ts.)
 Silence gate: fade the whole rig to black when no music plays.
```
På raden: väggklocka: sedan när nivån legat under gränsen


### inputOff

På raden: ingången bedöms avstängd → riggen mörk


### rMw

På raden: BRÖLLOPSLÄGET (moment.ts): stundens vikt denna ruta, 0 = fest orörd


### darkForMs()

```text
 Hur länge riggen varit mörk av tystnad (ms sedan nivån föll under släckgränsen och grinden stängt), 0 = inte mörk. Läses av
 gcDark.ts efter sändningen - påverkar inte ljuset. (10-18)
```

### ANCHOR_MODES

```text
 LEVER MEN HÖR INGENTING. Utan den här signalen ser "aux-kabeln sitter inte
 i" exakt likadant ut som "strömmen är av" och "säkringen gick": svart. Den
 som slår på lådan 22:00 står ensam bakom disken utan laptop — riggen är den
 enda skärm som finns, och den måste kunna säga tre olika saker.
 Ej opt-in: ett grundbeteende, inte en inställning man kan råka slå av.
```

### activeMode

```text
någon minut. 90 s utan EN enda
transient betyder att vi inte
hör källan, inte att det är tyst.
 Output ballistics: per-channel soft ~25ms attack + exponential decay — the
 eye sees a fast rise and a soft fall (~0.1–0.4 s), whatever the modes do.
```

### ctx

```text
Pre-allokerad kontext för noll-allokering i render-loopen
```
Vid `hsv: hsvFx,`:

```text
MATTNADSGOLV (2026-10-06, DMX_SAT_FLOOR). Nio effekter uttrycker sin ACCENT genom att dra ner
mattnaden - `c.hsv(hue, 1 - traff, v)` = "blixtra till vitt pa traffen". Accenten laser da som VITT i
stallet for som farg, och darmed ser effekterna likadana ut pa riggen (agaren 2026-10-06: "den tander
nastan alltid alla RGB-dioderna"). MATT utan lyftet: tyngdlyft mattnad 0,03, tick 0,17, backbeat 0,32,
viska 0,31, party 0,32, stegring 0,31 - dvs nastan vitt.
Golvet satter en undre grans pa mattnaden i EN punkt, sa alla effekter trafas likformigt och ratten kan
provas live. 0 = som forr. Varden > 0 later accenten finnas kvar men behalla kuloren; ljusstyrkan rors
inte (v gar oforandrat vidare).
```
Vid `hsv: hsvFx,`:

```text
effekternas färg (color.ts hsv, med mättnadsgolvet) - effekterna importerar den direkt (se color.ts)
```

### getActiveMode()

```text
 Den effekt som faktiskt renderas just nu (dirigentens val, DmxVal.effekt).
```

### v

```text
(Rökmaskinens tillstånd för UI:t och servicenollningen ligger i output sedan ritningen steg 6: kedjan/output.ts DmxOutput.getFogStatus/resetFogService.)
```
På raden: RUTANS VAL (dirigenten, ritningen steg 8): satt först i render, läst av stegen nedan


### constructor

```text
(FULL DROP PÅ FLANKEN - flankStep - flyttad till analysatorn 11-09, a3: EN dropdetektor, frame.dropCount/dropDemoted/dropSpaced.)
```
På raden: cfg läsbar för motorns block (kedjan/skal.ts)


### stepBeatClock()

```text
 AKUSTISK TRÖGHET: varje bastransient (kick) knuffar show-tiden framåt. Kicken samlas i INPUT (kedjan/input.ts kick, 375 Hz så
 inga slag missas) och kommer i rutans information: info.kicks (räknaren) och info.kickPuff (styrkorna sedan förra rutan).
 strength ~0.4..1.0 (skalas av basens styrka). Friktionen i render() bromsar.
```
```text
 TAKTKLOCKAN: hjärtslagets puls, halvering, beatTick (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning).
```
Vid `private stepBeatClock(beat: Frame): void {`:

```text
takten ur ramen (ritningen steg 4)
```
Vid `if (beatLocked(beat)) {`:

```text
EN PULSKURVA (r0, a6): samma grind som beatIndex/beatPhase och beatPulse/heartPulse - förr bpm > 40, så vid tillit < 0,20 frös beatEnv på ett golv
```
Vid `const beatIdx = beatIndex(beat, now2 + this.showLead);`:

```text
takträknaren stegar lika tidigt
```
Vid `const atk = Math.max(BEAT_ATTACK_MIN_MS, Math.min(BEAT_ATTACK_MAX_MS, pulseMs * BEAT_AT...`:

```text
HJÄRTSLAG: ATTACK → FADEOUT → VILA.
Förr: Math.pow(1 - phase, 2) — ljuset hoppade till fullt på NOLL ms vid varje
slag och sjönk sedan hela takten igenom. Ett steg utan attack läses som blixt,
och utan vila mellan slagen blir riggen aldrig stilla: MÄTT 2026-08-07 upplevdes
det som stroboskop i låtens lugna partier. Nu en kort men verklig attack, en
exponentiell utklingning och tystnad tills nästa slag — samma puls, annan form.
```
Vid `const pulseIdx = beatIndex(beat, now2 + atk + this.showLead);`:

```text
ATTACKEN BÖRJAR FÖRE SLAGET SÅ TOPPEN LANDAR PÅ DET.
MÄTT 2026-08-08 på DMX-utgången: ljuset kulminerade vid fas 0,10 av takten,
alltså ~48 ms EFTER slaget — attacken startade på slaget och behövde sin
uppgångstid. Genom att flytta fram fasen med exakt attackens längd börjar
uppgången `atk` ms före slaget och toppen sammanfaller med det. Samma tanke
som REPLAY_LEAD_MS för minnet: ljus är trögare än ljud.
Försprånget = attackens längd: klockan ger fasen som om vi låg `atk` ms fram.
Vid halvering läggs ett helt slag på när vi står på ett ODDA index, så pulsen
löper obrutet över de två slagen och startar alltid på ett jämnt index.
Pariteten MÅSTE läsas med SAMMA försprång som fasen (atk + showLead), annars
wrappar fasen till nästa slag innan takträknaren stegar → varannan puls blev
dubbelt lång och varannan kapad precis vid slaggränsen.
MONOTON PULSKLOCKA — ROTORSAK till fladdret. PLL:en rättar anchorMs/bpm varje
frame, så den råa fasen kan hoppa BAKÅT (beatEnv re-attackerar) och pulseIdx-
pariteten kan FLIPPA (tSince hoppar ett helt beatMs) → två toppar tätt = fladder
(ägaren 2026-09-02, kvar även med lågpasset borta → koden, inte insignalen).
Fix: räkna pulsens index/paritet monotont (bara framåt, som beatTick redan gör
för grid-effekterna) och håll tSince icke-avtagande inom en puls. Nollas när en
NY puls börjar. pulseIdx och fasen delar försprång (atk+showLead), så de wrappar
i samma frame → golvet nollas exakt när fasen är ~0 = frisk attack.
```
Vid `this.pulseFloorMs = 0;`:

```text
ny puls: frisk attack
```
Vid `this.lastPulseIdx = pulseIdx;`:

```text
följ bakåt tyst, rör inte pulsen
```
Vid `const dipMs = Math.max(BEAT_PREDIP_MIN_MS, Math.min(BEAT_PREDIP_MAX_MS, pulseMs * BEAT_...`:

```text
PRE-DIP: en inandning strax FÖRE anslaget.
Ögat läser kontrast, inte absolut nivå. Att sänka ljuset en aning precis
innan slaget gör att samma topp känns hårdare — utan att toppen höjs, och
därmed utan att riggen blir ljusare eller tröttare att titta på.
Idén är hämtad från Song Studio-poleringen i det andra projektet
(PREDIP_FRAMES/PREDIP_DEPTH); här uttryckt i tid i stället för ramar, så
den följer tempot i stället för renderns takt.
Dippen ligger i slutet av takten — alltså precis före nästa attack, som ju
startar `atk` ms innan slaget. Envelopen får gå NEGATIV: den är ett
0..1-mått som skalas mot pulsdjupet, så negativa värden betyder mörkare
än pulsens eget golv. Slutmultiplikatorn klamras separat.
```
Vid `const w = (tSince - dipStart) / dipMs;`:

```text
0 → 1 fram mot anslaget
```
Vid `beatEnv -= BEAT_PREDIP_DEPTH * w * w;`:

```text
kvadratisk: mjuk in, tydlig ut
```
Vid `if (beatIdx > this.lastBeatIdx) { this.lastBeatIdx = beatIdx; beatTick = true; }`:

```text
BARA FRAMÅT. Villkoret var `!==`, som fyrade på VARJE förändring — även
bakåt. PLL:en justerar anchorMs och bpm kontinuerligt i båda riktningar,
så nära en taktgräns dittrade index 132 → 131 → 132 och gav TRE slag där
ett fanns. MÄTT: 150 beatTick/min vid BPM 132 (+14 %). Eftersom beatTick
driver beatHit, som driver varje grid-effekt, gick hela riggen ur takt.
Backar ankaret följer vi med i tysthet men utan att räkna ett slag.
```
Vid `if (beatIdx % 2 === 0) beatEnv *= 1 + BEAT_DOWNBEAT_ACCENT;`:

```text
DOWNBEAT-ACCENT: förstärk pulsen på ettan i varje fyrtakt. Publiken läser
taktarten intuitivt, så en accent där gör att showen känns "säker" även när
samma puls loopar länge. Analysatorns barShift har redan lagt detekterade
ettor på beatIdx % 4 === 0; innan någon etta hittats är valet godtyckligt
men konsekvent (accenten vandrar inte).
```
Vid `if (beatIdx % 2 === 0) beatEnv *= 1 + BEAT_DOWNBEAT_ACCENT;`:

```text
1an-3an-stilen (11-19): accenten på 1 och 3
```

### stepEnergy()

```text
 ENERGIN (steg 2): basenergin i följande fönster, lyft efter drop/minidrop (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning).
 RITNINGEN STEG 7b: energin LÄGGS PÅ i heartbeat (kedjan/heartbeat.ts), men RÄKNAS här, före effekterna: tio effekter och stunderna
 läser basens kropp (c.bassBody = eBass) och uv-kanalen läser md i samma ruta. Räknad i heartbeat (efter effekten) skulle de få
 förra rutans värde = ljuset ändras. Flytten väntar på steg 10/11 (eBass är låtinformation, md är heartbeats form).
```
Vid `{`:

```text
ENKEL ENERGI (se ENERGY_SIMPLE-dokumentationen). md0/sektionsgas/rang borttagna 10-08.
(volymfönstret - eSm, eHi/eLo på frame.levelVU - borttaget 11-29: motorn räknar ingen låtinformation, och det styrde bara felsökningsloggen)
BASENERGIN (se B_CURVE): analysatorn MÄTER (frame.bassEnergy mot frasen, frame.bassEnergyShort mot takten) - här bara vilken skala
ljuset följer och ljusets form (pulsens dal, topp, uttoning, kurva, lyft). DROPLÄGET (se DROP_LIFT_MS): medan dropens lyft bär följer ljuset
TAKTENS skala (varje slag fullt mot sina grannar; ladan 11-07: "energin efter drop dör fort" -> "känns bra nu") och glider
tillbaka till frasens på DROP_LIFT_FALL_MS. Förr bytte dropen mätfönstrets längd här (10 s -> 1 s).
```
Vid `const dropLeft = this.v.dropLiftUntil - nowWall, inDropLift = dropLeft > -DROP_LIFT_FAL...`:

```text
PROV DMX_DROP_TOP
```
Vid `const dropW = !inDropLift ? 0 : dropLeft >= 0 ? 1 : 1 + dropLeft / DROP_LIFT_FALL_MS;`:

```text
DROPLÄGET: 1 medan lyftet bär, tonar ut med fallet
RÄKNINGEN (spannet, pulsens dal, toppen, uttoningen, partiets dämpning, kurvan) ligger i kedjan/energi.ts, delad med lotus sedan 12-20.
```
Vid `const eFloor = Math.max(0, Math.min(0.5, this.cfg.energyFloor ?? 0.2));`:

```text
"Lägsta nivå" i /setup
```
Vid `let lift = this.dropEnv;`:

```text
DROPS OCH MINIDROPS LYFTER (se DROP_LIFT_MS / MINI_LIFT_MS): energin släpper helt och glider tillbaka
```
Vid `md = drive * this.energi.steg(frame.bassEnergy ?? 0, frame.bassEnergyShort ?? 0, frame....`:

```text
bara dampning: aldrig over 1
```
Vid `}`:

```text
ENERGIN I DMX-PROCENT (se E_LIN): md är andelen av lampans ljus - output.ts lampLevel gör den till nivå per lampa (renderLamps)
```

### ljusform()

```text
 LJUSFORMEN (ritningen steg 10, 2026-12-01): SEKTIONENS TAK (tak) och RAMPEN OVANFÖR SLÄCKGRÄNSEN (ramp) på lampornas färg, i
 lampans DMX-steg med lampans kalibrering ur informationen (info.lampor/master; output.ts lampTakDmx, lampOnDmx, lampShare,
 lampLevel). Samma räkning som output calibrate gjorde förr: lampans tak med sektionens tak (TC), rampen från starkaste kanalens
 tändpunkt+1 (lampTop); varje kanals rå (r - 1) skalas med (lampTop - A) / (T0 - A) (A = kanalens tändpunkt+1, T0 = lampans eget
 tak, det output nu mappar mot), så output ger samma DMX-steg. Okalibrerad lampa: rå x ramp, högst TC. Skillnaden mot förr: heartbeat
 (energin, uttoningen, keepLit) och golvet mot strobe ligger efter, och rå avrundas inte här. Bara när tak eller ramp < 1.
```
Vid `const k = c[0] > c[1] ? (c[0] > c[2] ? 0 : 2) : (c[1] > c[2] ? 1 : 2);`:

```text
starkaste kanalen
```
Vid `if (mxOn < 0) {`:

```text
okalibrerad lampa: förr min(rå x ramp, TC), output ger nu min(rå, T0)
```
Vid `const top = lampShare(fx, c[k]), f = Math.min(ramp < 1 ? ramp : 1, TC / 255 / top);`:

```text
en faktor för hela lampan: kulören bevaras
```
Vid `if (T0 <= A || r < 0.5) continue;`:

```text
rå 0 = släckt kanal (noll är noll)
```

### renderLamps()

```text
 LAMPORNA: effekt -> effektNiva -> kulörtoning -> energi -> uttoning -> utgång, per lampa (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning).
```
Vid `const ctx = this.ctx, bands = this.rd.band, xs = this.ram.poster, xFrom = xs.length > 1...`:

```text
energin + uttoningen = HEARTBEAT (kedjan/heartbeat.ts, steg 7/7b), golvet mot strobe = output (steg 6)
```
Vid `const bp = this.eBass * this.eBass, sm = this.spreadM0, spreadOn = !(effect && SPREAD_S...`:

```text
BASGANG (a7): ledaren = förra rutans ljusaste lampa (före energin); bland lika ljusa (inom 5 %) den vars tur det är (en lampa per basnot)
```
Vid `const own = !!effect?.own && !xFrom;`:

```text
effekten äger ljuset (types.ts own); under en övertoning från en annan effekt gäller vanliga kedjan
```
Vid `lj.own = own; lj.md = md; lj.bp = bp; lj.grind = inputGate; lj.drive = drive; lj.mw = t...`:

```text
energins tal till heartbeat (steg 7b)
```
Vid `const isAnchor = useAnchor && i > 0 && i < count - 1;`:

```text
mittlamporna = ankare
```
Vid `rgb = this.lampColor(i, hsvToRgb(anchorHue, 1, 0.4 + 0.06 * Math.sin(t * 0.5 + i)));`:

```text
fast pelare, knappt levande andning
```
Vid `{ const n = count, e = Math.min(i, n - 1 - i), side = i < n - 1 - i ? 0 : 1;`:

```text
e = avstånd till närmaste kant
```
Vid `ctx.group = ctx.grouping === 'innerouter' ? ...` (sedan 11-22 är kanten bara första och sista lampan, slotSize borttagen 12-25):

```text
hyrkitet 11-02: kanten = ytterplatserna (8 lampor: 0,1,6,7 mot 2-5; förr 2 mot 6)
```
Vid `if (fx?.bands?.length) { let mb = -Infinity; for (let k = 0; k < fx.bands.length; k++) ...`:

```text
= Math.max(...fx.bands.map(...)) utan spread/closure
```
Vid `let xo0 = 0, xo1 = 0, xo2 = 0;`:

```text
ÖVERTONING: de utgående looksens färg, viktad (deras önskemål nollas nedan)
```
Vid `rgb = effect ? this.lampColor(i, effect.render(ctx)) : this.lampColor(i, ZERO3);`:

```text
(se lampColor)
```
Vid `if (!own) rgb = this.effektNiva(rgb, ctx, fxToggle);`:

```text
STEG 1 forts.: effektens niva och drop-looken (se effektNiva)
EFFEKTENS ÖNSKEMÅL. Den vet sin egen dramaturgi bäst; motorn avgör om det
blir av (fixturen måste ha rollen, och rök går genom hårdvaruskyddet).
Högsta önskemål bland lamporna vinner — en effekt som vill stroba på EN
lampa menar rimligen hela riggens strobe.
```
Vid `if (!own) this.hueGlide(i, rgb, fastLight || this.dropColEnv > 0.005 || this.miniColEnv...`:

```text
KULÖRTONING (steg 1)
TRE STEG FOR LJUSET (agaren 2026-10-10: "jag vill bara ha 3 stallen dar ljuset styrs"):
  1. EFFEKTEN satter ljusstyrka per lampa och per R/G/B - och om ljuset far andras efter (modulate.energy, standard ja).
  2. ENERGIN (om effekten tillater): en faktor 0..1 ur basen (BASENERGIN, se B_CURVE) med justerbar uttoning (DMX_E_RELEASE_MS); ingangsgransen
     (tystnad/avstangd ingang) galler alltid.
  3. KALIBRERINGEN sist (out.writeFixture: gamma; out.calibrate: tandpunkt+1 .. 95 %, full drop -> 100 %, dimmern konstant).
  Inget annat ror ljuset: ingen normering, grundniva, dropfarg/vit karna, minidrop-lyft, riser-strobe, vantelagesglod eller
  utgangstoning (backup fore: git-taggen backup/fore-tre-steg-2026-10-10).
```
Vid `const useE = own ? false : lampWantE ?? modE;`:

```text
ENERGI PER LAMPA (EffectWants.energy): effekten bestammer; osatt -> modulate.energy.
```
Vid `sm[i] = isAnchor ? 0 : m0;`:

```text
ENERGIN, STUNDEN OCH MINSTA TÄNDA NIVÅN (keepLit) läggs på i HEARTBEAT (kedjan/heartbeat.ts, ritningen steg 7b) efter effekten:
effekten lämnar sitt fulla ljus och per lampa om energin ska på (e), basspridningen (sprid) och sin topp (m0).
```
Vid `sm[i] = isAnchor ? 0 : m0;`:

```text
BASGANG: nästa rutas ledare (se BASEN SPRIDS)
```
Vid `if (this.rMw > 0) { const ml = this.moment, o = i * 3; st[o] = ml.r(i); st[o + 1] = ml....`:

```text
stundens ljus (moment.ts)
STEG 2 forts. - UTTONINGEN + MINSTA PA-TID (HEARTBEAT, kedjan/heartbeat.ts, efter effekten): lampans ljusstyrka upp direkt, ner med tidskonstanten
cfg.fadeMinS; kuloren foljer effekten direkt. Tiderna ar installningar i /setup. Darefter OUTPUTS GOLV MOT STROBE (output.ts LampGuard).
SVART = SLÄCKT (ägaren i ladan 11-13: "Effekten ber ju om en släckt lampa så motorn borde bara göra det?!", "lampan skall du ge
0% R, 0% G, 0% B"). Mätt: uttoningen (0,25 s i lampans LJUS = ~0,6 s i DMX-värde) lät lampan ligga kvar på DMX 20 av 108 två slag
efter att labbet bett om svart - tänd för ögat. När en STUND äger ljuset helt och ber om exakt 0/0/0 släcks lampan direkt.
Skyddet mot strobe står kvar på annat sätt: samma lampa får klippas högst var 333:e ms (3 ggr/s), annars tonar den som vanligt.
```
Vid `rgb[0] = 0; rgb[1] = 0; rgb[2] = 0; svart[i] = 1;`:

```text
svart: heartbeat och golvet börjar om (heartbeat.ts cut, LampGuard.cut)
```
Vid `}`:

```text
HEARTBEAT (ritningen steg 7/7b, kedjan/heartbeat.ts: energin, stunden, keepLit, uttoningen) och OUTPUT (steg 6, kedjan/output.ts:
golvet mot strobe, writeFixture) körs av motorn efter effekten, på ljuset (rgb = this.lampRgb[i]).
```

### stepShowtid()

```text
(TESTLÄGENA - identifiera, kalibrering, stegtest, walk-test - ligger i output sedan ritningen steg 6: kedjan/output.ts DmxOutput.testa.)
```
```text
 SHOW-TIDEN: mönstrens klocka, med kickarnas och uppbyggnadens fart.
```
Vid `const friction = Math.exp(-_dtT / 0.16);`:

```text
AKUSTISK TRÖGHET (fluid friction): mönstren flyter i en trög vätska. Varje
bastransient ger show-tiden en IMPULS framåt; "vätskefriktionen" bromsar
sedan mjukt tillbaka till normaltempo → vågor/eld/aurora RYCKER till och
accelererar explosivt med bastrumman, för att sedan glida vidare. Skalas av
energin så tysta partier knappt rycker; strukturen (beat-låsta färgbyten)
rörs inte — bara rörelsen får fysikalisk tyngd.
```
Vid `const friction = Math.exp(-_dtT / 0.16);`:

```text
tröghet τ≈160 ms
```
Vid `this.showVel = Math.min(5, this.showVel * friction + info.kickPuff * 2.0);`:

```text
kickarna sedan förra rutan (INPUT)
upp till 2.5× snabbare vid full uppbyggnad + kick-ryck ovanpå
```
Vid `this.showTime += _dtT * (beatLocked(frame) ? frame.bpm / 120 : 1) * (1 + this.buildProg...`:

```text
ritningen steg 13d (12-01): show-tiden i analysatorns tempo
```

### stepDropEnv()

```text
 DROPENS OCH MINIDROPENS LYFT I LJUSET (dropEnv, dropColEnv, miniColEnv).
```
Vid `const dropActive = nowWall < v.dropBangUntil;`:

```text
`frame.levelInZone`-KRAVET BORTTAGET (ägaren i ladan 2026-09-03: bra fångst). Det var
orsaken till att lamp-blixten kom "upp till en takt efter, varierande" medan
RÖKEN (samma dropHit, inget inZone-krav) alltid var i tid: på en drop fyrar
dropHit direkt men inZone (nivå-ballistiken) släpar en takt → blixten väntade in
nivån. Nu fyrar blixten direkt på dropHit-fönstret (dropBangUntil), synkat med
röken. Detektionen kräver redan borta→stigit 16 dB, så det är en riktig drop ändå.
```
Vid `const miniActive = nowWall < v.miniFore;`:

```text
DROP-ENVELOPE: FULL ATTACK (~30ms) på träffen, HÅLL allt på max under
dropen, mjuk FADE ner (~1s) när den släpper. Egen effekt — INGEN
hårdvaru-strobe (det gav strobe-känslan), bara ljus + färg på max.
(MINIDROP EFTER ENERGIN - stöten och lyftet släpps när analysatorns baskropp föll tillbaka - och lyften (stepLifts) är dirigentens.)
```
Vid `const miniActive = nowWall < v.miniFore;`:

```text
minidropens stöt före rutans lyft (som förr: lyften räknades efter målet)
```
Vid `{ const mT = nowWall < v.miniBangUntil ? 1 : 0, mR = mT > this.miniColEnv ? dtNow / 0.0...`:

```text
MINIDROPS SOM SHOW
```

### stepChase()

```text
 CHASE-STEGET: ett steg per slag, med ett långsamt skyddsnät.
```
Vid `const autoAdvanceMs = 1200;`:

```text
Chase state machine — kick advances one step, plus a slow auto-advance
so it never stalls in silence. Runs regardless of mode so the head
stays coherent when the user switches into it.
TAKTLÅST NÄR TAKTEN HÖRS. Villkoret var cfg.beat, som är sant så fort en
takt NÅGONSIN låsts — inte att den stämmer nu. Och auto-framryckningen låg
på 320 ms OAVSETT: vid 134 BPM ligger slaget på 448 ms, så auto-steget hann
alltid först. Hela vårt BPM-intervall (80–160 = 750–375 ms/slag) ligger över
320 ms → chase free-rullade på ~187 BPM och stegade ~2× per takt, aldrig i
takt. Nu: när takten är trovärdig stegar vi PÅ slaget och auto-steget är
bara ett skyddsnät långsammare än det långsammaste slaget (667 ms @90 BPM).
```
Vid `const autoAdvanceMs = 1200;`:

```text
ritningen steg 13c (12-01): skyddsnätet 1,2 s även utan takt (förr 320 ms = ett eget tempo)
```

### stepTystnad()

```text
 TYSTNADEN: avstängd ingång, rampen ovanför släckgränsen och tystnadsgrinden.
```
Vid `if (!frame.silent) this.inputLowSince = 0;`:

```text
Silence gate: below threshold for 250 ms → fade the effect out over ~0.25 s
(aggressive so the light sits tight to the audio); music back → fade in fast.
The warm ambient glow (below) takes over so a gap lands on amber, not black.
Gain-aware threshold: at high AGC gain the amplified noise floor sits well
above 0.05 and reads as flicker — real (even weak) music still lands near
the AGC target and passes.
INGÅNGEN AVSTÄNGD: är ramen stabilt tyst (frame.silent) är det inte ett
tyst parti i musiken utan att källan är av (eller kabeln ur). Då ska riggen vara
MÖRK — inte vila på den varma glöden. Kravet på uthållighet gör att ett verkligt
break i låten (som dippar men kommer tillbaka) aldrig råkar släcka showen.
```
Vid `const silenceLevel = this.cfg.silenceLevel ?? SILENCE_LEVEL;`:

```text
TYSTNADSGRIND = HARD INGANGSGRANS (se konstanten ovan). Slackgransen ar ratten i /setup (cfg.silenceLevel) - enda kallan.
```
Vid `{ const lv = frame.levelVU; this.rampLvl = lv > this.rampLvl ? lv : this.rampLvl + (lv ...`:

```text
SLACKTID (cfg.silenceHoldS, /setup): slack forst nar nivan legat under gransen sa lange; tand direkt. 0 = direkt (som forr).
RAMPEN OVANFÖR SLÄCKGRÄNSEN (ägaren 10-12: 'lamporna lyser en hel del även på släckgräns+1'): grinden var av/på, och energin är
relativ - knappt hörbar musik gav fullt ljus. Nu: ljuset skalas från 0 vid släckgränsen till fullt vid LEVEL_RAMP x släckgränsen,
på en nivå som följer upp direkt och ner mjukt (LEVEL_RAMP_FALL_S) så korta luckor inte dimmar. Ladans musik: level median 0,19.
11-01 RAMPEN SÄNKER TAKET, INTE PIXLARNA: som pixelfaktor (0,02-0,05 strax över gränsen) avrundades effektens pixlar till 0/1 och
lamporna studsade släckt <-> tändpunkt+1 = flimmer vid tänkläget. Nu går den till LJUSFORMEN (förr utgången calRamp): lampans tak glider från
tändpunkt+1 vid gränsen till fullt vid LEVEL_RAMP x gränsen; lägsta steget och effektens mönster rörs inte.
RITNINGEN STEG 11d (2026-12-01): nivån är analysatorns VU-nivå (frame.levelVU, ~200 ms utjämnad), inte den råa frame.level.
```
Vid `if (!frame.silent) { this.silenceGate = 1; this.belowSince = 0; }`:

```text
tystnaden avgörs i analysatorn (frame.silent); gränsen nedan skalar bara rampen
```

### stepDropsEffekt()

```text
 DROPS-EFFEKTEN: nästa lampa och färg per slag.
```
Vid `const dropAdvance = beatOk ? beatTick : kickHit;`:

```text
Drops: each beat/kick fires the next lamp in a fresh pure color.
Samma sak för drops: läste frame.kick i render (100 Hz) → aliasat, OCH
fyrade på både kick och grid-slag → upp till 2 tändningar per takt.
En tändning per slag när takten hörs, annars på den edge-säkra kicken.
```
Vid `this.dropPos = Math.floor(((this.dropCount * 0.61803398875) % 1) * count);`:

```text
Golden-ratio walk over the lamps too — mixed order, never the same
lamp twice in a row, all lamps hit evenly.
```

### stepPuls()

```text
 PULSEN OCH STEGRÄKNAREN: skriver beatFrac, beatPulse, heartPulse och punchFloor i effektkontexten; svarar med taktens räknare.
```
Vid `let beatFracFx = beatFrac;`:

```text
TAKT-RÄKNARE med graceful degradation: stegar på GRID-slaget (beatTick) när
BPM är låst, annars på VERKLIGA kicks (frame.kick). Så grid-effekterna
(snap/rave/party/ripple/…) fortsätter dansa på trummorna även när BPM-låset
tappas, i st.f. att frysa på beatIdx=0. Alla effekter använder beatIdx
MODULÄRT (färg/grupp/position) → ren drop-in.
```
Vid `const want = this.lastBeatIdx;`:

```text
EN TAKTRÄKNARE (r0 entempo, a7 + monoton spärr): ctx.beatIdx = RUTNÄTETS index (taktmodellens etta når de 17 `beatIdx % 4`-effekterna),
vid halvering index >> 1 och pariteten = rutnätets (EN halveringsparitet, samma som pulsens). Monoton: backar ankaret håller
räknaren tills rutnätet gått förbi (a7: räknaren som hoppade bakåt med ankaret gav koreografins jitter); vid låsets början tas indexet direkt.
a1r: rutnätets index + en HEL-TAKTS-förskjutning (gridK, multipel av 4 = ettan och pariteten orörda). gridK sätts bara när
räknaren byter skala (halveringen slås på/av: index >> 1 mot index) eller låset kommer tillbaka - då till minsta värdet som går
FRAMÅT. Förr (r0) frös räknaren hela halveringen (index >> 1 < räknaren) och hoppade +44 när den släpptes.
```
Vid `} else this.gridCounting = false;`:

```text
ingen takt: räknaren står (steg 13b; förr stegade den på kickarna)
```
Vid `const halv = v.fart < 1, steg = halv ? beatIdx >> 1 : beatIdx;`:

```text
FART PER PARTI (12-19, dirigentens val DmxVal.fart; backup/fore-fart-parti-20261219): effekternas stegräknare ctx.beatIdx går på
vartannat slag i halv fart (vers och intro), så mönstren som stegar per slag rör sig hälften så fort. Pulsen (beatFrac, beatPulse,
heartPulse) och energin är orörda. Vid byte av fart flyttas räknaren en multipel av 4 FRAMÅT (som gridK): ettan ligger kvar på
jämnt index och räknaren backar aldrig.
```
Vid `const klocka = hasBeat && beatLocked(frame);`:

```text
beatPulse: grid-puls när låst, annars den VERKLIGA kick-envelopen → pulsar
ALLTID på musiken. (Utan detta gav beatFrac=0 → beatPulse=1 konstant = ingen
puls när BPM ej låst → party/pulse/bounce lyste bara jämnt högt.)
EN PULS, TVÅ STARTER (12-19, ägaren om lotus: "den enda direkta skillnaden skall vara latensen", och "jag ser väl inget problem
med att köra den på dmx"; backup/fore-slagstart-20261219). Pulsens fas pf räknas från slagets start: klockans slag med takt
(med showens försprång), kickens utan takt. Samma pulskurvor i båda fallen, förr kick-envelopen (direkt upp, 250 ms rakt ner)
utan takt. Förskjutningen mellan de två glider över 5 slag åt båda hållen (kedjan/slagstart.ts, delad med lotus). Med takt och
glidningen framme är pf = rutnätets fas, som förut. Stegräknaren och kickEnv är orörda.
TAKTENS FAS PÅ KICKEN UTAN TAKT (12-19, ägaren: "gör det som du rekomendera"; backup/fore-fas-pa-kicken-20261219): ctx.beatFrac
är pf när takten saknas (förr 0 = effekterna stod stilla på slagets topp), så effekternas egna pulser slår på kicken. Med takt
är ctx.beatFrac rutnätets fas hela tiden, också medan pulsen glider in: stegräknaren följer rutnätet och ska gå ihop med fasen.
```
Vid `let heartPulse: number;`:

```text
EFFEKT-EGEN HJARTPULS (kontraktet i types.ts): hjartats form (hjarta.ts) pa effekt-klockan, ettan och trean lite starkare (1an-3an 11-20).
```
Vid `const tempoDeep = Math.max(0, Math.min(1, (beatMs - 340) / 260));`:

```text
0 snabbt .. 1 långsamt
```
Vid `const punchFloor = 0.5 - tempoDeep * 0.42;`:

```text
0.5 (snabbt) .. 0.08 (långsamt)
```

### fyllKontext()

```text
 EFFEKTKONTEXTEN: allt en effekt får läsa, en gång per ruta (pulsen skrivs i stepPuls).
```
Vid `ctx.audio = audio; ctx.kickEnv = kickEnv; ctx.punch = rd.punch;`:

```text
RÅ DATA (effektdelen, effects/radata.ts): punchen med avklingning, gravitationen och glitter-enveloperna till effekterna.
```
Vid `ctx.bassBody = this.eBass;`:

```text
BASGANG: basgången till effekterna (types.ts bassBody)
```
Vid `ctx.grouping = (((v.lookNr + (beatIdx >> 5)) & 1) === 1) ? 'innerouter' : 'varannan';`:

```text
TVAGRUPPERING: vaxlar per look (smartCount) och var 32:e slag - "skiftar ibland mellan varannan och inre/yttre".
```
Vid `this.buildProg = frame.sectionBuildProg;`:

```text
UPPBYGGNADENS FÖRLOPP (ladan 10-11 22:05: "kändes inte som den laddade för en drop"): analysatorns riser (frame.buildUp) är död
på ladans material, så build-effekterna trappar upp på frame.sectionBuildProg = slag sedan sektionen blev build / 32 (0..1). Mätningen
ligger i analysatorns långsamma väg sedan 11-12; här väljs bara vilken av de två som bär ljuset (den större).
```
Vid `ctx.sectionBars = frame.sectionBars ?? 0; ctx.bassline = frame.profile?.bassline ?? 0;`:

```text
BASNOTERNA: analysatorn räknar dem (frame.bassNoteIdx/bassNoteAtMs, 11-29; förr en flank på onset.bass här) - effekterna stegar på dem (chase/eko/stege/basgang).
```

### stepSpecial()

```text
 SPECIALKANALERNA: rökens, uv:ns, blinderns, strobens, laserns och co2:ns värden ur effektens drives.
```
Vid `const { strobe: wantStrobe, blinder: wantBlinder, uv: wantUv, laser: wantLaser, hazer: ...`:

```text
STROBE (2026-10-10): riser-stroben och dess Hz-tak ar borttagna; strobe-effekten borttagen 2026-10-16 (se registry.ts). Lampornas
egen strobe-kanal drivs bara av fyrverkeriets want.strobe vid full drop.
(Riser-stroben - vit-kollaps + accelererande strobe under risers, cfg.riserStrobe - borttagen 2026-10-10; build-effekterna tar risern.)
```
Vid `const { strobe: wantStrobe, blinder: wantBlinder, uv: wantUv, laser: wantLaser, hazer: ...`:

```text
Effekternas önskemål om specialenheter, samlade över lamporna (renderLamps, samma ruta).
```
Vid `const drives = effect?.drives;`:

```text
SPECIALKANALER (hazer/uv/blinder/strobe/laser/co2). Effektens `drives`-tagg
avgör om motorn tänder dem denna frame. Värdena hämtas från samma signaler
som färg-renderingen: audio-nivå, kick, drop, riser-strobe. Roller utan
matchande drive-tagg = 0 (svart) → knivskarp av/på, ingen läckage mellan
effekter. Kanalerna maskas ur ballistiken längre ner (samma spår som
strobe) så pulser inte tonas ut och sätter fixtures i mellanhastigheter.
```
Vid `const specialty = this.specBuf;`:

```text
(skrapjakten 10-01: has/exact/clamp255 var tre closures + ett nytt objekt per ruta; nu modulfunktioner + this.specBuf)
```
Vid `specialty.laser   = drivesHas(drives, "laser")   ? clamp255(wantLaser * 255) : 0;`:

```text
LASER OCH CO2 BARA PÅ EFFEKTENS ÖNSKAN (c.want), aldrig ett eget golv (ägaren 12-24: "Fixa båda kodfelen")
```

### loggaLagniva()

```text
 MÄTRADEN VID LÅG NIVÅ (bara loggen).
```
Vid `if (frame.level < 0.35 && nowWall - this.lowLogAt > 1500) {`:

```text
MATNING (grindar inget): när nivån är LÅG, vad är det som ändå håller
ljuset uppe? Varje steg i kedjan loggas så orsaken kan pekas ut i stället
för att gissas. Strypt till var 1,5 s. Gjort utanför apply för att slippa
skapa ett objekt i den heta postprocess-loopen.
```
Vid `if (isLogOn()) console.log(`:

```text
strangen byggs bara nar loggen ar pa
```

### stepSektionstak()

```text
 SEKTIONENS TAK (secCeil).
```
Vid `{`:

```text
SEKTIONENS TAK (ägaren 10-12: "lampor skall lysa olika och inte alla vara tända" + refrängen starkast): taket för den LJUSASTE
lampan per sektion - versen/introt/breaket toppar lägre, builden stiger mot dropen, refrängen och dropen når fullt.
```
Vid `const vc = Math.max(0.3, Math.min(1, this.cfg.verseCeil ?? SEC_CEIL)), bc = Math.max(vc...`:

```text
"Tak i vers" i /setup
```
Vid `if (nowWall < v.dropBangUntil) { tgt = 1; this.secCeil = 1; }`:

```text
dropen direkt till fullt som minidropen (ladan 10-30: 'lyfter först som en minidrop, sen drop' = taket klättrade 0,3 s)
```
Vid `else if (this.dropColEnv > 0.005 || nowWall < v.dropLiftUntil + DROP_LIFT_FALL_MS) tgt ...`:

```text
dropen alltid fullt
```
Vid `else if (nowWall < v.miniBangUntil) { tgt = 1; this.secCeil = 1; }`:

```text
minidrop-looken alltid till 95 % (ägaren 10-12), direkt
```
Vid `else if (nowWall < v.miniLiftUntil) tgt = Math.min(1, tgt + 0.15);`:

```text
minidropen lyfter taket
```
Vid `const r = tgt > this.secCeil ? dtNow / 0.3 : dtNow / 2.0;`:

```text
upp snabbt, ner långsamt
```

### stepRok()

```text
 RÖKENS BESLUT.
```
Vid `if (fog) {`:

```text
RÖK: effekten lämnar rutans händelser, beslutet avgör (nyckelknippor i rok.ts) och lämnar det i ljuset; output (rökmaskinens
gränser, kedjan/output.ts RokMaskin) startar puffen och skriver kanalen.
```
Vid `const knapp = !!this.cfg.fogTrigger || this.moment.puff;`:

```text
Rök nu + första dansens puff vid start (moment.ts)
```
Vid `if (this.cfg.fogTrigger) this.cfg.fogTrigger = false;`:

```text
engångs-flagga
```
Vid `const forfest = info.stund === 1 || info.stund === 3;`:

```text
FÖRFEST (12-02) OCH MIDDAG (12-07, moment.ts): ingen rök av sig själv (knappen gäller)
```
Vid `r.step(!!fog.onDrop && !forfest, dropHit, v.mini, frame.section ?? '', knapp, wantFogFx...`:

```text
minidrop = dirigentens fireMini eller nästan-drop i denna ruta
```

### render()

```text
 EN RUTA: info = INPUT (frame, klockan, kicken), v = DIRIGENTENS val (ritningen steg 8: looken, paletten, drop- och minidropfönstren).
```
Vid `const kickHit = info.kicks !== this.lastKickSeen;`:

```text
Fri-rullande "show-tid": normalt 1× realtid, men accelererar under en
uppbyggnad (buildUp från förra framen) så mönstren snabbar upp mot dropen.
Ackumulerad → kontinuerlig, inga hopp.
Konsumera kick-flanken EN gång per render (se lastKickSeen ovan).
```
Vid `const nowP = info.nu, nowWall = info.vagg;`:

```text
EN KLOCKA PER RUTA (10-16; i INPUT sedan ritningen steg 8, kedjan/input.ts): tidpunkterna och tidssteget läses EN gång per ruta och
delas av dirigenten och effekten (förr ~12 klockanrop och tre tidssteg per ruta).
```
Vid `const dtSec = info.dt;`:

```text
aldrig negativt (klockhopp), högst 0,1 s
```
Vid `const _dtT = info.dtT;`:

```text
show-tiden startar på 0 första rutan (som förr)
```
Vid `const beatMs = beatPeriod(frame);`:

```text
BPM-taktklocka → förutsagt slag: pulsa i låtens exakta tempo, fas-låst av
beat-PLL:en (index.ts riktar ankaret mot faktiska kicks). Bättre än ren
kick-detektion på en komprimerad signal som fyrar glest.
EN VÄG TILL KLOCKAN (ritningen steg 4, 11-30): takten ur ramen (frame.bpm, bpmConfidence, beatPhaseMs), förr cfg.beat - samma värden.
COASTA PULSEN genom konfidens-svackor. Förr: `beatLocked(beat)` (konf ≥ 0.20).
På det här materialet kraschar konfidensen till 0 ofta (olöst takt-spårnings-
problem) → hjärtslaget dog → tråkigt (ägaren i ladan 2026-09-03). Nu räcker att
ett TEMPO finns (bpm > 40); tempot lever kvar via PLL:ens 8 s-coast, så pulsen
slår vidare på senaste takten genom svackan. Djupet är golvat (BEAT_TRUST_FLOOR)
så den syns, och energiskalningen (calm/intensity) dämpar den ändå i tysta partier
så den inte strobar i tystnad. En puls på ~rätt takt är långt bättre än ingen.
```
Vid `const beatMs = beatPeriod(frame);`:

```text
EN taktperiod per ruta (förr räknad fyra gånger)
```
Vid `const kickEnv = Math.max(`:

```text
INGEN TICK-VÄG FÖR HJÄRTSLAGET — med flit. Utan pålitlig takt tiger det hellre
än pulsar på lösa kicks: en puls som sitter fel är värre än ingen puls. (Grid-
EFFEKTERNA faller däremot tillbaka på verkliga kicks, se beatHit längre ner —
de byter bild, de slår inte takt.)
```
Vid `const lj = this.ljus;`:

```text
LJUSET till motorn (ritningen steg 6): output gör universumet
```
Vid `this.stepDropEnv(v, nowWall, dtSec);`:

```text
FÖRE blackout och testlägena: lyftet tonar ut medan riggen är mörk, annars blixtrar en gammal drop när läget släpps
```
Vid `if (testlage(this.cfg) !== 0) { lj.lage = 2; return lj; }`:

```text
Identify override: light only the target fixture(s) at full white so the
user can visually locate each fixture in the room. Bypasses audio/mode. (Testlägena körs i output.)
```
Vid `this.beatTrust = frame.beatTrust ?? 0;`:

```text
(audio - frame.level mot AGC-målet - räknas i effektdelen sedan ritningen steg 9, effects/radata.ts; stegas efter tystnadsgrinden nedan.)
beatPulse: mjuk, kontinuerlig puls på BPM-rutnätet (PLL:en riktar fasen
mot faktiska slag). Kontinuerlig — funkar även när kick-detektorn är
gles (komprimerad signal fyrar sällan), till skillnad från ren kick-puls.

PULSA BARA NÄR TAKTEN FAKTISKT HÖRS. cfg.beat finns alltid så fort en
takt någonsin låstes, så den dög inte som villkor — vid oklar musik
pulsade riggen vidare på ett gissat rutnät och blinket hamnade bredvid
musiken. Nu styr bpmConfidence pulsens DJUP: full puls över 0.60, helt
slät under 0.35, mjuk ramp emellan. Djupet smoothas (~0.6s) så att en
vacklande konfidens inte hackar pulsen av och på.
GRINDEN VAR FÖR HÖG. Djupet nollades under bpmConfidence 0.35, och MÄTT
2026-08-07 låg en låts konfidens med MEDIAN exakt 0.35 — hjärtslaget var
alltså avstängt halva tiden och nästan avstängt resten. Låten hade en fullt
hörbar takt; konfidensen är låg för att tempot är svårMÄTT, inte för att
takten saknas. Ny ramp: noll under 0.18, full över 0.55.
`frame.bpmConfidence` ar redan 1 nar takten kommer ur latminnet —
index.ts satter den vid kallan, sa alla konsumenter ser samma sanning
och ingen behover vaga in realtidens osakerhet pa en tvattad lat.
RAMPEN MASTE BORJA DAR KLOCKANS GRIND SLAPPER IGENOM, inte fore.
Forut startade den pa 0.18 medan `MIN_BEAT_CONFIDENCE` ar 0.20: mellan
dem var tilliten nollskild medan rutnatet var DOTT (hasBeat falskt), sa
pulsen var avstangd samtidigt som diagnostiken visade tillit. Ett
dodband som bara gick att felsoka genom att lasa bada filerna.
TILLITEN ÄR ANALYSATORNS (11-11, frame.beatTrust: rampen över grinden, fasfelet och utjämningen bor i analyserClockTrust.ts, trustStep).
Förr räknad här med 0,06 per renderruta = bildfrekvensberoende (81 ms vid 200 Hz, 0,65 s vid 25 Hz).
```
Vid `const beatOk = hasBeat;`:

```text
TILLITSGOLV (portat från Lotus beatTrustFloor 2026-08-31). Rampen börjar exakt
där klockans grind släpper igenom (MIN_BEAT_CONFIDENCE), så vid conf ≈ 0.20 är
rutnätet LEVANDE men tilliten 0 → depth ≈ 0 och hjärtslaget är avstängt fast
takten går. Golvet låter pulsen leva på FAKTISKA transienter när tempot är
svårmätt men hörbart. Golvet sätts BARA här, inte på this.beatTrust: den läses
också av grid-/drop-grindarna (> 0.5) som ska fortsätta kräva riktig tillit.
(Taktpulsen till lamporna - beatMulNow, transient-/stigningspuls, djup, peak-hold - borttagen 2026-10-10: TRE STEG FOR LJUSET.
 Effekterna har sin egen puls (c.heart, ctx.beatPulse/heartPulse); tilliten ovan laser dirigentens grindar.)
(BAS-PUNCHEN - basgolvet bassBaseline, dunk-ratio, per-slag-punchen - räknas i effektdelen sedan ritningen steg 9, effects/radata.ts.)
```
Vid `const beatOk = hasBeat;`:

```text
EN TAKTGRIND (ritningen steg 13a, 12-01): analysatorns lås (beatClock hasBeat), förr tillit > 0,5 - punchen, chase-steget och drops-effekten
Effekt-drive (silence-gate + beat-puls). Ljus-taket (cfg.master) läggs SIST
i cal-remappen istället — som ett äkta output-tak [onCh..tak], inte en
innehålls-skalning som gamma/kalibrering annars komprimerar bort.
HJÄRTSLAGET LIGGER NUMERA SIST, efter ballistiken — se nedan. Låg det här
smetades det ut av utgångens decay (0,42 s), som är mycket långsammare än
pulsens egen (121 ms): ljuset hölls kvar mellan slagen och slaget kändes knappt.
Synlig punch: en hård basstöt (eller drop-flash) BLOOMAR färgen till full
styrka — inte bara ljusare master (som är osynligt när effekten redan lyser).
DROP: analysatorn AVGÖR om det är en drop (frame.dropCount är MONOTON). Vi
jämför mot vårt senast hanterade värde → flanken kan ALDRIG missas trots att
rendern går långsammare än analysen (en enframs-boolean hade aliaserats bort).
Här ligger bara show-REAKTIONEN: accent-fönster, blackout, rök, envelope.
```
Vid `const dropHit = v.drop;`:

```text
DROPEN: dirigentens (stepDrop, kedjan/dirigent.ts)
```
Vid `const count = antalLampor(this.cfg.fixtures);`:

```text
UPPBYGGNAD: analysatorn räknar riser/novelty och ger oss frame.buildUp (0..1).
Reaktionerna (riser-strobe, md-swell, phaseSpread, show-tid) ligger kvar här.
```
Vid `const count = antalLampor(this.cfg.fixtures);`:

```text
specialenheterna är inga lampor (config.ts arLampa)
```
Vid `const effMode: Mode = v.effekt;`:

```text
DIRIGENTEN (kedjan/dirigent.ts, ritningen steg 8) har valt effekten: i "smart" looken ur låtens känsla (manus, tier, knippor),
annars läget som är valt.
```
Vid `setPalette(v.palett, v.kulor);`:

```text
REGI-LAGER: låtens kulörfamilj (dirigentens palett, vald efter klangen) sätts här, före effekterna.
```
Vid `setPalette(v.palett, v.kulor);`:

```text
PALETTEN OCH PARTIETS KULÖR: dirigentens val (stepPalette, kedjan/dmxDirigent.ts)
```
Vid `this.stepTystnad(frame, now, nowP, dtSec);`:

```text
Advance the wave phase by dt so speed changes glide instead of jumping. (dtSec: se EN KLOCKA PER RUTA)
```
Vid `const drive = this.silenceGate;`:

```text
efter tystnadsgrinden, så att rutan får sitt eget värde; rampen ovanför släckgränsen sänker lampans TAK (ljusform, förr i utgången calRamp), inte mönstret - se RAMPEN OVANFÖR SLÄCKGRÄNSEN
RÅ DATA I EFFEKTDELEN (ritningen steg 9, effects/radata.ts): audio, punchen, banden, gravitationen, glittret
(efter tystnadsgrinden som förr). Samma ordning och samma tal som när de låg här i render.
```
Vid `this.rDrive = drive; this.stepEnergy(frame); const md = this.rMd;`:

```text
Varm ambient-vila: efter ~2.5 s HELT tyst tonar lamporna mot en dämpad
varm glöd (bärnsten) istället för svart → mysig lounge-känsla när musiken
tystnar/byts. Tonar in långsamt (1.5 s), ut snabbt (0.1 s) när musik åter.
(Vantelaget - andning efter 90 s tystnad - och vilogloden borttagna 2026-10-10: tystnad = morkt.)
ENERGIN APPLICERAS EN GANG (RGB, se ENERGY_SIMPLE). DIM-taket (vu/range/CEIL_FLOOR/minnestak/intoning) borttaget 10-08.
── LOUDNESS — PORTAD FRÅN LOTUS (piEngine.js:2126-2243, DEFAULT_CAL:166-239) ──
Ägarens observation: energidrivningen känns mycket bättre i Lotus. Orsaken är
TRE saker Lotus gör som den gamla bredbandiga linjära gasen inte gjorde:
 1. Driv från MID+DISKANT (ramfältet midHiDb, borttaget 2026-12-19; vikt 1.3) + lite bas (bodyDb, 0.25).
    Bredband är i praktiken en basmätare (~3.9 dB dynamik); mid/diskant bär ~3×
    mer, så dynamiken finns där.
 2. dB-FÖNSTER: mappa ett FAST 10 dB-fönster till 0..1 med ett långsamt (~60 s)
    auto-ankare — inte en linjär AGC-skalär som parkerar nivån nära 0.5.
    Ankaret följer källvolymen långsamt → volymoberoende UTAN att döda dynamiken.
 3. LOG-RELEASE: fade med konstant KVOT per tick (perceptuellt jämn), med snabb
    soft-snap-attack. Det är "smooth-hemligheten".
(lookens speltid - minst spelad - räknas i dirigenten, kedjan/dirigent.ts)
(Den gamla nivakedjan - intensity/LIVE_LEVEL-fonster mot ankare, shape-smoothing, log-release, lightLoud - borttagen 2026-10-10:
 ljuset styrs av energin nedan, och drop-kontrollen laser samma energi.)
```
Vid `const useAnchor = this.cfg.scenicAnchor && count >= 3 && EffectEngine.ANCHOR_MODES.has(...`:

```text
SCENISKT DJUP (scenic anchor): i "alla-flänger"-lägena hålls mittlamporna
som FASTA uplights i en djup, mättad palettfärg (~40%) medan ytterlamporna
kör full gas. Ger arkitektoniskt djup — rörelsen poppar mot en stabil bas.
Antar lampor i rad V→H (ägar-toggle). Grupp-effekterna (rave/flip/gallop/
twin) har redan rumslig struktur → undantagna.
```
Vid `const anchorHue = (anchorPal[anchorPal.length - 1] ?? 0) / 6;`:

```text
palettens djupaste ton
```
Vid `const beatHit = beatTick;`:

```text
(BANDEN per lampa och GRAVITATIONS-VU:n räknas i effektdelen sedan ritningen steg 9, effects/radata.ts, stegad ovan.)
```
Vid `const beatHit = beatTick;`:

```text
DISKRET flank: rutnätets slag (ritningen steg 13b, 12-01: utan takt inga slag - förr kickarna, ett andra tempo)
```
Vid `this.ram.steg(effMode, dtSec * 1000, this.cfg.mode === "smart" ? Math.max(0, Math.min(3...`:

```text
ÖVERTONING MELLAN EFFEKTER (dirigenten, fade-planen steg 4, ägaren 11-12: 'Lägg även till den'): när dirigenten byter effekt tonas
den gamla ut och den nya in i STEG 1 (effektens färg, före energin) över cfg.lookFadeMs. 0 = direkt byte som förr (standard).
EFFEKTRAMEN (kedjan/effektram.ts, samma fil som lotus, ritningen steg 14, 12-01): lotus kurva (exponentiell glidning, lookFadeMs =
intoningstiden) i stället för den linjära övertoningen. Drop/minidrop slår direkt: smällen avbryter övertoningen. Uttoningen
(heartbeat, kedjan/heartbeat.ts) gäller efteråt. Blandningen (färg per lampa ur looksen) är DMX:s egen, i renderLamps.
```
Vid `this.fyllKontext(frame, v, t, count, audio, kickEnv, hasBeat, beatHit, beatIdx, now, no...`:

```text
── EFFEKT-KONTEXT (framräknat en gång per frame; idx/fx/band muteras per
lampa så samma objekt återanvänds → ingen allokering i loopen) ──────────
```
Vid `const ordSel = (v.lookNr * 3 + (beatIdx >> 5)) & 3;`:

```text
LAMPORDNINGEN VÄXLAR (ägaren i ladan 10-11 21:5x: "effekten som togglar mellan lampor, vore snyggt om den inte alltid kör samma
håll, eller ytter/inner osv"): c.idx = lampans plats i ordningen framåt / bakåt / utifrån-in / inifrån-ut, byts per look och var
32:a slag som grupperingen. Svep, pendlar och ekon går då åt olika håll; c.group (två grupper) är oförändrad.
```
Vid `const mw = this.moment.step(this.cfg, frame.levelVU, nowWall, dtSec, count, info.lampor...`:

```text
BRÖLLOPSLÄGET (moment.ts): middag/tal/första dansen/tårtan blandas in i steg 1 med vikten mw - ingen strobe/blinder/hazer i en stund.
```
Vid `const mw = this.moment.step(this.cfg, frame.levelVU, nowWall, dtSec, count, info.lampor...`:

```text
middagens volym ur analysatorns VU-nivå (ritningen steg 11d)
```
Vid `const inputGate = this.inputOff ? 0 : 1;`:

```text
ingangen avstangd -> morkt (del av steg 2)
```
Vid `const fxToggle = !!effect?.toggle;`:

```text
toggle-effekt: ingen grundniva (se effektNiva)
```
Vid `const fastLight = !!effect?.fastLight;`:

```text
effekten skippar minsta pa-tid (EffectDef.fastLight)
```
Vid `const modE = modulateOf(effMode).energy;`:

```text
samma för alla lampor - en gång per ruta
```
Vid `this.stepSpecial(effect, audio, kickEnv, md);`:

```text
SPECIALKANALERNA EFTER LAMPORNA (12-24): önskemålen (c.want) finns först när effekten har kört. Förr räknades de före, och nådde aldrig utgången.
```
Vid `{ this.fxPeak = Math.max(this.fxPeakNow, this.fxPeak * Math.exp(-dtSec / E_NORM_S)); th...`:

```text
STEG 1: effektens topp
```
Vid `this.stepSektionstak(frame, v, nowWall, dtSec);`:

```text
STEG 3 - KALIBRERINGEN, sist (se TRE STEG FOR LJUSET).
```
Vid `lj.n = count; lj.snabb = fastLight; lj.nu = nowP; lj.vagg = nowWall; lj.dt = dtSec; lj....`:

```text
Kalibreringens tal till output (kedjan/output.ts calibrate): bara dropen.
```
Vid `{ const tak = this.secCeil + (1 - this.secCeil) * mw, ramp = this.levelRamp + (1 - this...`:

```text
LJUSFORMEN (ritningen steg 10, 2026-12-01): sektionens tak och rampen ovanför släckgränsen läggs på här, förr i output calibrate
(ägaren 11-30: "I output skall ju lampornas kalibrering ligga (bara mappning mot vad lamporna klarar)"). Se ljusform nedan.
```
Vid `this.stepRok(info, v, frame, dropHit, wantFogFx, mw);`:

```text
rök beslutas EFTER effekterna (de får önska)
```

