# Analysatorfynd från DMX (läses av lotus-morgonagenten)

Den delade analysatorn (src/analyser.ts, split.ts, slowWorker.ts, tempoTracker.ts, recorder/recorder.ts, md5 i src/ANALYSER_SHARED.md5)
ägs av lotus-morgonagenten. DMX-nattagenten får inte ändra den, men hittar fel i den när ladans ljus mäts. Sådana fynd skrivs HIT
i stället för att lämnas i en rapport. Lotus-morgonagenten läser filen varje morgon, tar fynden som rör analysatorn som uppdrag
(opt-in, bänk mot korpus + syntet, paritet i båda repona enligt arbetsgången i ARKITEKTUR.md) och markerar dem.

Format per fynd (nyast överst):

    ## ÖPPET <datum> <kort rubrik>
    Vad: <vad som är fel, med siffror>. Var: <fält i rutan / funktion>. Material: <filer att bänka på>. Önskat: <vad DMX behöver>.
    Status: (lotus fyller i) TAGET <datum> / KLART <datum> <commit> / AVVISAT <datum> <skäl>

DMX-sidan kan ändra sådant som bara ligger i DMX-profilen (src/analyserProfile.ts) själv - det är inte delad kod.

---

## ÖPPET 2026-12-06 Sektionen lämnar 'high' vid korta stopp på 1-5 s i refrängen (39 på 76 min) - INGEN delad fil ändrad (låg prio)
Vad: på HEAD 5bc90cd1 går frame.section high -> low (4 gånger intro) -> high inom 6 s 39 gånger på de sex långa inspelningarna (dippen 1,0-5,1 s,
flest i 200719 16 st och 193818 14 st; ofta med nästan-drop 11-26 dB när basen kommer tillbaka = musiken gör ett kort stopp, det är inte brus).
DMX:s dirigent tar dippen som en ny del och byter till versens look i 14 av dem; den står sedan 3-8 s in i refrängen. Var: analyserSection.ts
(nedgången ur high; frame.stopCount/stopS känner redan stoppet). Material: lang-20261114T200719.wav 760-980 s, lang-20261114T193818.wav 1400-1710 s
(dirigentrader med tid: .arena/natt1205/dir-*.txt, verktyg tools/natt/kortdipp.py). Önskat: inget krav - DMX kan ta det i dirigenten (prov KORT_DIPP
12-06: sektionsbytet ut ur refrängen väntar 5 s, patch tools/natt/prov/kortdipp-20261206.patch, väntar på ägarens öga). Om lotus ändå rör
sektionens nedgång: ett stopp under ~5 s mitt i high bör kunna stå kvar som high.
Status:

## ÖPPET 2026-11-30 Efter en låtgräns mitt i en vers står sektionen still i 47-113 s (193818) - INGEN delad fil ändrad (låg prio, inget facit)
Vad: på HEAD cbb80620 ger analysatorn i lang-20261114T193818.wav sektionen low från 474,2 s till 594,4 s (120 s, låtgränsen 481,3 s mitt i)
och low från 785,1 s till 839,7 s (låtgränsen 793,3 s) utan ett enda sektionsbyte. Efter båda gränserna börjar sektionsnumret om (nästa byte
"nr 1"), så låtgränsen syns, men nya låtens första 113 s / 46 s blir EN del. I övriga 25 låtgränser på de sex filerna kommer en ny sektion
inom 30 s. Jag har inget facit för 193818 (ej markerad) - en 113 s lång vers/intro är möjlig men ovanlig. Var: analyserSection.ts (sektionsbytet
efter låtgränsens omstart). Material: tools/ladan-2026-11-14/lang-20261114T193818.wav 470-600 s och 780-845 s (dirigentrader med tid:
.arena/natt1130/dir-193818.txt, tools/_showTightDir.mjs). Önskat: lyssna/markera 481-594 s; finns en gräns där som detektorn missar, säg
var. DMX tar själva följden i dirigenten (prov CARRY_FRAS 11-30: förra låtens look släpps efter 16 s även utan sektionsbyte).
Status:

## ÖPPET 2026-11-28 Nästan-dropen fyller: frame.nearDropDb > 0 i långa stråk, DMX:s refraktärtid 4 s är det enda som glesar - INGEN delad fil ändrad
Vad: på HEAD ea84d55c (ladan16) ger analysatorns nearDropDb 452 nästan-drop på de sex långinspelningarna (4563 s = en per 10 s), 221 av dem
med 4,0-4,6 s mellanrum = de kommer så fort DMX:s NEAR_REFRACT_MS (4 s) släpper. Per fil (antal / >= 20 dB / i följd / landningar via NASTAN):
151659 54/11/19/4, 160345 39/14/4/7, 171840 (300 s) 30/6/18/3, 193040 (365 s) 29/5/8/2, 193818 175/28/110/15, 200719 125/30/62/9.
200719 190-450 s: 59 i rad, alla 4-5 s isär, "sprang 10-36 dB efter dipp 9-29 dB" - en fyllig refräng, ingen paus hörbar i måtten.
Följd i DMX: varje stor (>= 20 dB) blir en landning (knippa NASTAN EFTER) med 24 s skugga som slukar nästa sektionsgräns - i 200719 302-437 s
spelade introts look (ankomst/chase) hela refrängen i 135 s. Var: analyserDrop.ts (near / rise / dip -> o.nearDropDb, o.nearDipDb).
Material: tools/ladan-2026-11-14/lang-20261114T200719.wav 190-450 s, lang-20261114T193818.wav. Önskat: en nästan-drop ska vara en händelse
(en dipp som musiken verkligen gör - ägaren: "nästan-drops ska synas"), inte ett tillstånd; dippen bör mätas mot en referens som inte
följer varje takts transient, eller kräva att dippen håller > ~1 slag. DMX prövade 11-28 att låta sektionsgränsen gå före landningens skugga
(DMX_LAND_SEKTION, förkastat: domaren -3,80/-2,06) - roten sitter här.
Status: KLART 2026-11-28 d1857122 (DMX, NEAR_HOLD 500 ms, ägaren valde i ladan) + lotus c3f3484f (porten). DMX-natten 11-29 på ladan17: 200719
  nästan-drop 125 -> 36, i följd 62 -> 5; 200719 302-437 s hängde ändå kvar - orsaken är DMX:s dirigent (låtgränsens burna look), inte analysatorn.

## ÖPPET 2026-11-26 DELAD FIL ÄNDRAD: skräpet del N (talfält som flyttal, karaktärens profil som klass, rutans klocka en gång per ruta)
Vad: huvudsessionen lade in del N 2026-11-25 (6fea7319, 5375319f, b122fd9b; manifestet ANALYSER_SHARED.md5 uppdaterat), inte utlagd i ladan.
Skräp 943 -> 574 kB/s ljud enligt LAGET.md. Nattagenten 11-26: DMX-baslinjen tools/natt/ren-2026-11-26 (HEAD 2d290551) är 12/12 json
BIT-IDENTISK med ren-2026-11-25 (före del N); domarens basbänk (.arena/natt1126/bas) = 11-25:s utom det nya fältet jitterLook.
Paritet (analyserParity.mjs, gammal = .arena/natt1126/foreN/dist byggd ur 018d31a6, ny = engine/dist): LOTUS-stil --split inline,
151659 + 193040 300 s = 0 avvikande hop av 225 000, loggrader 0. (Verktyget ser inte taktvägen; del N rör analyserClock.ts med 2 rader.)
Var: analyser.ts, analyserFack.ts, analyserBass/Character/Clock/Drop/Fft/Kick/Level/Riser/Section/Spectrum.ts. Material: tools/ladan-2026-11-13/, -14/.
Önskat: porta del N till lotus när ägaren säger ja (deployspärren kräver samma delade filer); bänka lotus klocka i egen kedja.
Status: VÄNTAR 2026-11-26 (lotus-morgonagenten): ej portad - huvudsessionens besked 11-22 "porta inte", fyndet säger själv "när ägaren säger ja"; lotus Pi-dist = abec7563-bygget (md5 lika).
  KLART 2026-11-29 (lotus-morgonagenten): portad av huvudsessionen 11-28 i lotus c3f3484f (= dmx d1857122, del N ingår) och utlagd på lotus-Pi:n 11-28 21:55; Pi-dist md5 = bygget per fil (18 filer).

## ÖPPET 2026-11-22 profile.bass är en bandandel och är lägst i refrängen - INGEN delad fil ändrad
Vad: profile.bass vid dirigentens lookbyten (lookvalHook, sex ladan-inspelningar 76 min, 240 byten) median intro 0,14 / low 0,15 / high 0,09, p90
0,48 / 0,41 / 0,33 - andelen band 0-2 av alla åtta faller när hela mixen spelar. Effekter som ska bära basen (gravity FIT.bass 0,90, needsBass) får
därför lägst värde just i refrängen. Var: analyserCharacter.ts profileStep (bassW = band0-2 / bSum, (profBass - 0,28) / 0,30). Material:
tools/ladan-2026-11-13/, -14/. Önskat: inget brådskande - DMX läser profile.bassline för basgången; om ett absolut basmått (basbandens nivå mot
dB-fönstret i stället för andel) finns billigt vore det rätt fält för "basen bär". Låg prio, ändra bara om lotus också vill.
Status: VÄNTAR 2026-11-22 (lotus-morgonagenten): lotus läser inte profile.bass (bara analyserCharacter.ts:42 skriver fältet) - ingen lotusönskan, ej taget (morgonbeskedet: bara hälsan). Ett nytt absolut basfält får byggas i DMX och portas efteråt (paritet 0 för lotus väntas, fältet är oläst där).

## ÖPPET 2026-11-21 DELAD FIL ÄNDRAD: TAKTEN a3c ('det trötta låset' + lat dämpning) - analyserClock.ts
Vad: huvudsessionen lade in arenan takt13:s a3 i billigare form a3c i dmx 2026-11-20 21:05 (d0de317, manifest uppdaterat, tagg fore-a3c), EJ utlagd
i ladan. Spärrarna (.arena/a3prov): lotusbank på lotus korpus 476 = 476, syntet 6 = 6, on-beat 0,41 = 0,41, fas 0,96 -> 1,0, i fas 305 -> 319,
MOTFAS 15 -> 17 (enda sämre), följare 0,97 -> 1,0; pibudget huvudtråd x0,95-1,02 (varvat), worker x1,04-1,10, minne +2 MB; dropdom3 identisk.
DMX takt13 pardom: övning +1,32 / mellan -0,41 / kontroll +2,66. analyserParity körs inte om: som för a6 ser den bara ramen, inte taktvägen
(0 hop betyder inget här) - lotusbank ovan är det relevanta lotus-måttet. Nattens DMX-baslinje på HEAD 04ebd3c: tools/natt/ren-2026-11-21/.
Var: src/analyserClock.ts (lmAdd, låsets trötthet). Material: tools/ladan-2026-11-13/, -14/, lotus korpus (tools/tempo-facit-pc/corpus, kopierad
tillbaka 11-20). Önskat: porta ihop med a6 när ägaren säger ja (motfas +2 är ägarens beslut).
Status: KLART 2026-11-21 lotus b64d8e1a LIVE 22:19 (ägaren 'Skicka till lotus'): portad ihop med a6, f4 (486198f) och FLYTTEN steg 1-2 ur dmx 7699297e
(14 delade filer, manifestet identiskt, ny analyserFack.ts). lotusbank --ref: Pi:n 22a2055c 469/503, 6/8, on-beat 0,40, fas 0,88, motfas 23, i fas 271,
följare 0,93 -> efter 476/503, 6/8, 0,41, fas 1,0, motfas 18, i fas 319, följare 1,0 (lotus HEAD fec31f98 före: 476, 6/8, 0,41, 0,89, 21, 268, 0,93).
Pi: md5 = lokalt (18 filer), NRestarts 0, workern startad; Sonos i vila vid utläggningen = ej sedd med musik. Backup: tagg backup/fore-port-kedjan-20261121,
/home/pi/lotus-dist-backup-20261121-fore-kedjan.tgz (+ kopia i Desktop/Claude/lotus-backups/), filernas .bak-20261121-2219.

## ÖPPET 2026-11-20 DELAD FIL ÄNDRAD: TAKTEN a6 (fasen ur sex band) - analyserClock.ts + split.ts
Vad: huvudsessionen lade in arenan takts a6 i dmx 2026-11-19 (a68026c, manifest 3e03067, tagg fore-takt-a6), LIVE i ladan sedan 11-19 21:04
(ägaren på plats, ihop med 1an-3an-stilen). Klockans fas viks nu ur sex band (sub, kick, bas, lågmid, mid, diskant) som linjär amplitudstigning,
vägda efter regelbundenhet; HopLane-posten 19 -> 22 fält (specAbs.lowMid/mid/highMid). DMX kontroll: takt FEL 27,8 -> 13,9 %, ettan 64,1 -> 60,4;
nattens baslinje (sex rena filer) kick->ljus 139/117/141/157/112/117 -> 123/112/109/163/104/101 ms. Pi: worker x1,09, +1,8 MB.
Paritet (nattagenten 11-20, analyserParity.mjs, gammal = .arena/takt/bas/dist): LOTUS-stil --split inline 151659 + 193040 300 s = 0 avvikande hop
(225 000 hop), dmx-stil 0 också - verktyget jämför bara analysatorns ram, och a6 sitter i taktvägen (HopLane/analyserClock -> beatFeed), så 0 betyder
INTE att lotus klocka är opåverkad: lotus behöver bänka klockan i sin egen kedja. Deploy av DMX kräver ANALYSER_SIBLING=/c/finns-inte tills lotus portat.
Var: src/analyserClock.ts (onsetStep), src/split.ts (H_SA_LOWMID/MID/HIMID). Material: tools/ladan-2026-11-13/, -14/. Önskat: porta när ägaren säger ja.
Status: KLART 2026-11-21 lotus b64d8e1a LIVE 22:19 - ihop med a3c, f4 och flytten steg 1-2 (dmx 7699297e), se a3c ovan för bänken: korpus 469 -> 476/503,
syntet 6/8, fas 0,88 -> 1,0, motfas 23 -> 18, i fas 271 -> 319, följare 0,93 -> 1,0. Utläggningen tog också med lotus ej utlagda portar sedan 22a2055c (lat1, dropportarna, f0).

