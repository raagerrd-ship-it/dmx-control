# dmxDropRegi.ts - DROP OCH MINIDROP, anteckningar

Kommentarerna som stod i `kedjan/dmxDirigent.ts` till 12-25, då filen delades i tre och koden fick korta kommentarer. Ordagrant och i gammal ordning, utom de kortaste radkommentarerna. Raden före varje anteckning är koden den stod vid, med de gamla namnen. En del beskriver sådant som är borttaget. Nya anteckningar skrivs överst.

## Namnen före 12-25

| förr | nu |
|---|---|
| `stepDrop` | `stegDrop` |
| `stepLifts` | `stegLyft` |
| `gapMini` | `miniIstallet` |
| `foljRaknarna` | `folj` |
| `anaDropAt` | `demotedAt` |
| `lastMiniWall` | `lastMiniAt` |
| `lastHighWall` | `lastHighAt` |
| `prevRawSec` | `lastSection` |

## Äldre anteckningar

`const MINI_LIFT_MS = 2000;`

MINIDROPEN LYFTER OCH HÅLLER (ägaren i ladan 10-11: "låten ökar energi, kör minidrop men ljuset visar inget"): bänken visade att
 blinken kom (0,40 -> 0,95) men bara i 150 ms - sedan föll ljuset tillbaka. Nu släpper energin helt i MINI_LIFT_MS efter minidropen
 (effekten lyser med full egen styrka) och glider tillbaka på MINI_LIFT_FALL_MS. Bara mindre dämpning.

4000 -> 2000 (ladan 11-02 18:40: 'korta kanske minidrop'; fallet orört)   // 400/400 -> 4000/1500 (ladan 10-11 21:50, efter V123 när minidropen bara kommer på riktiga lyft: 'med dessa miss skulle jag önskat minidrop med ökad energi')   // 1000/800 -> 400/400 (ägaren: 'bara allt lyser')   // 500/600 -> 1000/800 (kandes inte)   // ägaren: 'behöver inte vara 2 s' - 2 s bara med felsökning på (synligt kvitto)

`const LIFT_REFRACT_MS = 8000;`