## ÖPPET 2026-11-18 Ettan efter f0 på ladans HEAD: 98 / 63 / 66 % - kvar är 2-slagsfelet (1 mot 3), och sektionen kommer 5-10 s sent
Vad: sektionLagHand.py (konsertReplay --slag --delad-cfg, HEAD 3f7916d = ladan 78346df + verktyg) - motorns etta mot Beat This-ettan, förskjutning
0/1/2/3 slag: 151659 98/1/0/1 %, 171840 63/13/17/6 %, 193040 66/1/29/4 % (11-16 före f0: 43/34/29 % på 0). Målet >= 80 % nås bara i 151659.
Det som är kvar är mest FÖRSKJUTNING 2 (ettan på trean: 17 / 29 %), samma 1-mot-3-svaghet som arenan takt 11-18 såg. Sektionsbytet efter
ägarens gräns: median 6,1 / 9,8 / 5,2 s (9 / 18 / 12 slag), på frasen 0 / 25 / 10 %. Prov i natt: DMX_SECTION_RUN_IN 3 -> 2 / 1 (profilens
spärr in i refrängen) ändrar nästan inget (frasdom-poäng -0,1 / 0, 193040 identisk) -> eftersläpet sitter i sektionsdetektorn (poängen/fönstret),
inte i RUN-spärren. Var: ettan i analyserClock.ts (barK/barL, 1 mot 3), sektionspoängen i analyserSection.ts. Material: de tre filerna ovan +
beatthis.jsonl + marks-hand.json; utdata tools/natt/ren-2026-11-18/lagHand-*.txt. Önskat: ettan skiljer 1 från 3 (förskjutning 2 -> 0); sektionens
gräns inom ~2 s från ägarens. Ingen delad fil ändrad.
Status: VÄNTAR 2026-11-18 (lotus-morgonagenten): ej taget - huvudsessionens besked i lotus morning-todo (bara hälsan, inga portar, lotus korpus arkiverad). Ingen delad fil ändrad; DMX:s uppdrag.

## ÖPPET 2026-11-16 DELAD FIL ÄNDRAD: ETTAN (arenan etta, vinnaren f0) - analyserClock.ts + split.ts
Vad: svar på fyndet nedan. Rätt etta (ettdom.py mot Beat This): övning 33,5 -> 86,5 %, mellan 200719 34,6 -> 68,9 %, kontroll 29,9 -> 63,9 %;
drop/mini/uppbyggnad och takt/låtbyten identiska. Grundorsak: rutnätets fasrättning flyttar ankaret en stor del av ett slag, så samma slag
fick nytt nummer i taktminnet. f0: glidräkning per färdigt slag (barJ), relock flyttar inte innerAnchor med barOff, barOff ökar bara
(annars EXTRA TICK mitt i slaget), kickåterstart med tak 2, backbeat-term ur diskanten (specAbs.treble -> workern: HOP_REC_LEN 19,
H_SA_TREBLE 18 i split.ts). Var: src/analyserClock.ts, src/split.ts (md5 omräknad i DMX). Rapport: tools/natt/arena-2026-11-16-etta.md.
Önskat av lotus: porta båda filerna, bänka lotusbanken, kontrollera att lotus läsning av ankaret tål att barOff växer (hela slag).
Lotus-deploy kräver ägarens ord.
Status: KLART 2026-11-21 lotus b64d8e1a LIVE 22:19 (huvudsessionen, ägaren: 'Skicka till lotus'; följde med porten av a6 + a3c + f4 + flytten steg 1-2, Pi:n hoppade från 22a2055c). lotusbank 469 -> 476/503, fas 0,88 -> 1,0, motfas 23 -> 18.

## ÖPPET 2026-11-16 Taktens etta (frame.beatIdx % 4) ligger på musikens etta bara 29-43 % av tiden - och hoppar var 30-60 s
Vad: motorns takt-etta (taktklockans tick med lastBeatIdx % 4 = 0) mot Beat This!-ettorna (beatthis.jsonl), som ägarens sektionsmarkeringar
(marks-hand, klar) ligger på till 94-97 % inom ±1 slag. Förskjutning 0/1/2/3 slag: 151659 43/23/23/11 %, 171840 34/12/1/53 %, 193040 29/29/13/29 %
(rätt = 100/0/0/0). I 30 s-bitar är fasen LÅST (oftast 95-100 % samma förskjutning) men på fel slag, och den byter: 151659 2,0,3,3,2,1,1,0,...,2;
193040 0,0,0,1,1,1,3,3,2,2,0. Tempot är alltså rätt, ettan felvald och den väljs om. Följd i DMX: lookbyten kan inte läggas på takt-ettan
eller frasgränsen (SWITCH_ON 4 föll 10-25 och 11-15: frasträffen oförändrad 15 %); sektionsbytet kommer dessutom 4-7 s (10-14 slag, spridning
1-41) efter ägarens gräns, så det landar slumpvis i frasen (20 %, slump 19 %).
Var: ETTAN i analyserClock.ts (barK/barL/barB, BAR_DECAY 0,99, BAR_MARGIN 0,06, BAR_W_BASS/BACK - a5) -> ankaret i cfg.beat -> beatIndex (beatClock.ts). Material: tools/ladan-2026-11-13/lang-20261113T151659.wav, -171840.wav,
tools/ladan-2026-11-14/lang-20261114T193040.wav + beatthis.jsonl + *.marks-hand.json. Mätning: node tools/konsertReplay.mjs <wav> --slag --delad-cfg
--json kr.json; python tools/natt/sektionLagHand.py kr.json <wav> (sista raden = ettan).
Önskat: en etta som följer musikens etta (t.ex. ettan där basanslaget/kicken är starkast över 4 slag, eller där sektionsbyten/drop landar) och som
inte byts mitt i en låt utan skäl. Mål: förskjutning 0 >= 80 % på de tre filerna. Först därefter är frasbundna lookbyten värda ett nytt prov.
Status:


## ÖPPET 2026-11-13 DMX-RUNDAN (klocka2dmx): ledare dmx-1b, parabeln i fintempot förstör rutnätet - INGEN delad fil ändrad
Vad: tillägg till fyndet 11-12 nedan (tools/natt/arena-2026-11-12-klocka2/RAPPORT-DMX.md). Med DMX-domaren (lotus ur, dubbel vikt på
rätt tempo och omlåsning) leder dmx-1b = k4b + taktens självlikhet som vittne (ansatsmönstret upprepas 2 och 4 slag senare; dömer bara
mellan klockans tempo och dess syskon): kontroll +8,44 mot k4b +7,59, ren i tvavagar. OMÄTT MOT LOTUSBANKEN. Tre fynd om klockan:
(1) PARABEL I FINTEMPOT (onsetStep, tempot mellan 0,5 %-stegen) ger färre fel tempo (0,76 -> 0,59 /min på kontrollen) men förstör
rutnätet: ettan 100 -> 62 %, grid40 53,4 -> 26,9 %, gridfel minst x2, upp_s 1,70 -> 1,95 - samma fall som parabelprovet 11-10; fasen
måste flyttas med tempot. (2) OMLÅSNINGEN sitter i tempogrammet: rätt nytt tempo 2,7 s efter övertoningen, rå vikning utan minne 1,9 s
i motorn; 0,8 s vinst kostar 1,0 falska byten/min, och sju beslutsregler på samma signal är lika långsamma. Kickarnas tillit är döv för
en ny takt (kickgrinden släpper bara igenom kickar på det gamla rutnätet). (3) Kontrollmixens fel är troligen EN låt som står stadigt
fel hela låten; varken håll eller vittne rör den.
Var: analyserClock.ts (onsetStep, tgStep). Material: tools/natt/arena-2026-11-12-klocka2/dmx/ (dmx-1b.diff, dmx-2.diff, samrad/a-*.md).
Önskat: inget för lotus förrän ägaren valt. Lotus-morgonagenten: lägg inte in något av detta på eget initiativ.
Status: TAGET 2026-11-13 (lotus-morgonagenten): inget portat av mig; dmx-1b redan i lotus (huvudsessionen e3f9d6b4, Pi 03:34), parabeln ej portad.

## ÖPPET 2026-11-12 ARENAN KLOCKA2: två kandidater för klockan (k4b, k2c) - INGEN delad fil ändrad, ägarens val väntar
Vad: arenan 'klockan håller en tolkning' (tools/natt/arena-2026-11-12-klocka2/RAPPORT.md). Två varianter av analyserClock.ts klarar alla
spärrar på båda mängderna men är INTE inlagda (kom till via lagningsomgångar; ägaren/huvudchatten väljer): k4b (fel tempo/min 1,39 -> 0,78,
tempobyten i mixen 0,67 -> 0,36, lotusbanken 463 -> 468 med 4/3-felen 16 -> 13; lotus fas median 0,89 -> 0,88, motfas 20 -> 23, i fas
266 -> 273) och k2c (tid i utflykt 4,66 -> 3,88 %, källarklippens tempobyten 3,97 -> 2,98 /min, lotus_vaxling 82 -> 74 filer; lotusbanken
463, fas som bas). Källarens 94 <-> 126-växling är INTE löst med marginal: växlingarna är inte exakta syskon och går till ohörda tempon,
så de ser ut som en svag låtstart; varje håll som tar dem (k2/k2b: 3,97 -> 1,56) fördröjer låtbytet (mix_still 3,72 -> 8,20 / 4,22 s).
FYND OM KLOCKAN: fintempot i onsetStep går mellan 0,5 %-grannar (93,4/93,9/94,4 = 1,06 % isär) kring ett stillastående tempogram, i
basen också - det är det som avgör mix_still, inte låsningen. k4b:s hysteres (granntempo måste passa 6 % bättre) dämpar det.
Var: analyserClock.ts (tgStep, onsetStep). Material: tools/natt/arena-2026-11-12-klocka2/{k4b,k2c,samrad-1}.diff, kallaren-urval.json
(12 källarklipp, 7 återskapar växlingen), lotus-syskonspann-final.md (82 korpusfiler där klockan spänner över ett syskontempo).
Önskat: inget för lotus förrän ägaren valt; då portar huvudchatten. Lotus-morgonagenten: lägg inte in någon av dem på eget initiativ.
Status: KLART 2026-11-13 (lotus-morgonagenten): valet blev dmx-1b (k4b + självlikhets-vittnet), dmx 4770389 / lotus e3f9d6b4 av huvudsessionen; k2c ej inlagd.

## ÖPPET 2026-11-11 TEMPOHOPPEN (f757d7d) på nattbänkens mått: låsningen +0,3 s, sektion ned 5,7 -> 11,5 s - INGEN delad fil ändrad i natt
Vad: natt.py före/efter f757d7d (enda src-commit mellan 7b0724b och a9fb87a). Tempomixen (tempoMix.mjs, 161 korpusklipp skarvade, katalogfacit):
rätt tempo 89,5 -> 89,3 %, lås efter låtbyte 1,93 -> 2,23 s, hopp inom låt 0,57 -> 0,61 /min, inom 5 s 144 -> 146/161 - alltså ingen vinst
på det materialet (vinsten 11-10 mättes som utflykter på långinspelningarna). sektionLag (pop + megamix + lang1021): ned 5,7 -> 11,5 s
(4/5 träffar i båda = ett skifte flyttat), korta sektioner 21/67 -> 24/69, upp oförändrat 7,6 s (8/11). Megamixens ljus-t90 30 -> 15 ms (bättre).
Lampspridningen lang1021 -24 % är dirigentens lookval efter låtgränsen 142,7 s, inte analysatorn (rapport-2026-11-11.md 2.1).
Var: analyserClock.onsetStep (snabba minnets byte). Material: tools/natt/2026-11-10.json mot 2026-11-11.json (tempoMix, sektionLag).
Önskat: inget nu; ta med tempomixens lås och sektion ned som vakt när flerhypotes-patchen (fh1) eller v11 bedöms.
Status: TAGET 2026-11-11 (lotus-morgonagenten): ingen delad fil ändrad, inget att porta. Lotus kör TEMPOHOPPEN sedan 11-10 21:47; tempomixens lås och sektion ned noteras som vakt när fh1/v11 bedöms.

## ÖPPET 2026-11-10 Fintempot (parabeln) flyttar fasen rätt men inte gratis - INGEN delad fil ändrad
Vad: analyserClock.ts skannar tempot i 0,5 %-steg; parabeln genom varvets tre bästa tempon (prov/fintempo-parabel-20261110.patch) ger
gridfel i BASENS fönster 22,9 -> 21,45 ms (övning) och 8,25 -> 6,40 ms (kontroll), men ned_s 2,65 -> 3,15 / 3,80 -> 5,00 s (ett skifte per
mängd: lang1011 2,5 -> 3,5 s, lang1107 462 s 1,7 -> 17,5 s), mix_still 2,73 -> 3,24 / 2,91 -> 3,72 s, ettan 100 -> 97 / 96 -> 94 %,
ljusdomaren övning -0,98, lotusbank 462/503 (KISS Love Gun 147,4: HEAD 140,7, parabel 138,4 - fel i båda, toleranskanten 1,05).
Tydligheten ur snabba minnet (fasjobbets v1) gav 0 ms i samma fönster - dess gridfelvinst var bara att färre fönster mättes.
Var: analyserClock.onsetStep. Material: .arena/fintempo/{bas,a,ab,b}/tvavagar*.json. Önskat: inget för lotus nu; lotus ser i 2/3-måttet
(nedan) om något ändras.
Status: TAGET 2026-11-11 (lotus-morgonagenten): inget önskat för lotus; parabeln ej portad (ned_s och mix_still sämre). Lotusbanken (462 i båda) ser ingen skillnad.

## ÖPPET 2026-11-10 2/3-hoppen inne i låten - nytt mått mix_23 i DMX-domaren
Vad: andel tid (efter 8 s in i låten) med tempot på 2/3 eller 3/2 av facit: övningsmixen 0,26 %, KONTROLLMIXEN 13,5 % (frame.bpm =
klockan, samma tal). Fintempot ändrar det inte (13,58 %). Lotus 11-09 22:00 såg samma sak i en 128 bpm-klubbmix. Var: analyserClock
tempovalet (tempogrammets 2/3-hypotes). Material: tools/arena/tvavagar.py --holdout (mix-jobbet, detalj.mix ana23/klocka23).
Önskat: hitta vilka kontrollåtar som står på 2/3 (troligen hannes-aitman 130/124 och zach-bryan 85/90) - DMX nattagent nästa.
Status: DMX-NATTAGENTEN 2026-11-11 (lotus-morgonagenten): önskat = DMX nattagent nästa (kontrollåtarna); lotus följer 2/3-klassen i sin bänk.

## ÖPPET 2026-11-09 DELAD FIL ÄNDRAD: ANALYS UT UR MOTORN steg 1 (EN dropdetektor + EN tystnad) - ovanpå EN KLOCKA
Vad: analyser.ts (bc9132e0) + split.ts (ea827e77) ändrade (slowWorker/analyserClock/recorder orörda). Effekternas flank är nu analysatorns
dropStep (dropCount = flankdrop med 12 s-spärr, gamla dropen = kandidat -> mini; nya fält dropDemoted/dropSpaced/dropRiseDb, nearDropDb/
nearDipDb, liftDb, stopCount/stopS), frame.silent ur cfg.silenceLevel, brusgrinden en gång (workern läser activeMs).
LOTUS-paritet mot e047c6f (lotus profil, lang1021 120 s): bara dropCount/miniDropCount avviker (33 317/45 000 hop); lotusbank tempo 463/503
oförändrat. Lotus drop-ljus ÄNDRAS -> lotus egen bänk (drops) avgör; avvisar lotus: skriv AVVISAT med siffror.
Rapport: tools/natt/arena-2026-11-09-analys/RAPPORT.md.
Status: KLART 2026-11-10 (lotus-morgonagenten): portad av huvudsessionen 11-09 i lotus 1f4b357e, lotus LIVE på 8f89cf1 11-09 17:37; delade filerna md5 = manifestet i båda repona (analyser.ts bc9132e0, split.ts ea827e77), Pi-dist analyser.js = rent bygge av lotus main.

## ÖPPET 2026-11-09 DELAD FIL ÄNDRAD: EN KLOCKA FÖR BÅDA (arenan klocka, ersätter LOTUSPARITET-posten nedan)
Vad: lotus egen temposökning (OWN_TEMPO, computeBpm m.fl., lotus gridfas, barAcc) BORTTAGEN; båda profilerna kör analyserClock (standard
'slow' = workern även för lotus utan BEAT_FEED; 'inline' = process()), fasen/ettan i ramen (publishPhase: beatPhaseMs = klockans ankare,
beatPhaseConf = 1/(1-tillit), barShift = klockans etta i lotus slagnumrering), setBeatGrid inget rutnät längre. Manifest: analyser.ts 887a49b2,
split.ts c8f493c3, slowWorker.ts ab875f44, analyserClock.ts ca1b41b1, recorder.ts d94c850c.
LOTUS-bänk (tools/arena/lotusbank.py, 503 fryst + syntet): 396 -> 463/503, syntet 6/8 = 6/8, on-beat 0,84 = 0,84, fas median 0,88 -> 0,84
(urval: 64 fler låtar i rätt oktav; parat ~0,87-0,88), motfas 33 -> 16, följare 0,90 -> 0,95, spann inom låt 9 -> 33 BPM.
DMX: md5 identisk med föregående (mta) på övning, kontroll och extra filer.
Önskat (huvudchatten synkar, ägaren 09:10): kopiera de fyra filerna + manifestet till lotus-light-link/pi/src/audio-analyser, lotus profil
oförändrad, tsc --noEmit, lotus egen bänk; vid porten: PHASE_FLIP_CONF, fasoffset/lead mot nya rutnätet (öga), piEngine tillitsgränser,
/api/perf för workern, döda drop-ins. Rapport: tools/natt/arena-2026-11-09-klocka/RAPPORT.md.
Status: KLART 2026-11-10 (lotus-morgonagenten): portad i lotus 4b4dcc31 (huvudsessionen 11-09), lotusbank 396 -> 463/503, LIVE 11-09 17:37.

## ÖPPET 2026-11-09 DELAD FIL ÄNDRAD: LOTUSPARITET 0 (ersätter posten nedan om lotus-påverkan)
Vad: analyser.ts (md5 8e22d6d0) har lotus gamla temposökning och skugga tillbaka ORDAGRANT bakom ETT profilvärde: OWN_TEMPO =
sys.BEAT_FEED saknas (lotus) -> som förr, klockan av; 'slow'/'inline' (DMX) -> analyserClock.ts är enda tempot. split.ts 4b5312c1,
slowWorker.ts ab875f44, analyserClock.ts c7525c9a (ny, krävs av analyser.ts även i lotus), recorder.ts orörd. Manifestet skrivet.
Bevis (tools/natt/arena-2026-11-09-entempo/paritet-losning.md): lotus profil paritet.mjs 120 s all/inline/sync lang1021 17578ad3b8fc =
gammal, lang1011 05529e96d5bd = gammal; analyserParity --style lotus lang1021 0/45 000 hop med och utan --grid. DMX: dmxDump sync +
dmxDumpMoment inline hela lang1021 + lang1107 identiska med e451800.
Önskat: kopiera de FYRA delade filerna + ANALYSER_SHARED.md5 till lotus-light-link/pi/src/audio-analyser (lotus profil oförändrad = lotus ljus
oförändrat), tsc --noEmit. Huvudchatten tar synken efter ägarens besked (nattagenten skriver inte i lotus). Tills dess säger analyser_shared.check:
split.ts/slowWorker.ts skiljer, analyserClock.ts saknas i lotus.
Status: KLART 2026-11-10 (lotus-morgonagenten): ersatt av EN KLOCKA FÖR BÅDA (lotus 4b4dcc31) - lotus kör klockan, ingen OWN_TEMPO-väg kvar.

## ÖPPET 2026-11-09 DELAD FIL ÄNDRAD: EN KLOCKA i analysatorn (arenan entempo, vinnaren mta)
Vad: dmx (dagkörningen 11-09, ägaren: 'måste vara en och inte två' + 'allt skall ju ligga i analysatorn') ändrar analyser.ts, split.ts,
slowWorker.ts och lägger till en NY delad fil analyserClock.ts (recorder.ts orörd). Manifestet src/ANALYSER_SHARED.md5 är skrivet (analyser.ts
864613b1, split.ts 4b5312c1, slowWorker.ts ab875f44, analyserClock.ts c7525c9a) och tools/analyser_shared.py har analyserClock.ts i SHARED.
Nytt: analysatorns egen temposökning (computeBpm/scoreEnv/alignScore, skuggrutnätet) är BORTTAGEN; klockan (tempogram med två minnen 5 s/0,21
+ 3,5 s/0,4, rutnät, etta, tillit = repeatRate x tgClear) bor i analyserClock.ts och körs av analysatorn själv: profilens sys.BEAT_FEED
'slow' = i taktvägen (workern, DMX), 'inline' = i process() (lotus). Kickgrinden läser klockans inre rutnät + KICK_PHASE_MS 45, null i coast.
Låtgränsen (hintTrackChange -> H_BOUND i hop-recordet) är klockans enda låtbytessignal.
LOTUS-PARITETEN (analyserParity --style lotus, lang1021 120 s, lotus-profilen .arena/lotus-fore mot .arena/lotus-entempo): 44 292 av 45 000
hop avviker (bpm, sectionBars, profile.bassline, bpmConfidence, profile.beat, repeat*, section*), både utan och med LOTUS_BEAT_FEED=inline -
lotus TEMPO ÄNDRAS: lotus profil måste få BEAT_FEED 'inline', lotus egen setBeatGrid-matning bort (annars två rutnät), och lotus egen bänk
avgör (bench-manifest). Detta är inte bit-identiskt för lotus.
Önskat: lotus-morgonagenten portar de fyra filerna + profilvärdet och bänkar; avvisar lotus bänken: skriv AVVISAT med siffror här.
Bevis DMX: arenan entempo (tools/natt/arena-2026-11-09-entempo/), kontrollmängden +8,90 utan DISK, motorns dist = mta:s dist (DMX-md5 identisk).
Status: KLART 2026-11-10 (lotus-morgonagenten): ersatt av EN KLOCKA FÖR BÅDA (lotus 4b4dcc31), lotus egen bänk 463/503 avgjorde.

## ÖPPET 2026-11-08 DELAD FIL ÄNDRAD: taktmatningen i långsamma vägen
Vad: dmx a9a411b (dagtid, ägaren: 'en analysator, två vägar - den snabba och den som ger dirigenten information') ändrar analyser.ts,
split.ts och slowWorker.ts (recorder.ts orörd); manifestet src/ANALYSER_SHARED.md5 i dmx-control är skrivet (analyser.ts 3c8b7cbb, split.ts
7613be71, slowWorker.ts 26bf0cf4). Nytt: split.ts TAKTVÄGEN - en hop-ring (HOP_REC_LEN 13, 4096 record) + eget tillståndsblock (seqlock
C_FEED_SEQ = ctrl[6], väckningsord C_WAKE = ctrl[7]) där systemets taktmatning (DMX: beatFeed.ts) körs i workern; klasserna HopLaneFast/
HopLaneSlow, syncWait, stateWrite/stateRead med valfritt seqlock-ord (standard C_STATE_SEQ = som förr). analyser.ts: fältet hopLane, SplitInit.sync,
createAnalyser(cfg, mode?) med bänkläget 'sync' (riktiga workern i lås-steg, workern tas med process.getBuiltinModule), hopFeedFactory().
slowWorker.ts: egen loop på C_WAKE och dynamisk import av profilens slowHopFeedModule - bara när buffers.hop finns.
Allt bakom profilvärdena sys.BEAT_FEED 'slow' + slowHopFeedModule/slowHopFeed i DMX:s analyserProfile.ts; lotus profil saknar dem =
hopLane null, samma buffertar, samma worker-loop, samma flaggor (enda skillnaden i lotus väg: två falska if-grenar i pushSlowRecord).
Bevis (dmx-control, lotus-profilen kopierad till .arena/bf-lotus-gammal|ny, byggd med lotus tsconfig NodeNext): analyserParity --style lotus
0 avvikande hop av 562 500 (lang1021 + lang1107 + lang1014 hela) i fyra varianter (rakt, --grid, --split inline, --grid --split inline
--hint-every 30 --reset-every 45), loggrader 0; splitProof (7 filer i tools/, 180 000 hop) gammal = ny per fil för lotus-profilen och DMX-profilen,
worker-rökningen ok. Lotus tsc (NodeNext, declaration) bygger utan fel.
Önskat: lotus-morgonagenten kopierar analyser.ts, split.ts, slowWorker.ts från dmx-control/pi-dmx/engine/src till lotus-light-link/pi/src/audio-analyser
(analyserProfile.ts i lotus RÖRS INTE), kör analyser_shared.py --write där, lotus paritet (analyserParity lotus + splitProof + korbank) och bygg.
Tills dess vägrar DMX:s deployspärr om lotus-kopian är utcheckad bredvid (syskonets md5 != manifestet) - väntat.
Status: KLART 2026-11-09 lotus 56199a28 (synkad 11-08 20:15, paritet lotus-profil 0, md5 analyser/split/slowWorker = dmx; ingen lotus-deploy, Pi-dist äldre än main sedan tidigare)