ENERGILYFT (ägaren i ladan 10-11: "jag ser allt från att det varit lugnt till ett tydligt energilyft (även om det är lägre) med
 basslag som minidrop"): analysatorns minidrop/nästan-drop jämför mot de senaste sekunderna, som efter ett lugnt parti har anpassat
 sig. Här: basens kropp (nearB, 120 ms) medlad över 0,6 s mot medlet för 6..2 s sedan; LIFT_DB över det -> samma minidrop-look
 (alla lampor lika + lyft). Högst en per LIFT_REFRACT_MS. Bara DMX-sidan (frame.bodyDb), delade analysatorn orörd.
 V123 (analysen 10-11 kväll, tools/natt/konsert/analys-2026-10-11.md, ägaren: "jag vill testa 123"): 0,6 s-medel, 10 dB, 8 s,
 inget kick- eller över-toppen-krav. Ensam: 72 % av fyrningarna på ett ihållande baslyft, fångar 85 %, latens 0,11 s; fyrar vid
 alla sju av ägarens markeringar. Lyftet (+ sektionslyftet) är nu ENDA källan till minidrop-looken.

(LIFT_DB och lyftets mätning i analysatorn sedan 11-09, a3: frame.liftDb)

`const MINI_GAP_MS = 2000;`

STOPP-MINI (opt-in DMX_STOP_MINI_S, natt 10-16, ägarens mini-markeringar lang-1014 67/181/447 s): basen borta en kort stund mitt i låten
 (baskroppen > 12 dB under 8 s-normalnivån i minst STOP_MINI_S s, högst 3 s) och tillbaka till normalnivån i refrängen (sektion high) = ett 'stopp' före nästa fras ->
 minidrop-looken (600 ms, utan minidropens energilyft). Nästan-dropen ger inget ljus i konsertläget och energilyftet ser inte en dipp som går tillbaka till samma nivå. 0 = av.

(STOP_MINI_S 0,6 och stoppets mätning i analysatorn sedan 11-09, a3: frame.stopCount/stopS)

MINIDROP EFTER ENERGIN (STANDARD ladan 10-21, ägaren 'kör standard'; ägaren: 'inte på fast tid utan beroende på energin, så återhämtar den
 sig snabbare, men ändå ett drop som syns'). Minidropens stöt (MINI_BANG_MS) och takets lyft (MINI_LIFT_MS) släpps när analysatorn säger
 att baskroppen fallit tillbaka (frame.dropMiniBack, analyserDrop.ts miniBackStep; sedan 11-22, förr räknat här) - senast
 de fasta tiderna som förr. Bara när de SLÄPPS ändras; uttoningarna (stöt 1 s, kulör 0,6 s, tak 2 s) är orörda (fade-down låst).
 Mätt på ladans 5 min 10-21: halva baslyftet ligger kvar median 0,26 s (73 % < 0,6 s, 18 % > 4 s).

`const DROP_BEAT_MIN = 0.8;`

DROPEN BÄR IN I REFRÄNGEN (ägaren i ladan 10-11: "efter drop känns som energin dör varje gång"): dropen är det starkaste
 ögonblicket och drar upp energifönstrets topp - refrängen efter mäts mot den och dämpas. Efter en drop släpper energin helt i
 DROP_LIFT_MS och glider tillbaka på DROP_LIFT_FALL_MS. Bara mindre dämpning.

LYFTET HÅLLER I REFRÄNGEN (opt-in DMX_DROP_LIFT_HIGH=1, ägaren i ladan 10-17: 'energi efter drop dör fort ... blev det refräng så skall
 den ju fortsätta energin'): så länge sektionen är high efter en drop förlängs lyftet (minst DROP_LIFT_MS, sedan så länge refrängen varar,
 med 1 s marginal mot kort fladder); när refrängen tar slut glider energin tillbaka på DROP_LIFT_FALL_MS som förut. 0 = av (som före).

`const MINI_BANG_MS = 600;`

FULL HEL (standard 2026-11-28, ägaren i ladan): refrängen i full väljer inte heller de glesa (DROP_GLES) -
 landningen drog minnet/dansparet i full så att full blev mörkare än fart (151659: full 0,19 mot fart 0,25 på 2 av 4 frön).

350 -> 600 (ladan 10-11 22:14: 'jag såg inte att det ens blev minidrop' - energin stod redan på max, bara looken syns)   // 150 -> 350 (ladan 10-11 16:0x: minidropen 'kandes inte'; minidrops har nu 2 s-sparr i konsertlaget)   // 350 -> 150 STANDARD 2026-10-08 (minidrops utan sparr holl annars ljuset pa 0,9)

`const NEAR_REFRACT_MS = 4000;`

NASTAN-DROP (agaren 2026-10-07: "analysen av NASTAN-drops, sa de aterspeglas pa nagot bra satt i ljuset"), opt-in
 STANDARD sedan 2026-10-07 (DMX_NEAR_DROP=0 stanger av). Allt som bygger mot en small utan att bli en full drop (partiella drops som kvalitetsgrinden nekar
 tyst, minidrops, en build som landar halvt) har samma ljudavtryck: baskroppen (frame.bodyDb, ra dB) DYKER under
 latens normalniva och KOMMER TILLBAKA. Hur djupt den dok och hur hart den kom tillbaka ar hur nara en drop det var.
 Graderad: dropEnv far ett golv NEAR_MIN..NEAR_MAX (50-85 % av en full drop) i MINI_BANG_MS, sedan samma 1 s-utton
 som allt annat (fallet rors inte). Inget look-byte, ingen rok. Analysatorn rors inte - bara redan exporterade falt.
 Sond pa pop_ladan (10 min): sprang >= 10 dB efter dipp >= 8 dB ~1 per 30 s, de flesta pa minidrops/drops.

(NEAR_RISE_DB 10 / NEAR_DIP_DB 8 och nästan-dropens mätning i analysatorn sedan 11-09, a3: frame.nearDropDb/nearDipDb)
(NEAR_FULL_DB/NEAR_MIN/NEAR_MAX - nastan-dropens ljusgolv nearLevel - borttagna 11-09: nivan lastes aldrig, nastan-dropen ger inget ljus, bara lookbyte.)

`private fireMini(nowWall: number, setLiftAt: boolean, lift: boolean): void {`

MINIDROP-LOOKEN, EN VÄG IN (10-16; förr fyra kopior): räknaren, spärren mot nästa (MINI_GAP_MS), kulören, looken (MINI_BANG_MS)
 och - utom stopp-minin - energilyftet (MINI_LIFT_MS). setLiftAt: energilyftets refraktärtid räknas från denna.

`if (this.cfg.miniDrop === false) return;`

minidropen av: spärrarna räknas, inget tänds

`private gapMini(nowWall: number): void {`

SPÄRRAD DROP = MINIDROP (10-12): drop inom SHOW_DROP_GAP_MS från förra -> minidrop-looken + lyftet i stället.

`private stepLifts(frame: Frame, dropActive: boolean): void {`

NÄSTAN-DROP, SEKTIONSLYFT, STOPP-MINI, ENERGILYFT (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning).

NASTAN-DROP: analysatorns frame.nearDropDb (VAD + styrka, a3 11-09); här reaktionens refraktärtid och dropgrind

SEKTIONSLYFT (ägaren i ladan 10-11 'nu': build -> high, intensitet 0,74 -> 0,88, men varken drop, nästan-drop eller energilyft
fyrade - basen spelade redan i builden): analysatorns övergång till 'high' från lugnt/build är också ett energilyft.

`if (frame.stopCount !== this.lastStopCount) {`

STOPP-MINI: analysatorns basstopp (frame.stopCount/stopS); refrängen + spärrarna här

`this.fireMini(nowWall, false, false);`

utan MINI_LIFT: basen är redan tillbaka på normalnivån (lyftet tog r_bas_hp i refrängen 0,42 -> 0,38)

ENERGILYFT: analysatorns frame.liftDb (VAD + styrka); refraktär, minidrop-spärr, drop och build här

`if (ld > 0 && nowWall - this.liftAt > LIFT_REFRACT_MS && nowWall - this.lastMiniWall >= MINI_GAP_MS && !dropAc`

inte under en build (stegringen hör till builden)

`private stepDrop(frame: Frame): boolean {`

DROPEN: flanken, spärrarna, efterkontrollen, drop-fönstret och svärtan (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning).

`const dropHit = frame.dropCount !== this.lastDropCount && this.cfg.drop !== false;`

dropen av: den spärrar inte heller minidropen (förfest)

`if (frame.dropDemoted !== this.lastDemoted) { this.lastDemoted = frame.dropDemoted; this.gapMini(nowWall); thi`

EN DROPDETEKTOR (a3, 11-09): analysatorn klassar - full drop på flanken (dropCount), slam utan flank (dropDemoted) och flank inom
spärren (dropSpaced) är minidrops. Här bara reaktionen: minidrop-looken + lyftet (gapMini).

`if (dropHit) this.dropLiftUntil = nowWall + DROP_LIFT_MS;`

INGEN DROP I LATENS INLEDNING (ladan 2026-09-24 23:35, tredje gangen 'fortfarande drop i inledning'): intro-grindarna ovan tittar pa
sektionen, men den slar om intro -> build strax FORE smallen (kicken som borjar ar sjalva byggstenen). Med DMX_DROP_SONG_HOLD_S > 0
fyrar ingen drop/minidrop forsta N s av en lat (klockan startar vid motorstart och vid latgrans = softenRange; INTE pa sektionen - tystnaden fore en drop gor den till intro, 23:31: dropen efter pausen nekades).
DROP-KEDJOR (ladan 2026-09-29 19:03 'falsk drop'): analysatorns eskaleringsregel slapper en starkare drop redan 4 s efter
den forra - loggen: tre drops pa 10 s (rise 17 -> 20 -> 30). Showen tar hogst en drop per DMX_DROP_MIN_GAP_S. 0 = av.
EN SPÄRR FÖR ALLA DROPS (ladan 10-12 12:45 'fel drop': lyft+språng-dropen 12:45:41, sedan analysatorns drop 14 s senare - analysatorns
20 s-spärr (DROP_LONG_MS) räknar bara sina egna). Konsertläget: ingen drop inom SHOW_DROP_GAP_MS från förra, oavsett källa.
(spärren ligger i analysatorn sedan 11-09: frame.dropSpaced ovan)   // spärrad drop -> minidrop (ägaren 10-12: 'tidsspärren skall gälla riktiga bara, så kör den annars som minidrop')

`if (dropHit) { this.liftAt = nowWall; this.nearAt = nowWall; }`

(EFTERKONTROLLEN - 600 ms efter dropen dömdes den falsk om volymen inte stigit 15 % - borttagen 11-22, ägaren: analysatorn avgör, effekten ritar;
 den underkände 3 av ägarens 17 riktiga drop, .arena/dropdod/RAPPORT.md)

liftAt/nearAt: dropens eget energihopp blir inte en minidrop eller nästan-drop 0,7 s senare (granskningen 11-01: minilyftet låste energin på 1 och tog bort DROP_LIFT_FLOOR i 3 av 4 drops)

`if (dropHit) this.dropBangUntil = nowWall + 700;`

(drop-snapp till takten forkastad 09-12: taktlaset resettas vid drops, slog aldrig till / gjorde drops sena.)
(analysatorns minidrop-räknare frame.miniDropCount läses inte: V123 10-11 kväll - 17/min, ingen minidrop i konsertläget; bara
 energilyftet, sektionslyftet, stopp-minin och spärrad drop ger looken, alla via fireMini)
DROPEN AR EN SMALL, INTE EN PLATA. Hallet var 2s och uttoningen 1s, alltsa
~3s full blast per drop — och eftersom dropEnv KRINGGAR VU-taket (se
ceilMul nedan) ar det de enda ogonblick riggen gar till max.
  MATT: VU-taket sjalvt nadde aldrig over 0.85 (0% av tiden), men
  dropEnv lag over 0.5 i 14% av tiden i ett aktivt parti. Var sjunde
  sekund i max, vilket lasare som "for mycket drops".
800ms hall + 1s utton ger fortfarande en tydlig gest men halverar tiden i
max. Sjalva anslaget (30ms attack) ar orort, sa smallen kanns lika hard.
2000ms kandes som for mycket max-ljus, 800ms som for kort - 1300ms ar
mitten. Har ar anvandarens oga ratt matinstrument: hur lange en drop ska
halla ar en upplevelseparameter, inte en troskel att mata fram.

1300 -> 700 (ladan 10-11 22:0x, ägaren: 'huvuddrop, vi kan nog minska tiden den är på'); uttoningen 1 s orörd