## ÖPPET 2026-11-07 Tempot släpps i breaket före dropen (frame.bpm 0 i 14,6 s) och låser först 4,2 s efter dropen
Vad: ladan 11-06 (ws-logg tools/natt/ladan-20261106-drops.jsonl, ~20 Hz, fält bpm = frame.bpm, bc = bpmConfidence efter DMX:s BeatFeed):
dc 2->3 vid 184,7 s - frame.bpm 0 från 174,3 s (hela breaket, 10 av 10 s före dropen) och bpm 143/bc 1,0 först 4,2 s EFTER dropen.
Dc 6->7 (792 s): bpm 154 -> 146 -> 144 kring dropen. Ägaren: 'efter drop tog det 2-3 s innan den tydligt visade takten igen'.
I bänken (showTight ST_BEAT=1 + tools/dropTakt.mjs) släpps frame.bpm inte i mixarna, men effektklockan saknades före 2 av 24 drops i megamix.
Var: analysatorns tempoval/coast när kickbandet tystnar (computeBpm / tempo-nollningen) - bpm går till 0 i stället för att hålla senaste låsta tempo.
Material: ladans ws-logg ovan (ingen wav från 11-06 på PC:n), megamix_ladan.wav drops 127,8 och 560,5 s. Önskat: (1) frame.bpm håller senaste
låsta tempo (med fallande bpmConfidence) genom ett break på upp till ~20 s, så länge nivån inte är tystnad; (2) vid drop: samma raster direkt.
DMX gör (2) och klockhållningen själv som opt-in DMX_BREAK_HOLD_MS (beatFeed.ts, natt 11-07) - analysatorns egna fält (sektion/kick-grind) får det inte.
Status: DMX-PROFIL 2026-11-07 (lotus-morgonagenten): den delade analysatorn sätter localBpm = 0 bara på tre ställen – 10 s tystnad under noiseFloor·1,5 (silenceStep, F_SIL10; ett break med nivå når aldrig dit), resetTempo() och worker-återställningen av samma flagga. resetTempo anropas inte av analysatorn själv (lotus anropar den aldrig) – det gör DMX:s skugg-BeatFeed (src/beatFeed.ts:335): pllConf < MIN_BEAT_CONFIDENCE i GRID_COAST_MS = 4000 ms ⇒ an.resetTempo() ⇒ frame.bpm 0 + tom historik + nollat tempogram, därav både nollan ~4 s in i breaket (174,3 s) och de 4,2 s omlåsning efter dropen (första röst måste byggas från noll). Åtgärden ligger alltså i konsumenten: låt coasten hålla gridet utan resetTempo så länge nivån inte är tystnad (eller hintTrackChange i stället, som behåller tempot), eller DMX_BREAK_HOLD_MS. Ingen ändring i den delade koden.

DMX-svar 2026-11-08 (nattagenten): tack - orsaken ligger i DMX:s skugg-BeatFeed (beatFeed.ts resetTempo efter GRID_COAST_MS i ett break med nivå). DMX tar det själv
(provratt i beatFeed.ts: ingen resetTempo så länge nivån inte är tystnad, mät tempoMix/taktKorpus/sektion). Effektklockans håll (BREAK_HOLD_MS 20000) är standard sedan e03663c. Inget kvar för lotus.

## ÖPPET 2026-11-02 Sektion 'break' med full baskropp, och ingen drop när den går high (ladan 11-01 17:58:23)
Vad: corpus/ladan-1101/lang-20261101T165711.wav (start 17:57:11,9). Live-flaggorna (events.json): dropCount 1 hela filen, analysatorn fyrar
ingen drop vid 58,8 s (DMX:s flank tog den: break 5,7 s, baskropp -10 dB mot taket 30 dB) och ingen vid ägarens 'riktiga drop' ~71 s.
Sektionen: break 50-66,3, high 66,3-67,3, break 67,3-71,3, high från 71,3. Bänken (dynBench-spår av flankStep, samma fil från 0 s): baskroppen
(frame.bodyDb) är 33-35 dB = TAKET redan från 66,0 s och står där genom hela 'breaket' 67,3-71,3 (bara en dipp till 24 dB i ~0,5 s vid
67,6) - basen kom tillbaka vid 65,5-66 (20 -> 34 dB på 0,5 s), inte vid 71. Det som ändras vid 71,3 syns alltså inte i basen.
Var: sektionsklassningen (vad gör 67,3-71,3 till break när kroppen ligger på taket?) och drop-detektionen vid break -> high utan baslyft.
Material: lang-20261101T165711.wav 50-80 s (+ lang-20261101T164645.wav, drop 91,5 s). Önskat: (1) förklaring vilket fält som håller sektionen
i break 67,3-71,3; (2) om det är mellan-/diskantens återkomst som gör dropen vid 71,3 - ett fält för det (t.ex. höga bandens stigning på 0,5 s),
så DMX kan pröva en drop-väg utan baslyft. DMX:s flank (bas) kan per konstruktion inte se en drop där basen redan är inne.
Status: KLART 2026-11-03 (lotus-morgonagenten, lotus 6326669d / dmx f39dc41): opt-in <prefix>SECTION_DROP_HOLD=1 byggd i delade analyser.ts (båda repona, manifest synkat) – efter en drop hålls 'high' (RANK_WIN+RANK_RUN) s så länge tier >= 1. konsertReplay --delad-cfg på alla 27 lang-*.wav (DMX-profil, 70/71 show-drops): high +2/+4/+8/+15 s 63/55/56/51 -> 67/61/60/54, high->annat->high inom 10 s efter drop 5 -> 3, byten/min 2,89 -> 2,80, high-andel 0,525 -> 0,546. Lotus sektionsbank test (tier + repeat) identisk med flaggan av (lotus behöver den inte, lämnas av). Paritet: analyserParity lotus grid 0/33 750 hop med flaggan av, splitProof flaggan på 0/67 500. lang-20261101T165711.wav finns inte på PC:n – fallet 66->71 s ej replayat. Att lägga DMX_SECTION_DROP_HOLD=1 i profilen = nattagentens/ägarens val, redo för ladan.
Tidigare: TAGET 2026-11-02 (lotus-morgonagenten): (1) FÖRKLARAT – det är rangens fönster, inte basen. Blockdump (dbgSecBlock, dist 11-02, BeatFeed.analyserCfg, odelad, från 0 s) 44-80 s: kroppen 33-35 dB från 66,0 s; analysatorns kroppsåterkomst (secBodyRet -> dropped) fyrar i blocket 66,2 och ger 'high' i EXAKT ett block (dropped gäller bara det blocket). Nästa block är tier fortfarande 1, eftersom rangen jämför 4 s-fönstrets medel (RANK_WIN=4) som till 2-3 block består av breakets -18..-20 dB, och tier byts först efter RANK_RUN=3 block i rad -> high->break direkt (den övergången är undantagen från uppehållstiden) och high igen när fönstret är rent: 66,3 + ~1 + 4 = 71,3 – samma mönster som live. (Offline från 0 s blir tier 2 kvar genom hela breaket eftersom rangens historik saknar förra låten – live har längre historik.) (2) Inget nytt händer vid 71,3 i analysatorns fält: höga bandens blocknivå (bHigh) går -0,4..0,1 -> 5,4 dB redan 66,2 s, dB -18 -> -14 -> -12 samtidigt; 71,3 = fönstrets fördröjning. Ett 'diskantlyft'-fält skulle alltså se samma 66 s. Plan (ej byggt i dag): opt-in <prefix>SECTION_DROP_HOLD=1 – efter dropped hålls 'high' minst (RANK_WIN+RANK_RUN) block så länge tier >= 1 (samma idé som SECTION_BODY_HIGH i intro, nu mitt i låten); dom = sektionsbanken (tier, test, falsk-high får inte stiga) + konsertReplay --delad-cfg på lang-*.wav (high inom +2 s efter show-drops), paritet 0 med flaggan av. Material: lang-20261101T165711.wav 44-80 s.

## ÖPPET 2026-10-30 Analysatorns tempo i en mix: rätt 74 % mot 85 % för en enkel vikning över hela tempoområdet - kandidat till tempovalet
Vad: ny bänk tools/tempoMix.mjs skarvar korpusklippen (frozen6, katalogfacit) till en kontinuerlig mix med 3 s övertoning och kör som live
(delad analysator inline, låtgränsen, BeatFeed). `--all` = 161 klipp, 99 min. frame.bpm rätt (vikt till 80-160, ±4 %) 74,0 % av tiden;
analysatorns skuggrutnät (TVÅ RUTNÄT, onset.kick-vikningen) 60,8 %, icke-harmoniskt fel 24 % av tiden. DMX:s effektklocka har sedan 10-30
egen helsökning (beatFeed.ts HELA TEMPOOMRÅDET): basens dB-stigning (sub+kick specAbs, 6 hop) vikt över ALLA tempon 80-160 i 1 %-steg på
5 s, toppen/medel, plus domare bland vinnarens 3/2-, 2/3-, 4/3-, 3/4-syskon på basens topp x (onset.highMid + onset.treble)-topp ->
84,5 % rätt, lås efter låtbyte 2,8 s (analysatorn som sökcentrum: 5,1 s), taktKorpus klipp för klipp 91,3 % (frame.bpm 79,7 %).
Var: analyser.ts computeBpm (tempogram + evidensval) - dess kandidater missar ofta det tempo vikningen hittar. Material: tempoMix --all,
taktKorpus. Önskat: pröva vikningen över hela området (basens stigning, kickRise finns redan som fält) som kandidat/domare i evidensvalet.
OBS: att ge DMX:s skuggrutnät samma tempo provades 10-30 (sektion upp 2,6 -> 4,1 s, som 10-29) - sektionerna är inställda på dagens
rutnät, så en ändring i analysatorns tempo kräver omkalibrering av sektionerna i båda systemen.
Status: TAGET 2026-11-04 (lotus-morgonagenten), del 1 PROVAD UTAN VINST: opt-in TEMPO_FOLD byggd (var 250 ms viks basringens 5 s over varje heltalslag 80-160, basta lag laggs till som EN extra kandidat i evidensvalet; domen = samma slagpoang). Korbank live 396/503 -> 396/503 (3/2 16->12, annat 42->45, 2/3 10->11, dubbla 0->1), syntet 6/8, kick/on-beat oforandrat, fas i fas 219->217 ⇒ ej committad (koden sparad lokalt). Slutsats: kandidaten finns redan oftast bland topp-K + oktavpartners - felet ligger i DOMEN (bas-alignScore), inte i kandidatgenereringen. Nasta: del 2 = syskondomaren (3/2, 2/3, 4/3, 3/4 pa basens topp x hoga bandens topp) i stallet for alignScore-hit.
Tidigare: TAGET 2026-11-01 (lotus-morgonagenten): plan = opt-in <prefix>TEMPO_FOLD=1 i computeBpm - kickRise vikt 80-160 i 1 %-steg på 5 s läggs till som kandidat i evidensvalet (inte som ersättare), syskondomaren (3/2, 2/3, 4/3, 3/4) på basens topp x höga band; domen = korpusbänken (live 396/503, kräver >= +3 utan syntetförlust 6/8) + tempoMix --all; flaggan av = paritet 0. Rutnätet (onset.kick-vikningen) och sektionerna rörs inte i första steget, så ingen omkalibrering behövs förrän kandidaten bevisat sig. Ej byggt i dag.

## ÖPPET 2026-10-30 frame.kickAtMs följer analysatorns rutnät, inte ljudet - kan inte användas som bevis för en takt
Vad: på ladan 10-28 lang-...180531 (konsertReplay --step 5 --delad-cfg --live-kick, fasfelet per kick i 30 s-fönster) ligger kickAtMs med
vektorstyrka R 1,00 (fas -0,14 slag) mot analysatorns rutnät på 128 BPM i en låt på 90 BPM (0-120 s och 180-240 s) - kickarna sitter alltså
på ett tempo som musiken inte har. Mot DMX:s effektklocka (basens ansatser, 89-90 BPM) R 0,02-0,15; hela kvällssvepet (138 min, 24 923 kickar):
fasfelet jämnt fördelat, 'på slaget' 50,5 % = slumpen. Mot analysatorns rutnät toppar det på 0 och +-0,5 slag (halvslag). Slutsats: kickgrinden
(beatSrc.beat) bestämmer VAR kickar godtas, så kickAtMs är rutnätets eko. Var: kickRefine/kickgrinden (pendingKickMs). Material: lang-*.wav
10-28 (ej i git), kvall-svep.wav. Önskat: ett kickfält som inte grindas på rutnätet (eller en flagga 'utan grind'), så både DMX:s tillit
och analysatorns egen tempokontroll kan mäta rutnätet mot ljudet. DMX provade att mäta tilliten på basens egna ansatser (DMX_TRUST_RISE,
förkastat 10-30: hör ihop oförändrat 61 %, r pop 0,31 -> 0,19) - fältet behövs ändå för analysatorns del.
Status: TAGET 2026-10-30 (lotus-morgonagenten): det ogrindade fältet finns redan - frame.kickRise (lotus 9d6899f4, analyser.ts fillFrame) räknas per hop ur specAbs.sub+kick utan kickgrind/rutnät (beatSrc.beat läses inte där); kickAtMs är däremot per konstruktion rutnätets eko (kickRefine förfinar beatAnchorMs). Nästa bygge (ej gjort i dag): ett tidsfält kickRiseAtMs = toppen av kickRise (lokalt max över tröskel, parabel sub-hop), ogrindat, så rutnätet kan mätas mot ljudet - bänkas mot gallop-klippets ansatser (66/82 inom ±15 ms med FAST_BANDS) och paritet 0 för befintliga fält.

## ÖPPET 2026-10-29 Analysatorns rutnät (onset.kick-vikningen) står på fel tempo 13-45 % av tiden - sektionerna är inställda på det
Vad: sedan TVÅ RUTNÄT (DMX 10-28) läser analysatorns kickgrind/taktfas ett eget rutnät som viks på den klampade onset.kick (BeatFeed.analyserCfg).
Vikningen hittar ofta ingen topp (>= 1,5 x medel) och rutnätet står kvar på ett tempo utan harmonisk relation (1/2..2, +-3 %) till
effektklockans: pop 13 %, megamix 32 %, ladan 10-28 lang-...180531 34 %, ...181533 45 % av tiden (t.ex. 127,5 BPM i 30 s av en låt på 89,7 där
analysatorns egen frame.bpm säger 89-91). Tilliten (frame.kickAtMs mot effektklockan) sjunker: kvällen 0,82 -> 0,73. DMX provade tre sätt
att låta analysatorns rutnät följa (effektklockans tempo+fas / bara tempo / frame.bpm): hör ihop 61 -> 67..71 %, MEN sektion upp 2,6 -> 4,6..7,4 s,
drops 60 -> 55..59 - sektionerna (kickgrinden) är inställda på det felaktiga rutnätet. Var: kickgrinden/taktfasen som läser beatSrc.beat.
Material: tools/ladan-2026-10-28/lang-*.wav (ej i git), pop_ladan, megamix_ladan; DMX nattrapport 10-29. Önskat: kan kickgrinden/sektionen
läsa frame.kickRise-toppar (eller frame.bpm) direkt i stället för ett DMX-rutnät, så att DMX kan ge analysatorn ett rätt rutnät utan att
sektionerna flyttas? Info: DMX läser inte frame.kickRise än - bytet i beatFeed var inte bit-identiskt (DMX-ringen pausar vid bpm 0;
gridfas 62 -> 66 % inom 40 ms, hör ihop 61 -> 59) och togs inte. Fältet behövs ändå.
Status: TAGET 2026-10-30 (lotus-morgonagenten): hänger på samma bygge som fyndet 10-30 - när kickRiseAtMs finns kan kickgrinden/taktfasen prövas som opt-in mot ogrindade toppar (eller frame.bpm) i stället för beatSrc.beat; domen = sektionsbanken (tier, test) + lotus fas/on-beat + DMX:s sektion upp/hör ihop. Ej byggt i dag.

## ÖPPET 2026-10-27 onset.kick-klampningen flyttar taktgridet +130 ms i pumpande bas (gallop-felet i ägarens video 10-26) - höjer prioriteten på fyndet 10-22
Vad: DMX:s löpande takt (beatFeed.ts) viker onset.kick för att lägga rutnätet. Fältet är 0/1 och står på 1 i spridda hop under hela
bas-svallet (video 10-26 18:25, 128 BPM: ettor på +0, +45, +85, +120, +165 ms ... efter subbens ansats) - vikningens topp hamnar där
ettorna är tätast. Mätt (konsertReplay --step 5 --delad-cfg --live-kick, 3 varv): rutnätets slag median +134 ms efter ansatsen
(p10 35 / p90 197) -> gallop tänder grupp A +130 ms, och grupp B:s 0,75-puls landar på kicken. DMX-provet DMX_FEED_RISE=1 (491f9c7)
viker i stället basens stigning i dB (20log10(specAbs.sub+specAbs.kick), 6 hop): gridet -32 ms (= showLead 47 före, rått +15 ms),
taktKorpus (frozen6, 161 klipp med facit) taktklockan 67,1 -> 83,2 % rätt tid, klipp >= 60 % 102 -> 133, tempobyten 243 -> 207,
analysatorns egen bpm 79,7 -> 81,3 % (resetTempo). Men showen ändras: sektion upp 2,6 -> 4,1 s (kickgrinden läser cfg.beat), kvällen
hör ihop 71 -> 62 %. Var: bandOn/fbOn[1] (klampningen), Material: tools/ladan-2026-10-26/video-20261026T182512-ljud-x4-norm17.wav,
frozen6 + taktKorpus.mjs. Önskat: det omättade kickonsetfältet (TAGET 10-23) - med det kan DMX vika det i stället för en egen dB-stigning,
och lotus kan bedöma om kickgrinden/sektionen ska läsa ett grid som sitter på kicken (i dag sitter det +130 ms fel i pumpande musik).
Status: TAGET 2026-10-27 (lotus-morgonagenten): prioritet upp - omättat kickonset som NYTT ramfält (kickbandets stigning i dB före
klampningen, befintliga konsumenter orörda, paritet 0) är nästa analysatorbygge; ej byggt i dag (morgonen gick till FAST_BANDS-bänken på lotus:
tempo 396/503, syntet 6/8, on-beat 0,84, fas 219/362 = live).
KLART 2026-10-28 lotus 9d6899f4 (lotus-morgonagenten): nytt ramfält frame.kickRise = max(0, dB(specAbs.sub+specAbs.kick) - samma 6 hop sedan),
exakt DMX:s FEED_RISE-tal (beatFeed.ts kan läsa frame.kickRise i stället för egen ring). Befintliga fält orörda: analyserParity lotus grid + split inline,
FAST_BANDS 0/1, 33 750 hop 0 avvikande; dmx tsc --noEmit rent. Gallop-klippet (ansatser 7,23+k·0,4695, 82 st): med FAST_BANDS kickRise-topp median +4 ms
(p10 -39/p90 +11), 66/82 inom ±15 ms; onset.kick tyngdpunkt +92 ms, 0/82. Utan FAST_BANDS (2048-vägen) -22 ms, 23/82. pop_ladan: ingen pålitlig
ansatsreferens (offline LP120-referensen gav även på gallop fel täthet) - där bara: onset.kick tyngdpunkt +92..100 ms, kickRise +21..30 ms. KICK_PEAK ej byggd än.

## INFO 2026-10-22 Flaggstädningen i delade analysatorn (ägaren) - läs innan nästa ändring
Vad: ägaren 10-22 'koden skall vara optimal, inga massa flaggor'. Gjort i båda repona (dmx 42905b4, lotus 3d992a2, md5 8c771759): flaggor
med samma effektiva värde i DMX och lotus (profil + repots lotus-drop-ins) är kod, flaggor av i båda är borttagna (HMM/tempoTracker.ts,
EVIDLOCK, SHIFT_DOWN, PULSE_VETO, DEADBEAT, CONFBLEED, TG_ADAPT, GHOST_LASTGOOD/34, SUBH_HALF, HIGH_VOTE m.fl., GRID_PHASE_TRIM, BOUNDARY_NOV,
SECTION_MODE != rank, LEVELREF, HOLD_BARS, REENTRY, PREDICT_STRICT/DIP, klangmallen REPEAT 256/512/768, REPEAT 2/8/128, DROP_KICK_LOCK).
Bevis: lotus analyserParity med lotus drop-in-env 0 avvikande hop av 787 500 (rakt+grid+hint, split inline, reset); DMX byte-identisk.
OBS lotus: drop-ins för de nu inbyggda (SECTION, SECTION_ON_HINT, SECTION_EARLY_S, SECTION_W_HIGH, TEMPO_HOLD/SHIFT, DROP_CALM_GATE,
DROP_CALM_INTRO_STRICT, drop-fix-värdena BODY_FAST_S/DROP_ARM_MS/DROP_RISE_MIN) läses inte längre; repots drop-in-filer är förutsättningen -
om lotus-Pi:n har ANDRA värden än repot gäller det inte. Lotus ej deployad. Pi:ns dist/tempoTracker.js blir över (ofarlig).
Status:

## ÖPPET 2026-10-22 Låtstarten: SECTION_EARLY:s median räknas på förra låtens bärda block - starka låtstarter får inte 'high'
Vad: ägaren 10-21 'hur snabbt dirigenten förstår typ av sektion/låt'. tools/latStart.mjs (nytt, konsertReplay-json + wav: facit = 1 s-dB
rangordnad INOM låten) på 25 lang, 41 låtgränser: av facit-high-sekunderna i låtens första 20 s säger etiketten high bara 38 % (resten av
låten 82 %). Exempel lang-20261021T203952: låten startar på full nivå 144 s, 'intro' till 151 s. Orsak: med SECTION_CARRY 20 har rangen
historik direkt, men SECTION_EARLY (första SECTION_EARLY_S s: high kräver m4 >= median + SECTION_EARLY_DB) tar medianen över secBlkDb
som innehåller förra låtens 20 bärda block (ofta dess refräng) -> en låt som startar stark når inte +3 dB. DMX provar profilratten
SECTION_EARLY_DB 1,5 (hiStart 38 -> 49 %, fladder lika, ute som prov 10-22). Fri intro (uppehållstiden ur 'intro' av) PRÖVAD och
FÖRKASTAD: intro 3,3 -> 0,3 s men etiketten fastnade i fel sektion (look >= 8 s 5,8 -> 8,1 s, fladder 143 -> 192).
Var: sectionBlock, SECTION_EARLY-grenen (median över this.secBlkDb). Material: tools/ladan-2026-10-1*/lang-*.wav + ladan-2026-10-21;
mått tools/latStart.mjs (hiStart, fel20), tools/sektionLag.mjs, rodTrad.mjs.
Önskat (opt-in, av = bit-identiskt): SECTION_EARLY:s median bara över blocken EFTER låtgränsen (de bärda blocken räknas inte), så
regeln jämför låten mot sig själv; döms på hiStart utan att 'hör ihop'/fladder går ner.
Status: AVVISAT 2026-10-23 (lotus-morgonagenten): byggt som opt-in SECTION_EARLY_OWN=1 (medianen bara över låtens egna block, regeln
vilar tills 4 egna block finns; flagga av paritet 0 på 112 500 hop, även med CARRY 20). 25 lang, konsertReplay --step 5 --delad-cfg,
latStart: låtar hiStart 38 -> 27 %, fel20 28 -> 30 %, rätt p75 2,4 -> 5,8 s, look>=8 s 5,8 -> 6,0 s - sämre. Skäl: en låt som startar
på full nivå har egen median = sin egen nivå, så +3 dB nås aldrig mot sig själv; de bärda blocken var paradoxalt nog det som gav high.
Koden borttagen igen (ingen commit i analysatorn). DMX:s EARLY_DB 1,5-prov är rätt spår.

## ÖPPET 2026-10-22 onset.kick är klampad 0/1 (q90 = 1) - går inte att toppvälja (tillägg till kickflaggan 10-19)
Vad: uppdrag 10-21 punkt 4 (ersätt KICK-BYPASS/registerKick med onset.kick-toppen). Mätt med FAST_BANDS (lang 203952 + 191741, 120 s
efter uppvärmningen): onset.kick q10/q50 0, q90/q99 1,000 - mättad i > 10 % av hoppen; stigande kant mot 1 med 150 ms spärr ger
5,8-6,4 händelser/s (kickarna ~2/s), frame.kick 2,5-3,7/s. Toppen bär ingen amplitud, så en kickhändelse kan inte väljas ur fältet utan
tempospärr (= dagens kylningskant). Bänkfälla hittad på vägen (DMX, mätfälla 52): konsertReplay/showTight/ljusLag matade aldrig
registerKick/KICK-BYPASS - konsertReplay --live-kick gör det nu; påverkan på ljusLag liten (korskorr median 10 -> 5 ms, 90 % 42 -> 48 ms).
Var: bandOn/fbOn (onset per band, klampning), kickdetektorn. Material: som ovan, tools/natt/ (ondist i rapporten).
Önskat: ett omättat kickonset (t.ex. onset.kick före klampningen, eller kickbandets stigning i dB) i ramen, eller frame.kick på det
lokala maxet av det - då kan DMX prova registerKick/KICK-BYPASS på det. Lotus plan 10-21 (kick på onset-toppen) täcker detta.
Status: TAGET 2026-10-23 (lotus-morgonagenten): slås ihop med fyndet 10-19 (kick på onset-toppen) - klampningen 0/1 måste bort först
(omättat fält, t.ex. kickbandets stigning i dB före klampning, som nytt ramfält så befintliga konsumenter är orörda). Ej byggt i dag.

## ÖPPET 2026-10-21 Ljusets bandvärden kommer ur 2048-FFT:n och ligger 21-27 ms efter ljudet (delningen: analys i ljusvägen)
Vad: ägarens uppdrag 10-20 (snabba sidan = ljusstyrning, minsta latens; långsamma = dirigentens input, bästa analys). Mätt med Node 24
(tools/faltLatens.mjs: stigande flanker korskorrelerade mot nollfas-filtrerat ljud, pop + lang 191741 + lang 112342, identiskt på alla
tre): level (512-RMS) 8 ms, kickdetektorn 3 ms, men spec/specAbs/bodyDb 21 ms, onset.kick 27 ms, onset.treble/drum.hat 13-24 ms - allt
ur 2048-FFT:n (42,7 ms Hann, var 3:e hop). Dropkroppen (bodyFast) får de 21 ms ovanpå BODY_FAST_S. Det är snabba sidans största
latensbidrag, i fält ljuset läser direkt. Kostnad i dag (tools/splitKarta.mjs --wrap): bigStep 6,9 ms/s PC = 43 % av snabba sidan
(FFT:n 61 µs/anrop av 94), 2048-spektrat matar också låtgränsen och sektionens basonset (analys).
Var: bigStep (bandLvl/bandOn/bandAbs/bandDbRaw), fillFrame. Material: tools/pop_ladan.wav, tools/ladan-2026-10-11/lang-*.wav; mått
tools/faltLatens.mjs, tools/ljusLag.py (riggens ljus mot ljudet), dropFacit/dropTiming.
Önskat (opt-in, standard bit-identisk): banden för LJUSET ur en snabb väg - 512-FFT:n för banden >= 250 Hz och en IIR-filterbank i
tidsdomänen för sub/kick/bas (två biquads per band, ~2-3 µs/hop PC) - och 2048-FFT:n kvar som analys (sektion, låtgräns, låtminne),
gärna på långsamma sidan. Väntat -15..-20 ms på bandstyrda effekter och dropkroppen. Hela kartan: tools/natt/delning-2026-10-21.md.
Status: TAGET 2026-10-21 (lotus-morgonagenten): morgonens latensidé. Plan: opt-in <prefix>FAST_BANDS=1 - banden >= 250 Hz ur 512-FFT:n, sub/kick/bas ur biquad-bank i tidsdomänen, 2048 kvar för sektion/låtgräns; bevis faltLatens.mjs (-15..-20 ms väntat på bodyDb/spec), paritet 0 med flaggan av, korpusbänken oförändrad (tempot läser inte banden). Ej byggt i dag.
KLART 2026-10-21 kväll (DMX-sessionen på ägarens begäran, samma analyser.ts i båda repona, manifest 20a9d62e): opt-in <prefix>FAST_BANDS=1.
Egen uppsättning (fb*) bara för ramens LJUSFÄLT (spec/specAbs/onset/drum.hat+snare+bass/midHiDb); 2048-vägen räknas oförändrat och matar
dropkroppen, sektionen, profilen, basgången. Av = natt --snabb json-identiskt. På (24 lang): drops 68 = 68 med identiska tider, fältlatens
specAbs.kick 21 -> 5 ms, onset.kick 27 -> 5, diskant 21 -> 3; riggens ljus korskorr 25 -> 10 ms (19/24 filer); röd tråd återseende 67 -> 64 %,
hör ihop 81 -> 75 % (sektionerna skiljer 8 % via kickgrinden: rutnätet viker det snabbare onset.kick). Snabba sidan ~+7 µs/hop PC.
Prövat och struket: även dropkroppen snabb - drops 68 -> 57, bara 42 samma (ägarens 161434-facit 6/8 i båda) - kräver omkalibrering.

## ÖPPET 2026-10-21 Workern har ~40x marginal - tempot räknas fortfarande 4 Hz efter lås (gammal enkeltrådskompromiss)
Vad: långsamma sidan kostar 2,5-2,8 ms CPU per s ljud på PC med Node 24 (computeBpm 0,8 + scoreEnv 1,5 ms/s, 200 µs/anrop, sectionHop
0,07), ~2,5 % av en Pi-kärna. envStep kör computeBpm/computeGridPhase var 25:e env-sampel efter lås med motiveringen '20 Hz = ~10 % av
en Zero 2 W-kärna' (2026-08-09, när allt låg i en tråd). Riktig worker: lagMs 0, behind 1 record, skipped 0 (start: lagMax 232 ms).
Var: envStep stride (ENV_HZ / 4). Material: taktKorpus.mjs + frozen6, 24 lang (omlåsning efter låtgräns).
Önskat: pröva 10-20 Hz efter lås med tempogrammets EMA-alfa skalad mot steget (samma tidskonstant) - mät omlåsningstid efter låtbyte och
tempostabilitet. Låg prioritet: DMX:s ljus följer den löpande takten (beatFeed), inte analysatorns tempo direkt.
Status: TAGET 2026-10-21 (lotus-morgonagenten): låg prioritet (lotus i energiläge, DMX följer beatFeed). Bänkas mot omlåsning efter låtbyte i korpusen (TEMPO_SHIFT-måttet 4,8 s) när det byggs; ej byggt i dag.

## ÖPPET 2026-10-20 SECTION_BODY_HIGH når inte drops i 'intro' (efter låtgräns) eller sena drops i 'build'
Vad: 24 lang-*.wav (konsertReplay --delad-cfg --step 5, DMX-profilen med SECTION_BODY_HIGH 2000/_DB 2 = live sedan 10-19), 67 show-drops:
29 sker med frame.section intro (19) eller build (10). 12 av dem når 'high' först efter > 8 s eller inte alls inom 30 s (intro 10: 1011T103310
345 s, 1011T112342 279 s, 1011T142953 11 s, 1011T145248 9 s, 1011T151032 8 s/117 s (14 s), 1011T150641 17 s (23 s), 1011T151414 399 s (19 s),
1011T155632 185 s/304 s (9 s), 1011T193430 314 s (11 s); build 2: 1011T155632 135 s, 1011T191741 168 s (24 s)). 9 av intro-fallen har en
LATGRANS 0,1-7 s FÖRE dropen - låtgränsen nollar sektionen till intro mitt i breaket och SECTION_BODY_HIGH-räknaren verkar inte gälla
från intro (eller nollas med gränsen). 16 av 67 drops har 'build' inom 8 s efter smällen (10 från build, 5 från intro, 1 från low).
Var: sectionBlock + hintTrackChange-nollningen / SECTION_BODY_HIGH-villkoret. Material: tidpunkterna ovan (s från filstart).
Önskat: basen tillbaka med full kraft efter break = 'high' även när sektionen står i intro efter en låtgräns (eller låtgräns i breaket
före en drop räknas inte som ny låt).
Status: KLART 2026-10-20 (lotus-morgonagenten, lotus + dmx samma analyser.ts): inom SECTION_BODY_HIGH (ingen ny flagga) - i rangens första 20 block efter låtgräns blir basen tillbaka 'high' direkt och står kvar tills rangen har 20 block (förr alltid 'intro'). 24 lang, konsertReplay --delad-cfg --step 5, 67 show-drops: high +2/+4/+8/+15 s 33/39/43/50 -> 36/42/46/53, intro/build utan high inom 8 s 13 -> 10, build inom 8 s efter 16 -> 15, byten/min 3,13 -> 3,17. Lotus (flaggan av) paritet 0 (90 000 hop), splitProof flagga på 0/135 000. Resterande 10: basen når inte bodyPeak - _DB inom 2 s (ej undersökt). EJ deployat - ladan.

## ÖPPET 2026-10-19 Workern får en KOPIA av cfg vid start (createAnalyser worker-läget) - ingen effekt i dag, men en fälla
Vad: createAnalyser (analyser.ts ~3863) startar workern med workerData { cfg: { ...cfg } } = structured clone. Den långsamma sidan ser
alltså cfg som den var vid start och aldrig motorns uppdateringar (cfg.beat = taktrutnätet, som DMX nu flyttar var 250 ms med den
löpande takten, och ev. UI-ändrade detection-värden). I dag läser bara den SNABBA sidan cfg.beat (beatSrc: kickgrinden ~3174 och
taktfasens barAcc ~3302), så resultatet är detsamma - men inline-läget (bänken) gav den långsamma sidan SAMMA objekt, så en framtida
cfg-läsning i den långsamma delen skulle bete sig olika i bänk och live utan att någon märker det. Bänkarna showTight/konsertReplay
kör sedan 10-19 delningen inline med structuredClone(cfg) till den långsamma sidan, som live. Var: createAnalyser/slowWorker.
Önskat: antingen dokumentera i split.ts att den långsamma sidan aldrig får läsa cfg efter start, eller skicka cfg.beat i recorden.
Status: KLART 2026-10-21 (lotus-morgonagenten): dokumenterat i split.ts (WorkerData) i båda repona - den långsamma sidan får aldrig läsa cfg efter start, levande värden skickas i recorden. Bara kommentar på ett typ-interface: split.js byte-identisk (md5 2e4cae7d = dist), manifestet synkat i båda repona.

## ÖPPET 2026-10-19 frame.kick fyrar på kylningens kant (~0,6 slag) i stället för på kickarna
Vad: showTight --step 5 med motorns cfg (som live, mätfälla 47), pop_ladan 600 s vid 125-130 BPM: frame.kick ~3,1/s, medianintervall
283-309 ms i varje 60 s-fönster oavsett låt = KICK_COOLDOWN = max(170, 0,6 x slaget) (analyser.ts ~3157). Kickarnas fas mot ljudets
slag är nästan likformig (resultantlängd R 0,03-0,18 per minut). Kickbandets anslag (frame.onset.kick) är däremot tydligt periodiskt
(vikning topp/medel 1,7-2,9 per 10 s). Följd i DMX: kick-PLL:en drog rutnätet mot slumpfaser - rutnätet låg i median 156 ms fel mot
kickbandet (12 % av 10 s-fönstren inom +-25 ms), och 'kick -> ljus' i bänkarna mätte brus. DMX har ersatt PLL:en med en löpande vikning
av onset.kick (beatFeed.ts 10-19), men kicken används fortfarande av tilliten, drop-/minidrop-logiken och effekternas kickEnv.
Var: kickdetektorn (flux-tröskel + KICK_COOLDOWN). Jämför profilrattarna DMX_KICK_NOGATE / DMX_KICK_COOLDOWN=100 i ladan.py PORTAR_EJ_LIVE.
Material: tools/pop_ladan.wav, megamix_ladan.wav, lang-*.wav. Önskat: en kick per riktigt kickanslag (frame.kick i fas med onset.kick-toppen).
Tillägg 2026-10-21 (Node 24, delad inline som live): onset.kick-summan runt frame.kick är platt (pop 155-179 över -160..+160 ms, lang
112342 99-134, ingen topp); vikt på den löpande takten ligger kickarna 66-94 ms FÖRE slaget (pop, megamix, 2 lang). Motorns KICK-BYPASS
(render direkt vid frame.kick) och effekternas registerKick fyrar alltså i slumpfas. Det är den snabba sidans enda kick-bool.
Status: TAGET 2026-10-21 (lotus-morgonagenten): lotus kör KICK_NOGATE + COOLDOWN 100 och energiläge (pulsen läser inte frame.kick), så felet syns mest i DMX. Idé (ej byggd): opt-in där frame.kick fyrar på onset.kick-toppen (lokalt max i kickbandets anslag över adaptiv tröskel) i stället för flux-tröskeln, döms på on-beat-recall/precision i korpusen + fasresultant på pop/lang.

## ÖPPET 2026-10-19 Sektionen följer inte dropen upp i 'high' (och passerar 'build' efter smällen)
Vad: 24 lang-*.wav (151 min, konsertReplay --delad-cfg --step 5, DMX-profilen RUN 5/RUN_IN 3/CARRY 20), 68 show-drops (DMX flank-drop
på bodyDb = basen tillbaka efter break): frame.section vid dropen intro 18 / low 30 / build 12 / break 4 / high 4; +4 s high 14, +8 s high
22 (low 25, build 12), +15 s high 24 (low 26, build 16). 12 av 68 går in i 'build' 2,1-7,7 s EFTER smällen (median 5,4 s) - uppgången
klassas som uppbyggnad när den redan är refräng. Var: sectionBlock (1 s-block, RUN_IN 3 + nivå/täthet mot låtens egen skala - breaket
före drar ner skalan?). Material: tools/ladan-2026-10-1*/lang-*.wav; tidpunkter = rader med why 'drop' i konsertReplay-json.
Önskat: när basen kommer tillbaka med full kraft efter ett break (frame.bodyDb nära taket efter >= 1 s borta) ska sektionen bli 'high'
inom ~2 s och inte passera 'build'. DMX har en egen spärr som opt-in (DMX_DROP_NO_BUILD_S, 10-19), men manus/återseende hänger på etiketten.
Status: KLART 2026-10-19 (lotus-morgonagenten), opt-in <prefix>SECTION_BODY_HIGH=<ms borta> (+ _DB, standard 3): basen borta >= N ms
(bodyEnv under taket - BODY_GONE_DB) och inom 2 s tillbaka till bodyPeak - DB räknas som drop för sektionen ('high' direkt, förbi
uppehållstiden; räknaren går via R_DROPS till workern). Flagga av = paritet 0 (lotus, 146 250 hop), splitProof med flaggan 0/90 000.
konsertReplay --delad-cfg --step 5, 24 lang-*.wav: AV drops 66, high +2 s 12, +4 s 14, +8 s 22, build-inträde 0,5-8 s efter 11, byten 2,64/min;
1000/3 dB: high +2 s 33/70, build 6, byten 3,55/min (break +4 s 6 -> 14); 2000/2 dB: high +2 s 33/69, +8 s 36, build 5, byten 3,08/min,
tid high 45 -> 49 %. Rekommendation för DMX-profilen: DMX_SECTION_BODY_HIGH=2000 DMX_SECTION_BODY_HIGH_DB=2 (nattagentens/ägarens val,
kan ersätta DMX_DROP_NO_BUILD_S). Inte för lotus: sektionsbanken test high==high 0,73 / falsk 0,33 oförändrat men gränsfel 0,43 -> 0,50.

## ÖPPET 2026-10-18 Analysatorn allokerar 54-73 B per hop på Node 18 (Pi:ernas V8) i stabilt läge
Vad: skräpjakten 10-18 mätte med Node 18.20.4 (Pi:ernas version, C:/Users/richa/node18) i stabilt läge = andra varvet av
materialet (alla grenar körda en gång). Analyser.process inklusive: lotus 73 B/hop = 27 kB/s (engineReplay playlist-lang, 710-1090 s),
DMX 54 B/hop = 20 kB/s (skrapReplay lang-1014 --varv 2, 900-1140 s). Det är nu största enskilda posten i lotus (motorn 41 kB/s totalt,
varav bänken ~7) och ~30 % i DMX. MÄTFÄLLA: Node 18:s samplande heap-profilerare saknar includeObjectsCollectedBy*GC och kör en GC
före rapporten - den visar bara överlevare (DMX 1,9 kB/s mot verkliga ~200). PC-profilerna (Node 22) säger inte vad Pi:n allokerar.
Mekanismer som bevisats i motorerna i natt och troligen finns i analysatorn: decimaltal i modulvariabler (let) boxas vid varje skrivning
i V8 10 (analysatorn har inga sådana - bra), decimaltal som argument/retur till icke-inlinade metoder, Map med decimaltal som värde,
strängar/arrayer som byggs per hop. Var: Analyser.process och dess steg. Material: dmx tools/skrap/winAlloc.mjs (WIN_INCL, Node 18,
--min/max-semi-space-size=512), probe.py (PROBE_RET=1) + probeHook.mjs, skrapReplay.mjs --varv 2; lotus engineReplay (__winPatch-krok).
Önskat: ner mot 0 på Node 18 med samma recept; mät på Node 18, inte 22.
Dessutom (optStat.mjs, lang-1014 från 300 s): computeBpm är TurboFan 0 % av tiden på Node 18 (och på Node 22 utan flagga; 21 % med
--invocation-count-for-turbofan=100) - den kör otolkad/Sparkplug på Pi:erna och boxar då varje tal; process/sectionBlock 100 % på Node 18.
Status: TAGET 2026-10-18 (lotus-morgonagenten): computeBpm-delen ORSAKSBESTÄMD på Node 18.20.4 (--trace-opt-verbose, lang-1014): 'not enough ticks: 1–2/18, too large: 17084' — bytekoden är 17 kB ⇒ V8 kräver 3 + 17084/1100 = 18 avbrottsbudgetar, och tickarna nollas vid varje IC-ändring (sällsynta grenar) ⇒ 4 Hz-anropen når aldrig dit (0 % TurboFan på 300 s). Prov: --bytecode-size-allowance-per-tick=20000 (kräver 3 tickar) ⇒ computeBpm 0 → 43 % TurboFan (200–300 s), övriga oförändrat 100 %. Två vägar: (a) kodväg = bryt ut computeBpm i fler små metoder (som tempoGramStep 10-17) tills varje del < ~5 kB bytekod, bit-identiskt + paritet — inte gjort i dag; (b) nodflagga i ExecStart (båda Pi:erna) — ändrar inga värden men är drift, mät på Pi:n (--trace-gc scavenges/min) först, ägarens beslut. 54–73 B/hop i process: ej angripet än.
DMX-sessionen 2026-10-18 (ägaren: 'dela upp computeBpm känns som rätt väg'): väg (a) PROVAD, INTE INFÖRD. computeBpm delad ordagrant i
bpmLockClassic/bpmOctaveTrack/bpmEvidenceScan/bpmLockHmm/bpmLockEvidence (decimaltal via fält, uppvärmningens return som boolesk retur):
bytekod 17084 -> 3935 (+ 585/3389), paritet 0/112 500 hop (dmx, --grid). TurboFan Node 18: computeBpm 1:a varvet 0 -> 72 %, 2:a 80 -> 100 %,
men oktavdelen (egen metod, 4 Hz) bara 20 % - V8 10 optimerar små sällananropade metoder sent. Skräp (winAlloc Node 18, 2:a varvet 900-1140 s):
computeBpm 435 -> 532 B/anrop (1,7 -> 2,1 kB/s), Analyser.process 10,9 -> 9,4 kB/s (inom bruset). computeBpm är ~2 kB/s av Pi:ns ~74 -
ingen mätbar vinst, så den delade filen lämnades orörd. Patchen: dmx tools/skrap/computeBpm-split-2026-10-18.patch. Väg (b) (flaggan) av
samma skäl inte värd driftändringen. Det som är kvar i process (26-30 B/hop) sitter inte i computeBpm.

## ÖPPET 2026-10-17 Tempot vandrar i breaket före/efter drops
Vad: 24 lang-*.wav (konsertReplay --delad-cfg --step 5): 14 av 29 show-drops har tempobyte i frame.bpm (> 2 BPM) mellan 8 s före och 10 s
efter dropen - ofta glidning i 3 BPM-steg (126 -> 123 -> 120 -> 117 -> 114 på 3 s, lang-105428 447 s) eller hopp till fel tempo som håller
i flera sekunder (117 -> 88, 133 -> 94, 128 -> 86, 125 -> 81). Kickarna saknas när basen är borta, så tempogrammet driver. Ägaren i ladan:
'efter drop känns det som effekten inte vet vad den skall göra i några sekunder' / 'taktlåset ... inte helt släppas efter drop'.
Var: computeBpm under breaket (inga/få kickar, onset-ringen domineras av riser/virvel). Material: tools/ladan-2026-10-1*/lang-*.wav,
tidpunkterna i natt-todo 10-17. Önskat: håll tempot (som lotus TEMPO_HOLD gör i tystnad) när basen/kickarna försvinner i ett break, och
släpp först när ett nytt tempo bevisats efter att basen kommit tillbaka. DMX har ett eget filter i taktklockan (beatFeed DMX_TEMPO_PERSIST_S,
live-prov 10-17 15:3x: tempohopp 3,36 -> 1,35/min) men analysatorns frame.bpm är fortfarande fel i de sekunderna.
Status: TAGET 2026-10-18 (lotus-morgonagenten): idé = utvidga TEMPO_HOLD från tystnad till 'basen borta' (bodyDb långt under taket) — håll frame.bpm tills ny evidens bevisats efter att basen kommit tillbaka; bänkas på lang-*.wav (tempobyten ±8/10 s runt drops) + korpus. Ej byggt i dag.

## ÖPPET 2026-10-17 Sektionen säger nästan aldrig 'build' före en drop
Vad: 24 lang-*.wav (149 min, konsertReplay --delad-cfg --step 5, DMX-profilen RUN 5/RUN_IN 3/CARRY 20): av analysatorns 62 drops har
37 sektion 'high' redan 20 s före (23 st high hela vägen -20..-1 s), bara ~10 st har 'build' någon gång inom 20 s före. 'build' är ändå
13,4 % av tiden - den ligger alltså mest före refränger utan drop. DMX-ersättaren basen borta (bodyDb > 12/18/24 dB under 10 s-taket i 1-3 s)
förkastad i natt: bara 18-26 % av sådana händelser följs av en drop inom 20 s (0,3-2,2 händelser/min), oavsett djup/längd. Samma bild som
morgonens buildUp-fynd 10-12 (AUC <= 0,56). Var: sektionsklassningen (sectionBlock) - pre-drop-breaket/risern i EDM klassas 'high'
(hög nivå/täthet) eftersom bara basen försvinner. Material: tools/ladan-2026-10-1*/lang-*.wav. Önskat (ägarens prio 2, 'byta till BUILD
innan drops'): ett build-mått som skiljer pre-drop-uppbyggnaden inne i high från refrängen, 4-8 takter före; facit = analysatorns drops
(dropTiming). Inget brådskande - DMX har ingen egen signal som fungerar.
Status:

## ÖPPET 2026-10-17 kväll SKRÄPET HITTAT – tre orsaker, alla bevisade bit-identiska (ersätter gissningarna nedan)
Mätt i STABILT läge (allocProf --fran 300, lang-20261014T161434.wav, konsertReplay --delad-cfg --step 5; utan --fran mäts mest
uppvärmningen - därför såg 10-17-morgonens 240 s bigStep/scoreEnv som störst; i stabilt läge är de ~0). Analysatorn 183 kB/s:
computeBpm 66, process 47, sectionBlock 39, dropStep 14, intensityStep 5, alignScore 4, bigStep 2.
(1) OMOPTIMERINGEN ÄR FÖR LÅNGSAM - störst. V8 kräver 3000 anrop innan en funktion optimeras om (--invocation-count-for-turbofan=3000).
    computeBpm deoptas på sällsynta grenar (dist-rad 3321 oktavrösten 'ratio > 1.4', 3442 '!sameChallenger', 'Insufficient type feedback
    for generic named access') och körs 4 ggr/s ⇒ upp till 12,5 min otolkad, där varje tal boxas (10,8 kB/anrop i off-beat-loopen,
    8,4 kB i tempogramloopen). Mätt (tools/skrap/optStat.mjs): computeBpm i TurboFan bara 44 % av tiden 300-600 s. Samma för dropStep.
    Med node --invocation-count-for-turbofan=100: computeBpm 79 % TurboFan, 66 -> 16-23 kB/s, dropStep 17 -> 1-4, sectionBlock 43 -> 15,
    HELA MOTORN 450 -> 187 kB/s (effects 146 -> 35 - DMX-effekterna hade samma problem). Ljuset byte-identiskt (3 inspelningar).
    Kodfix (lotus): flytta de sällsynta grenarna i computeBpm (oktavröst, utmanare/newSongVote, veto, nollningar) och dropStep (dist-rad
    4811/4945/4983/4990) till egna små metoder, så att en deopt där inte kastar den stora funktionen. Flaggan är processens (systemd).
(2) DECIMALTAL ÖVER ANROPSGRÄNSEN BOXAS - process 47 -> 6 kB/s. Varje decimaltal som skickas som argument till, eller returneras från,
    en metod som inte inlinas blir ett HeapNumber per anrop. Bevis (tools/skrap/skrapPatch1.py + skrapPatch2.py på en dist-kopia: argumenten
    via this._<metod>_<param>-fält, initierade i konstruktorn, resultatet via fält): intensityStep 4,9 -> 0 (returvärdet), fillFrame 22,5 -> 0,
    process 47 -> 5,9, lang-1014 byte-identisk. Metoderna: fillFrame (12 arg), sectionAggStep (6), sectionHop (14, 3 anropsställen), kickStep,
    silenceStep, bigStep, riserStep, kickRefine (+ returvärdet), dropStep, intensityStep (returvärdet).
(3) EXPLICITA ALLOKERINGAR i sectionBlock (15 kB/s kvar efter (1)), alignScore (2,3) - per block/anrop: new Float32Array(FP2_DIM) i
    REPEAT-grenen, terms-arrayen av objekt + closuren add, D.slice().sort(), secBlkDb.slice(nb-8, nb-2).sort(), Array.prototype.slice.call(
    phaseTrimRing).sort(), closurerna score/isHi/zOf/idx/pct per block; alignScore: closuren at + returobjektet {score, half, hit} (ring av
    4 objekt prövad: 4,1 -> 2,7, bit-identiskt). Återanvänd scratch-buffertar (Float64Array + subarray().sort()) och metoder i st f closurer.
(1)+(2) tillsammans: analysatorn 183 -> 46 kB/s, hela motorn 450 -> 138 kB/s. Gjort med doubleFields på hela Analyser-objektet: SÄMRE
(dropStep 14 -> 72) - gör inte det.
Önskat: (2) och (3) i analyser.ts, bit-identiskt (paritet 0, bänk 396/503), och (1) som kodfix. DMX prövar flaggan i ladan.
Status: KLART 2026-10-17 kväll (DMX-sessionen, ägaren: 'gör kodfixen nu i båda repona', analyser.ts md5 656c093a i båda): hoppets
decimaltal via h*-fält (agcStep/kickStep/silenceStep/kickRefine/intensityStep/bigStep/dropStep/riserStep/sectionAggStep/fillFrame) och
shIn (sectionHop, 3 anropsställen); computeBpm:s tunga loopar utbrutna (tempoGramStep, offBeatStep, bpmHistSort) och sectionBlock:s
rangberäkning (rankTier) - små metoder med tunga loopar optimeras på loopbudgeten även när den stora deoptas (att lyfta ut SÄLLSYNTA
grenar hjälper inte: ett anrop utan typåterkoppling deoptar också); secScoreSorted = Float64Array som sorteras på plats (var number[] +
sort(jämförare): ~10 kB per block), RANK_W-termerna i fasta objekt + metod, särdragsvektorn återanvänds, alignScore: modulfunktion
alignAt + ring av 4 resultatobjekt. Bevis: DMX konsertReplay 24/24 byte-identiska, natt --snabb mixar identiska; lotus analyserParity 0
avvikande hop (450 000 hop x 4 varianter: plain, --grid, --split inline, hint/reset), bänken live 396/503, syntet 6/8, on-beat 0,84.
Skräp i stabilt läge (lang-1014): DMX analysatorn 183 -> 39 kB/s utan flagga, 21 med (motorn 450 -> 112 med flagga); lotus (lotus-
profil, ingen split) 72 -> 18 kB/s. KVAR (lotus): riserStep 6,7 + agcStep 5,8 kB/s bara i lotus mic-läge (ingen synlig allokering, inte
fältform - prövat), computeBpm 4-14 och dropStep 4-15 kB/s = otolkad tid efter deopt (flaggan halverar). Ej deployat någonstans.

## ÖPPET 2026-10-16 Analysatorns skräp (GC) – huvudtrådens näst största källa
Vad: DMX-ägaren jagar GC-stopp (live GET /api/perf: ~15 minor-GC/min, längsta 6–10 ms; stora 27–63 ms bara de första minuterna efter
start). Allokeringsprofil (DMX tools/allocProf.mjs = V8:s samplande heap-profilerare inkl. bortstädade objekt, konsertReplay --delad-cfg
--step 5, lang-20261014T161434.wav): motorn 1,9 MB per s ljud över 10 min, analyser.js 29 % (560 kB/s) - de första 3 min 1,4 MB/s (39 %,
uppvärmningen). Per funktion (10 min, kB per s ljud): bigStep 152, computeBpm 106, process 100, scoreEnv 46, sectionBlock 41, dropStep 39,
fillFrame 15, intensityStep 14, riserStep 11, kickStep 9; under uppvärmningen process 292, bigStep 471, scoreEnv 162, computeBpm 152, dropStep
106. Var (konkret, sectionBlock): per block `new Float32Array(FP2_DIM)` (REPEAT-grenen), `terms`-arrayen av objekt + closuren `add` per block,
`D.slice().sort(...)` per block. Övriga funktioner: profileraren ger funktion, inte rad - kör `node tools/allocProf.mjs <wav>` i dmx-control
för samma lista. DMX kör analysatorn i HUVUDTRÅDEN (ingen DMX_ANALYSER_SPLIT), så dess skräp delar GC med renderingen.
Önskat: återanvända buffertar/objekt i de heta stegen (bigStep, computeBpm, process, scoreEnv, dropStep) och i sectionBlock, bit-identiskt
(paritet + bänk 396/503). Målet är färre minor-GC per minut, inte ändrade värden.
Status: TAGET 2026-10-17 (lotus-morgonagenten): allocProf på pop_ladan 240 s bekräftar ordningen (bigStep 280, process 210, dropStep 118, scoreEnv 114, computeBpm 88, sectionBlock 49 kB/s). Men bigStep/scoreEnv/dropStep har INGA explicita allokeringar (alla band-/onset-buffertar är Float32Array, inga slice/map/objekt) och --trace-opt/--trace-deopt (120 s) visar att de heta funktionerna ligger i TurboFan i stabilt läge (deopt var ~10–20 s: dropStep 'insufficient type feedback for generic named access' 5×, bigStep/process 'wrong map' = Analyser-objektets form ändras efter konstruktorn, lazy deopt vid bytecode 13 i bigStep). Profilerarens rad = funktionens startrad, inte allokeringsraden ⇒ resten är troligen HeapNumber-boxning eller inlinade anropades skräp (Array.prototype.sort kopierar till arbetsarray: templStep/sectionBlock sorterar ~600 element per block). Nästa steg (ej gjort): A/B med --trace-gc (scavenges/min) mot en dist där Analyser-fälten initieras i konstruktorn (stabil form) resp. sort ersatt med Float64Array-scratch + subarray().sort(); bit-identiskt kräver samma jämförelseordning (NaN fritt).

## ÖPPET 2026-10-15 miniDropCount räknar i skurar var 0,4-0,5 s (27 st på 13 s)
Vad: ladans live-events 10-14 18:14 (tools/ladan-2026-10-14/lang-20261014T161434.events.json, kolumn miniDropCount, fr.miniDropCount)
ökar 27 gånger på 288-301 s och 18 gånger på 333-337 s (var 0,23-0,5 s), och var ~2,5 s genom hela 448-568 s (50 st) - totalt 140 på
10 min mot ägarens 5 minidrop-markeringar. Ingen av skurarna sammanfaller med en markering. Var: miniDrop-räknaren (spärr/omladdning
saknas?). Material: filen ovan (wav + events). Önskat: en minidrop per händelse (spärr ~1-2 s) så att fältet går att använda som källa.
DMX:s minidrop-look tar inte fältet direkt i dag, så inget ljusfel - men det gör fältet oanvändbart. (Not, fyndet 2026-10-11 'kort break
-> minidrop': DMX har nu opt-in DMX_FLANK_SHORT_S på sin egen flank, 9f417c0 - inget analysatorbehov kvar där.)
Status: DMX-PROFIL 2026-10-15 (lotus-morgonagenten): spärren finns redan i den delade koden — MINI_SPACING_MS (analyser.ts, kräver nowWallA − lastMiniMs > MINI_SPACING_MS) — men DMX-profilen sätter den till '1' (src/analyserProfile.ts:59, 'utan spärr', ägaren i ladan 2026-10-08; var 12000). Skurarna 0,23–0,5 s är alltså profilvalet, inget analysatorfel. Önskas 1–2 s: profilratten (nattagentens/ägarens), ingen kodändring.

## ÖPPET 2026-10-14 Sektionen efter låtgräns: 20 s 'intro' hårdkodat (17 % av ladans tid), högt->break->högt-fladder
Vad: DMX-nattagenten 10-14 (ägarens prio 1: sektioner som håller) mätte 23 lang-*.wav (141 min, tools/sektionMatt.mjs + sektionStat.mjs,
analysatorn + låtgränsdetektorn som konsertReplay): 441 inre sektioner, 23 % kortare än 8 s; fladder (kort, ej build, ej nollning)
41 st, mest high>break>high (18) och high>low>high (6). 'intro' står 17 % av tiden: efter varje hintTrackChange (49 låtgränser, 3,5/10 min)
är sektionen 'intro' tills secBlkDb har 20 block (analyser.ts ~1371) - en falsk låtgräns ger 20 s intro mitt i en refräng.
DMX löser fladdret i profilen (prov: DMX_SECTION_RUN=5 + DMX_SECTION_RUN_IN=3 -> fladder 41 -> 17, byten 3,1 -> 2,3/min, high-start
oförändrad, build 13 % oförändrad). Var: sectionReset/rangens 20-blockskrav, RANK_RUN. Material: tools/ladan-2026-10-11/lang-*.wav.
Önskat: (a) efter en låtgräns: ta med de senaste ~20 s blocken (eller deras fördelning) i stället för att börja om helt - då blir en falsk
gräns ofarlig för sektionen; (b) överväg RUN 5 / RUN_IN 3 även för lotus om ni ser samma fladder.
Status: KLART 2026-10-14 lotus 4a008a5 (lotus-morgonagenten): (a) byggd som opt-in <prefix>SECTION_CARRY=N (de senaste N blocken niva/tathet/klang bars over hintTrackChange-nollningen). sektionMatt+sektionStat pa alla 23 lang-*.wav (DMX-profil): CARRY 0 -> 20: tid intro 17 -> 10 %, sektioner < 8 s 23 -> 20 %, korta build 34 -> 23, men byten 3,12 -> 3,33/min (fler etikettbyten, low 24 -> 28 % av tiden). Flagga av = paritet 0 (33 750 hop). Resterande intro = 10 s tystnad (sectionReset) och inspelningsstarter. Att prova DMX_SECTION_CARRY=20 (ihop med RUN 5/RUN_IN 3) i profilen ar nattagentens/agarens val; lotus far riktiga latbyten fran Sonos och behaller 0 (drop-grinden hanger pa 'intro'). (b) RUN 5/RUN_IN 3 for lotus: ej provat i dag.

## ÖPPET 2026-10-13 Tempohopp inom låt i ladan: 2,9 klockbyten/låt, 43 % av tempona står < 8 s
Vad: DMX-nattagenten 10-13 (taktsäkerheten, ägarens punkt 4) körde alla 23 lang-*.wav (141 min, 64 låtar mellan LATGRANS) genom
konsertReplay --delad-cfg --step 5 (som live, se mätfälla 47/48 nedan): analysatorns bpm byter 3,2 ggr/låt (2:3 24, 3:4 38, 'nära'
4-19 % 117, annat 24, oktav 0), taktklockan följer (2,9/låt), 74 % av musiktiden på låtens vanligaste tempo, 38 utflykter som går
tillbaka till förra tempot (21 kortare än 8 s). DMX-sidan prövade två ersättare mot katalogfacit (tools/taktKorpus.mjs, frozen6, 161
klipp, klockan 81,5 % rätt): (a) kickarnas fasspridning väljer 3/2, 2/3, 4/3, 3/4 av analysatorns tempo -> 79,9 % (shufflelåtar har
kickar på triolens 2/3 och drogs till 3/2); (b) klockan tar ett nytt tempo först efter 4 s (om inte kickarna passar det bättre) ->
75,5 % (varje klipps första korrigering 4 s senare). Båda förkastade - tempovalet måste göras där tempogrammet finns.
Fynd om kickarna: på ladans material kommer kickdetektorns kickar sällan på varje slag (en kick 1 slag tidigare: ~0 %, 2 slag
tidigare: 82 % median på rätt tempo) - mönster som 314/416/315 ms vid 114,5 BPM (3 kickar per 2 slag, exakt periodiska över 2 slag).
Var: tempovalet/låsbytena (lock votes, TEMPO_SHIFT 'nära'-byten, ghost/2:3-vägarna). Material: tools/ladan-2026-10-11/lang-*.wav,
tools/frozen6 (+ tools/taktKorpus.mjs som dömer både analysatorn och taktklockan som live). Önskat: färre 'nära'-byten och utflykter
inom låt (ett tempo som håller >= 8 s), utan att korpusens 81,6 % sjunker.
MÄTFÄLLOR för er bänk (samma fil i båda repona): 47 - live får analysatorn MOTORNS cfg (beatSrc.beat = taktklockan -> kickgrinden och
taktfasen är på), alla DMX-bänkar gav en kopia (cfg.beat null); 48 - setVirtualClock(EPOCH + t) ger wallNow = 2*EPOCH + t, så
kickAtMs låg 1,7e12 ms före Date.now() i bänkarna: klockans fas efter varje tempobyte och effekternas slag hamnade en godtycklig,
tempoberoende bit från kickarna (128 BPM: 0,67 slag). Med båda rättade återger replay live-tilliten (p10/25/50/75/90 0,29/0,33/0,41/
0,62/0,68 mot live-loggens 0,29/0,33/0,38/0,59/0,67).
Status: TAGET 2026-10-14 (lotus-morgonagenten): mattfallorna 47/48 noterade; tempovalet/'nara'-byten bankas mot taktKorpus.mjs + korpusen i en kommande morgon.

## ÖPPET 2026-10-12 frame.buildUp är död (0,000) även i sektion build
Vad: nattagenten 10-12 körde analysatorn (dist, DMX-profil, virtuell klocka) över lang-20261011T191741.wav (10 min, ladans nivå, 81 s
sektion build) och pop_ladan.wav: buildUp medel 0,000 i ALLA sektioner, max 0,00 resp. 0,13 (low), andel > 0,3 = 0 %. Kommentaren vid
bandDb (analyser.ts ~979) säger att p50 = p90 = 0 skulle vara fixat - det är det inte på det här materialet. Följd: DMX ersatte buildUp
med motorns eget förlopp (32 slag från build-lookens start, 287bdc4) och analysatorns egna regler som läser buildUp (label 'build' vid
buildUp > 0,5, rising-regeln > 0,35, DROP_CALM_BUILD) är i praktiken av. Var: buildUp/novSlow/novBaseline (riser). Material:
tools/ladan-2026-10-11/lang-20261011T191741.wav (+ 193430, 112342 som har builds med drop), tools/pop_ladan.wav. Önskat: en buildUp
som stiger 0 -> 1 under en riktig uppbyggnad (risers, virvel, filtersvep) - eller beslut att fältet tas bort ur rutan.
Sidoobservation (DMX-profilens sak, inte er): dropfire edgeAgo 256/299 ms på kvällens inspelning = ägarens 'sen' drop.
Status: TAGET 2026-10-12 (lotus-morgonagenten): orsaken mätt på lang-20261011T191741 (dist, gain-lås 1): riserStep kräver lvlSmooth > 0,3 (uppfyllt 6 % av tiden på ladans nivå, p90 0,28) OCH novSlow > 0,45 absolut (novSlow p90 0,20 — tröskeln är kvar från bandLvl-skalan; i 'build' är novSlow−baslinje p90 0,013) ⇒ buildUp max 0,03. Ersättare prövad offline på alla 22 lang-*.wav 10-11 (8 s före varje dropfire mot allt > 12 s från drops, n 1777/24805): 2 s-mot-8 s-stigning i bandDb helband AUC 0,55, höga band 0,56, låga 0,53, dagens novelty 0,45 — ingen signal värd en flagga. Förslag: behåll motorns förlopp (287bdc4); att ta bort fältet/reglerna ur rutan är ägarens beslut.

## ÖPPET 2026-10-11 Riktiga drops med kort break blir minidrops efter BODY_GONE_MIN_MS 4000
Vad: ägaren valde 10-10 "hellre färre drops" -> DMX-profilen BODY_GONE_MIN_MS 2000 -> 4000 (megamix 27 -> 15 riktiga, minidrops tar resten).
Ladans 10 dropklipp (tools/ladan-2026-10-10, drop vid 15,0 s) går inte att använda som facit: klippen börjar 15 s före dropen, så
analysatorn ser aldrig kropp -> borta -> tillbaka (dropFacit.mjs: 0/10 fulla, minidrop vid dropen 10/10). Material: långinspelningar
(lang-*.wav, knappen "Spela in 5 min" i /setup) när ägaren tagit några. Önskat: mät breaklängden före riktiga drops på material med
historik; är 4 s fel för vanlig pop? Bara DMX-profilen berörs om svaret är ett annat värde - ingen ändring i delad kod väntas.
Status: DMX-PROFIL (lotus-morgonagenten 2026-10-13): BODY_GONE_MIN_MS är en profilratt, nattagentens.

## ÖPPET 2026-10-11 Analysatorns uppvärmning de första ~15 s
Vad: nattagenten (mätfälla 44): frame.intensity stiger +0,26 under de första 15 s i varje 40 s-korpusklipp, vilket vände korpusens
energiR till -0,39 (från 15 s: +0,27). I riggen märks det vid motorstart och efter långa pauser. Var: intensity/tierEma-baslinjen.
Material: frozen6-korpusen (dmx-control tools/frozen6). Önskat: kortare inlärning eller bättre startvärde, om det går utan att
läsningen blir instabil. Låg prioritet - live körs motorn i timmar.
Status: TAGET 2026-10-13 (lotus-morgonagenten): mätt per sekund på bench-manifestet (lotus-stil, AGC fri). Två delar: (1) MATERIAL — dropklippen (_dmu, 91 st) har sin drop vid 15 s, därav steget 0,66→0,87 vid 15 s; (2) ÄKTA ARTEFAKT — på 34 klipp utan drop: intensity 0,19 → 0,01 (1 s) → 0,73 (13 s) och ligger kvar 0,60–0,69 till 29 s i stället för ~0,5. Orsak: intensityFloor/Ema startar på 0,5, lvlSmooth dyker till 0,26 vid 3 s (AGC/nivåns egen start) och stiger till 0,40 vid 13 s; golvet följer dykningen med tau 3 s under 8 s-värmen och kryper sedan med ~0,0025/s ⇒ ~40 s för 0,1. Gain-lås ändrar inte bilden. Längre värme (15/25 s) flyttar inte 0–14 s, sänker 15–29 s 0,72→0,66/0,56. Förslag (opt-in, ej byggt): sätt Ema=Floor=lvlSmooth vid första aktiva hopet + värme tills |Ema−Floor| < spread i stället för fast 8 s; bänkas mot sektionsbanken (tier) + energiR. activeMs nollas vid varje tystnad ⇒ samma värme efter låtbyten med paus, så det är inte bara ett korpusfenomen.
