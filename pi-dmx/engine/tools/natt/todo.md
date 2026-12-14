REGLER FÖR BÄNKNING (ägaren 2026-12-01, gäller VARJE natt, läs före allt annat). Bakgrund: natten 12-01 lade ~2 h ljusdomare (9 frön, övning +
  kontroll, bas + prov) på en ändring i EN effekt (PUMP_VILA) och fick -0,03 = ingenting. Pump spelar bara några procent av tiden, så domaren på hela
  filerna späds ut till noll. Ägaren: "är det slutavstämning för enbart en effekt?? som har tagit kanske 2 timmar totalt? känns inte helt bra".
  1. ÄNDRING I EN EFFEKT: mät bara på avsnitten där effekten spelar (dirigentens val ur konsertReplay/showTight --dirigent-alla, t.ex. sektionlook.py).
     Hela ljusdomaren (ljusskak/bank.py --hela, flera frön) körs bara om avsnittsmåttet visar en tydlig skillnad. Annars: skriv provet i idébanken
     som "ägarens öga i ladan" och gå vidare.
  2. SNABB SÅLLNING FÖRST: ett frö på övningsfilerna. Ser det ut som brus (inom ±7 på övningen) stannar provet där; kontrollmängden och fler frön
     bara för det som klarar sållningen.
  3. BÄNKARNA STOPPAR 07:00: ingen bänk får starta efter 07:00, och en bänk som kör 07:00 avbryts (spara det som hunnits, skriv var den stannade).
     Datorn ska vara fri på dagen (huvudsessionens avstämningar och lotus-mätningar fick vänta 09:20-10:43 den 12-01).

HUVUDSESSIONEN 2026-12-02 01:35 (läs före baslinjen): HEAD innehåller ENERGILAGRET steg 2 (aa0e8c58: stepEnergy räknar pulsen med den delade
  kärnan kedjan/hjartslag.ts) och steg 3 (f1107d18: klockan tänder slaget). Ljuset är ändrat MED FLIT och baslinjen blir INTE bit-lik med
  ren-2026-12-01. Domaren (9 frön) mot e1454fe3: steg 2 övning -6,49 / kontroll +2,58, steg 3 övning -19,51 / kontroll -15,08. Det är mätt och
  väntar på ägarens beslut - jaga det inte, laga det inte och ändra inte kedjan/hjartslag.ts (delad med lotus). Jämför nattens prov mot
  HEAD:s egen baslinje. Före båda stegen: tagg backup/fore-energilagret-20261201 (= e1454fe3). Allt i .arena/energilagret/status.md.
  TILLÄGG 12-02 kväll: HEAD har också energilagret STEG 4 (08f0e157: klockans slaghöjd per plats i takten; ljuset ändrat igen med flit -> ny baslinje; domaren 9 frön mot e1454fe3: -7,45 / -9,33) och golv och tak i output (19ce4e9b: standard = samma ljus, md5 lika). Ägarens öga på diagrammen: ladan i dag är bättre i 160345. Väntar på ägaren: ska DMX-energin gå tillbaka till läget före? Diagramverktyget: tools/visa.py (ljudets basvåg mot riggens ljus).

NATTEN 2026-12-13 (schemalagda körningen, ingen arena, ingen motorkod; HEAD d65d1152, engine/src orörd sedan 5c106160 = ladan25, INTE utlagd; ladan kör ladan24 = d9bde877; inget DMX-ord från ägaren om ljuset sedan 12-08 20:15):
UPPDRAG: inga nya i todo. NÄSTA 12-12 (a)-(g) väntar på ägarens ord -> natten prövade gårdagens brist (3): "under tak 40 % syns slagen inte mot kicken". Vad i Förfest kostar takt - taket, uttoningen eller lookvalet?
BASLINJE natt.py (tools/natt/2026-12-13.json, rad i scoreboard): varje kolumn lika med 2026-12-12 (json skiljer bara datum/tidS/git). ren-2026-12-03 gäller för Fest.
FÖRFEST ISÄRTAGEN (stundkvall.mjs har fått STUND_TAK=<andel> = ratten Tak dragen efter knapptrycket, som STUND_FADE; utan flaggan byte-lik 12-12 - kontrollerat 6 av 6 mot .arena/natt1212/forfest-*.json.
  Sex långa, 76 min, STUND_TAKT=1 + STUND_BIND=75; json .arena/natt1213/<variant>-<fil>.json, körskript kor.sh; lookar och byten identiska i alla fyra, 24/24/8/16/63/41):
  variant (tak / uttoning)        svängning % av tak (per fil)          lyft vid kick   uppsteg/s % av tak
  bas     40 % / 0,5 s  (= knappen)  24,0  (21/12/32/25/26/25)             1,30            189
  f25     40 % / 0,25 s               27,5  (25/14/37/29/30/28)             1,30            242
  t100    100 % / 0,5 s               24,7  (22/11/34/26/28/26)             1,31            196
  t100f25 100 % / 0,25 s              27,8  (25/12/38/29/31/29)             1,31            249        (Fest, 12-11: 32 %)
  SLUTSATS: av Fest 32 -> Förfest 24 % tar TAKET 0,3-0,7 (ingenting), UTTONINGEN 0,5 s 3,1-3,5, och resten ~4 är dirigenten (drop av + aldrig full fart = andra looker).
  Lyftet vid kick rörs inte av någon ratt (1,30-1,31): uttoningen gör slagen grundare, inte otajtare. f25 mot bas: hårda uppsteg/min 87/52/156/121/153/124 -> 114/70/188/162/201/167 (+30 %),
  tänd median 24/19/32/27/31/29 -> 21/18/26/23/27/25.
  Per look (bas / f25 / t100 / t100f25, svängning % av tak): duel 33/41/34/44, kickregn 39/46/41/45, minnet 26/33/26/31, gallop 38/43/40/45, slagga 38/42/40/44, dansparet 44/49/44/49, stege 25/30/26/32;
    orörda av båda rattarna: chase 9/9/9/9, linjalen 11/12/11/13, basgang 14/15/14/15, varannan 19/21/20/21, eko 9/10/9/10, svall 2/2/2/2.
BRISTER: (1) RÄTTELSE AV 12-12 brist (3): droppar (lyft 0,99/1,00/1,00/1,00) och tryckvag (0,86 i alla fyra) är lika platta mot kicken med tak 100 % och uttoning 0,25 s - det är inte Förfests rattar,
  utan avsnitten de spelar i (160 s / 55 s) eller lookerna själva. (2) chase platt i alla fyra (9 %, lyft 1,02-1,03) - som 12-12. (3) Fest: samma tre som 12-07.
IDÉ: ingen i natt (ingen kod att föreslå: taket är gratis, uttoningen är ägarens val 12-07 "öka uttoning på förfest ... till 0,5 s" och snabbare föreslås inte; talen är underlag om han frågar).
TAJTHET: oförändrad (Fest samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt till analysatorn. 12-06- och 11-30-fynden utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a)-(g) som 12-12; (h) ska ett läges takt bedömas: tak-ratten behöver inte mätas igen (gratis), uttoningen kostar ~3,5 procentenheter per halvering 0,5 -> 0,25 s;
  (i) droppar/tryckvag i Förfest: vill ägaren veta varför de är platta, mät samma avsnitt i Fest-läget med lookvalet låst (inte gjort).

NATTEN 2026-12-12 (schemalagda körningen, ingen arena, ingen motorkod; HEAD c2c20a61, engine/src orörd sedan 5c106160 = ladan25, INTE utlagd; ladan kör ladan24 = d9bde877; inget DMX-ord från ägaren sedan 12-08 20:15):
UPPDRAG: inga nya i todo. NÄSTA 12-11 (a)-(f) väntar alla på ägarens ord -> natten kontrollerade gårdagens underlag för (f): är de "jämna" lookerna (chase 9 %, linjalen 11 %) verkligen platta, eller är måttet blint för löpare?
BASLINJE natt.py (tools/natt/2026-12-12.json, rad i scoreboard): varje kolumn lika med 2026-12-11 (json skiljer bara datum/tidS/git). ren-2026-12-03 gäller för Fest.
NYTT MÅTT TAKTBUNDENHET (stundkvall.mjs STUND_BIND=<ms>, fältet taktBind per look: uppsteg DMX/s över alla lampor, andel av uppstegen inom +-<ms> från en kick i analysatorn,
  andel av tiden i samma fönster, lyft = kvoten, kickar/s; utan flaggan är utdata lik 12-11 - kontrollerat 12 av 12 json). Sex långa, 76 min, fönster 75 ms, körskript .arena/natt1212/kor.sh, tabell tab.py.
  Alla looker: 64 % av uppstegen vid kick, 49 % av tiden -> lyft 1,31 (Fest) / 1,30 (Förfest). OBS analysatorn ger 3,1-3,9 kickar/s här (fler än slagen), så lyftet har tak nära 2.
  Fest, lyft (svängning % av tak):    linjalen 1,78 (19), frasraknare 1,66 (3), eko 1,60 (7), slagga 1,48 (35), vagbrytare 1,47 (50), party 1,43, minnet 1,42, gallop 1,31, backbeat 1,30, kickregn 1,28,
    varannan 1,21, tryckvag 1,20, sopa 1,20, dansparet 1,18 (50), droppar 1,10, stege 1,10, chase 1,06 (12), duel 0,89 (47; 50 s), svall 0,88 (48).
  Förfest: linjalen 1,62 (11), motor 1,62, slagga 1,58 (38), frasraknare 1,51, kickregn 1,47 (39), minnet 1,42, gallop 1,26, duel 1,23, drops 1,22, basgang 1,18 (14), varannan 1,10, dansparet 1,10 (44),
    svall 1,03 (2; tyst avsnitt), chase 1,02 (9; 201 s), droppar 0,99 (15; 160 s), tryckvag 0,86 (23; 55 s).
BRISTER: (1) RÄTTELSE AV 12-11: linjalen är inte platt - liten svängning per lampa men 80-85 % av uppstegen på kicken, bäst av alla. Svängningsmåttet (max - min per lampa och sekund) missgynnar
  looker där ljuset flyttar sig; läs båda måtten. (2) chase platt i BÅDA måtten (lyft 1,06 / 1,02, svängning 12 / 9 %), 201 s i Förfest. (3) Förfest: droppar 0,99 och tryckvag 0,86 - under tak 40 %
  syns deras slag inte mot kicken. dansparet/duel/svall har hög svängning men lågt lyft = de slår på annat än kicken (inte nödvändigtvis fel; fönstret mäter bara kick).
IDÉ, FÖRKASTAD (aldrig i src; variant i kopia av bygget .arena/natt1212/a/dist, en rad i effects/chase.js): CHASE_SLAG - chase stegar alltid per slag (mclk) i stället för per basnot när
  bassline >= 0,6 (nästan alltid på ladans musik, se kommentaren i dmxDirigent.ts rad 108). Hypotes: basnotssteget är skälet till att chase inte följer kicken. FEL: lyft 1,06 -> 1,12 (Fest, 62 s) /
  1,02 -> 1,05 (Förfest, 201 s), uppsteg 130 -> 78 / 75 -> 61 % av tak per s, svängning 12 -> 7 / 9 -> 8 %. Lookar och byten identiska 12 av 12. Mindre ljus, ingen takt vunnen. Ingen domare (regel 1).
  Chases platthet sitter alltså inte i stegklockan; kvar att titta på om ägaren vill: svansen (exp(-d*1,6): en lampa av åtta bär ljuset) och att formen (audio/treble) inte har någon kickterm som väger.
TAJTHET: oförändrad (Fest samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt till analysatorn (3,1-3,9 kickar/s är onset-räkningen, känt). 12-06- och 11-30-fynden utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a)-(e) som 12-11; (f) ersätts: vill ägaren ha mer takt i Förfest eller gallra - chase är kandidaten (platt i båda måtten), INTE linjalen; rör chase bara på hans ord, en i taget;
  (g) använd STUND_TAKT=1 + STUND_BIND=75 ihop när en look ska bedömas för takt.

NATTEN 2026-12-11 (schemalagda körningen, ingen arena, ingen motorkod; HEAD 5fa9f88c = ladan25 + kalibreringens mätsida, engine/src orörd sedan 5c106160, INTE utlagd; ladan kör ladan24 = d9bde877; inget DMX-ord från ägaren sedan 12-08 20:15):
UPPDRAG: inga nya i todo. NÄSTA 12-10 (a)-(e) väntar alla på ägarens ord -> natten mätte i stället LAGET avsnitt 4 fråga 000 (a) och (c): syns takten i Förfest och Middag, och vad gör uttoning 0,5 s mot 1 s i Middag.
BASLINJE natt.py (tools/natt/2026-12-11.json, rad i scoreboard): varje kolumn lika med 2026-12-10 (json skiljer bara datum/tid/git). ren-2026-12-03 gäller för Fest.
TAKTEN PER LÄGE OCH LOOK (stundkvall.mjs har fått STUND_TAKT=1 -> fältet taktLook = svängning per LAMPA och sekund (max - min på starkaste kanalen, DMX, medel över tända lampor,
  median per look) och STUND_FADE=<s> = ratten Uttoning dragen efter knapptrycket; utan flaggorna är utdata byte-lik 12-10. Sex långa ur tools/ladan-2026-11-13|14/, 76 min,
  ordning 151659/160345/171840/193040/193818/200719; json .arena/natt1211/<stund>[-f0.5]-<fil>.json, körskript kor.sh, tabell tab.py):
  lampans svängning i % av lägets tak:  Fest (tak 255, uttoning 0,25) 24/16/34/35/38/31 = 32 %   Förfest (107, 0,5) 21/12/32/25/26/25 = 24 %   Middag (62, 1 s) 11/5/22/18/20/19 = 17 %
  Förfest per look (% av tak, Fest -> Förfest; olika avsnitt, så bara riktning): kickregn 35 -> 39, gallop 37 -> 38, slagga 35 -> 38, dansparet 50 -> 44, drops 35 -> 31, minnet 29 -> 26,
    duel 47 -> 33, varannan 28 -> 19, sopa 24 -> 16, linjalen 19 -> 11, chase 12 -> 9 (214 s). Kickens looker håller takten under taket 40 %; de jämna (chase, linjalen, basgang 14 %, droppar 15 %) är plattast.
  Middag per look: kaskad 19 %, twin 18 %, mono 14, pendel 14, sangare 11, drift 11, sokljus 5 % (93 s). De två som bär Middag (75 % av tiden) är också de som visar takten bäst.
  MIDDAG UTTONING 1 s -> 0,5 s (ägarens fråga (c), bara mätt, inget ändrat): svängning 17 -> 21 % av tak (per fil 11/5/22/18/20/19 -> 13/6/28/22/24/23; kaskad 19 -> 22, twin 18 -> 23,
    sangare 11 -> 16); hårda uppsteg/min 2,4/1,4/7,8/7,7/9,3/13,5 -> 4,4/2,4/16,4/16,4/16,7/21,6 (dubbelt); tänd median 23/20/31/29/32/28 -> 21/20/27/26/30/24. Lookar och byten lika.
BRISTER: (1) 160345 Förfest 42-179 s: "svall" står 137 s med lamporna på DMX 17-23 (svängning 2,5 DMX = 2 % av tak). ORSAK, två saker som inte är fel i svall: (a) avsnittet är tyst
  (nivå 0,04-0,09, "tyst" slår av och på vid släckgränsen) - i Fest ger kickregn 17,6 DMX = 7 % på samma avsnitt; (b) EN refräng på 141 s utan händelse, och i Förfest stiger tier
  aldrig till full (dirigentrader .arena/natt1211/val-fest|forfest-160345.json: Fest byter svall -> kickregn efter 3,4 s när tier blir full, Förfest har inget byte 40,4 -> 181,1 s).
  Look-tak i sträck är förkastat 11-04 - inget prov. (2) Middag: samma två brister som 12-10 (kaskad 45 %, twin 30 %), patcharna väntar. (3) Fest: samma tre som 12-07.
IDÉ: ingen i natt (allt i kön väntar på ägarens ord; inga fler logikprov i dirigenten utan hans öga). Nattens tal är underlag för hans val av uttoning i Middag.
TAJTHET: oförändrad (Fest samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt till analysatorn. 12-06- och 11-30-fynden utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till fler looker i Middag: båda patcharna (se 12-10 (a)); (b) säger ägaren 0,5 s i Middag: STUND_RATTAR i src/moment.ts (ett tal), bygg, stundkvall
  fest/forfest ska vara identiska; (c) de sju aldrig valda, KORT_DIPP, LAND_REFRANG, CARRY_FRAS, DROPPAR_HALVA väntar; (d) ingen arena utan ARENA-uppdrag; (e) inga fler logikprov i
  Fest-dirigenten utan ägarens öga; (f) vill ägaren ha mer takt i Förfest: de jämna lookerna (chase 9 %, linjalen 11 %) - en i taget, hans öga.

NATTEN 2026-12-10 (schemalagda körningen, ingen arena, ingen motorkod; HEAD 3b29fcca = ladan25 + nattens verktyg 12-09, INTE utlagd; ladan kör ladan24 = d9bde877; inget ord från ägaren sedan 12-08 20:15):
UPPDRAG: inga nya i todo. KLART 2026-12-10: NÄSTA 12-09 (a) "mät först" - toggle-vägen i Middag mätt (se IDÉ). Ändrat: ingenting (ägarens ord först).
BASLINJE natt.py (tools/natt/2026-12-10.json, rad i scoreboard): varje kolumn lika med 2026-12-09 (json skiljer bara datum/tid/git). ren-2026-12-03 gäller för Fest.
MÄTFEL I GÅR, RÄTTAT: 12-09 års Middag-tal (kaskad 49 %, twin 25 %, byten 3/14/8/14/29/34 och MIDDAG_HIGH 12 %) togs på .arena/fas1/skarv/lang-*.wav (en arenas
  kopior med samma filnamn, INTE samma ljud - `find` gav dem först). Bevisat: stundkvall på skarv-kopian = .arena/natt1209/bas-171840-forfest.json byte för byte.
  I natt är ALLT kört på de riktiga (tools/ladan-2026-11-13|14/, samma som 12-08), bas och prov med samma anrop (.arena/natt1210/kor.sh, tab.py).
  Slutsatserna står sig, talen flyttar sig: bas kaskad 45 % / twin 30 % (= 12-08), MIDDAG_HIGH kaskad 11 % / twin 33 %. FÄLLA: ta alltid inspelningarna ur tools/ladan-2026-11-1*/.
MIDDAG, FYRA VARIANTER (sex långa, 76 min, ordning 151659/160345/171840/193040/193818/200719; json .arena/natt1210/<v>-<fil>-middag.json + val-<v>-<fil>.json):
  bas (HEAD):           kaskad 45 %, twin 30 %, pendel 7, sangare 6, mono 6; störst per fil kaskad 63/70/54 %, twin 46/48 %, kaskad 51 %; byten 8/17/6/8/36/29 = 104 (0,9-1,7/min); unika 5/8/4/5/11/7
  a MIDDAG_HIGH:        twin 33 %, drift 12, kaskad 11, pendel 11, mono 10, sangare 9, sokljus 9; störst twin 23, drift 23, drift 31, twin 46, twin 52, twin 20 %; byten 21/24/8/10/36/38 = 137; unika 8/8/6/7/11/8
  b HIGH + TOGGLE:      kaskad 17 %, sokljus 16, pendel 16, drift 14, sangare 13, twin 10, mono 10; störst pendel 19, drift 23, drift 31, kaskad 27, pendel 21, kaskad 21 %; byten 24/24/8/16/63/41 = 176 (1,7-2,8/min); unika 9/8/6/7/11/8
  c TOGGLE ensam:       kaskad 63 % (störst 54-71 % i alla sex) - sämre än bas, faller.
  Gemensamt: tak 62 håller, ejLugn tom, drop/mini/strobe 0, svart rigg lika (4,7/8,0 % = tysta partier). Hårda uppsteg/min bas 2,4/1,4/7,8/7,7/9,3/13,5 -> b 1,3/0/5,9/5,6/5,5/9,0.
  Hålltid median bas 27/17/50/22/19/20 -> b 18/17/40/20/17/20 s; kortaste 10/7,8/14,9/1,1/0,3/2,3 -> 2/4,1/13,9/1,1/0,3/2,3 s.
BRISTER (Middag, riktiga inspelningarna): (1) refrängen = kaskad (enda lugna taggad high): 45 % av tiden; (2) toggle-låtar = twin: 193040 46 %, 193818 48 % (828 av 1717 s) - i 13 av 17
  byten i en toggle-låt blev det twin; (3) MIDDAG_HIGH ensam flyttar bara problemet: twin blir störst (33 %) och 193818 går 48 -> 52 %.
IDÉ, VÄNTAR PÅ ÄGARENS ORD (aldrig committad, ingen flagga; patch tools/natt/prov/middagtoggle-20261210.patch, EN rad, läggs OVANPÅ middaghigh-20261209.patch):
  MIDDAG_TOGGLE - i middag räknas en ensam lugn toggle (twin) inte som en pool: `clearBass = toggles.length > (md ? 1 : 0)`. Då rankas hela lugna poolen och twin
  behåller basgångens boost. Med HIGH (variant b): ingen look över 31 % i någon fil, twin 30 -> 10 %, kaskad 45 -> 17 %, sju looker på 10-17 %.
  PRISET: byten 104 -> 176 på 76 min (1,4 -> 2,3/min; 193818 36 -> 63), för i en toggle-låt blev varje sektionsbyte förr "twin igen". Ensam (c) gör den kaskad till 63 %.
  AV-LÄGET: Fest och Förfest 12 av 12 stundkvall-json identiska mot nattens egen bas (b och c). Ingen domare (den dömer dansgolvets show; Fest orörd).
TAJTHET: oförändrad (Fest samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt till analysatorn. 12-06- och 11-30-fynden utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till fler looker i Middag: lägg in BÅDA patcharna (middaghigh + middagtoggle, `git apply --ignore-whitespace` från repo-roten), bygg,
  kör om .arena/natt1210/kor.sh bas/b för fest+forfest (ska vara identiska) och committa med backup-tagg; bara HIGH ensam avråds (twin tar över); (b) de sju aldrig valda
  (breathe, rullandning, airglow, andrum, aurora, gryning, mullra) är samma sju i alla fyra varianter - sektionstaggen low, en i taget, bara på ägarens ord;
  (c) KORT_DIPP, LAND_REFRANG, CARRY_FRAS, DROPPAR_HALVA väntar; (d) ingen arena utan ARENA-uppdrag; (e) inga fler logikprov i Fest-dirigenten utan ägarens öga.

NATTEN 2026-12-09 (schemalagda körningen, ingen arena, ingen motorkod; HEAD ccabf8b3 = ladan25 fryst 12-08 kväll, INTE utlagd; ladan kör ladan24 = d9bde877; inget ord från ägaren sedan 12-08 20:15):
UPPDRAG: inga nya i todo. KLART 2026-12-09: NÄSTA 12-08 (b) mätt - varför Middag bärs av två looker och sju lugna aldrig väljs (se BRISTER). Ändrat: ingenting (ägarens öga först).
BASLINJE natt.py (tools/natt/2026-12-09.json, rad i scoreboard): varje kolumn lika med 2026-12-08 (json skiljer bara datum/tid/git). ren-2026-12-03 gäller för Fest.
MIDDAGENS LOOKVAL (nytt tools/natt/middagval.mjs = preload-krok på stundkvall.mjs: fångar dirigentens loggrader i switchLook + vilka lugna som klarar krav/är taggade
  för delen; json i .arena/natt1209/val-*.json, tabell .arena/natt1209/valtab.py; alla sex långa, 76 min, 111 lookbyten, HEAD med STUND-knippan):
  tid per look: kaskad 49 %, twin 25 %, sokljus 7, mono 5, pendel 5, sangare 4, tide 2, övriga < 1 % (12 unika av 19). Vägar: rank 64, manus-igen 42, toggle 5.
  Byten per del: high 47, low 46, intro 11, break 4, build 3.
BRISTER: (1) REFRÄNGEN HAR EN LUGN LOOK: bara kaskad är tier lugn + section high -> snittet tier x sektionspool = 1 i alla 47 high-byten (43 kaskad, 4 twin via
  toggle-vägen). 151659: kaskad 476 av 530 s. (2) TWIN ÄR ENDA LUGNA TOGGLE: i en toggle-låt (manusTog, tydlig basgång/låst takt) är toggle-poolen = [twin] i både
  low och high -> 193818 twin 965 av 1717 s. (3) DE SJU ALDRIG VALDA: taggade för delar som knappt förekommer (intro 11, break 4, build 3 byten): breathe och
  rullandning (intro/break) i snittet 15 gånger, förlorar rankningen (MANUS_TOP 2 + släkt med ankaret); airglow kravfall bright < 0,40 i 48 av 111, i snittet 10;
  aurora CALM_ONLY (bpm < 90: 7 byten); andrum bara break (4); gryning och mullra bara build (3, stjarnor 2 / flod 1 tog dem). tide kravfall bass < 0,30 i 90 av 111.
IDÉ, VÄNTAR PÅ ÄGARENS ORD (aldrig committad, ingen flagga; patch tools/natt/prov/middaghigh-20261209.patch, EN rad i kedjan/dmxDirigent.ts switchLook):
  MIDDAG_HIGH - i middag (md) är refrängens sektionspool high + low. Byggd i .arena/natt1209/a (src ur arbetskopian med tar --exclude).
  MÅLMÅTTET: kaskad 49 -> 12 % av tiden; största look twin 31 %; unika per fil 3/7/4/5/9/8 -> 8/8/6/8/10/10 (totalt 12 -> 12, samma sju aldrig valda);
  byten 3/14/8/14/29/34 -> 21/22/9/16/30/40 (hook: 111 -> 147, 1,5 -> 1,9 per min); hålltid median 27/29/31/19/19/16 -> 20/20/19/20/19/20 s; kortaste 160345 7,1 -> 4,1 s;
  hårda uppsteg/min 3,5/2,4/9,3/7,9/10,1/16 -> 1,6/0,2/3,6/5,0/8,2/5,4; tak 62 håller, ejLugn tom, drop/mini/strobe 0. high-byten väljer nu kaskad 18, twin 15, drift 14,
  pendel 12, sangare 8, sokljus 8, mono 8, tide 1. AV-LÄGET: Fest och Förfest 12 av 12 stundkvall-json identiska (bas-*/prov-* i .arena/natt1209).
  Ingen domare (den dömer dansgolvets show; Fest orörd). Rör inte brist (2).
TAJTHET: oförändrad (Fest samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt till analysatorn. 12-06- och 11-30-fynden utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till MIDDAG_HIGH: `git apply --ignore-whitespace tools/natt/prov/middaghigh-20261209.patch` (från repo-roten), bygg, kör om
  stundkvall fest/forfest (ska vara identiska) och committa med backup-tagg; vill ägaren även bryta twin i toggle-låtar: toggle-vägen i middag kan få hela lugna poolen
  (mät först); (b) vill ägaren se de sju: de behöver sektionstaggen low (breathe, rullandning, airglow, andrum) - en i taget, ägarens öga; (c) KORT_DIPP, LAND_REFRANG,
  CARRY_FRAS, DROPPAR_HALVA väntar; (d) ingen arena utan ARENA-uppdrag; (e) inga fler logikprov i Fest-dirigenten utan ägarens öga.

NATTEN 2026-12-08 (schemalagda körningen, ingen arena; EN motorändring committad: knippan STUND i kedjan/dmxDirigent.ts, INTE utlagd; ladan kör ladan24 = d9bde877):
UPPDRAG: inga nya i todo. LAGET 12-07 kväll: ladan24 (knapparna skriver golv/tak/uttoning/drop/minidrop, Middag följer musiken, Tal = Middag) väntar på ägarens öga;
  ägaren 21:50: "den följer takten musiken grymt, effektval är bra i 9 av 10 fall". Natten mätte de nya lägena på ALLA sex långa (huvudsessionen mätte 160345, 5 min).
BASLINJE natt.py (tools/natt/2026-12-08.json, rad i scoreboard): varje kolumn lika med 2026-12-07 -> kvällens fem commits rör inte Fest. ren-2026-12-03 gäller.
LÄGENA I BÄNKEN (nytt tools/natt/stundkvall.mjs: hela kedjan, 8 lampor, stunden tryckt med pressMoment; json i .arena/natt1208/stund-*.json; ordning
  151659/160345/171840/193040/193818/200719, mätt från 15 s):
  tänd kanal median DMX  Fest 28/25/60/44/55/40   Förfest 24/19/32/27/31/29   Middag 23/20/31/29/32/28;  högst 255 / 107 (= tak 40 %) / 62 (= tak 20 %)
  riggens svängning per s (median)  Fest 29/16/64/58/62/51   Förfest 12/4/21/15/17/17   Middag 4/2/9/8/10/9
  uppsteg >= 30 DMX per min  Fest 254-570   Förfest 52-156   Middag 1-14;  drop/minidrop tända  Fest 43/304   Förfest 0/307   Middag 0/0;  strobe-kanalen 0 överallt
  lookbyten per min  Fest 1,9-3,6   Förfest 1,7-2,8   Middag 0,9-1,7.  Svarta sträckor >= 5 s (151659 386-416 s, 160345 194/258/410 s) är tysta partier, lika i alla lägen.
BRISTER: (1) MIDDAG TRYCKT MITT I FESTEN (STUND_TRYCK=60/105/150/240 s, 24 tryck): i 23 spelade en festlook (kickregn, gallop, tryckvag, minnet ...) och den STOD KVAR
  1-121 s (median 21 s, 9 av 24 över 25 s; 160345 60 s: kickregn 121 s) - switchLook väljer lugnt först vid nästa byte, och med stund 3 är tier alltid lugn så
  bara sektionsbytet öppnar. (2) Middag bärs av två looker: kaskad 45 % och twin 30 % av 76 min; 12 av 19 lugna väljs, aldrig: airglow, andrum, aurora, breathe,
  gryning, mullra, rullandning. Inte rört (ägarens öga på ladan24 först). (3) Fest: samma tre som 12-07.
IDÉ, HÅLLER - KOD (commit i natt, backup-tagg backup/fore-stund-knippa-20261208, ingen flagga): knippan STUND (STUND FEL + SLAG) i kedjan/dmxDirigent.ts:
  stund 3 och looken som spelas är inte lugn (och en lugn effekt är påslagen, lugnFinns) -> byte på nästa etta. MÅLMÅTTET: festens look efter trycket
  1-121 s -> 0-2,6 s (median 1,1 s) i 24 av 24. AV-LÄGET: Fest och Förfest 12 av 12 stundkvall-json identiska, natt.py --snabb --tag stund json-lik baslinjen
  (mixar, korpus, kvall, ljusLag, sektionLag). Middag från start: startlooken wave (10-27 s i 4 av 6) borta, byten 8/17/6/8/36/25 -> 8/17/6/8/36/29.
  Ingen domare (regel 1: ändringen syns bara vid knapptrycket i Middag; Fest är orörd). REDO FÖR LADAN: python tools\ladan.py (frys om först; ladan24 = d9bde877).
MÄTFÄLLA 48 LEVER I dmxDump-FAMILJEN (dmxDump, dmxDumpMoment, momentBench, rokkvall före i natt m.fl. - `grep -l "setVirtualClock(ms)" tools/*.mjs`): analysatorn får
  EPOCH + t, basnotens ålder (ctx.bassNoteAge, sedan 11-29 ur frame.bassNoteAtMs) blir -1,7e9 s, droppar räknar 0 * exp(1,2e9) = NaN på två lampor och riggen står
  SVART resten av filen (160345 Förfest: svart 62 % / 321 s i sträck med felet, 10 % / 12,7 s utan; 193818 Fest 72 % med felet, 0,5 % utan). Slagfasen är också
  godtycklig där. md5-jämförelser före/efter håller (samma fel på båda sidor), LJUSMÅTT ur de verktygen håller inte - huvudsessionens Middag/Förfest-tal 12-07
  (160345, 5 min) kan vara tagna så. showTight, konsertReplay, concertBench och domaren har rätt klocka. stundkvall och rokkvall rättade (STUND_EPOKFEL / ROK_EPOKFEL = gamla).
  Rökmätningen 12-07 körd om med rätt klocka: 43 drop, 19 puffar, 17 med rök - samma tal. Motorn själv har inte felet (en klocka på Pi:n).
TAJTHET: oförändrad (Fest samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt till analysatorn. 12-06- och 11-30-fynden utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) ägarens ord om ladan24 styr (Middag / Tal, Förfest, uttoning 1 s eller 0,5 s); säger ägaren nej till STUND-knippan: git revert, taggen finns;
  (b) vill ägaren ha fler looker i Middag: mät varför de sju aldrig väljs (lookvalHook.mjs med stund 3) innan något ändras; (c) KORT_DIPP, LAND_REFRANG, CARRY_FRAS,
  DROPPAR_HALVA väntar fortfarande; (d) ingen arena utan ARENA-uppdrag; (e) byt klockan i dmxDump-familjen bara på huvudsessionens ord (md5-referenser flyttar sig).

NATTEN 2026-12-07 (schemalagda körningen, ingen arena, ingen motorkod och inget ljusprov; HEAD 639a986b = ladan23 + gästsidans rökknapp, engine/src orörd sedan e2d6c7a0):
UPPDRAG: inga nya i todo. Ägarens ord 12-06 21:50 (LAGET): "har inte rökmaskinen kört på något drop eller liknande alls" - huvudsessionen mätte 160345 (4 puffar)
  och väntar på en bild av /setup. Natten mätte samma sak på ALLA sex långa (nedan). KLART 2026-12-07: NÄSTA 12-06 (d) - de 7 DROP-bytena i korta dippar är
  droplooken på dropen (rätt, står 2-16 s); 193818 1226 s = drop på låtgränsen, "tryckvag" står 87 s för att refrängen är 87 s utan händelse (look-tak i sträck
  förkastat 11-04) - inget fel, inget prov.
BASLINJE natt.py (tools/natt/2026-12-07.json, rad i scoreboard): varje kolumn lika med 2026-12-06. ren-2026-12-03 gäller (kick->ljus medel 124 ms, byten 26/33/10/24/73/49).
RÖKEN I BÄNKEN (nytt tools/natt/rokkvall.mjs = huvudsessionens rokprov.mjs + tid/knippa per puff och rök per drop; hela kedjan, läget Fest, ladans tal puff 0,3 s /
  paus 2 min / rök på drop; json i .arena/natt1207/rok-*.json), ordning 151659/160345/171840/193040/193818/200719:
  fulla drop 0/14/2/7/12/8 = 43, puffar 1/4/1/2/7/4 = 19 på 76 min = 15 per timme. 17 av 43 drop får rök (40 %), puffen startar SAMMA ruta som dropen (0,0 s).
  De 26 drop utan rök föll alla på PAUS (4-117 s efter förra puffen). 2 av 19 puffar är HUNGER (minidrop efter 5 min utan rök: 151659 304 s, 193818).
  Längsta väntan mellan två puffar 325 s. 151659 har 0 fulla drop på 8,9 min (43 minidrop) -> EN puff. Minidrop röker aldrig utom vid hunger: 264 minidrop, 2 puffar.
  Med paus 60 s i stället (ROK_PAUS_MS=60000, bara mätt, inget ändrat): 27 puffar = 21 per timme, 25 av 43 drop får rök.
  SLUTSATS: koden röker på drop i alla sex filerna; en kväll i Fest ska ge ~15 puffar per timme på räknaren "Sedan underhåll". Står räknaren still = inställning
  (ansluten av, rök på drop av, eller annat läge än Fest); stiger den utan rök = adress/kabel/maskin. Men även när allt fungerar får 6 av 10 drop ingen rök (pausen)
  och en låt utan fulla drop får en puff per 5 min - det kan också vara det ägaren såg.
BRISTER (samma kod, samma tal som 12-06): (1) korta dippar i refrängen, 14 sektionsbyten/244 s (KORT_DIPP väntar); (2) 171840 vers->refräng 0,01, 200719 0,06;
  (3) 46 effekter aldrig valda i mixarna.
IDÉ: ingen i natt. Fyra logikprov i rad stannade i sållningen 12-03..12-06 och väntar på ägarens öga; (d) gav inget att laga. Rökens tal (paus 2 min) är ägarens.
TAJTHET: oförändrad (samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt. 12-06- och 11-30-fynden utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till KORT_DIPP, LAND_REFRANG, CARRY_FRAS eller DROPPAR_HALVA: lägg in patchen som kod; (b) ingen arena utan
  ARENA-uppdrag; (c) rökens bild från ägaren styr: är felet på boxen finns inget för natten; vill ägaren ha rök på fler drop är det talet "paus" i /setup
  (60 s = 25 av 43 drop) - rör inte värmebudgeten; (d) inga fler logikprov i dirigenten utan ägarens öga; (e) TRIMRATTAR-raden DMX_SECTION_UNIT_MIN_MS 2000
  är fortfarande inaktuell (huvudsessionen rättar).

NATTEN 2026-12-06 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet stannade i sållningen; HEAD 5bc90cd1 = ladan23 + nattens verktyg; inget ord från ägaren sedan 12-02):
UPPDRAG: inga nya. KLART 2026-12-06: NÄSTA 12-05 (d) de tio 5-8 s-fallen = KORTA DIPPAR I REFRÄNGEN, varken sektionsfladder eller mest NASTAN-knippan - se BRISTER (1).
  (a) LAND_REFRANG / CARRY_FRAS / DROPPAR_HALVA: inget ord från ägaren - väntar. (b) ingen arena. (c) inget ord från festen. (e) arenakopian byggd ur arbetskopian (tar --exclude hopp.ts.tmp.*).
BASLINJE natt.py (tools/natt/2026-12-06.json, rad i scoreboard): varje kolumn lika med 2026-12-05. Ingen motorkod sedan e2d6c7a0 -> ren-2026-12-03 gäller
  (kick->ljus 141/112/120/139/115/115, medel 124; byten 26/33/10/24/73/49).
BRISTER: (1) KORTA DIPPAR (nytt tools/natt/kortdipp.py på showTight --dirigent-alla): sektionen går high -> low/intro -> high inom 6 s 39 gånger på 76 min
  (dippen 1,0-5,1 s = korta stopp i refrängen, ofta med nästan-drop 11-26 dB). I 23 av dem byter dirigenten look I dippen och dippens look står sedan
  kvar in i refrängen som kom tillbaka (MIN_HOLD 8 s), summa 244 s. 14 av de 23 är SEKTION-knippan (versens look "tick"/"sopa"/"linjalen" 3-8 s in i
  refrängen, sedan "tryckvag igen"); 7 är DROP/DROP FEL LOOK (droplook = rätt), 1 LANDNING, 1 NASTAN EFTER. ORSAK: SEKTION-knippan har ingen minsta
  ålder på delen sedan FRASEN 9c15472b (SECTION_UNIT_MIN_MS 2 s finns bara kvar i kommentarer och i TRIMRATTAR) - bytet kommer median 1,7 s efter att
  refrängen lämnats. (2) 171840 vers->refräng 0,01, 200719 0,06 kvar; (3) 46 effekter aldrig valda i mixarna.
IDÉ, STANNADE I SÅLLNINGEN: KORT_DIPP (aldrig committad, ingen flagga; patch tools/natt/prov/kortdipp-20261206.patch, en nyckel DIPP i SEKTION-knippan,
  kedjan/dmxDirigent.ts): sektionsbytet UT ur refrängen väntar tills den nya delen hållit 5 s; in i refrängen som förut. Byggd i .arena/natt1206/a.
  MÅLMÅTTET: SEKTION-byten i korta dippar 14 -> 0; refräng på dippens look 244 -> 114 s (kvar = drop/landning); fel dels look i refrängen (refrstart) 169 -> 141 s.
  Byten 26/33/10/24/73/49 -> 26/29/10/22/57/41 (-30 på 76 min); lookmedian 193818 15 -> 26 s, 200719 13 -> 16 s; energiR15 0,54/0,25/0,49/0,47/0,34/0,20 ->
  0,54/0,37/0,48/0,48/0,34/0,27; nivaR15 160345 0,38 -> 0,59, 200719 0,42 -> 0,53; kickträff upp i 5 av 6 (193818 0,353 -> 0,339); kick->ljus
  141/112/120/139/115/115 -> 141/115/120/136/123/104 (medel 124 -> 123); drops/minidrops lika.
  PRISET: versens look kommer senare efter ett RIKTIGT uttåg ur refrängen (ny del >= 6 s, 73 st): median 1,7 -> 6,0 s (p90 5,3 -> 6,8), 48 -> 40 byten.
  DOMAREN v3 ETT FRÖ hela övningen (regel 2, .arena/natt1206/dom-ovning.txt): +1,1 (takt +0,7, dynamik +5,4, koreografi -4,2, ljus +1,9 %) = inom ±7 ->
  stannar, ingen kontrollmängd. DISK-raden = dirigentfilen står inte i tillåtna + skräpfilen, inte provet. Första logikprovet på fyra nätter med plus i domaren.
  VARIANT b ÅTER (patch prov/kortdipp-ater-20261206.patch: ny knippa, refrängens look direkt tillbaka på slaget efter dippen, inget väntande): 244 -> 201 s,
  refrstart 169 -> 133 s, men mätvärdena i övrigt som bas (energiR15 0,24/0,18 i 160345/200719) och två byten på 3-5 s per dipp - sämre än a, ingen domare.
  IDÉBANKEN: "ägarens öga i ladan" - frågan är om 4 s senare vers-look syns.
TAJTHET: oförändrad (samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: nytt 12-06 (låg prio): sektionen lämnar high vid stopp på 1-5 s (39 på 76 min). 11-30-fyndet utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till KORT_DIPP, LAND_REFRANG, CARRY_FRAS eller DROPPAR_HALVA: lägg in patchen som kod; (b) ingen arena utan
  ARENA-uppdrag; (c) ägarens ord från festen 12-04 styr; (d) KORT_DIPP med 3,5 s i stället för 5 s (tar 8 av 14 dippar, priset ~halva) - bara om ägaren
  frågar, annars inte fler logikprov i dirigenten utan hans öga: fyra nätter i rad har de stannat i sållningen. Byt spår: mät i stället vad de 7
  DROP-bytena i korta dippar gör (droplook 13-16 s) och 193818 1226 s (DROP FEL LOOK, tryckvag 87 s); (e) TRIMRATTAR säger fortfarande
  DMX_SECTION_UNIT_MIN_MS 2000 - raden är inaktuell sedan 9c15472b (huvudsessionen rättar, eller natten på ägarens ord).

NATTEN 2026-12-05 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet stannade i sållningen; HEAD 868b1eea = ladan23 + nattens verktyg; inget ord från ägaren efter festen 12-04):
UPPDRAG: inga nya. KLART 2026-12-05: NÄSTA 12-04 (d) VARFÖR blixtnedslag spelar i 200719:s refräng - se BRISTER (1): landningens skugga, inte lookvalet.
  (a) CARRY_FRAS / DROPPAR_HALVA: inget ord från ägaren - väntar. (b) ingen arena. (c) inget ord från genrepet/festen i todo/LAGET. (e) skräpfilen src/hopp.ts.tmp.* ligger kvar.
BASLINJE natt.py (tools/natt/2026-12-05.json, rad i scoreboard): varje kolumn lika med 2026-12-04 (ljusLag 5/10, 5/10, 10/10 ms; kick->ljus pop 112 / mega 141;
  kväll 53,7 min, 39 unika, byten/min 2,55). Ingen motorkod sedan e2d6c7a0 -> ren-2026-12-03 gäller (kick->ljus 141/112/120/139/115/115, medel 124).
BRISTER: (1) REFRÄNGEN BÖRJAR PÅ FEL DELS LOOK (nytt tools/natt/refrstart.py på showTight --dirigent-alla): 33 refränger på 76 min börjar på en look vald för
  intro/vers/break, summa 169 s. De flesta byts inom 0-3 s (fras/slag) eller efter MIN_HOLD 8 s (looken vald 1-3 s före refrängen, 10 fall 5-8 s). TRE står
  20-27 s: 200719 195,9 s blixtnedslag 20,1 s, 171840 16,2 s mellanslag 27,2 s, 151659 170,7 s pump 24,4 s. ORSAK (tools/natt/landsek.py): landningsknippan
  (LANDNING/NASTAN EFTER) väljer look för delen detektorn står i (intro/low) och sätter 24 s skugga (LAND_ABSORB_MS); detektorn går till high 1,0-3,1 s
  SENARE (7 av 16 landningar utanför high) och skuggan slukar refrängens ankomst ("detektorns sena byte är redan gjort" - men valet gjordes ur introts pool).
  (2) 171840 vers->refräng 0,01 och (3) 200719 0,06 kvar; 46 effekter aldrig valda i mixarna.
IDÉ, STANNADE I SÅLLNINGEN: LAND_REFRANG (aldrig committad, ingen flagga; patch tools/natt/prov/landrefrang-20261205.patch, 3 rader i kedjan/dmxDirigent.ts):
  landningen minns vilken del den valde för (landSec); skuggan tar inte ett sektionsbyte TILL high när landningen valde för en annan del. Smalare än
  LAND_SEKTION 11-28 (som släppte alla otaggade delar: byten 26/31/12/23/62/47 -> 35/34/13/25/79/55, domaren -3,8). Byggd i .arena/natt1205/pa.
  MÅLMÅTTET: fel dels look i refrängen 169 -> 106 s; de tre långa 24,4/27,2/20,1 -> 6,0/6,3/6,9 s (MIN_HOLD + fras). Byten 26/33/10/24/73/49 -> 27/34/13/25/74/52
  (+8 på 76 min). vers->refräng 0,16/0,08/0,01/0,17/0,14/0,06 -> 0,18/0,12/0,11/0,17/0,15/0,07; kick->ljus 141/112/120/139/115/115 -> 141/115/96/139/117/120
  (medel 124 -> 121); energiR15 0,54/0,25/0,49/0,47/0,34/0,20 -> 0,53/0,25/0,63/0,47/0,34/0,23. ÄRLIGT: i själva fönstren blir det inte ljusare (151659
  0,33 -> 0,25 pump -> kickregn, 171840 0,185 -> 0,168, 200719 0,106 -> 0,142) - vinsten i 171840 är mest att lookföljden EFTERÅT blev en annan (lookvalets brus).
  DOMAREN v3 ETT FRÖ hela övningen (regel 2, .arena/natt1205/dom-ovning.txt): -0,8 (takt -0,6, dynamik -4,9, koreografi +4,3, ljus +0,1 %) = inom ±7 ->
  stannar, ingen kontrollmängd. DISK-raden = radslut (kopian byggd ur git archive, domaren jämför mot arbetskopians CRLF), inte provet.
  Samma sort som CARRY_SLAPP: ett logikfel (introts look i refrängen) som domaren knappt ser. IDÉBANKEN: "ägarens öga i ladan".
TAJTHET: oförändrad (samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt. Sektionsdetektorn kommer 1-3 s efter landningen (känt, "sektion upp 0,9 s"). 11-30-fyndet utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till LAND_REFRANG, CARRY_FRAS eller DROPPAR_HALVA: lägg in patchen som kod; (b) ingen arena utan ARENA-uppdrag;
  (c) ägarens ord från festen 12-04 styr - mät inte om kickregn-korset och dansparet i förväg; (d) de tio 5-8 s-fallen (look vald 1-3 s före refrängen,
  mest 193818 1415-1703 s tick/forvarning och 200719 sopa): mät om det är sektionsfladder low<->high (analysatorfynd) eller NASTAN-knippan innan något ändras;
  (e) arenabyggen ur git archive ger falsk DISK (radslut) - kopiera src ur arbetskopian (utan hopp.ts.tmp.*) i stället.

NATTEN 2026-12-04 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet stannade i sållningen; HEAD f577687c = ladan23 + nattens verktyg; FESTEN 12-04: rör inget i ladan):
UPPDRAG: inga nya. KLART 2026-12-04: NÄSTA 12-03 (d) mätt på avsnitten - se IDÉ nedan (en droppe per halva: +43 % ljus där droppar spelar, domaren -0,1).
  (a) CARRY_FRAS: inget ord från ägaren - väntar. (b) ingen arena. (c) inget ord från genrepet i todo/LAGET - kickregn-korset och dansparet inte mätta om.
BASLINJE natt.py (tools/natt/2026-12-04.json, rad i scoreboard): varje kolumn lika med 2026-12-03 (ljusLag 5/10, 5/10, 10/10 ms; kick->ljus pop 112 / mega 141;
  kväll 53,7 min, 39 unika, byten/min 2,55). Ingen motorkod ändrad sedan e2d6c7a0 (git diff e2d6c7a0 HEAD = bara tools/natt) -> ren-katalogen INTE körd om,
  ren-2026-12-03 gäller (kick->ljus 141/112/120/139/115/115, medel 124). Provets bas = spårfilerna i .arena/natt1203 (trbas-*, rader-*).
BRISTER (samma kod, samma tal): (1) 200719 vers->refräng 0,06: minnet 83 s 0,174, droppar 44 s 0,162, blixtnedslag 20 s 0,158 (riggens summa; kickträff 0,47,
  pulsdjup 0,59 = takten syns, men i EN lampa av åtta); (2) 171840 refräng 0,227 mot vers 0,212; (3) 46 effekter aldrig valda i mixarna.
IDÉ, STANNADE I SÅLLNINGEN: DROPPAR_HALVA (aldrig committad, ingen flagga; patch tools/natt/prov/dropparhalva-20261204.patch, 4 rader i droppar.ts): på 8+
  lampor faller droppen i varje halva av riggen, andra halvan spegelvänd (som dansparet e2d6c7a0); under 8 lampor orört. Byggd i .arena/natt1204/pa (bara
  dist/effects/droppar.js skiljer mot bas). AVSNITTSMÅTTET (regel 1; droppar spelar 131 s av 76 min: 160345 23 s, 193818 65 s, 200719 43 s; lookpuls.py):
  ljus 0,196 -> 0,280 (+43 %), pulsdjup 0,49 -> 0,56, kickträff 0,31 -> 0,32; i refrängen 160345 0,270 -> 0,358, 193818 0,356 -> 0,479, 200719 0,162 -> 0,230;
  vers->refräng 0,074/0,143/0,062 -> 0,080/0,145/0,066; lookföljden identisk 6/6, de tre filerna utan droppar identiska ruta för ruta (i de andra skiljer 5-46
  rutor utanför droppar = uttoningen efter lookbytet). DOMAREN v3 ETT FRÖ hela övningen (regel 2, .arena/natt1204/dom-ovning.txt): -0,1 (takt +0,3,
  dynamik +1,0, koreografi -1,8, ljus +0,5 %) = inom ±7 -> stannar, ingen kontrollmängd (droppar spelar bara 23 s i övningsfilerna - domaren späds ut).
  DISK-raden = skräpfilen src/hopp.ts.tmp.13080... i arbetskopian (ospårad, inte nattens), inte provet. IDÉBANKEN: "ägarens öga i ladan".
TAJTHET: oförändrad (samma kod): kick->ljus medel 124 ms, ljusLag t90 10 ms. Uppgången orörd.
FYND: inget nytt. 11-30-fyndet (sektionen står still) utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till CARRY_FRAS eller DROPPAR_HALVA: lägg in patchen som kod; (b) ingen arena utan ARENA-uppdrag; (c) ägarens ord
  från genrepet 12-03 / festen 12-04 styr - mät inte om kickregn-korset och dansparet i förväg; (d) blixtnedslag (section intro, spelar ändå 20 s i 200719:s
  refräng): ta reda på VARFÖR dirigenten väljer en intro-look i high (showTight --dirigent-alla) innan något ändras; (e) src/hopp.ts.tmp.13080.918c9c290b0d
  är en ospårad skräpfil som ger falsk DISK i domaren - huvudsessionen får ta bort den (natten raderar inget i src).

NATTEN 2026-12-03 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet stannade i sållningen; HEAD e2d6c7a0 = ladan23 = live):
UPPDRAG: inga nya. KLART 2026-12-03: NÄSTA 12-02 (c) ägaren valde tillbaka (9723f5ed) - baslinjen körd och jämförd mot ren-2026-12-01
  (renjmf.py ren-2026-12-01 ren-2026-12-02 ren-2026-12-03): dirigentens val lika (byten 26/33/10/24/73/49, drops lika, längsta look lika), ljuset
  tillbaka på 12-01 utom det ägaren lade in 12-02 (kickregn-korset 87b1be0c, dansparet två par e2d6c7a0). (d) faller (steg 3 borta).
  (e) natt.py körd, rad 2026-12-03. (a) CARRY_FRAS: inget ord från ägaren - väntar. (b) ingen arena.
BASLINJE tools/natt/ren-2026-12-03/ (fryst HEAD i .arena/natt1203/bas), 12-01 -> 12-03: kick->ljus 141/112/125/139/117/112 -> 141/112/120/139/115/115 ms
  (medel 124 -> 124), kickTraff 0,30/0,32/0,37/0,39/0,36/0,36 -> 0,30/0,31/0,34/0,39/0,35/0,36, energiR15 0,50/0,24/0,37/0,47/0,32/0,25 ->
  0,54/0,25/0,49/0,47/0,34/0,20, lampspr 69/58/66/68/66/68 -> 68/58/65/68/66/71, litP50 0,23/0,25/0,18/0,21/0,20/0,21 -> 0,25/0,25/0,20/0,22/0,22/0,21,
  vers->refräng (rätt skala) 0,15/0,07/-0,02/0,17/0,14/0,06 -> 0,16/0,08/0,01/0,17/0,14/0,06. natt.py: ljusLag korskorr/90 % 5/10, 5/10, 10/10 ms
  (12-02 med energilagret: -20/5, -10/-25, -35/-25).
  LJUS PER LOOK i refrängen (sex filer, 2515 s, snitt 0,304; .arena/natt1203/agg.py): kickregn 372 s 0,251, vagbrytare 230 s 0,280, minnet 204 s 0,195,
  drops 193 s 0,304, gallop 186 s 0,416, backbeat 171 s 0,360, party 157 s 0,423, droppar 79 s 0,230, varannan 69 s 0,197, dansparet 63 s 0,239.
  Versen 1378 s snitt 0,193. 171840: refräng 0,227 mot vers 0,212 (kickregn 85 s 0,277, varannan 63 s 0,178, mellanslag 24 s 0,180; versens pump 57 s 0,231).
BRISTER: (1) 171840 vers->refräng +0,01 kvar (varannan och mellanslag i refrängen 0,18 < versens pump 0,23); (2) 200719 vers->refräng 0,06: minnet 83 s
  0,174, droppar 44 s 0,162, blixtnedslag 19 s 0,106 i refrängen; (3) kickträff per look (nytt tools/natt/kicklook.py på showTight --trace, alla 0,33):
  pump 0,18 (lägst av de stora), svall 0,22, frasraknare 0,23, famn/glesna 0,24, eko 0,26, varannan 0,28; högst minnet/forvarning 0,44, gallop 0,41.
  OBS måttet är riggens SUMMA: looker som flyttar ljuset mellan lampor (chase, drops) ser plattare ut än de är - läs det bara för looker där alla lampor går ihop.
IDÉ, STANNADE I SÅLLNINGEN (avsnittsmåttet, ägarens regel 1 - ingen domare körd): PUMP (opt-in DMX_PUMP=a|b, aldrig committad, patch
  tools/natt/prov/pump-20261203.patch). Hypotes: pumpen visar ingen takt (kickträff 0,18) för att uttoningen 0,25 s inte hinner sänka lampan på slaget.
  FEL: pulsdjupet per slag i pump är redan 0,56 (party 0,63, gallop 0,52, tryckvag 0,53; tools/natt/lookpuls.py) - träffen är låg för att pumpen
  SLÄCKER på slaget, med flit. a (släck på "och"-et, tänd på kicken): träff 0,18 -> 0,18, pulsdjup 0,56 -> 0,53, ljus 0,247 -> 0,224 = ingenting.
  b (släck på kicken, tillbaka mitt 0,4 / kant 0,7 slag senare): träff 0,27, pulsdjup 0,49, ljus 0,186, kick->ljus 171840 120 -> 96 ms = annan look,
  inte tydligt bättre. Av-läget 6/6 json-identiskt. Pump spelar 103 s av 76 min (151659 54 s, 171840 49 s). Pröva inte pumpens form igen utan ägarens öga.
TAJTHET: kick->ljus medel 124 ms = 12-01 (energilagret borta: 135 -> 124); 171840 125 -> 120 och 193818 117 -> 115 efter kickregn-korset/dansparet,
  200719 112 -> 115. Uppgången orörd av natten.
FYND: inget nytt. 11-30-fyndet (sektionen står still) utan lotusstatus.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till CARRY_FRAS: lägg in patchen som kod; (b) ingen arena utan ARENA-uppdrag; (c) efter genrepet 12-03:
  ägarens ord om kickregn-korset och dansparet styr - mät inte om dem i förväg; (d) 200719-refrängens mörka looker (droppar 0,162, blixtnedslag 0,106
  = EN lampa av åtta, samma sort som dansparet före 12-02): mät på avsnitten (agg.py/lookpuls.py) om en droppe per halva behövs - ägarens öga avgör.

NATTEN 2026-12-02 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet stannade i sållningen; HEAD b2561005 = energilagret steg 2+3):
UPPDRAG: inga nya. KLART 2026-12-02: NÄSTA 12-01 (c) baslinjen körd på HEAD och jämförd (renjmf.py ren-2026-12-01 ren-2026-12-02) - INTE bit-lik,
  med flit (energilagret), se nedan. KLART 2026-12-02: NÄSTA 12-01 (d) mätt om på HEAD: 171840 refrängen 0,20 -> 0,33, versen 0,21 -> 0,28
  (rätt skala 0..1), vers->refräng -0,02 -> +0,05; varannan x1,9 och kickregn x1,4 lyfter refrängen - ingen tätare look behövs för den filen.
  (a) CARRY_FRAS: inget ord från ägaren - väntar. (b) ingen arena.
BASLINJE tools/natt/ren-2026-12-02/ (fryst HEAD i .arena/natt1202/bas; dirigentens val oförändrade: byten 26/33/10/24/73/49 lika, drops lika):
  kick->ljus 141/112/125/139/117/112 -> 141/133/104/157/133/141 ms (medel 124 -> 135), kickTraff 0,30/0,32/0,37/0,39/0,36/0,36 ->
  0,43/0,34/0,39/0,43/0,41/0,37, energiR15 0,50/0,24/0,37/0,47/0,32/0,25 -> 0,53/0,14/0,22/0,39/0,34/0,22, lampspr 69/58/66/68/66/68 ->
  98/70/100/75/92/98, riggens ljus p50 0,23/0,25/0,18/0,21/0,20/0,21 -> 0,34/0,29/0,29/0,27/0,29/0,28. Ljus per tier (showTight):
  lugn 0,12-0,20 -> 0,18-0,27, fart 0,20-0,32 -> 0,21-0,39, full 0,23-0,44 -> 0,32-0,49. natt.py GÅR IGEN (3157488b, bänk v3): första raden
  2026-12-02 i scoreboard - ljusLag korskorr/90 % 160345 -20/5, 151659 -10/-25, 171840 -35/-25 ms (ljuset FÖRE basanslaget i bänken utan utgångslatens).
  VERKTYGSFEL RÄTTAT: concertBench räknade ljuset som summa/(4*255) fast riggen har 8 lampor sedan 11-14 -> light och versRefrang låg x2
  (max 2,0; "tick 1,109"). Nu /(antal lampor*255). ALLA versRefrang före 12-02 ska halveras: 12-01 = 0,15/0,07/-0,02/0,17/0,14/0,06,
  12-02 = 0,22/0,04/0,05/0,17/0,18/0,09. sektionlook.py på gamla rader-json: halvera. Övriga konsertmått orörda.
  LJUS PER LOOK före -> efter energilagret (sex filer, samma rutor, rätt skala): varannan 0,18 -> 0,35 (x1,93), minnet 0,19 -> 0,30 (x1,58),
  dansparet x1,58, famn x1,53, chase x1,48, kickregn 0,19 -> 0,24 (x1,27), gallop x1,20, slagga x1,04, drops x0,95, MELLANSLAG 0,18 -> 0,15 (x0,82:
  ljuset på "och"-et möter energin som nu toppar PÅ slaget; break i 171840 0,20 -> 0,07).
BRISTER: (1) 160345 vers->refräng 0,07 -> 0,04 och energiR15 0,24 -> 0,14: versens tryckvag/tick/party lyfts mer (x1,3) än refrängens kickregn (93 s, 0,18);
  full 0,32 < fart 0,37; (2) lugn lyfts mest (x1,35-1,9): 193040 lugn 0,26 > fart 0,21, 171840 lugn 0,27 ~ fart 0,30 ~ full 0,32 = trappan plattare;
  (3) kick->ljus medel 124 -> 135 ms (160345 +21, 193040 +18, 193818 +16, 200719 +29; 171840 -21). Alla tre följer av energilagret = ägarens beslut,
  inte jagade (huvudsessionens besked 01:35).
IDÉ, STANNADE I SÅLLNINGEN: KICKREGN_ETTA (opt-in DMX_KICKREGN_ETTA=1, aldrig committad, patch tools/natt/prov/kickregnetta-20261202.patch): i refrängen
  slår kickregn ett KORS (4 lampor, varannan plats) på 1:an och 3:an och paret som förut på 2:an och 4:an = betoning 4-2-4-2. Kickregn är mest spelade
  looken (442 s av 76 min) och refrängens mörkaste. Av-läget: bank-hela.json identisk (utom mapp/tid). AVSNITTSMÅTTET (ägarens regel 1, kickregn i refräng,
  372 s i sex filer): ljus 0,26/0,18/0,30/0,21/0,30/0,24 -> 0,35/0,23/0,38/0,28/0,38/0,31 (+25-35 %), vers->refräng upp 6 av 6 (+0,005..+0,04),
  lookföljden identisk. DOMAREN v3 ETT FRÖ hela övningen (regel 2, .arena/natt1202): +0,2 (takt +2,2, dynamik -0,6, koreografi +0,1, ljus +3,0 %),
  ingen DISK = inom ±7 -> stannar där, ingen kontrollmängd, inga fler frön. Variant 2 (dessutom EN lampa på 2:an/4:an, 4-1-4-1): -1,6 (dynamik -3,2,
  takt -1,1) = sämre. IDÉBANKEN: "ägarens öga i ladan" - ser 4-2-4-2 ut som takt eller som varannan? Kräver patchen (ingen flagga i koden).
TAJTHET: kick->ljus medel 124 -> 135 ms (energilagret, lookvalet lika); ljusLag 90 % 5/-25/-25 ms i bänken. Uppgången orörd av natten.
FYND: inget nytt. 11-30-fyndet (sektionen står still) utan lotusstatus. Energilagrets delade fil kedjan/hjartslag.ts är huvudsessionens - inget fynd skrivet.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till CARRY_FRAS: lägg in patchen som kod; (b) ingen arena utan ARENA-uppdrag; (c) när ägaren bestämt om
  energilagret (behåll steg 2+3 / bara steg 2 / tillbaka till e1454fe3): kör baslinjen igen och jämför mot ren-2026-12-02 resp. ren-2026-12-01;
  (d) behålls steg 3: mellanslag (och andra looker med ljuset MELLAN slagen) dämpas av energin som toppar på slaget - mät per look med
  sektionlook/rader innan något ändras; (e) natt.py går igen - kör den varje natt (bänk v3, jämför från 2026-12-02).

NATTEN 2026-12-01 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet förkastat; HEAD 0e25be2f = ritningen steg 3-9 ovanpå cbb80620):
UPPDRAG: inga nya. KLART 2026-12-01: NÄSTA 11-30 (c) mätt (nytt tools/natt/sektionlook.py + concertBench --rader ut.json, opt-in, konsert-json
  oförändrad): 171840 refrängen spelar kickregn 85 s (0,43), varannan 63 s (0,356), mellanslag 24 s (0,36); versen pump 57 s (0,463, 166-183 s 0,646).
  Pump spelar vers bara i 171840 (151659: 25 s i refräng). Refrängen är alltså mörkare för att pump i versen är ljusare än refrängens glesa looker.
  (a) CARRY_FRAS: inget ord från ägaren - väntar. (b) ingen arena.
BASLINJE tools/natt/ren-2026-12-01/ (fryst HEAD i .arena/natt1201/bas): 12/12 json bit-identiska med ren-2026-11-30 - ritningen steg 3-9 (även
  c25e3446) ändrar inte ljuset. kick->ljus 141/112/125/139/117/112 (medel 124). natt.py FÖRÅLDRAD (mixarna/frozen6 arkiverade 11-13) - gav tomma rader,
  raden återställd; använd ren-katalogerna.
BRISTER: (1) 193818 sektionen står still efter låtgränsen (fynd 11-30, kvar); (2) 171840 vers->refräng -0,04 = pump i versen ljusare än refrängens looker;
  (3) 200719 vers->refräng 0,11.
IDÉ, FÖRKASTAD: PUMP_VILA (opt-in DMX_PUMP_VILA=2, patch tools/natt/prov/pumpvila-20261201.patch): två motstående lampor vilar per takt i pump.
  Av-läget 4/4 json-identiskt. 171840 pump 0,463 -> 0,427, vers->refräng -0,04 -> -0,02, energiR15 0,367 -> 0,383, kickTraff -0,001; 151659 knappt.
  DOMAREN v3 9 frön hela filerna (.arena/natt1201): övning -0,03, kontroll +0,00, ingen DISK = neutral (pump bara 57 s i en fil).
TAJTHET: kick->ljus medel 124 ms oförändrat; uppgången orörd.
FYND: inget nytt. 11-30-fyndet utan lotusstatus. Huvudsessionens steg 12/14/15 i delade filer är inte nattens (ej avstämda).
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till CARRY_FRAS: lägg in patchen som kod; (b) ingen arena utan ARENA-uppdrag; (c) efter huvudsessionens
  slutavstämning av steg 12/14/15: kör baslinjen igen och jämför bit för bit mot ren-2026-12-01 (renjmf.py); (d) 171840 vers->refräng: refrängens
  looker är glesa - mät om refrängen kan få en tätare look ur manuset (sektionlook.py) innan något ändras.

NATTEN 2026-11-30 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet förkastat och återställt; HEAD cbb80620 = ladan17 + CARRY_SLAPP e096484e + analysatorn 11-29):
UPPDRAG: inga nya. KLART 2026-11-30: NÄSTA 11-29 (a) CARRY_SLAPP är kod (e096484e, huvudsessionen på ägarens ord). KLART 2026-11-30: NÄSTA 11-29 (c)
  mätt (tools/natt/latgransbyte.py + showTight --dirigent-alla): 5 av 27 låtgränser utan lookbyte inom 30 s, varav 2 = filslut; riktiga: 193818 481,3
  (114 s - sektionen står low 474-594 s, förra låtens "chase" spelar), 193818 793,3 (48 s, low 785-840) och 200719 485,2 (34,7 s: intro/build).
  Med CARRY_SLAPP: 200719 297,7 gick 139 -> 19 s. Intro/build-spåret är alltså inte huvudfelet längre; sektion som står still efter gränsen är det.
BASLINJE tools/natt/ren-2026-11-30/ (fryst HEAD i .arena/natt1130/bas; renjmf.py ren-2026-11-29 ren-2026-11-30): tight ändras bara i 193818/200719
  (= CARRY_SLAPP, som provet 11-29: 200719 längsta look 164 -> 120, lampspr 193818 72 -> 66) + 160345 kickTraff 0,315 -> 0,317 (basnoterna i analysatorn
  6aaa4c17 räknas per hopp i stället för per ruta - INTE exakt lika, men liten). kick->ljus 141/112/125/139/117/112 (medel 125 -> 124).
  VERKTYGSFEL RÄTTAT: concertBench hade mätfälla 48 kvar (setVirtualClock(EPOCH + t)) - sedan 6aaa4c17 gav det fel basnotsålder och konsertmåtten
  rasade (193818 alla tända 0,61 -> 0,16). Rättat; ALLA äldre konsertmått (före 11-30) är mätta med fel analysatorklocka. Ny referens:
  kulörbyten/min 10,8/11,3/12,2/7,2/7,3/6,8, byte på fras 0,28/0,27/0,30/0,14/0,15/0,18, alla tända 0,60/0,63/0,59/0,58/0,56/0,48,
  vers->refräng 0,29/0,13/-0,04/0,33/0,28/0,11 (171840 refrängen MÖRKARE än versen). e096484e mot HEAD med rättat verktyg: nästan lika (kulörbyten -0,2..-0,5).
BRISTER: (1) 193818: efter låtgränsen 481 s står sektionen low 113 s -> förra låtens look hela tiden (FYND till analysatorn, låg prio, inget facit);
  (2) 171840 vers->refräng -0,04 (ny referens); (3) 200719 vers->refräng 0,11 och lugn 0,18 ~ fart 0,21.
IDÉ, FÖRKASTAD: CARRY_FRAS (opt-in DMX_CARRY_FRAS_S=16, patch tools/natt/prov/carryfras-20261130.patch): burna looken släpps 16 s in i nya låten även
  utan sektionsbyte (sektionsgräns -> nästa fras/slag). Av-läget 6/6 json-identiskt. Låtgränser utan byte 5 -> 2 av 27 (bara 200719 485 + filslut),
  193818 längsta look 121 -> 98 s, kick->ljus 193818 117 -> 104, byten +1..+3; 160345 energiR15 0,24 -> 0,17 (andra looker efter 430 s = lookvalet).
  DOMAREN v3 9 frön hela filerna (.arena/natt1130): övning +0,24, kontroll -1,71, ingen DISK = neutral (bruset ~±5-7). Samma läge som CARRY_SLAPP:
  ett logikfel som domaren knappt ser - ägarens öga avgör. Prov i ladan kräver patchen (ingen flagga i koden).
TAJTHET: kick->ljus medel 125 -> 124 ms; uppgången orörd.
FYND: ÖPPET 2026-11-30 sektionen står still 47-113 s efter låtgränsen i 193818 - INGEN delad fil ändrad.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till CARRY_FRAS: lägg in patchen som kod (16 s); (b) ingen arena utan ARENA-uppdrag; (c) 171840
  vers->refräng -0,04 med rättade concertBench: ta reda på vilka looker refrängen spelar där (lookniva.py) innan något ändras.

NATTEN 2026-11-29 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet förkastat och återställt; HEAD 308d4a22 = ladan17 = live):
UPPDRAG: inga nya. KLART 2026-11-29: NÄSTA 11-28 (b) mätt om på ladan17: 200719 nästan-drop 125 -> 36 (i följd 62 -> 5), ingen NASTAN-landning
  slukar refrängen längre - men 200719 273-437 s spelar nu "tryckvag" 164 s (längsta look 135 -> 164). (a) FULL_HEL är kod sedan d1857122. (c)/(d) följt.
BASLINJE tools/natt/ren-2026-11-29/ (fryst ladan17 i .arena/natt1129/bas; jämför renjmf.py ren-2026-11-28 ren-2026-11-29): kick->ljus
  144/107/109/133/115/101 -> 141/112/125/139/123/109 ms (medel 118 -> 125, lookmixen efter ladan17), energiR15 0,20/0,30/0,47/0,44/0,29/0,18 ->
  0,51/0,23/0,37/0,47/0,33/0,22, drops/mini identiska, längsta look 59/128/60/35/121/135 -> 59/86/60/30/121/164 s, vers->refräng 0,19/0,14/0,11/0,25/0,27/0,11.
  151659 fart 0,23 -> 0,27 < full 0,35 (FULL_HEL verkar). Dirigentens rader 200719: tools/natt/ren-2026-11-29/dirigent-200719.txt.
BRISTER: (1) 200719 lugn 0,21 > fart 0,18 kvar (4:e natten); (2) ORSAKEN nu: låtgränsens burna look (carryKey, softenRange) släpps bara i
  switchLook - nya låten gick high -> intro (EJ_INTRO) -> build (ingen buildknippa) utan byte, så refrängen 314,9 fick förra låtens "tryckvag" tyst
  ("manuset sager samma look"); (3) vers->refräng 0,11 i 171840 och 200719.
IDÉ, FÖRKASTAD: CARRY_SLAPP (opt-in DMX_CARRY_SLAPP=1, patch tools/natt/prov/carryslapp-20261129.patch): burna looken släpps när sektionen lämnar
  den burna typen. Av-läget 6/6 json-identiskt. Bänken: bara 193818/200719 ändras; 200719 längsta look 164 -> 120, refrängen får "drops" 2,2 s in,
  lugn/fart 0,21/0,18 -> 0,18/0,21 (trappan rätt), energiR15 0,22 -> 0,25, nivaR15 0,44 -> 0,51; 193818 lugn/fart 0,15/0,21 -> 0,14/0,22, lampspr 72 -> 66.
  DOMAREN v3 9 frön hela filerna (.arena/natt1129): övning +0,06, kontroll -0,87, ingen DISK (bruset N3 2·std 5,4 / 7,5) = neutral, inte "+".
  Det är ett logikfel (förra låtens look i nya låtens refräng) som domaren knappt ser - ägarens öga kan avgöra; inte i koden utan hans ord.
TAJTHET: kick->ljus medel 118 -> 125 ms = lookmixen efter ladan17 (uppgången orörd).
FYND: 11-28 nästan-dropen: Status KLART skrivet (d1857122 + lotus c3f3484f; 200719 125 -> 36). Inga nya.
NÄSTA FÖR NATTAGENTEN: (a) säger ägaren ja till CARRY_SLAPP: lägg in patchen som kod (utan flagga); (b) ingen arena utan ARENA-uppdrag;
  (c) 200719:s lugn > fart: efter carry-felet är nästa misstänkta att intro/build i en ny låt aldrig byter look (EJ_INTRO + buildknippan) - mät
  hur ofta en låtgräns går utan lookbyte i 30 s på de sex filerna innan något ändras.

NATTEN 2026-11-28 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet förkastat och återställt; HEAD ea84d55c = ladan16 = live):
UPPDRAG: inga nya. NÄSTA 11-27 (a) FULL_HEL: inget besked - väntar; (b) kickregn: inget ord; (c) ingen arena; (d) inget sektionsfilter prövat.
BASLINJE tools/natt/ren-2026-11-28/ (fryst HEAD .arena/natt1128/bas): konsert 6/6 BIT-IDENTISKA med 11-27; tight 6/6 skiljer = kedjan steg 4-13
  (k10N/k13, väntat): kick->ljus 149/96/120/155/107/107 -> 144/107/109/133/115/101 ms (medel 122 -> 118), energiR15 0,16/0,32/0,46/0,45/0,28/0,11
  -> 0,20/0,30/0,47/0,44/0,29/0,18, lampspr 81/57/71/70/49/69 -> 71/66/60/65/57/68, längsta look 151659 81 -> 59 s. Ordning 151659/160345/171840/193040/193818/200719.
BRISTER: (1) 200719 fart 0,16 < lugn 0,18 på 4 av 4 lookfrön (KR_SEED 0-3: fart 0,15-0,18, lugn 0,17-0,23) - inte lookvalets brus, inte toggle-låten
  (KR_TOG=0 lika: 0,16); (2) ORSAKEN: 200719 302-437 s spelar introts look (ankomst 0,05 / chase 0,12) hela refrängen 135 s - landningen (NASTAN EFTER
  302,1) sätter 24 s skugga, refrängen 314,9 slukas, sedan ingen gräns; (3) nästan-dropen fyller: 452 på 4563 s, 221 på refraktärgränsen 4 s (FYND).
IDÉ, FÖRKASTAD: LAND_SEKTION (opt-in DMX_LAND_SEKTION=1, patch tools/natt/prov/landsektion-20261128.patch): skuggan tar inte ett sektionsbyte till en del
  som looken inte är taggad för. Av-läget 6/6 json-identiskt. Bänken: vers->refräng 0,25/0,20/0,24/0,20/0,21/0,04 -> 0,21/0,33/0,23/0,20/0,23/0,19,
  byten 26/31/12/23/62/47 -> 35/34/13/25/79/55, kick->ljus 171840 109 -> 128, 200719 101 -> 115. Frö 0 i 200719 spelade chase (otaggad) - fallet kvar.
  DOMAREN v3 9 frön, HELA filerna (.arena/natt1128): övning -3,80, kontroll -2,06, ingen DISK. Fler byten kostar koreografi; roten är nästan-dropen.
TAJTHET: kick->ljus medel 122 -> 118 ms (kedjan); inget nattarbete.
FYND: ÖPPET 2026-11-28 Nästan-dropen fyller (analyserDrop.ts nearDropDb) - INGEN delad fil ändrad.
NÄSTA FÖR NATTAGENTEN: (a) FULL_HEL väntar ägaren; (b) när lotus/huvudsessionen gjort nästan-dropen till en händelse: mät om 200719 302-437 s och
  landningarna (NASTAN-landningar 4/7/3/2/15/9); (c) pröva inte LAND_SEKTION igen; (d) ingen arena utan ARENA-uppdrag.

NATTEN 2026-11-27 (schemalagda körningen, ingen arena, ingen motorkod; huvudsessionen körde KEDJAN steg 4 i arbetskopian -> src/ och dist/ orörda, allt mot fryst HEAD 8d905552 i .arena/natt1127/bas via distHook, under bänklåset):
UPPDRAG: inga nya. NÄSTA 11-26 (a) FULL_HEL: inget besked - väntar; (b) kickregn i FULL_HEL: inget ord - inte gjort; (c) ingen arena.
BASLINJE tools/natt/ren-2026-11-27/ (HEAD 8d905552 = kedjan steg 1a-3): alla 6 tight-json BIT-IDENTISKA med 11-26 (kedjan ändrar inte ljuset).
  konsert-json skiljer = VERKTYGET: concertBench läser motorns koppling per hopp sedan 2dd7c6a0 (låtgränsen m.m.) -> ny referens:
  kulörbyten/min 9,9/9,6/10,9/9,3/6,7/8,0, byte på fras 0,23/0,32/0,17/0,11/0,23/0,15, alla tända 0,51/0,49/0,55/0,59/0,73/0,55,
  vers->refräng 0,25/0,20/0,24/0,20/0,21/0,04 (171840 0,04 -> 0,24 var verktygets fel). natt.py inte körd (engine/dist = kedjans bygge).
  OBS kedjan/status.md rad 169: ren-körningen 02:40 gick på FRYST HEAD via DMX_DIST/distHook, inte på engine/dist k4.
BRISTER: (1) vers->refräng 0,04 i 200719 (enda kvar efter verktygsrättningen); (2) energiR15 0,11 i 200719 och 0,16 i 151659;
  (3) 151659 0 drops på 532 s (FULL_HEL väntar).
IDÉ, FÖRKASTAD: VERS_GLES (opt-in DMX_VERS_GLES=1, aldrig committad, patch tools/natt/prov/versgles-20261127.patch): sektion low väljer bara
  de glesa (<= 3 av 8 i lampCount --ladan: chase, eq, eko, varannan, basgang, frasraknare, vidga, sangare) = lamptrappan åt andra hållet.
  Av-läget json-identiskt 12/12. Bänken: energiR15 4 av 6 upp (151659 0,16->0,23, 171840 0,46->0,53, 193818 0,28->0,38), vers->refräng
  3 upp / 2 ner (0,25/0,20/0,24/0,20/0,21/0,04 -> 0,21/0,19/0,24/0,26/0,29/0,07), alla tända 5 av 6 ner (193818 0,73->0,60).
  DOMAREN v3 9 frön (.arena/natt1127): övning -2,51 (dynamik -2,5, ljus -6 %), KONTROLL -1,20 (koreografi -22,9, dynamik -4,3, takt -3,2;
  193818 -25,8). DISK-raden = huvudsessionens oincheckade analysatorfiler i engine/src, inte riktig. Slutsats: tvinga inte versen gles -
  versens breda looker bär koreografin där; kontrasten vers/refräng ska inte tas ur lampantalet i versen heller (jfr SPARSAM8 11-25, FX_FLOOR_VERS 11-26).
TAJTHET: kick->ljus 149/96/120/155/107/107 ms, identiskt med 11-26. FYND: inga nya. Kedjan steg 2-3 ändrar delade filer men lotus väntar på
  ägarens ord (LAGET.md) - inget DELAD FIL-fynd skrivet av nattagenten (skulle trigga portning).
NÄSTA FÖR NATTAGENTEN: (a) godkänner ägaren FULL_HEL: gör det till standard; (b) kickregn i FULL_HEL bara på ägarens ord; (c) ingen arena;
  (d) tre nätter i rad har vers/refräng-kontrasten fallit i domaren (golv, gleshet i refräng, gleshet i vers) - pröva inte fler sektionsfilter;
  nästa spår bör vara något annat (t.ex. 200719:s energiR15 0,11).

NATTEN 2026-11-26 (schemalagda körningen, ingen arena, ingen motorkod kvar - provet förkastat och återställt):
UPPDRAG: inga nya. NÄSTA 11-25 (a) FULL_HEL: inget besked - väntar; (b) kickregn i FULL_HEL "om ägaren vill" - inte gjort utan hans ord; (c) ingen arena.
BASLINJE tools/natt/ren-2026-11-26/ (HEAD 2d290551): alla 12 json BIT-IDENTISKA med ren-2026-11-25 - del N (skräpet, delade filer) och
  ljusdomarens jitterLook ändrar inte ljuset. kick->ljus 149/96/120/155/107/107 ms (lika), vers->refräng 0,26/0,16/0,04/0,22/0,26/0,06.
BRISTER: (1) vers->refräng 0,04 i 171840 och 0,06 i 200719; (2) lugn lyser som fart i 200719 (0,19/0,18) och 193818 (0,19/0,22);
  (3) 151659: 0 drops på 532 s, 21 av 23 lookbyten är landning, full 0,18 < fart 0,23 (FULL_HEL väntar).
IDÉ, FÖRKASTAD: lägre grundnivå (FX_FLOOR 0,6 -> 0,3) i versen (analysatorns low/intro/break), opt-in DMX_FX_FLOOR_VERS, aldrig committad,
  patch tools/natt/prov/fxfloorvers-20261126.patch. (Först mot motorns lugn-tier: ~0 effekt - lastSmartTier är sällan 'lugn'.)
  Av-läget json-identiskt 12/12. Bänken: vers->refräng 6 av 6 upp (0,04->0,07, 0,06->0,10, 0,26->0,29), energiR15 5 av 6 upp (+0,01..0,02),
  kick->ljus 160345 96->91, 193818 107->99; dirigentens rader identiska (samma looker/byten). DOMAREN v3 9 frön (.arena/natt1126):
  övning -0,35, kontroll -0,13, ingen DISK; PARVIS per frö: takt -0,56 / -0,55 (9 av 9 negativa på båda mängderna), kontrast +0,03 / -0,04,
  ljus -0,65 / -0,47 %. Slutsats: djupare puls i versen syns inte som mer slagkontrast i domaren men ljuset följer basen sämre - golvet
  är inte vägen till vers/refräng-kontrast. Pröva inte FX_FLOOR per sektion igen; kontrasten måste komma ur effektvalet/effekten.
FYND: ÖPPET 2026-11-26 DELAD FIL ÄNDRAD del N - analyserParity LOTUS-stil 0 avvikande hop av 225 000 (lotus ej portad).
NÄSTA FÖR NATTAGENTEN: (a) godkänner ägaren FULL_HEL: gör det till standard; (b) kickregn i FULL_HEL bara på ägarens ord; (c) ingen arena utan ARENA-uppdrag.

NATTEN 2026-11-25 (schemalagda körningen, ingen arena, ingen motorkod; huvudsessionen körde delarna A-I parallellt i .arena/):
UPPDRAG: inga nya. NÄSTA 11-24 (a) FULL_HEL: inget besked från ägaren - väntar. KLART 2026-11-25: NÄSTA 11-24 (b) SPARSAM mätt om på 8 lampor:
  tools/lampCount.mjs --ladan (ny flagga: ladanCfg + delad analysator som live; utan flaggan som förr), 151659 + 171840 120-180 s, tools/natt/lamp-2026-11-25/.
  Listan från 10-10 (4 lampor, pop) stämmer inte på 8: ripple 4,6 av 8, nedrakning 3,2, eq 2,3, vidga 2,2, split 1,7 räknas som glesa, medan
  upptakt 0,3, ankomst 0,7, virvel 0,9, frasraknare 0,9, glimt 1,0, kickregn 1,0, blixtnedslag 1,1, dansparet 1,2, mellanslag 1,2 inte gör det.
BASLINJE tools/natt/ren-2026-11-25/ (HEAD ec61fabd): alla 12 json BIT-IDENTISKA med ren-2026-11-24 (röken 7b720154 + konsertReplay-bänken ändrar inte ljuset).
IDÉ, FÖRKASTAD: SPARSAM8 (opt-in DMX_SPARSAM8=1, listan = de som tänder < 1,65 av 8; aldrig committad, patch tools/natt/prov/sparsam8-20261125.patch).
  Av-läget json-identiskt 12/12. Bänken: vers->refräng 0,26/0,16/0,04/0,22/0,26/0,06 -> 0,31/0,29/0,12/0,37/0,32/0,05, energiR15 4 av 6 upp
  (160345 0,32 -> 0,15), full > fart i 171840 (0,24 -> 0,43) men 160345 vände (full 0,40 -> 0,27), alla tända 44-71 -> 50-74 %, lampspr 4 av 6 ner (171840 71 -> 48).
  DOMAREN v3 medel 9 frön (.arena/natt1125): övning -0,55, KONTROLL -13,47 (ensam: takt -4,1, dynamik -7,2, koreografi -38,5, ljus +13 %), bruset ~±4.
  Slutsats: att ta bort de glesa ur hela refrängen gör riggen jämnare tänd och dödar koreografin - glesheten ÄR betoningen. Pröva inte en bredare SPARSAM-lista igen;
  om något: bara i full (FULL_HEL-vägen) och bara enstaka looker.
NÄSTA FÖR NATTAGENTEN: (a) godkänner ägaren FULL_HEL: gör det till standard; (b) kickregn i full (171840) - om ägaren vill: pröva kickregn ensam
  i FULL_HEL-listan (en look, domaren 9 frön); (c) ingen arena utan ARENA-uppdrag.

NATTEN 2026-11-24 (schemalagda körningen, ingen arena; motorkod: bara opt-in-provet nedan):
KLART 2026-11-24: NÄSTA 11-23 (a) "ljuset per look i full mot fart" - nytt tools/natt/lookniva.py (showTight --trace, 1 s-block, tier ur tierEma).
  5 filer x 4 frön: full 0,333 > fart 0,245 i snitt, men full < fart i 5 av 20 körningar (151659 frö 0/3, 171840 frö 0/1/3). I de körningarna
  spelar landningen i refrängen/full de glesa minnet (0,22) och dansparet (0,12-0,14) (151659), och kickregn (0,24) (171840). Mörkare i full än
  fartens snitt totalt: kickregn 200 s, minnet 93, dansparet 76, basgang 76, blixtnedslag 63, varannan 58, chase 46 = ~30 % av full-tiden.
BASLINJE tools/natt/ren-2026-11-24/ (HEAD 1fc223a8 = 11-23 dagens steg 38-51): kick->ljus 149/96/120/155/107/107 ms (11-23: 147/115/128/163/115/109),
  energiR15 0,16/0,32/0,46/0,45/0,28/0,11, drops 0/14/2/7/12/8 (0/10/2/6/12/8), byten 23/30/12/23/65/45 (26/35/16/29/76/62), längsta look
  81/128/60/35/121/135 s, ljus per tier 151659 fart 0,23 / full 0,18, 171840 0,30 / 0,24 (fortfarande baklänges).
PROV 9eea6a56 DMX_FULL_HEL=1 (opt-in, osatt = bit-identiskt): refrängen i full väljer inte heller DROP_GLES (minnet/dansparet), som droppen redan gör.
  Mål: full < fart 5 -> 3 av 20, full 0,333 -> 0,345; 151659 frö 0 full 0,18 -> 0,34 (minnet -> drumkit, dansparet -> vagbrytare, samma bytestider).
  Domaren v3 medel 9 lookföljder (.arena/natt1124): övning +0,42, KONTROLL +4,69, ingen DISK (ensam bänk +0,7 / -1,0; bruset ~±1,2 / ±4).
  REDO FÖR LADAN: `python tools/ladan.py --env DMX_FULL_HEL=1` - ögat: ser refrängens topp ut som hela riggen i stället för 1-2 lampor?
NÄSTA FÖR NATTAGENTEN: (a) godkänner ägaren FULL_HEL: gör det till standard (flaggan bort); (b) kvar i 171840: kickregn i full efter drop i
  low (0,24 = fartens snitt) - slot-effekterna efter "8 egna" tänder 1-2 av 8; mät om SPARSAM-listan (mätt på 4 lampor 10-10) ska mätas om på
  8 lampor (lampCount.mjs) innan något ändras; (c) ingen arena utan ARENA-uppdrag.

Från kvällen 2026-11-22 (huvudsessionen, gäller natten 22/23): ORKESTRATORN KÖR ANALYSATORARBETE HELA NATTEN (.arena/natt-1122-plan.md). NATTAGENTEN: rör INTE src/ (analyser*, split, slowWorker, effects.ts, effects/, moods, index) och kör INGEN arena; ingen tools/ladan.py. Gör bara baslinjen/rapporten, och kör tunga bänkar bara när `ps -ef | grep -E 'bevis.sh|piBench|analyserParity|konsertReplay|lotusbank|bank.py' | grep -v grep` är tomt (vänta annars, högst en tung process).

NATTEN 2026-11-23 (schemalagda körningen, ingen motorkod, ingen arena, ingen ladan.py - kvällens uppdrag 11-22 följt; väntade ut orkestratorns N5 till 02:51):
KLART 2026-11-23: kvällens uppdrag 11-22 (bara baslinje/rapport). NÄSTA 11-22 (a) kräver ägarens fråga - inte gjort; (b) noterat, orkestratorns N4 mätte gravity (väljs 0 med alla basmått); (c) ingen arena.
BASLINJE tools/natt/ren-2026-11-23/ (HEAD da320569, fryst bygge .arena/natt1123/bas via distHook, dist/ orörd; jämför: python tools/natt/renjmf.py ren-2026-11-22 ren-2026-11-23):
  kick->ljus 147/115/128/163/115/109 ms (11-22: 144/109/131/163/107/107), energiR15 0,21/0,19/0,44/0,36/0,31/0,18 (0,51/0,29/0,40/0,21/0,32/0,18),
  DROPS 0/10/2/6/12/8 = 38 (1/5/2/5/7/3 = 23; nyckelknipporna 671da83f..da320569), minidrop 35/32/8/14/44/47 (43/40/8/15/54/48), lampspr 63/74/72/63/56/57
  (60/60/68/62/59/54), kulörbyten/min 9,3/10,3/11,1/7,5/7,7/8,9, byte på fras 27/31/27/23/17/5 %, längsta look lika.
BISEKT 151659 (energiR15 0,51 -> 0,21, nivaR15 0,73 -> 0,29): 18118fa6 0,51 -> 671da83f 0,17 (drop som nyckelknippor) -> HEAD 0,21. På 4 lookfrön (KR_SEED 0-3):
  före 0,51/0,24/0,52/0,40 = 0,42, efter 0,17/0,48/0,53/0,19 = 0,34 - BIMODALT: frö-läget avgör om full-nivån får en mörk look (litFull 0,17-0,19) eller ljus (0,36-0,37).
  Mest lookvalets brus, inte droppen i sig. Inget ändrat (src fredad i natt).
BRIST (dynamik): nivåtrappan går baklänges i 3 av 6 filer på HEAD: 151659 fart 0,22 > full 0,17, 171840 fart 0,30 > full 0,24 (även 11-22), 200719 lugn 0,18 > fart 0,16.
  Full-nivåns ljus beror på VILKEN look som råkar spela (0,17 eller 0,37 i samma låt) - effektNiva/toppnormeringen ger inte full en garanterad kontrast mot fart.
NÄSTA FÖR NATTAGENTEN: (a) när src är fri: mät per look ljuset i full mot fart (lookvalHook + showTight --trace LIT/LOOK) - vilka looker blir mörkare i full än fartens snitt,
  och om dirigenten ska välja bort dem i full (en idé, domaren v3 + 4 frön); (b) ingen arena utan ARENA-uppdrag.

FLYTTEN KLAR 2026-11-22 05:18 (a014 'varje sten får ett eget fack' + täpp hålet, steg 0-19, sista commit f02fdd75, varje steg bevis.sh OK mot .arena/ref/dist-kedja1; Pi-bänk på lotus +0,3 % huvudtråd / +0,2 % worker). LOTUS UTLAGD 05:17 (lotus 232d07e6, lotusbank 476/503 = oförändrat, backup tagg backup/fore-port-flytten-20261122 + /home/pi/lotus-dist-backup-20261122-fore-flytten.tgz). LADAN kör .arena/ladan8 (steg 10 + effekterna) - nästa besök med ägaren: ladan.py --bara-deploy (byte-identiskt beteende). Analysatorn är fri igen för natt/arena. Kvar som känd kopia: nivåtaket (levelCeil/inZone) räknas i båda trådarna (se .arena/flytten/logg.md).

NATTEN 2026-11-22 (schemalagda körningen, ingen arena, ingen motorkod ändrad; FLYTTEN pågick i arbetskopian -> allt bänkat mot frysta byggen .arena/natt1122/<namn>/dist via distHook, dist/ orörd):
UPPDRAG: inga nya. KLART 2026-11-22: NÄSTA 11-21 (a) gallringen - ägaren tog själv Rave + Sidokedja i ladan 11-22 (cc4310d5, REMOVE i ladan.py).
  KLART 2026-11-22: NÄSTA 11-21 (b) needsBass mätt (lookvalHook på HEAD, 240 byten): profile.bass vid byten median intro 0,14 / low 0,15 / HIGH 0,09
  (p90 0,48/0,41/0,33) - en bandANDEL (band 0-2 / alla), lägst i refrängen där allt spelar. gravity klarar kraven 70 gånger och väljs ändå 0 (rankningen,
  inte spärren); split 9 ok / 87 spärrade, tide 31 / 93. Slutsats: sänk INTE needsBass - percentilen följer andelen, inte "basen bär". Fynd skrivet.
BASLINJE tools/natt/ren-2026-11-22/ (HEAD 224b6e02 = flytten 13 + cc4310d5 8 egna; byggt ur git, inte arbetskopian):
  kick->ljus 144/109/131/163/107/107 ms (11-21: 147/107/128/163/109/104 = lika), energiR15 0,51/0,29/0,40/0,21/0,32/0,18 (0,57/0,28/0,56/0,31/0,39/0,28),
  byte på fras 25/26/27/21/18/7 % (200719 16 -> 7), drop 1/5/2/5/7/3 lika, lampspr 60/60/68/62/59/54 (58/56/62/60/57/53), kulörbyten/min 12,8/8,5/11,5/
  7,9/7,7/9,2 (13,2/10,2/13,4/11/10,5/10,3), lookbyten och längsta look identiska. Ordning 151659/160345/171840/193040/193818/200719.
BISEKT: allt fall i energiR15/kulörer = cc4310d5 (ägarens 8 egna + Rave/Sidokedja bort): 1e2b26d7 ger 171840 0,56, 200719 0,25 (f4/flytten -0,03).
  DOMAREN v3 8 egna mot före (.arena/natt8): övning -4,9 (takt -5,4, dynamik -5,6, koreografi -3,8, ljus -12,3 %, lampspr +9..+13 %),
  KONTROLL -4,4 (takt -11,3, dynamik -0,3, koreografi -5,8, ljus -5,6 %, lampspr +2..+4 %). DISK-raden = flyttens filer (byte-identiska), inte riktig.
  Orsak: slot-effekterna (39 % av speltiden: kickregn 8,3, minnet 6,2, vagbrytare 5,8, kaskad 3,4, eko 3,3 %) tänder nu 1-2 av 8 i stället för 2-4.
  Ägarens öga valde detta i ladan - inget ändrat. Bänken kan inte se upplevd ljusstyrka.
NÄSTA FÖR NATTAGENTEN: (a) OM ägaren vill ha tillbaka taktkänslan i refrängen inom "8 egna": prov (opt-in) att slot-effekterna i high tänder lampan
  mittemot också (kickregn gör det redan) - FRÅGA först, det kan läsas som par; (b) gravity: kraven är inte problemet utan FIT.bass 0,90 mot
  profile.bass (andel) - pröva inte att lyfta i rankningen (se 11-21 SPATIAL-DISK); (c) ingen arena utan ARENA-uppdrag.

NATTEN 2026-11-21 (schemalagda körningen, ingen arena, ingen motorkod ändrad):
UPPDRAG: inga nya från kvällen. NÄSTA 11-20 (a) gällde bara om ägaren tycker landningen byter för ofta - inget sådant besked, inte gjort.
BASLINJE tools/natt/ren-2026-11-21/ (HEAD 04ebd3c = a6 + 1an-3an + landningens inträde + 1an-3an-resten + a3c; inget av det sista utlagt):
  kick->ljus 147/107/128/163/109/104 ms (11-20: 123/112/109/163/104/101), energiR15 0,57/0,28/0,56/0,31/0,39/0,28 (0,53/0,30/0,49/0,22/0,32/0,31),
  byte på fras 25/26/27/21/17/16 % (25/19/12/19/16/31), drop identiska 1/5/2/5/7/3, lampspr 58/56/62/60/57/53, längsta look 59/86/58/28/104/118 s.
  Ordning 151659/160345/171840/193040/193818/200719. 151659 +24 ms och 171840 +19 ms kick->ljus = lookmixen (samma ljusväg), ej bisekterat.
  Domarens bas för natten: .arena/natt1121/bas (bank + holdout, basenv tom = SHOW_ENV tom, allt godkänt ligger i koden).
BRIST: 42 av 85 sektionstaggade effekter valdes ALDRIG på sex filer (76 min, 236 lookbyten; 11 build, 7 bara-break, 24 övriga): nya verktyget tools/natt/lookvalHook.mjs +
  lookval.py (bevisat läsande: tight-json identisk på alla sex). Refrängen (95 byten): fyrverkeri och droppar klarade kraven 95/95, rave/snap
  spärras av bpm < 120/115 i 42/95, ripple/sidokedja/slagga av beat < 0,35 i 14/95, gravity/split av profile.bass (median 0,12!) i 123/85.
  Det som avgör refrängens topp 2 är rumsbonusen SPATIAL x 0,5 x punch (~+0,37 vid punch 0,74); rave, snap, fyrverkeri saknar post.
  Uppbyggnaden: 17 byten, 10 av 16 build-looker aldrig (låg prio enligt ägaren). Break: bara 3 byten på 76 min - break-effekterna syns knappt.
IDÉ, FÖRKASTAD: SPATIAL IKAPP (rave 1,0 / snap 1,0 / fyrverkeri 0,7 / slagga 0,3 -> 1,0, opt-in, aldrig committad): domaren v3 övning -2,7,
  KONTROLL -16,3 DISK (lampspr 193818 -26,6 %, koreografi -38,8, ljus +10-15 %). De osedda refrängeffekterna lyser mer och mer lika över
  riggen än favoriterna - rumsbonusen gör sitt jobb. Pröva inte att lyfta dem i rankningen igen; vill ägaren se dem: setMode i ladan,
  och gallra de han inte vill ha (förslag: fyrverkeri, rave, snap, slagga, ripple, sidokedja, droppar, gravity, split - ägarens öga avgör).
FYND: a3c DELAD FIL ÄNDRAD skrivet i analysator-fynd.md (lotusbank-siffrorna från 11-20; analyserParity ser inte taktvägen).
NÄSTA FÖR NATTAGENTEN: (a) om ägaren vill gallra: ta hans lista ur ögonprovet (setMode), lägg Pi-filerna i REMOVE i ladan.py med datum och
  skäl; (b) profile.bass median 0,12 på ladans aux gör att gravity/split/tide nästan aldrig klarar kraven - mät om kraven (needsBass) ska följa
  profilens verkliga spridning (percentil) innan något ändras; (c) ingen arena utan ARENA-uppdrag.

NATTEN 2026-11-20 (schemalagda körningen, ingen arena; motorkod: bara opt-in-provet nedan):
KLART 2026-11-20: NÄSTA 11-19 (a) "vilken look g6-landningarna drar" - landning = 97 av 246 lookbyten (39 %) i sex filer (151659 20 av 29,
  160345 17/34, 193818 27/79), i high 53 / low 32 / intro 12. 7 landningar byts inom 3 s, 5 av dem av ett andra byte för SAMMA händelse:
  dropEntry (sektion -> high inom 2 s efter minidrop) går förbi landningens uppslukning (märks 'dwell'/'tier'). 193040: tick 279,0 -> kickregn 279,8.
BASLINJE tools/natt/ren-2026-11-20/ (HEAD 4d23357 = ladan a6 + 1an-3an): kick->ljus 123/112/109/163/104/101 ms (11-19: 139/117/141/157/112/117),
  energiR15 0,53/0,30/0,49/0,22/0,32/0,31, byte på fras 25/19/12/19/16/31 %, drop identiska 1/5/2/5/7/3, lampspr 61/57/48/60/63/43 (63/58/65/68/65/56 -
  1an-3an-halvorna). Inte bit-identisk med 11-19 (väntat: a6 + effekterna).
STANDARD 2026-11-20 (ägaren: "det behåller vi"): flaggan borttagen, dropEntry väntar alltid ut landAbsorbUntil. Backup-tagg
  backup-fore-land-entry-2026-11-20. Ny kod utan env = json-identisk med DMX_LAND_ENTRY=1 på alla sex filer. EJ UTLAGD i ladan än:
  `ANALYSER_SIBLING=/c/finns-inte PI_HOST=<ip> python tools/ladan.py` (ingen --env behövs längre).
(var) PROV (d6ca81e, opt-in DMX_LAND_ENTRY=1, osatt = json-identiskt): dropEntry väntar ut landAbsorbUntil. Looker < 3 s 18 -> 12, avbrutna landningar
  7 -> 2, 'dwell'+'tier' 8 -> 0, drop 17 -> 18. Domaren v3 övning +0,0 / kontroll +0,4 utan DISK (inom bruset). REDO FÖR LADAN:
  `ANALYSER_SIBLING=/c/finns-inte PI_HOST=<ip> python tools/ladan.py --env DMX_LAND_ENTRY=1` - ögat: blinkar looken förbi när basen kommer tillbaka?
FYND: a6 DELAD FIL ÄNDRAD skrivet i analysator-fynd.md (analyserParity 0 hop, men verktyget ser inte taktvägen).
NÄSTA FÖR NATTAGENTEN: (a) landningen är dirigentens största bytesorsak (39 %) - om ägaren tycker det byter för ofta: räkna landningar per minut mot
  ägarens gränser (frasdom.py) innan något ändras; (b) ingen arena utan ARENA-uppdrag.

ARENAN TAKT13 KLAR 2026-11-20 ~00:15: INGEN SÄKER VINNARE, inget inlagt. Domare tools/arena/pardom.py (ettan på 1 eller 3 lika rätt, parfelet spärrat).
  r0 (a3 trötta låset + a7 syskonveto): övning +1,33, MELLAN -5,75 DISK (par), KONTROLL +4,68 (193818 par 72 -> 86). a3 ensam: +1,32 / -0,41 / +2,66
  = enda stadiga. Klockdom kontroll 2 gick inte (ljudet arkiverat i lotus-arkiv, ägarens ja krävs). Rapport tools/natt/arena-2026-11-19-takt13.md.
  A3 SPÄRRARNA 2026-11-20 (.arena/a3prov, a3:s analyserClock.ts på dagens src): dropdom3 IDENTISK med bas (övning 29,3, kontroll 50,8, varje drop
  lika). pibudget: minnet lika (148/148 MB; första sittningens +23 MB = brus), huvudtråden a3 4,5/4,9 mot bas 3,8 us/hopp = x1,18-1,29 > 1,10 (DISK,
  ~+1 us/hopp, troligen lmAdd som dämpar hela tabellen varje anrop - lat dämpning vore billigare). lotusbank GICK INTE: lotus korpus arkiverad
  (ägarens ja krävs). a3 alltså inte redo för ladan.
  OMMÄTT 2026-11-20 kväll (ägaren: "gör a3 billigare och mät om" + "hämta lotus korpus också"): a3c = a3 med lat dämpning i lmAdd
  (.arena/a3prov/a3c, replay BYTE-IDENTISK med a3 på 160345/193818/171840/200719). pibudget varvat bas/a3c/bas/a3c/a3: huvudtråd 38,6/36,8/
  30,2/30,9/29,2 = x0,95-1,02 (första DISK:en var brus, även a3 klarar), worker x1,04-1,10, minne +2 MB mot grannen. lotusbank (korpus
  KOPIERAD tillbaka ur lotus-arkiv till lotus-light-link/tools/tempo-facit-pc/corpus, arkivet orört): bas 476/503, syntet 6/8, on-beat 0,41,
  fas 0,96, motfas 15, i fas 305, följare 0,97 -> a3c 476, 6/8, 0,41, 1,0, motfas 17 (+2), i fas 319 (+14), följare 1,0. Motfas +2 = enda
  sämre (spärren: ägaren godkänner). ALLA TRE SPÄRRAR KÖRDA.
  A3C INLAGD I SRC 2026-11-20 (ägaren: "lägg in a3c"): d0de317 (analyserClock.ts + ANALYSER_SHARED.md5), backup-tagg fore-a3c, dist byte-identisk
  med a3c i replay. EJ UTLAGD (följer med ladan-raden). Lotus EJ portad - väntar på ägarens ja (som a6).
  F4 INLAGD I SRC 2026-11-21 (ägaren: "lägg in f4", arenan fas1, rapport tools/natt/arena-2026-11-21-fas1.md): "samma mönster, flyttat"
  ovanpå a3c (analyserClock.ts + ANALYSER_SHARED.md5), backup-tagg fore-fas1, dist + replay 193040 byte-identisk med .arena/fas1/f4.
  Kontroll inom 3 s 9 -> 60 %, median 6,48 -> 2,61 s (ladan i dag = a6: 40 %, 3,07 s). EJ UTLAGD (följer med ladan-raden, ANALYSER_SIBLING=
  /c/finns-inte). Lotus EJ portad (a6 + a3c + f4 väntar på ägarens ja). klockdom ej körd (oktoberinspelningarna arkiverade, ägarens ja krävs).
  IDÉBANK takt13: a7 syskonveto - laga mot 160345 (bär parfelet i långsam musik); a4 basringen - 171840 FEL 7,4 -> 3,7, prova med strängare armering.
  RÖR INTE .arena/takt13.

LADAN UTLAGD 2026-11-19 21:04-21:21 (ägaren på plats): a6 (a68026c + manifest 3e03067) + 1AN-3AN-STILEN (ägaren: 'så länge effekterna kör på både 1
  och 3 med olika lampor ser det bara levande ut'): 7c81aca pulse/snap/startskott/svall/urladdning + pulsaccent på 1 och 3, 1ca4d08 kaskad, 555336c famn,
  f3f3031 fyllning, 39a0b5a frasraknare (kaskad + famn godkända i ögat). spaning/blixtnedslag följer redan stilen.
  1AN-3AN RESTEN 2026-11-20 (ägaren: 'Bygg vagbrytare först' + 'fritt att köra på'), EJ UTLAGD, en commit + backup-tagg var, ögonprov i denna ordning:
  9ef1af4 vagbrytare (kammen ettan ena halvan/trean andra; tagg fore-vagbrytare-trea), 6385257 minnet (blinket ettan vänster/trean höger, var hela
  riggen; fore-minnet-trea), 2a12946 linjalen (löparen 100 % på 1 och 3, var bara 1; fore-linjalen-trea), 99b6632 hjärtpulsen (1 och 3 = 100 %,
  2/4 85 %, 21 effekter; fore-hjartpuls-trea). Replay 171840/193040: samma look och byten rad för rad, medelljus +0,0 / -1,1 % (minnet -4,4 %).
  Förkastas en: git revert <commit> (bara den). Minnet räknar takten från sektionens start, inte analysatorns etta (oförändrat).
  + fea59bc varannan (11 % av speltiden i replay; A slår 1-2, B 3-4, var A alla slag; fore-varannan-trea), 23971e5 gallop (samma; fore-gallop-trea).
  + RESTEN (ägaren 'ta resten också'), VÄXELN vaxel() i rig.ts (grupp 0 på 1 och 4, grupp 1 på 2 och 3): 12cf797 tryckvag (+ rig.ts; backa tryckvag
  genom att ändra tillbaka raden i tryckvag.ts, INTE git revert - andra effekter använder vaxel), d43d32e rave, 2afa53d fyrverkeri, 8997303 sidokedja
  (vänster padd ner på 1, höger på 3, sväller över 4 slag, snitt 0,45 som förr), 834b0be andrum, e21389b skuggor, fdbb0e3 mullra, 6fb2896 stegring
  (bara varje-slag-läget). Tagg fore-<namn>-trea per commit. Replay 151659/200719: samma look/byten, ljus +0,00 % (bara tryckvag valdes, 292 rader).
  sug orörd (EN puls i mitten som tätnar 4 -> 2 -> 1, ingen halva att flytta). 1an-3an därmed genomgånget i alla effekter med slagmönster.
  ÖGONPROVSLISTAN: tools/natt/ladan-2026-11-20-ogonprov.md (ordning, vad man ser, backa per rad).
  (11-19) Backa: taggar fore-takt-a6 / fore-etta-trea. Dirigenten fri (mode smart) när ägaren gick.
  ladan.py --bara-deploy tog bort ladan.conf (kärnorna 0 1 2) - lagat 554944a. Deploy kräver ANALYSER_SIBLING=/c/finns-inte tills lotus portat a6.
  Ägaren 11-19: takten före ettan; ett-arbete framåt = bara PAREN (1/3 mot 2/4). Inspelning lang-20261119T193418.wav (30 min, Pi:n) + dirigentens
  logg .arena/dirigent/logg-2026-11-19.jsonl och ägarens tryck tryck.jsonl = facit till kommande DIRIGENT-arena (ägarens önskan: 'ibland dåligt
  anpassade effekter'); hämta wav:en till tools/ladan-2026-11-19/ (ingen arena utan ARENA-uppdrag).

A6 INLAGD I SRC 2026-11-19 (a68026c, ägaren 'Ja förbered a6'), EJ UTLAGD: fasen ur sex band (analyserClock.ts + split.ts), dist byte-identisk med .arena/takt/a6.
  Kontroll takt FEL 27,8 -> 13,9 %, ettan 64,1 -> 60,4, lead 7 ms tidigare; worker x1,09, +1,8 MB. REDO FÖR LADAN (ägaren på plats, ingen inspelning):
  `PI_HOST=<ip> python tools/ladan.py --bara-deploy` (hotspot 10.50.220.218). Backa = tagg fore-takt-a6. Ögat avgör; lotus portas först efter hans ja.
  NATTAGENTEN: ny baslinje på a68026c (ren-2026-11-20 blir INTE bit-identisk med 11-19 - väntat).

NATTEN 2026-11-19 (schemalagda körningen, ingen motorkod ändrad, ingen arena):
KLART 2026-11-19: NÄSTA 11-18 (a) "energiR15 på medel av 4 frön" - showTight tar nu KR_SEED/KR_TOG (osatt = bit-identiskt). Före 478b8e8 -> nu
  78346df (4 frön): 151659 0,41 -> 0,37 (brus, frön 0,22-0,55), 160345 0,36 -> 0,36, 171840 0,57 -> 0,47, 193040 0,40 -> 0,22 (VERKLIGT, frön
  0,18-0,31 mot 0,28-0,45), 193818 0,26 -> 0,31, 200719 0,26 -> 0,28; medel 0,38 -> 0,34. Bisektering 193040: före 0,40 / I LUCKAN 0,40 / f0 0,31 /
  r0 0,36 / g6 0,22 -> g6 (landningar 4 -> 9; backbeat 33 -> 16 s, ankomst + tick in; nivåerna lugn/fart/full oförändrade). Ägarens öga på g6 avgör.
  Data .arena/er15/resultat.txt.
BASLINJE tools/natt/ren-2026-11-19/: alla 12 json bit-identiska med ren-2026-11-18.
IDÉ, FÖRKASTAD: g6-landningen behåller lugna nivån (opt-in DMX_NEAR_LAND_TIER=1, aldrig committad): 193040 0,220 -> 0,218, 171840 0,465 -> 0,477,
  151659 identisk. Kostnaden är VILKA looker landningen drar, inte nivålyftet. Pröva inte nivån igen.
NÄSTA FÖR NATTAGENTEN: (a) om ägaren behåller g6: mät vilken look g6-landningarna i 193040 drar och vid vilken energi (konsertReplay --dist .json,
  kolumnerna look/why), och om landningen ska följa sektionens manus i stället för att alltid byta; (b) ingen arena utan ARENA-uppdrag.

ARENAN ETTA3 KLAR 2026-11-18 19:20: INGEN VERKLIG VINNARE. Övning a4 +6,4 / j0 +6,7 (171840 75 -> 94), men KONTROLL a4 +0,7 (inom bruset), a3 -2,2, j0 -4,9, a7 DISK. 193040 trean 32 % orörd av alla; ägarens märken bekräftar att BT-ettan är rätt där. Nästa: förstå 193040 offline innan en fjärde ettarena; mängderna är slut (nya inspelningar behövs). Rapport tools/natt/arena-2026-11-18-etta3.md. RÖR INTE .arena/etta3.
NATTEN 2026-11-18 (schemalagda körningen, ingen motorkod ändrad, ingen arena):
KLART 2026-11-18: NÄSTA 11-16 (a) "när ETTAN rörts: kör sektionLagHand.py på de tre filerna (mål förskjutning 0 >= 80 %)" - efter f0: 151659 98 %,
  171840 63 %, 193040 66 % (före 43/34/29). Kvar: förskjutning 2 slag 17 / 29 % (ettan på trean). SWITCH_ON 4 ligger redan i r0 (inlagt).
  Sektionsbytet fortfarande 6,1 / 9,8 / 5,2 s efter ägarens gräns. -> analysatorfynd 2026-11-18.
BASLINJE tools/natt/ren-2026-11-18/ (HEAD 3f7916d = ladan 78346df; 151659/160345/171840/193040/193818/200719): kick->ljus 139/117/141/157/112/117 ms
  (11-16: 139/120/144/160/91/144), frasträff 19/42/18/30/22/17 % (21/19/11/9/20/20), längsta look 59/86/44/36/105/117 s (129/151/46/44/104/126),
  looker 13/14/12/15/35/26, energiR15 0,29/0,38/0,54/0,19/0,32/0,25 (0,38/0,34/0,57/0,42/0,24/0,25), drop/mini identiska utom 200719 mini 50 -> 49.
  frasdom-mått på övningen (--delad-cfg): gräns 31,2 %, lag 7,3 slag, etta 43,5 %, byten 3,8/min.
IDÉ, FÖRKASTAD: DMX_SECTION_RUN_IN 3 -> 2 / 1 (sektionen in i refrängen snabbare). frasdom gräns 31,2 -> 30,4 / 30,4, lag 7,3 -> 7,3 / 7,7,
  etta 43,5 -> 44,9 / 46,3 = poäng -0,1 / 0; 193040 identisk. Eftersläpet sitter i detektorn, inte i spärren. Pröva inte RUN-rattarna igen.
NÄSTA FÖR NATTAGENTEN: (a) energiR15 föll i 151659 (0,38 -> 0,29) och 193040 (0,42 -> 0,19) mellan 478b8e8 och 78346df (f0/r0/g6/lucka) -
  mät om på medel av 4 frön (ljusskak.py) innan det kallas fel, lookvalet ensamt flyttar mycket; (b) ingen arena utan ARENA-uppdrag. Förslag till
  ARENA-fråga åt ägaren: "sektionens gräns i tid" (domare frasdom.py, lag-måttet, sektionsdetektorn i analyserSection.ts).

ARENAN TAKT KLAR 2026-11-18 ~01:05: INGEN VINNARE. a6 (fasen ur sex band) tar takten FEL kontroll 27,8 -> 13,9 % (motslag + glidning nästan
  borta) men ettan faller (kontroll 64,1 -> 60,4, ren 4/4 -5 pe) => DISK; 'helt rätt' netto lika. Rapport tools/natt/arena-2026-11-18-takt.md.
  Nästa: runda 2 'a6 + skydda ettan' dömd på ren 4/4 / ägarens markeringar, eller a6 som ögonprov med ägarens ord. RÖR INTE .arena/takt.
LADAN UTLAGD 2026-11-17 21:45 (ägaren på plats, "lägg ut"): HEAD 78346df = f0 + r0 + g6 + minidrop/lucka + diskantveto + flank 1,5 +
  uppbyggnadssignal + I LUCKAN. Alla "EJ utlagd i ladan" nedan för dessa gäller inte längre. Lotus portad fec31f98 (f0), EJ utlagd på lotus-Pi:n.
  Ögonprovet pågår; backa per tagg fore-grans-g6 / fore-fras-r0 / fore-etta-f0.
ARENAN ETTA2 KLAR 2026-11-17 dag: INGEN VINNARE. Bäst a8 (basgångens tonhöjd): övning +6,8, mellan +5,2, KONTROLL −0,7. Fynd: Beat This har
  udda takter i ~hälften av tiden på 193040/200719/172432/193818, i ren 4/4 är a8 ±0 på osedd musik (tools/arena/ren44.py); 2/3-tempofel
  i 200719 100-180 s (89 mot 130-176 bpm). Rapport tools/natt/arena-2026-11-17-etta2.md. RÖR INTE .arena/etta2.
NATTEN 2026-11-17 (ägaren: "Kör 1 först sen 2. Utan att fråga mig så jag sover"), orkestreras från huvudchatten:
  (1) LJUSDOMARENS BRUS KLAR: lookvalet ensamt = std 2,8-4,2 poäng, lampspr ±15 % -> döm på medel av 4 frön (tools/arena/ljusskak.py).
  (2) ARENAN GRANS KLAR 08:40: INGEN VINNARE enligt reglerna. Bäst g6 (nästan-drop >= 20 dB som landning, bara effects.ts): KONTROLL
  gräns 23,5 -> 29,4 %, lag 8,7 -> 8,1; drop/takt identiska; ljus 4 frön +1,85 men lampspr -8,9 % (spärr 94 %, inom bruset - alla tre
  föll där). INLAGD i src 2026-11-17 efter ägarens ja (560a98f, backup-tagg fore-grans-g6), EJ utlagd. Ögonprov i ladan
  tillsammans med f0 + r0: syns ett nytt lookbyte på ettan när basen kommer tillbaka stort, utan att ljuset blir sämre? Rapport tools/natt/arena-2026-11-17-grans.md. RÖR INTE .arena/grans.
ARENAN FRAS KLAR 2026-11-17 00:55: VINNARE r0 (jokern: SWITCH_ON 4 + 2 s-åldern bort + väntklockan + build genom grinden + a7:s
  landning på minidropen i high/intro med 24 s uppslukning; bara effects.ts). KONTROLL: byte på ägarens gräns 15,7 -> 23,5 %, lag 10,5 -> 8,7
  slag, byte på ettan 17,1 -> 38,9 %; ljus +1,5; drop/takt/låtbyten/ettan identiska. INLAGD i src 2026-11-17 efter ägarens ja (backup-tagg
  fore-fras-r0), EJ utlagd - ladan nästa besök ihop med f0 + dagens fem; ögonprov: ny look på ettan när en ny del börjar? fladder? sent?
  Rapport tools/natt/arena-2026-11-16-fras.md (+ idébanken bredvid). RÖR INTE .arena/fras.
ARENAN ETTA KLAR 2026-11-16 15:55: VINNARE f0 (a6r glidräkning per slag + relock utan ankarflytt + barOff bara ökar + a2 kickåterstart
  med tak + a8r backbeat; analyserClock.ts + split.ts). Rätt etta bas -> f0: övning 33,5 -> 86,5 %, mellan 34,6 -> 68,9 %, KONTROLL 29,9 -> 63,9 %;
  drop/mini/uppbyggnad identiska (dropdom3), takt/låtbyten identiska (latskak). INLAGD i src 2026-11-16 efter ägarens ja (backup-tagg
  fore-etta-f0), EJ utlagd i ladan - nästa besök ihop med dagens fem andra ändringar; ögonprov: sitter fras och lookbyten på ettan?
  Lotus EJ portad (fynd DELAD FIL ÄNDRAD i analysator-fynd.md, lotus-deploy kräver ägarens ord).
  Rapport tools/natt/arena-2026-11-16-etta.md (+ idébanken i mappen bredvid). Klockdomaren kunde inte köras (arkiverat material).
  RÖR INTE .arena/etta.
NATTEN 2026-11-16 (schemalagda körningen, ingen motorkod ändrad, ingen arena):
KLART 2026-11-16: (a) "mät vilka lookbyten som passerar slaggrinden och var de hamnar i frasen" - 204 sektionsbyten i sex filer: på slaget 52-71 %
  (p50 0 ms, grinden fungerar), på frasgränsen ±1 slag 20 % (slump 19), på takt-ettan 17 % (slump 25). Drop/build/build-slut går förbi grinden,
  200-500 ms efter slaget. ORSAK mot ägarens marks-hand (151659, 171840, 193040): hans sektionsgränser ligger på Beat This-ettan (94-97 % inom ±1
  slag), motorns sektionsbyte kommer 4-7 s (10-14 slag, spridning 1-41) efter, och MOTORNS ETTA ligger på musikens etta bara 43 / 34 / 29 % -
  låst i 30 s-bitar men på fel slag, och väljs om. -> analysatorfynd 2026-11-16 (ETTAN i analyserClock.ts). Frasbundna byten är inte värda ett
  prov förrän ettan ligger rätt. Verktyg: konsertReplay --slag (nu + frasläge och 'ticks' i json), tools/natt/sektionLagHand.py.
KLART 2026-11-16: (b) ljusLag.py läser alla åtta lampor (--trace-alla, skalat till fyra): 151659 lyft 0,721 (fyra lampor 0,731), 90 % vid 30 ms (25).
  efterDrop.py EJ bytt: efterDropTrace.mjs kör defaultConfig (fyra lampor), alltså självkonsistent men inte ladans rigg.
BASLINJE tools/natt/ren-2026-11-16/ (HEAD 478b8e8; natt.py går inte - mixarna och frozen6 är arkiverade): frasträff 21/19/11/9/20/20 %, drop-looker
  2/10/4/6/12/5 -> 1/5/2/5/7/3 (diskantvetot + flanken 11-15 kväll), kick->ljus 139/120/144/160/91/144 ms; 193040 klippt sedan förra natten.
IDÉ: ingen prövad - frasbristen sitter i analysatorns etta, inget i dirigenten rättar den.
NÄSTA FÖR NATTAGENTEN: (a) när lotus/huvudchatten rört ETTAN: kör sektionLagHand.py på de tre filerna (mål förskjutning 0 >= 80 %), sedan
  SWITCH_ON 4 igen; (b) ingen arena utan ARENA-uppdrag. Förslag till ARENA-fråga åt ägaren: "ettan i takten" (domare = sektionLagHand mot Beat This
  + ägarens gränser, kontroll 193818/200719 när de är genomgångna).

# Natt-agentens uppdrag

NATTEN 2026-11-15 03:00 (schemalagda körningen, ingen motorkod ändrad, ingen arena):
KLART 2026-11-15: "bygg om ljusdomarens fillistor ... och mät bas" (NÄSTA FÖR NATTAGENTEN 11-14) - LJUSDOMAREN GÅR IGEN PÅ RENT LJUD.
  tools/arena/bank.py: ÖVNING = l160345, l151659, l171840 (11-13), KONTROLL (--holdout) = l193818, l193040, l200719 (11-14), 300 s var, lika vikt;
  dynSet (arkiverade klipp) hoppas över - domaren dömer då dynamiken på slagK + djup. En bänk 47 s. En oförändrad kopia = exakt 0,0 på båda.
  MÄTFÄLLA 57: konsertReplays spår bar bara lampa 1-4 av ladans åtta -> rytm.py (domarens mått) såg halva riggen. Rättat: --trace-alla lägger
  lampa 5.. i kolumn 10 och uppåt (rytm.py skickar flaggan, summan skalas till fyra lampor så golven gäller); ljusLag.py och efterDrop.py läser
  fortfarande 10 kolumner = lampa 1-4 (ej bytta). konsertReplays kolumn light delas nu med antalet lampor (var fast 4).
  BAS (HEAD a05c539, .arena/natt1115/bas): övning rA 0,51 / 0,45 / 0,38, rK 0,44 / 0,33 / 0,34, slagK 0,50 / 0,54 / 0,43, t90 10 / 15 / 10 ms;
  kontroll rA 0,28 / 0,39 / 0,24, rK 0,22 / 0,17 / 0,22, slagK 0,33 / 0,49 / 0,47, t90 40 / 40 / 20 ms (ljuset följer basen sämre på 11-14-musiken).
  Körning: mkdir .arena/<namn>/bas; python tools/arena/bank.py .arena/<namn>/bas --bas [--holdout]; deltagare: src-kopia + bygg.py + bank.py; domare.py <körning> [--holdout].
BASLINJE (tools/natt/ren-2026-11-15/, showTight + concertBench med ladans config; 151659 / 160345 / 171840 mot 11-14, sedan 193040 / 193818 / 200719):
  looker 6->13 / 7->12 / 4->8 / 12 / 33 / 27 (låtgränserna ger nytt manus), längsta stund i en look 175->129 / 151->151 / 47->47 / 44 / 104 / 126 s,
  byte på frasgräns 24->17 / 19->16 / 13->11 / 8 / 23 / 17 %, kick->ljus 136->139 / 141->123 / 85->144 / 155 / 93 / 133 ms (17:18: lookvalet minnet ->
  kickregn), släckt 0,0 / 1,5 / 0,1 / 1,8 / 0,4 / 1,0 %, låtgränser 2 / 2 / 2 / 3 / 7 / 13 (200719: 7 markerade - de kända falska i uppbyggnaderna).
  Livstecken på de tre 11-13-filerna: 83 fält, 0 oväntat döda (tools/natt/livstecken-2026-11-15.txt).
BRISTER: (1) byte på frasgräns 8-23 % = slumpnivå (12-19 %); (2) en look >= 2 min i tre filer (kickregn 151 s, gallop 129 s, tryckvag 126 s);
  (3) 200719 13 låtgränser mot 7 (kandidaten P_GAP_MS väntar på ägaren).
IDÉ, FÖRKASTAD: SWITCH_ON 1 -> 4 (sektionens lookbyte väntar in takt-ettan, högst 5 slag). Domaren -0,7 övning / -2,0 kontroll (koreografi -3,2 / -6,9),
  frasträffen 17/16/11/8/23/17 -> 10/12/12/13/24/20 % (medel 15 -> 15). Föll också 10-25 med gamla klockan; nya klockan räddar den inte. Pröva inte igen
  utan att först mäta VILKA byten som går genom slaggrinden (drop-, build- och låtgränsbyten går förbi den).
KLART 2026-11-15: lang-20261113T172432.wav lagad som KOPIA: tools/ladan-2026-11-13/lang-20261113T172432-lagad.wav (1840 s, inspelningskoll OK:
  topp 0,47, klippt 0 %, toppfaktor 11,8 dB). Originalet orört. Omarkerad - kan användas för klocka/låtgräns utan facit.
NÄSTA FÖR NATTAGENTEN (KLART 2026-11-16 a+b, se ovan): (a) mät vilka lookbyten som passerar slaggrinden och var de hamnar i frasen (konsertReplay --slag) innan något nytt prov
  om frasbundna byten; (b) byt ljusLag.py/efterDrop.py till --trace-alla om de ska användas; (c) ingen arena utan ARENA-uppdrag.


MARKERA-VERKTYGET (2026-11-15 fm, ägaren: "en kompis försökte hjälpa mig" med knapparna 11-14 -> trycken i 193818 och 200719 är osäkra; "en
version som jag kör på datorn"): tools/markera (starta.cmd / node tools/markera/server.mjs -> http://localhost:3777). Spektrum med zoom, spela/pausa,
dra och finjustera, uppbyggnad före drop, intro/vers/refräng/outro/break. Analyserna som egna rader: lokalt svep (svep.py), molnet (svep_moln.py,
Replicate, 38 låtar körda, 1362 s gpu), motorn (kandidater.mjs). ÄGARENS FACIT = <namn>.marks-hand.json (klar: true när han gått igenom filen).
ATT GÖRA NÄR HAN ÄR KLAR MED EN FIL: låt dropdom2.py/latdom.py/finjustera-kedjan läsa marks-hand.json före marks-fin.json, mät om baslinjen, och
döm nästa drop-försök (veton ovanpå dagens flank) på hans facit. NATTAGENTEN: rör inte tools/ladan-*/*.marks-hand.json, *.forslag*.json eller
tools/markera; trycken från 11-14 (marks-fin för 193818 och 200719) ska inte användas som facit för nya slutsatser förrän ägaren gått igenom dem.
FÖRSTA GENOMGÅNGNA FILEN 151659 (11-15 em, dropdom2.py läser den, 6346439): 3 drop + 10 mini + 5 uppbyggnad + sektioner. LÄRDOM (en fil, 3 drop):
(1) motorn slår MINIDROP inom -0,4..+0,1 s vid 11 av ägarens 13 landningar - den hör dem, men slår 231 minidrop (26/min) och kallar 0 av 3 drop;
(2) inget av de 21 ljudmåtten skiljer hans drop från hans mini (bästa AUC 0,77) - det som skiljer är HANS uppbyggnad-markering (alla 3 drop har
3,7-9,9 s uppbyggnad och börjar en refräng; 2 av 10 mini har uppbyggnad: 3,7 s utan nivåsteg, 1,8 s trumvirvel);
(3) uppbyggnaderna låter olika (allt stiger / inget mätbart / trumvirvel / basen kommer in / anslagen glesnar) - inget enskilt mått hittar dem;
(4) 13 omarkerade ställen där basen kommer tillbaka efter >= 1 s lucka: 8 ligger på en sektionsgräns, uppbyggnad eller upptakt han markerat som
annat. Basens återkomst = sektionsgräns, inte drop. Drop = landning EFTER uppbyggnad -> nästa försök behöver uppbyggnaden, inte en bättre flank.
Mätskript: tools/markera/koll/ (koll_hand.py, larde.py). Ingen arena förrän minst tre filer är genomgångna.
ÄGAREN 11-15: "har jag markerat klar, så är det det jag markerat som jag anser är rätt" -> i en KLAR fil är allt omarkerat säkert varken drop
eller mini: en omarkerad motordrop är bevisat falsk (precisionen kan väga tyngre i nästa domare), och "Inte drop" behöver inte tryckas.
MINIARENAN SE1 PÅGÅR (startad 11-15 em, ägarens begäran): 4 agenter (s1 formen, s2 spänningen, s3 rytmen, s4 fritt) bygger egna realtidsdetektorer ur
ENBART ljudet + marks-hand i 151659 (utan vår motor), domare tools/arena/sedom.py (motorn 22,2, exemplet 22,9), kontroll 160345 + 193040.
Fas 2: samma agenter får se motorn och föreslår förbättringar. NATTAGENTEN: rör inte .arena/se1 och kör inte sedom.py.
FINALEN (171840 ägarens genomgång + 160345 + 193040): motorn 51,4 > s2 42,6, s1 39,1, s4 38,3, exemplet 28,1, s3 17,9 - alla överanpassade
(73-82 på övningen). Höll: s1:s uppbyggnad 4/4 i 171840. Kontrollen använd en gång. .arena/se1/ranking-final.md. Fas 2 KLAR (forslag.md x4).
INLAGT 8d7cd37 (ägaren "kör på det"): en minidrop per kick-lucka (s3:s kod), droppen orörda; lotus portad d8ec216e EJ utlagd. dist/ byggs
när .arena/veto1 är klar (den mäter bas ur dist/). VETO1 pågår: dagens flank + s1 uppbyggnadsveto / s2 diskantveto / s4 mellanregisterveto,
dropdom2 --skak på övning + kontroll (193040 måste behålla 4/4). Genomgångna filer nu: 151659, 171840, 172432 (lägg in i dropdom2/latdom).
VETO1 KLAR -> s2:s DISKANTVETO INLAGT 3478368 (ägaren "ja kör på det"): övning 27,7 -> 31,2, kontroll 36,0 -> 38,5 (193040 4/4 kvar), ägarens
tre genomgångna: falska drop 9 -> 1, mini som drop 6 -> 1, rätt 3 -> 3 av 20. s1 (uppbyggnadsveto) tappade 1 i 193040, s4 sämre på de genomgångna.
Lotus portad 7d532a4a EJ utlagd. LADAN kör cad739b: nästa ladanbesök = lägg ut HEAD (minidrop per lucka + diskantvetot), ägaren ser det.
ARENAN UPP1 KLAR 11-15 (rapport tools/natt/arena-2026-11-15-upp1.md; u2:s signal inlagd 3aa8ac1) (startad 11-15 kväll, ägaren "kör den arenan!"): uppbyggnad -> drop i motorn, flank + diskantveto låsta. Domare
tools/arena/dropdom3.py (bas 24,4), övning 151659 + 172432 + 160345, kontroll 171840 + 193040 (+193818/200719 om ägaren blir klar).
4 agenter u1 spektrum / u2 spänning / u3 rytm / u4 fritt. NATTAGENTEN: rör inte .arena/upp1, kör inte dropdom3.py.
UPP1 FINALEN: u4 56,3 / u2 54,4 / u1 53,2 / bas 48,1 / u3 46,0 - INGEN fann ett drop till på kontrollen (alla 1/5 i 171840); det som höll
var UPPBYGGNADEN (u4 = s1:s regel 4/4 med 7 skickade, u2 4/4). .arena/upp1/ranking-final.md. BONUSRUNDAN pågår (bonus.md): de fyra läser
varandras lösningar, väljer uppbyggnadsdetektor och EN drop-regel; döms på övningen, sedan av orkestratorn på en NY genomgången fil.
UPP1 KLAR (rapport tools/natt/arena-2026-11-15-upp1.md): inget inlagt. Förslag till ägaren: u2:s uppbyggnad som signal (3 rader); drop-
kandidaterna u4 "breaket håller" och u1 "nästa lucka" (båda +455/+515 i 172432) döms på hans NÄSTA genomgångna fil (200719/193818).
Diskantvetot fäller 3 av hans 23 övningsdrop (107, 672, 441) - avvägt mot 8 av 9 falska borta.
FLANKEN LANDAR PÅ FULL BAS, INLAGT 90ba633 (ägaren "Lägg in", 11-15 kväll): FLANK_LAND_DB 6 -> 1,5. Motorn slog 0,5-0,8 s FÖRE ägarens drop
(på basens uppgång). Fem drop-filer, fem starter: rätt 6 -> 10 av 34, falska 6 -> 2. Lotus portad 128f7882 EJ utlagd. Ägaren gick igenom
193040 (6 drop, 3 mini, klar) - filen KLIPPT vid 06:05.50 (original -oklippt.wav). Förslag (forslag_full.py) ligger i 200719, ogenomgånget.
UPPBYGGNADEN SOM SIGNAL INLAGD 3aa8ac1 (ägaren "Kör på nästa"): frame.buildStartCount (u2 ur UPP1), drop/mini identiska; ingen effekt läser
den ännu. Lotus 3169cb1f EJ utlagd.
I LUCKAN (11-16, ägaren "kör på"): dirigentens spärr "byt aldrig mitt i en uppbyggnad" följer nu signalen (inGap, GAP_HOLD_MS 4 s, släpper på
drop/minidrop; i luckan får bara dropen byta, även sektionsbyten väntar). Gamla riser/build-regeln träffade 0 av ägarens 29 uppbyggnader, signalen
25; gamla regeln styr bara build-poolens inträde (allaBuild). Bänk +1,6 (takt +1,7, dynamik +1,6, jitter 51,9 -> 48,1 ms, ljus +1,6 %, lampspr
160345 -7 %, medlet inom spärren). Replay av ägarens fyra filer: 35 av 150 byten flyttade 0,2-3 s senare, byten i hans uppbyggnader 9 -> 8,
på hans landningar 14 -> 15. Tagg fore-lucka-sparr. Ögonprov: hamnar de flyttade bytena ur takt/fras?
LADAN nästa besök: lägg ut HEAD = minidrop per lucka + diskantvetot + flanken 1,5 dB + uppbyggnadssignalen + I LUCKAN (ladan kör cad739b).
SVEP efter 1,5 dB (fem filer, tre starter): diskantvetot -1/-2/-3 dB och FLANK_BREAK_S 3/2,5/2 s gav INGET bättre (veto -2: +1 rätt men
+2 falska, +1 mini som drop; break kortare: oförändrat - 00:43.70 i 151659 stoppas av annat). HEAD står kvar. .arena/landa/svep.py.
NÄSTA DROP-FRÅGA: flanken hittar bara 3 av ägarens 20 drop i de genomgångna filerna (breaken 8-12 dB under taket, flanken kräver 10 dB i 4 s).

ARENAN DROP2 KLAR 2026-11-15 02:35: INGEN VINNARE, inget inlagt. Rapport tools/natt/arena-2026-11-14-drop2.md (+ mappen med alla lösningar och diffar).
Övning (160345 + 151659 + 193818): bas 29,2 -> deltagarna 39-59, jokern 68,7 (identisk i fem starter). KONTROLL (193040 + 200719, medel av fem
starter): bas 36,0 (4/4 + 0/4 drop) mot jokern 22,2 (0/4 + 0/4), a6 22,2, a1 22,1, a2 22,0, a5 20,0. Alla bytte ut dagens flank och tappade dess
4 av 4 på 193040; ingen (inte heller bas) tar något drop i 200719. Lämna-en-fil-ute på 21 mått (lofo.py): AUC 0,75-1,00 på fyra filer, slump på 200719.
NÄSTA DROP-FÖRSÖK (ej startat): dagens flank LÅST, bara veton/tillägg ovanpå (a8:s tre veton, a6:s "stannar"), dömt på alla fem filerna med
--skak; målet = färre falska drop. Fråga ägaren vad som gjorde 518/653/763/1015 s i 200719 till drop och 793/865/914 s till minidrop.
Domaren: tools/arena/dropdom2.py (--skak = medel av fem starter, ska vara standard). Kontrollen 193040 + 200719 är nu använd en gång.
Kostnad ~3,9 M tokens. NATTAGENTEN: ingen arena i natt; .arena/drop2 får ligga kvar.

LAT1 PÅ NY MUSIK (natten 11-14/15, skakprovet, inlagd kod mot dagens förra bygge .arena/ladan/dist-head): 193818 (29 min) 96,46 mot 93,38, takt
95,3 mot 93,4 %, låtbyten 6/8 mot 4/8 (den "falska" vid 597 s ligger 4 s efter ett Låtbyte-tryck som finjusteringen strök - troligen riktig).
200719 (17 min) 76,49 mot 76,05, takt 80,9 mot 79,3 % (SVÅRASTE filen för klockan hittills), låtbyten 6/7 mot 0/7, MEN falska gränser 6,4 mot 2:
i uppbyggnaderna före ägarens drop vid 653 och 1015 s vandrar pulsen stegvis (146->137->144->150 och 128->100->108->120->128 bpm, accelererande
rytm) och varje steg som står 3 s blir en låtgräns (630 646 652, 988 1003 1010 1016 s) = manuset byts 3-4 gånger på en halv minut.
KANDIDAT, EJ INLAGD (.arena/inlagt/gap, en rad i boundaryDetector.ts: pulsbyte inom P_GAP_MS 30 s från förra gränsen = samma låt, referensen
följer utan gräns): falska i 200719 7 -> 2, skakprovet 76,49 -> 80,32, övning 97,00 / kontroll 92,32 / 193818 96,46 oförändrade. SMAL MARGINAL:
37,5 s lika, men 22,5 s tappar ett låtbyte (5/7) och 60 s två (4/7) - den första falska gränsen (630, 988) står kvar och spärrar sedan den riktiga.
Bättre lösning = säg inte den första heller (en puls som vandrar/accelererar är en uppbyggnad). Tappar för alla sex filer: .arena/inlagt/tap/
(node tools/ensamTakt.mjs latgrans <tap> --dist <dist> --facit tools/ladan-2026-11-13/latbyten.json). Väntar på ägarens ord.

LADAN 2026-11-14 KVÄLL: LAT1 INLAGD + BREAK-TAKET BORTA (ägaren i ladan efter ögonprov: "ser bra ut, lägg in det i koden"). DMX cad739b,
backup-tagg backup/fore-lat1-20261114; lotus portad a7c52f0c (EJ utlagd på lotus-Pi:n, som fortfarande kör 22a2055c med break-taket - osynligt där,
drop är avstängt; lotus är inte mätt med nya klockan). Ladans Pi kör sedan 21:28 exakt bygget ur src (md5 lika, NRestarts 0, eftersläp 0,2 ms).
Skakprovet på inlagd kod (.arena/inlagt): övning 97,00, kontroll 92,32, ny inspelning 193040 91,85 med 2/2 låtbyten (+ tystnaden vid filens slut).
BREAK-TAKET (1f3d5bb) togs bort: på kväll 2:s musik tog det 3 av ägarens 4 drop (hans drop följer där på break om 20-48 slag; gårdagens falska
har 12-32). Startgrinden 8ab0778 ensam gav två falska formgränser mitt i låtar på ny musik; lat1 (formen tiger medan låten har en puls) tog bort dem.
NYA INSPELNINGAR (tools/ladan-2026-11-14/, alla rena enligt inspelningskoll; 193818 "misstänkt" bara för ljus klang): 193040 (389 s), 193818 (1725 s),
200719 (1038 s); marks-fin.json gjorda (finjustera.py); Beat This!-facit i tools/ladan-2026-11-13/beatthis.jsonl (6 filer) och ägarens låtbyten i
latbyten.json (193818: 8 st, 200719: 7 st - bara hans tryck, ej granskade mot tempot). ATT GÖRA:
  - lang-20261113T172432.wav (30,7 min, omarkerad) har NOLLAT HUVUD (inspelningen stängdes aldrig); ljudet finns (mono 48 kHz 16 bit från byte 44).
    Laga en KOPIA med rätt huvud innan den används; originalet rörs inte.
  - Ägaren: "vi kan ha missat några" markeringar -> ta fram motorns drop utan markering som kandidater åt honom (i 193818: 365, 437, 1226, 1319,
    1475, 1642, 1673 s; i 193040: 245, 316 s; i 200719: 689, 793, 808, 865, 880 s) när arenan är klar.
  - Kör skakprovet (latskak.py --wav) på 193818 och 200719: inlagd kod mot .arena/ladan/dist-head (15 nya låtbyten = första stora provet av lat1).
  - Minidrop-räknaren går 20-27 per minut på alla inspelningar (ljuset läser den inte); städa eller ta bort när drop är löst.
  - tools/ladanCfg.json: kontrollera mot /setup vid nästa besök (inget ändrat i kväll såvitt känt).

INFÖR LADAN (förberett 2026-11-14 ~16:40, ägaren: "Förbered för ladan"). Ladan kör 4c84b1b; bygget här = HEAD (deployspärren OK, hela motorn
provkörd på 160345 med ladans config: drop-look 214 368 507 591, låtgränser 200 264 401, mörka rutor 1,2 % mot 1,0 % i går). ORDNING NÄR PI:N NÅS:
  1. FÖRE (gamla koden, musik på): scp tools/refaktor/latens-ladan.sh pi@<ip>:/tmp/ ; ssh pi@<ip> 'bash /tmp/latens-ladan.sh 12'  -> spara som före.
  2. HÄMTA den långa inspelningen från 11-13 18:24 (/var/lib/audio-dmx-engine/snippets/lang-20261113T18*) till tools/ladan-2026-11-13/.
  3. LÄGG UT (aldrig under pågående inspelning): PI_HOST=<ip> PYTHONIOENCODING=utf-8 python tools/ladan.py --bara-deploy ; momentet faller till fest.
  4. EFTER: md5 Pi = bygget, journalen utan fel, /api/health, sedan samma latens-ladan.sh 18 med musik. Väntat (lotus-Pi:n, samma modell): lika.
     Gårdagens värden: huvudtråd 30-55 %, arbetstråd 18 %, render medel 0,27-0,31 ms, loop p99 11,2 ms, eftersläp < 1 ms, 135 MB.
  5. ÖGAT (ägaren): dropblixten mer sällan och på hans drop; nya looker vid låtbyte; risk = falsk låtgräns i lång uppbyggnad; takten efter låtbyte.
  6. BACKA om något ser fel ut: PI_HOST=<ip> python tools/ladan.py --bara-deploy --fran .arena/ladan/fore-4c84b1b/dist  (fryst bygge av 4c84b1b,
     ger gårdagens ljus identiskt i uppspelningen) - OBS skriver över engine/dist lokalt: kör `npx tsc -p tsconfig.json` efteråt.
  7. Efter besöket: uppdatera tools/ladanCfg.json om /setup ändrats; nya inspelningar till tools/ladan-<datum>/ + finjustera.py; Beat This!-facit
     (lotus .venv-ml beatthis_facit.py --batch) och latbyten.json för de nya filerna -> de blir kontroll för nästa arena.
ARENAN LAT1 går samtidigt på den här datorn (.arena/lat1) - håll datorn vaken; ladan.py bygger bara om dist när källan är nyare.

ARENAN LAT1 KLAR 2026-11-14 ~21: VINNARE = jokern (fusion), EJ inlagd i src, EJ utlagd - väntar på ägarens ord. Rapport tools/natt/arena-2026-11-14-lat1.md (+ mappen med alla lösningar och fusion.diff). Medel av fem körningar (skakprovet, tools/arena/latskak.py): övning bas 92,03 -> fusion 97,00 (takt 91,6 -> 94,7 %, låtbyten 3/4 -> 4/4, falska 1 -> 0); KONTROLL bas 90,15 -> 92,32, bättre i 5 av 5 (takt 90,9 -> 91,5 %, låtbyten 1/2 -> 2/2). Delar: a2 låtgränsen mäter pulsen, a6 snabba tempobytet kräver upprepat mönster, a7 första valet + fintempots band + mjuk gräns, a8 gräns i hållet break. Olöst: låsning efter låtbyte till tyst intro (37 s på kontrollen). Risk: låtbyte utan tempobyte får ingen gräns (långa mixar). Provdeploy utan att röra src: ladan.py --bara-deploy --fran .arena/lat1/fusion/dist. RÖR INTE .arena/lat1.

LATENSTEST PÅ LOTUS-PI:N 2026-11-14 15:15-15:40 (huvudsessionen, ägaren: "kör nu ett latenstest för att se om det är lika, du får gärna köra igång
på lotus direkt"): LIKA. Pi Zero 2 W (samma som ladans), musik via Sonos vol 13, ingen felsökning på. Två fönster om 3 min före och efter:
  huvudtråden 39,8 / 39,0 % -> 38,1 / 37,6 % CPU; arbetstråden (långsamma analysatorn) 16,3 / 16,5 -> 16,1 / 16,2 %; hopp över 2,67 ms-budgeten 0 -> 0;
  arbetstrådens eftersläp 1 ms -> 1 ms; tick medel 0,08-0,18 -> 0,08-0,12 ms; loop p99 11,0-11,8 -> 11,0-11,2 ms; BLE-skrivning 0,3-0,5 -> 0,2 ms, 0 fel.
Samma ljud genom gammalt och nytt bygge PÅ Pi:n utanför tjänsten (tools/refaktor/piBench.mjs, 90 s, en tråd, varv 3-4 efter uppvärmning):
  medel 605 / 616 -> 595 / 615 us per hopp, median 437 / 439 -> 424 / 436, p90 950 / 955 -> 937 / 957, p99 ~1450-1500 båda.
LOTUS KÖR NU DEN NYA ANALYSATORN (utlagd 15:27, lotus 22a2055c = uppdelningen + relativa nivågränser + break-taket; md5 Pi = bygget, 16 filer,
NRestarts 0, Pi-backup *.bak-20261114-1527). Live 200 s: inZone 29 %, inRiser 4 %, buildUp max 0,04, 0 drop, tempo låst 93 %. Lotus-ljuset läser
varken buildUp (buildUpGain 0) eller drop (dropEnabled false), så de ändrade signalerna syns inte i taklisten.
Mätskripten: tools/refaktor/latens-pi.sh (körs på Pi:n: trådarnas CPU + status + perf) och piBench.mjs - kör samma vid nästa utläggning i ladan.

ANALYSATORN UPPDELAD 2026-11-14 natt (huvudsessionen, ägaren: "Kör igång med allt. Flytta ut alla kommentarer, och bryt ut del för del").
analyser.ts 3000 -> 1057 rader + åtta delar (analyserDrop/Section/Spectrum/Level/Kick/Riser/Bass/Character.ts); 1302 kommentarer ordagrant i
docs/analysator/<fil>.md (kartan: docs/analysator/README.md). INGET BETEENDE ÄNDRAT: 537 981 hopp x 2 lägen, varje fält i varje ruta lika mot det
frysta bygget (taggen backup/fore-uppdelning-20261114), DMX-md5 lika på tre inspelningar, kommentarflytten byte-identisk JS. Lotus portad (22a2055c),
13 gemensamma filer i manifestet, EJ utlagd. Tid per hopp på PC oförändrad; EJ MÄTT PÅ PI:N - jämför /api/health process-tiden mot 11-13 vid nästa utläggning.
NYA VERKTYG: tools/ensam.mjs (en del för sig: tappa insignalerna en gång, spela upp på ~1,4 s, --set för svep; drop-delen ensam = hela analysatorn,
och break-takets svep 12/32 slag ger samma droplistor som de hela körningarna), tools/livstecken.mjs (varje ramfält: andel av tiden, ändringar/min;
exit 1 vid oväntat död signal - KÖR I NATTMÄTNINGEN på de tre rena filerna; baslinje tools/natt/livstecken-2026-11-14.txt: 0 oväntat döda),
tools/refaktor/ (brytut.mjs, kommentarer.mjs, bevis.sh, kommentarbevis.sh). SKRIV ALDRIG långa kommentarer i analysatorns kod igen - anteckningarna.
MÄTFÄLLA 56: analyserParity --style lotus --split inline är obestämd (samma bygge mot sig självt skiljer: väggklockan i beatPhaseMs) - använd odelad där.

ÄGARENS PRIORITET 2026-11-14 kväll: "Uppbyggnad ser jag som låg prio. Kan tas i framtiden, takt, låtbyte och drop är viktigare." -> inget arbete på inRiser/buildUp/build-looker oombett; nästa drop-arena dömer TRÄFFAR på ägarens drop (ta bort bygg-poängen ur tools/arena/dropdom.py när den sätts upp, inte under en körning); vid inspelning räcker Drop, Minidrop, Inte drop, Låtbyte. Ordning: klockan och låtgränsen först.

LÅTBYTEN (huvudsessionen 2026-11-14 kväll, ägaren: "Något mer nu? Tex låtbyten?"): STARTGRINDEN INLAGD, formvägen orörd.
Låtgränsdetektorn startade aldrig på rent ljud (START_LEVEL 0,15 absolut; nivån når dit 5-6 % av tiden) -> 0 låtgränser, klockan fick aldrig
låtbytet, manuset glömdes aldrig (nattens brist 1: en look i 2,5-3 min). Nu startar segmentet på musik över släckgränsen i 1 s (boundaryDetector.ts).
FACIT låtbyten (Beat This!-tempo + ägarens tryck): 160345 ~265 och ~406 s, 151659 ~225 och ~387 s, 171840 ~130 och ~272 s.
MÄTT (sond.mjs med ladans config): gränser 0 -> 5: 264 (tystnad 3,5 s mellan låtarna, RÄTT), 394 (form, rätt), 401 (form, 5 s FÖRE skarven),
151 (form, 20 s efter), 200 (form, FALSK: uppbyggnaden före ägarens trippeldrop). Missade: 225, 272. Klockan fel tempo 140 -> 109 s (54/54/32 ->
39/47/23); i 160345 är tempot rätt från 278 s i stället för 295 (ägarens drop 282). Drop oförändrade. Ljuset: nytt manus per låtgräns.
FORMVÄGEN (F_*, trimmad på de arkiverade mixarna) håller inte på rent ljud: poäng vid riktiga skarvar 1,12-1,44, vid den falska 1,47 (högst av alla).
Utan basbanden (F_BLO 40 -> 150/250 Hz) hamnar skarvarna rätt (227: 1,36, 406: 1,35, 388: 1,33) men den falska ligger kvar på 1,31 mot tröskeln 1,3.
EJ RÖRT - behöver fler låtbyten (ägaren spelar in mer). Kvar i klockan: 388-423 s i 151659 (tyst intro, klockan 85 i st f 97 tills takten kommer).
Backup: backup/fore-latgrans-grind-20261114. EJ utlagt i ladan.

TRE IDÉER UR DROP1 (huvudsessionen 2026-11-14 em, ägaren: "Börja med dom 3 idéerna och lägg in dom. Sen kan jag spela in mer"): TVÅ INLAGDA, EN INTE.
(1) RELATIVA NIVÅGRÄNSER inlagd (27b34a9): riserns fönster under bandets egen topp, nivågrindarna x levelCeil, inZone utan golvet 0,65.
    a6:s kedja i drop-klassningen (drop kräver uppbyggnad + zon) är INTE med: risern ser bara svep (1 av ägarens 6 uppbyggnader).
    Mätt (dropdom, 160345 / 151659): drop, tempo, sektion oförändrade; uppbyggnad under ägarens uppbyggnader 0 -> 6 / 3 %, utanför 2,4 / 3,5 %.
(2) BREAK-TAKET inlagd (1f3d5bb): basen borta >= 8 slag (2 takter, klockans tempo) = ny sektion, ingen drop (FLANK_ROOF_BEATS). Svept 4-32 slag:
    ägarens drop har basen borta <= 6 slag, de han inte kallar drop >= drygt 8; samma dom för 6-9. 160345: motorns drop 10 -> 4, ägarens 1/9 -> 2/9
    (214, 367), "inte drop" 0/3 -> 2/3, precision 10 -> 50 %, dropdom 22,8 -> 42,6. 151659: motorns drop 2 -> 1, ägarens 0/5. 171840: 4 -> 1.
    Kostnad per hopp lika (163 us). Ljuset (konsertReplay, ladans config): lookvalet ändras (samma look 55-79 % av tiden - lookföljden är kaotisk).
(3) KLOCKAN STILLA MEDAN BASEN ÄR BORTA: INTE INLAGD. Fyndet stämmer (131 -> 80 bpm vid 136,4 s, basen 19 dB under taket; hållet kräver 24), men
    lägre hålldjup ger inget netto mot tempofacit (Beat This!, 1375 s på tre filer): fel tempo 140 s i dag, 20 dB 145, 16 dB 138, 12 dB 151 -
    hoppen före drop rättas (136-142, 43-49, 218-229) men klockan blir lika mycket senare vid låtbyten (410-428, 135-142, 476-480).
FYND: (a) LÅTGRÄNSDETEKTORN ÄR DÖD PÅ RENT LJUD: 0 av 4 markerade låtbyten (START_LEVEL 0,15 absolut, boundaryDetector.ts). Med 0,03 hittar den
    3 av 4 men ger falska gränser vid break/drop (48, 196, 222 s i 160345) -> ej rörd; eget arbete. (b) klockans största fel är EFTER LÅTBYTEN:
    265-295 s (160345) och 388-423 s (151659) = 65 av 140 s. (c) TEMPOFACIT finns nu för de tre rena filerna: tools/ladan-2026-11-13/beatthis.jsonl
    + tools/natt/arena-2026-11-13-drop1/{sond.mjs,tempofacit.py,hopp.mjs,ljus.mjs}. Dagens klocka: rätt 90,7 / 89,5 / 87,8 %.
LOTUS: filen portad (lotus 1c1bdd2c, manifesten lika, deployspärren ok) men EJ UTLAGD på lotus-Pi:n (inga lotus-bänkar går; buildUp och antalet
    drop ändras där - ägaren ska se först). LADAN: ej utlagt (ägaren inte där): `PI_HOST=<ip> python tools/ladan.py --bara-deploy`.
    Backup: tagg backup/fore-tre-ideer-20261114. NATTAGENTEN: baslinjen på rent ljud (ren-2026-11-14) och dropdom-basen gäller koden FÖRE detta - mät om.

NATTEN 2026-11-14 03:20 (schemalagda körningen, ingen motorkod ändrad): MÄTFÄLLA 55 - BÄNKARNA KÖRDE INTE LADANS CONFIG. defaultConfig =
4 lampor, släckgräns 0,05, lead 50 ms; ladan = 8 lampor, 0,015, 90 ms. På det rena ljudet (nivå-median 0,16) släckte bänken riggen 22-27 % av
tiden (längst 21 s) där ladan lyser. RÄTTAT: tools/ladanCfg.json (bild av Pi:ns config 11-13, bara nycklar som skiljer) + tools/benchCfg.mjs
(ladanCfg(defaultConfig)); showTight, concertBench, konsertReplay läser den. DMX_BENCH_CFG=standard = gamla läget (json-identiskt bevisat på
alla tre filerna). EJ BYTTA: dmxDump (md5-bevis), arena/dropdomKor.mjs, lampCount, dynBench, bank.py-kedjan - byt när fillistorna byggs om.
UPPDATERA tools/ladanCfg.json efter varje besök där /setup ändrats (.arena/natt1114/mkcfg.mjs gör den ur system/config.json).
BASLINJE PÅ RENT LJUD (HEAD abe69c3, ladans config, tools/natt/ren-2026-11-14/; 151659 / 160345 / 171840): släckt 0,5 / 1,6 / 0,2 %,
kick->ljus 136 / 141 / 85 ms på 32 / 34 / 31 % av kickarna, ljus mot nivå r 0,50 / 0,63 / 0,31, lookbyten 1,7 / 3,2 / 2,8 per min,
längsta stund i en look 175 s (gallop) / 151 s (kickregn) / 47 s, byte på frasgräns 24 / 19 / 13 %, vers mot refräng 0,30 / 0,20 / 0,27,
lampspridning 63 / 64 / 56. natt.py går inte (arkiverat ljud); samma kommandon nästa natt = bit-jämförbart.
BRISTER (ej åtgärdade, ingen ljusdomare på nytt ljud): (1) en look i 2,5-3 min - manuset ger samma look vid varje refräng och ingen låtgräns
bryter; (2) lookbyten på frasgräns 13-24 %; (3) kvarvarande mörker 4-6,5 s = kickregn/sökljus när basen är borta.
NÄSTA FÖR NATTAGENTEN: bygg om ljusdomarens fillistor (bank.py WAVS/HOLDOUT, domare.py) på de tre 11-13-filerna med benchCfg och mät bas;
mät om dropdom-basen med ladans config (analysatorn får släckgränsen: kickar 1525 -> 1532 i 151659) innan nästa drop-arena.

ARENAN DROP1 KLAR 2026-11-14 03:30: INGEN VINNARE, inget inlagt. Rapport tools/natt/arena-2026-11-13-drop1.md, idébank i mappen bredvid.
Övningen: jokern 90,7 poäng (8/9 drop), a1 82,6. KONTROLLEN: alla 0 av 5 drop i finalen; efter runda 2 (allmängiltighet) bäst a4r 1 av 5.
Orsak: i övningen hålls basen tillbaka före drop (66 % av 8 s), i kontrollen spelar basen vidare (33 %, längsta lucka 1,1 s) - de två
inspelningarna innehåller olika sorters uppbyggnad och 14 drop räcker inte. Kontrollen (151659) är använd 2 gånger och inte längre osedd.
NÄSTA ARENA om drop: båda 11-13-filerna som övning, NYA markerade inspelningar som kontroll; fråga ägaren vad han hör som uppbyggnad när
basen spelar vidare. Domaren dropdom.py kör nu med klockan (705e515) och har kö.
IDÉBANK drop1: a6 relativa nivågränser (inRiser/inZone mot levelCeil, riserns fönster relativt bandets topp) - prova ensam, ägarens ja krävs.
IDÉBANK drop1: a4r lokalt tak (30 s) i stället för tak som glömmer på minuter - tål nivåbyten ±8-12 dB; a7 break-taket (tog 7 av basens 9
falska drop); a1r tempot fryses medan basen hålls (klockan visade 80 i st f 130 bpm före ett drop); a5r ny-topp-måttet.
NATTAGENTEN: ingen ny arena utan ARENA-uppdrag; bänkarna på det nya ljudet är fria (.arena/.droplas).

NYTT RENT MATERIAL + GRUNDMÄTNING 2026-11-13 kväll (ladan, ägaren på plats) - LÄS tools/natt/grund-2026-11-13.md FÖRST.
tools/ladan-2026-11-13/: tre rena inspelningar (24 min) + en lång som startades 18:24; två har ägarens markeringar (14 drop, 20 mini,
11 uppbyggnad, 4 "inte drop"; .marks-fin.json, skip = feltryck). Bänkar som går på det nya ljudet: tools/natt/bygg-facit/dropMotFacit.mjs,
finjustera.py, konsertReplay.mjs, liveMotBank.py, dmxDump.mjs (DUMP_MODE=<effekt>), inspelningskoll.py, lab6Prov/linjalenProv/inputProv.
De GAMLA domarnas fillistor (bank.py, tvavagar, klockdom, kontroll2.json) pekar på arkiverat ljud och får inte köras förrän de byggts om.
Det arkiverade hämtas ALDRIG tillbaka. Raderna nedan om "inga bänkar" gäller alltså de gamla listorna, inte det nya materialet.
Fynd: motorn kallar 1 av 14 markerade drop för drop (12 blir minidrop) - alla ägarens drop har uppbyggnad före; buildUp/inRiser/inZone är 0 %
vid ren nivå (absoluta nivågränser 0,3/0,4/0,65 mot level-median 0,16); analysatorn är densamma live och offline (drop inom 0,1 s).
Ladans Pi kör 4c84b1b: åtta lampor, rök 64, linjalen (första effekten som äger ljuset, EffectDef.own), "svart = släckt" för stunder/own.
ARENA I NATT: ägaren vill starta en dmx-arena i natt - frågan bestäms i huvudchatten; ingen arena utan ARENA-uppdrag här.

ÄVEN LOTUS INSPELNINGAR ARKIVERADE 2026-11-13 17:10 (ägaren: "arkivera även lotus inspelningar"): tools/frozen* (alla nio, frozen6 = klockdomarens
och tvavagars korpus), lotus korpus (corpus + corpus-mix) och källarklippen ligger i Desktop/Claude/lotus-arkiv/lotus-inspelningar-fore-20261113/.
FÖLJD: INGEN ljud-bänk i dmx-control går längre (klockdom, tvavagar, bank, lotusbank, taktKorpus, kontroll 2). Bara syntetiska prov (testDownbeat,
tools/inputProv.mjs) och bygget går. NATTAGENTEN: ingen bänk, ingen arena, en rad i rapporten. Ägarens riktning: ETT material för båda systemen =
ladans nya rena inspelningar; lotus skillnad läggs i ingångsmodulen (mic -> analysator), inte i en egen mic-korpus.

LADANS INSPELNINGAR ARKIVERADE 2026-11-13 16:45 (ägaren: "arkivera/ta bort dom som finns idag så vi inte råkar använda dom") - LÄS FÖRST.
Allt i tools/ladan-2026-*/ och tools/*.wav (pop_ladan, megamix_ladan m.fl.) ligger nu i Desktop/Claude/dmx-arkiv/ladan-inspelningar-fore-20261113/
(LASMIG.md där). HÄMTA DEM INTE TILLBAKA. Följd: bank.py, domare.py, tvavagar.py, klockdom.py (övningens långa filer + kontroll 2:s tre långa),
natt.py:s baslinje, dynSet, dropFacit, konsertReplay på lang-filer GÅR INTE förrän nya inspelningar finns. NATTAGENTEN: KÖR INGA BÄNKAR OCH INGEN
ARENA; skriv en rad i nattrapporten och avsluta (hälsokontroll av det som går utan ljud är tillåten). frozen6 och lotus korpus (källarens mic)
är orörda - klockdomarens mix och klipp på dem går, men inte hela --mat.
VARFÖR: pop_ladan och megamix_ladan är klippta i 98-100 % av sekunderna (tools/inspelningskoll.py: toppfaktor 2,9 / 4,0 dB) - två av ljusdomarens
tre filer. Alla ljusdomar på dem (rA, rK, jitter, lampspridning sedan oktober) är mätta på sönderklippt ljud. De långa inspelningarna klipper inte
(brusgolv -88 dBFS, mp3-kontroll 40-53 dB SNR) men ägaren hör att de låter illa; diskanten är ovanligt stark i starka partier. Orsak ej funnen.
NYTT I KODEN (fd48b96, ej utlagt): /setup > Mer > INGÅNGSNIVÅ (mät topp/medel/toppfaktor/ljushet, lyssna 4 s på det Pi:n hör, lås nivån + ägarens
anteckning om mixern -> cfg.inputCal) och INSPELNING tills stopp (tak 60 min, skrivs löpande, 2 MB minne) med knapparna Låtbyte / Uppbyggnad /
Minidrop / Drop, provinspelning 1 min och "Lyssna på senaste". Prov: node tools/inputProv.mjs.
NÄSTA BESÖK I LADAN (huvudchatten med ägaren på plats, i den här ordningen):
  1. `python tools/ladan.py --bara-deploy` (HEAD: break-hållet, låtens minne, nya /setup).
  2. Flytta Pi:ns gamla fångster undan (/var/lib/audio-dmx-engine/snippets -> snippets-fore-20261113) så hämtaren inte tar hem dem igen.
  3. Ingångsnivå: en låt med fart, börja lågt på mixern, öka sakta, lyssna på klippet vid varje steg, lås + skriv av mixern.
  4. Provinspelning 1 min -> Lyssna på senaste. Låter den ren? Annars felsök kedjan (kabel, mixerns utgång, Codec Zero) innan något spelas in.
  5. Inspelningar tills stopp, med markeringar. Hämta hem, kör tools/inspelningskoll.py på varje fil INNAN den används.
  6. Bygg om domarnas fillistor (bank.py WAVS/HOLDOUT, tvavagar MANGD, klockdom LANG, kontroll2.json lang) på de nya filerna; mät nya baslinjer.
  7. Markeringarna kommer ~0,5-1 s efter händelsen (reaktionstid): justera i efterhand mot ljudet (drop/mini -> basens återkomst närmast före,
     låtbyte -> spektrumskiftet) innan de används som facit (ägaren 11-13).
Väntar på nytt ljud: ögonprovet av kicken (k6), uppbyggnadens facit och arena (märksidan med 98 klipp är överspelad - klippen var ur de arkiverade),
ny baslinje för ljusdomaren.

FACIT FÖR UPPBYGGNADEN SAMLAS IN (huvudchatten 11-13 16:10): ägaren märker 98 ljudklipp (22 s, -15..+7 s kring kandidaten) på en privat sida:
drop / drop utan uppbyggnad / minidrop / inget + valfritt "uppbyggnaden börjar nu". Kandidaterna: tools/natt/bygg-facit/kandidater-20261113.json
(56 av analysatorns hela drops i ladans 23 inspelningar 10-11, 30 baslyft >= 8 dB utan drop, ägarens 12 gamla markeringar i lang1014 för ommärkning;
id k001..k098 i slumpordning, källan visas inte för ägaren). Skript: tools/natt/bygg-facit/klipp.py (lotus-venv:ens python, soundfile med mp3).
Märkningen läses av huvudchatten ur sidans databas (collection marks, fält v och b = uppbyggnadens start i s relativt kandidaten). RÖR INTE.
När märkningen finns: bygg domaren (drop/mini/inget mot facit, uppbyggnadens start) och skriv ARENA-uppdraget. Ingen arena före det.

INGEN ARENA I NATT 2026-11-13 -> 11-14 (huvudchatten 15:30): uppbyggnaden är INTE redo för arena - det saknas facit. Kör natten som vanligt
(baslinje på HEAD c08e1cb + egna fynd), ingen arena förrän ett ARENA-uppdrag med facit står här.
VARFÖR: ägarens regel 11-13 är "ingen uppbyggnad = troligen bara minidrop". Ägarens egna markeringar i lang1014 (tools/ladan-2026-10-14/marks.jsonl:
8 drop + 5 mini) är det enda facit som skiljer de två. Mätt mot dem (.arena/bygg2/l1014.json, konsertReplay HEAD): basens lyft skiljer INTE ensamt -
två drops har bara 6-7 dB lyft (172,6 s och 209,0 s: etiketten build före) och en mini har 17 dB lyft efter 15 s break (303,7 s). 13 markeringar räcker
inte till både övning och kontroll (arenan bygg 11-11 föll just på överanpassning mot ett ersättningsmått). NÄSTA STEG = FLER MARKERINGAR AV ÄGAREN
(drop / mini / uppbyggnad börjar) på ladans inspelningar; därefter domare + arena.

KICKEN = BASANSLAGET: BYGGD OCH MÄTT 2026-11-13 15:00, INTE INLAGD - VÄNTAR PÅ ÄGARENS ÖGA I LADAN (huvudchatten, triagens fynd 2).
Prov: prov/kick-basanslag-20261113.patch (bara analyser.ts, ovanpå c08e1cb), fryst bygge .arena/kick1/k6/dist. frame.kick fyrar när basens
snabba nivå (fbAbs sub + kick, samma storhet som klockan viker) stiger >= 6 dB på 6 hop, återarmeras under 3 dB, minst 100 ms emellan.
De snabba banden räknas före kicken (flytten ensam är bank-identisk). Gamla detektorn (flux-median/MAD, 0,6-slags kylning, åttondelsgrind) ligger
kvar död bakom provflaggan i patchen - städas bort om den läggs in.
MÄTT (pop / megamix / lang1021, tools-prov .arena/kick1/kickprov.mjs): kickar/s 3,25/3,03/3,69 -> 1,38/2,28/1,93; på åttondelsrutnätet +-40 ms
35/42/37 -> 73/65/82 %; på slaget 23/22/25 -> 52/26/61 %; intervall = kylningens kant 74/29/67 -> 6/4/3 %; R mot rutnätet 0,04/0,02/0,02 -> 0,25/0,09/0,37.
LJUSDOMAREN MED FAST LOOK (.arena/kick1/look-*): svall +1,0, kickregn +3,9 (jitter pop 33 -> 19 ms), minnet -6,0 och DISK t90 80 -> 100 ms
(minnet läser max(drum.kick, bassBody): färre kickar = långsammare stigning). KLOCKDOMAREN övning (.arena/klocka4, bas = c08e1cb): -0,07, neutral.
LOTUS 126: rätt 117 = 117, kickprecision 0,87 -> 1,00, recall 0,32 -> 0,29, slag med kick 0,40 -> 0,50, fas 0,89 -> 0,88.
DELAD DOM = ÖGONPROV: i ladan, efter att HEAD lagts ut och setts: `python tools/ladan.py --bara-deploy --fran .arena/kick1/k6/dist` (kicken ovanpå),
titta på kickregn/svall (ska bli tajtare) och minnet (kan bli segare). Godkänt -> lägg in patchen städad + porta lotus. Nekat -> ta bort patchen.
PRÖVAT: fast gräns 3/4/5/8 dB och följsam gräns (0,5-0,8 x senaste toppstigningen): ingen ger "en kick per slag" - basgångens toner stiger också;
recall begränsas av att en kick ovanpå ihållande bas inte lyfter bandnivån 6 dB. En riktig trumdetektor (klick + sub) är en egen arenafråga.
klocka4/bas (c08e1cb, övning): mix 98,26 klipp 98,64 lås 2,78 still 3,15 utfl 0,27/1,23 syskon 0,89 ettan 98,55 grid40 50,25 = BAS FÖR NÄSTA KLOCKARENA.

BREAK-HÅLLET INLAGT 2026-11-13 14:10 (huvudchatten, ägaren "KÖR"): c08e1cb, klockan väljer inget nytt tempo medan baskroppen ligger >= 24 dB
under sitt tak och 5 s efteråt, högst 30 s (analyserClock TG_BRK_DB / TG_BRK_MAX_MS; analyser bodyUnderDb; split H_UNDER, BS_UNDER; manifestet skrivet).
Mätt: 36 drops i ladans 21 inspelningar: klockan fel >= 2 s 13 -> 3, tid på fel tempo runt dropen 10,8 -> 2,7 %; övningsmixen identisk; megamix i
ljusbänken rAbest 0,32 -> 0,43, jitter 63 -> 33 ms. KONTROLL 2: allt bättre utom mix_still 4,65 -> 5,98 s (DISK enligt regeln) - ÄGAREN BESLÖT ATT
LÄGGA IN ÄNDÅ. ANVÄNDNINGAR AV KONTROLL 2: 1 variant (brk). Lotus portad (e0d14b74) och utlagd 14:12. LADAN EJ utlagd: nästa besök `ladan.py --bara-deploy`.
BAS FÖR NÄSTA KLOCKARENA = HEAD c08e1cb: mät om bas i en NY körning (dmx.json {"v": 2}); .arena/klocka3/bas är FÖRE break-hållet.
PRÖVAT OCH FÖRKASTAT I DAG: låtens minne i ladan med gränsdetektorn som låtgräns (.arena/klocka3/lm: utflykter 0,24 -> 0,09/min men mixens lås
2,78 -> 9,70 s, upp till 97 s per missad gräns) - väntar på en säkrare låtgräns. Break-håll på dropdetektorns 5 dB-frånvaro (fryser vid låtbyten).
KVAR UR TRIAGEN I ÄGARENS ORDNING: (2) frame.kick på kickbandets anslagstopp i stället för första transienten efter kylningen; (5) uppbyggnaden:
känn igen den, och ingen uppbyggnad = minidrop (ägaren 11-13) - nattens arena. (4) sektionsfladdret lämnas tills vidare. MÄTFÄLLA: gridfel
(medianen) tippar 30 <-> 330 ms på en enda ansats i låtar med bas på både slag och mellanslag - läs grid40, inte gridfel.

MÄTNINGEN LAGAD 2026-11-13 12:00 (huvudchatten, ägaren: "kör nu"): tre saker klara inför nästa arena.
(1) KONTROLLMÄNGD 2: tools/arena/kontroll2.json (mk_kontroll2.py; 20 låtar/50 min mix + 60 klipp ur lotus korpus med dubbelt bekräftat facit,
    tre oanvända ladinspelningar). Slås på med <körning>/dmx.json = {"v": 2}; mätningen heter klockdom-k2.json. Den gamla kontrollmängden är PENSIONERAD
    för klockan (16 domar). ANVÄNDNINGAR AV KONTROLL 2 HITTILLS: 0 varianter (bara basen). Räkna varje --holdout på en variant här.
    BAS (HEAD c56ade9) på kontroll 2: rätt tempo mix 91,10 % / klipp 84,05 %, lås 3,04 s, still 4,65 s, hopp 1,07/min, utflykter 0,89/min 6,00 %,
    syskontid 6,74 %, ettan 100 %, grid40 54,95 %, gridfel 18,9 ms. Felen sprids: 2 av 20 låtar under 75 % (förr EN låt = 12,5 % av mixen).
    Ge ALDRIG deltagare per-låt-tal ur kontroll 2 (bas/klockdom-k2.json mixLatar/klipp) - bara totalerna.
(2) RUTNÄTETS FAS I KLOCKDOMAREN (DMX-läge 2): ettan < bas - 10 pe eller grid40 < bas - 5 pe = DISK. Kontrollen före start: nattens dmx-2 (parabeln)
    fälls på övningen (ettan 98,6 -> 62,3, grid40 49,6 -> 22,6) fast klockpoängen är -0,17. Körning: .arena/klocka3 (bas + dmx-2 mätta).
(3) FYNDLISTAN GENOMGÅNGEN: tools/natt/fynd-triage-2026-11-13.md. Av 14 ÖPPET (oktober): LÖST 3, INAKTUELLT 2, KVAR 9. Störst kvar: tempot runt
    drops (klockan fel >= 2 s vid 40 % av dropsen), frame.kick fyrar på kylningens kant (3,2/s i slumpfas), tempohopp inom låt (0,67/min på ladans
    23 inspelningar), sektionsfladdret (delar < 8 s 23 -> 34 % efter snabba kanterna), ingen build före drop (12 av 55).
    NYTT ATT VAKTA: analysatorn allokerar 428 kB/s mot 79 för bygget 11-08 (tgScore, onsetStep, updateInner, tgStep) - mest i workerns heap.
    Lotus-Pi:n 11-13 11:53 efter 2 h: bara de planerade låtbytes-GC:erna (96-145 ms), minor max 32 ms, inga omstarter - inte akut, men mät i ladan.
NÄSTA ARENA (ägarens ordning): UPPBYGGNADEN före drop. Därefter klockans sammanslagning (åtta mekanismer -> en bevismodell), dömd på kontroll 2.

LÅTENS MINNE INLAGT 2026-11-13 10:55 (huvudchatten, ägaren: "lös källarväxlingen med Sonos låtgräns"): c56ade9, delade filer analyserClock.ts +
analyser.ts (boundSure) + split.ts (H_SURE, HOP_REC_LEN 17), manifestet skrivet. DMX SÄTTER ALDRIG FLAGGAN = oförändrat beteende (bank.py rytm + dyn
identiska före/efter). Lotus (4cbb2e3b) sätter den för Sonos-spår <= 10 min och är utlagd 09:45: live 22 låtar, stora tempobyten 2,75 -> 0,62 /min.
Provbänk: .arena/sonos1/ (sonosspel.mjs = kallarspel med låtbyten, kor.py, lotus.py --sure). IDÉ FÖR DMX: ladan har ingen säker låtgräns, men
samma minne kunde slås på av gränsdetektorn om den blir säker (i dag 11 av 15 byten) - ingen uppgift, bara noterat.

KLOCKAN dmx-1b INLAGD 2026-11-13 03:35 (huvudchatten, ägarens ja): src/analyserClock.ts = arenans dmx-1b (4770389, bygget byte-identiskt
med .arena/klocka2dmx/dmx-1b/dist), manifestet skrivet, tagg backup/fore-dmx-1b-20261113. LOTUS: portad (lotus e3f9d6b4) och UTLAGD på
lotus-Pi:n 03:34 (bara analyserClock.js, md5 lika, ingen musik vid utläggningen = inte sedd live än). LADAN: EJ utlagd - nästa besök
med ägaren på plats: `ladan.py --bara-deploy`. Valet nedan är alltså avgjort; baslinjen i natt (36a7a97) är FÖRE dmx-1b - nästa natt
gör en ny baslinje på HEAD. Kör inte arenan om klockan igen utan ny, orörd kontrollmängd (den gamla är använd 16 gånger).

NATTEN 2026-11-13 03:45 (schemalagda körningen, ingen kod ändrad, rapport tools/natt/rapport-2026-11-13.md): BASLINJE på HEAD
(första efter 11-12): sektion upp 7,6 -> 2,3 s / ned 11,5 -> 2,1 s; lookbyten över kvällen 2,53 -> 3,25/min (sektionsorsak 309 -> 400),
hör ihop 77 -> 72 %; megamix lugn 0,29 -> 0,40 mot fart 0,44, lampspr 77 -> 70. LJUSDOMAREN MED FAST LOOK på klockkandidaterna
(kravet före utläggning): dmx-1b svall -2,1 / kickregn -0,2 / minnet +2,1, k4b -2,0 / +0,1 / +2,0, ingen DISK = neutrala för ljuset,
går inte att skilja; fria +5,4 och lampspr -6,4 % är lookföljden (.arena/natt1113/). Kvar före utläggning: manifestet + lotusporten.
FYND: kickregn sidoblink 0 -> 1,1/min på ladans 20 klipp sedan pulshalveringen togs bort (5d680ff; frysta byggen: halvering på 0, av 1,1;
ett klipp 17,6 -> 37,9/min; ofrivillig blink 0 = effektens eget byte på varje slag) - ögonpunkt i ladan, inget ändrat.

ARENAN KLOCKA2-DMX KLAR 2026-11-13 01:40: INGET INLAGT I src/. DMX-domaren (klockdom.py med <körning>/dmx.json: lotus ur, dubbel vikt
på rätt tempo och omlåsning). Ledare efter alla spärrar: dmx-1b = k4b + taktens självlikhet som vittne, +8,44 på kontrollmängden
(k4b +7,59; fel tempo/min 1,39 -> 0,76, tempobyten 0,67 -> 0,36, omlåsning 3,02 = bas), ren i tvavagar. dmx-2 (+ parabel i fintempot)
fick +10,99 men är DISK i tvavagar: rutnätet förstört (ettan 100 -> 62 %). Rapport: tools/natt/arena-2026-11-12-klocka2/RAPPORT-DMX.md,
idébank i dmx/. Bänken är fri igen.
LOTUS-KÖRNINGEN KLAR 02:10: dmx-1b mot lotus (bara redovisat, sist i RAPPORT-DMX.md): 469/503 rätt (bas 463, k4b 468), syskonfel 21
(k4b 22), låtar som växlar 80 (k4b 84), källaren 2,23 / 3,83 = exakt k4b (vittnet lägger inget på källarens växling), fas 0,88 / 23 / 270.
- VAL FÖR ÄGAREN: dmx-1b (dmx/dmx-1b.diff mot 97ac0bf) eller k4b ensam, eller inget. Före utläggning: ljusdomaren med fast look,
  analyser_shared.py --write src, lotusbanken som vakt (vittnet omätt mot lotus).
- OMLÅSNINGEN GÅR INTE ATT KÖPA I KLOCKANS BESLUT (7 regler + 3 signaler prövade): tempogrammet behöver ~2,7 s, rå vikning 1,9 s i
  motorn, 0,8 s vinst kostar 1,0 falska byten/min. Nästa fråga = en signal utifrån (låtgränsen tidigare/säkrare).
- IDÉBANK klocka2dmx: LÄGG RUTNÄTETS FAS I KLOCKDOMAREN (ettan, grid40, gridfel) - domaren såg inte att parabeln förstörde rutnätet.
- IDÉBANK klocka2dmx: parabeln i fintempot gav fel tempo/min 0,76 -> 0,59 och tid 4,77 -> 4,00 % på kontrollen - prova en form där
  rutnätets fas flyttas med tempot. k2:s riktade krona = reserv.
- IDÉBANK klocka2dmx: kontrollmixens stora fel är troligen EN låt som står stadigt fel hela låten (12,5 % av mixen) - lyssna/peka ut
  med facit (tretakt/6-8 eller ren 2/3-läsning?). Bygg en svår övningsmängd (låtar där basen står stadigt fel).
- IDÉBANK klocka2dmx: robust mix_still (+-3 %) föll (fäller inte en klocka som står kvar på förra låtens tempo) - kräv RÄTT tempo i fönstret.

## ARENA I NATT 2026-11-12 -> 11-13: KLOCKAN HÅLLER EN TOLKNING (ägaren 11-12 em: "Det borde gå till en arena i natt. Hur förbättrar vi analysatorns klocka") - GÅR FÖRE ALLT UTOM HÄLSAN
Kör skillen dmx-arena (körning `.arena/klocka2`). EN arena, inget annat tungt i natt. Ingen deploy, ingen push, inget skrivs i lotus-light-link.
STARTAD I FÖRVÄG AV ÄGAREN 2026-11-12 ~16:50 ('Kör igång nattagenten nu'). Två körningar kan alltså läsa detta:
- Körningen som startas nu: kör arenan enligt nedan. Skriv 'ARENAN KLOCKA2 PÅGÅR sedan <tid>' på raden under denna punktlista när du
  börjar och byt till 'ARENAN KLOCKA2 KLAR <tid>: <utfall på en rad>' när rapporten är skriven (commit med pathspec).
- Den schemalagda körningen 02:38: står här PÅGÅR eller finns låsfilen .arena/.banklas -> kör INGA bänkar och ingen arena, vänta inte,
  skriv bara en rad i nattrapporten och avsluta. Står här KLAR -> kör INTE arenan igen; gör bara en ny baslinje på HEAD om arenan lade
  in en vinnare (annars ingenting tungt) och sammanfatta arenans rapport i nattrapporten.
ARENAN KLOCKA2 KLAR 2026-11-12 23:40: INGEN VARIANT INLAGD I src/ (ägarens/huvudchattens val). Två klarar alla spärrar på båda
mängderna: k4b +8,25 och k2c +7,72 på kontrollmängden (övning +8,51 / +9,24) - men via lagningsomgångar där kontrollmängden använts som
återkoppling, och med lotus-marginalerna som ändrades under körningen (ägaren 22:12/22:16/22:22). Rapport + idébank (alla diffar,
samrådets förslag/svar): tools/natt/arena-2026-11-12-klocka2/RAPPORT.md. Domaren: tools/arena/klockdom.py.
- VAL FÖR ÄGAREN: k4b (DMX-måtten kontroll +10,2 i medel: fel tempo/min -44 %, tempobyten i mixen -46 %, lotusbanken 463 -> 468; kostar
  tid i utflykt +8 %, lotus motfas 20 -> 23) eller k2c (DMX +6,8: tid i utflykt -17 %, källarens byten -25 %, mix_still bättre än bas,
  inget mått klart under bas). `git apply` k4b.diff / k2c.diff mot 97ac0bf; sedan ljusdomaren med fast look (KR_MODE; lampspridningen
  -6 % i tvavagar är lookföljden), `analyser_shared.py --write src`, och huvudchatten portar till lotus.
- IDÉBANK klocka2: samrad-1 (k2c + k4b:s två ändringar i onsetStep: blippspärr + fintempots hysteres) - utfl_min 0,82 -> 0,24,
  utfl_tid 2,11 -> 1,21, syskon_tid 2,67 -> 1,01 på övningen, DISK bara på mix_still 3,95 - prova ensam NÄR MIX_STILL MÄTS ROBUST.
- IDÉBANK klocka2: MIX_STILL ÄR ETT LOTTERI VID GRÄNSEN (samrådets fynd): tempoBpm identiskt med bas, men klockans fintempo går mellan
  0,5 %-grannar (93,4/93,9/94,4 = 1,06 % isär) och kravet +-1 % i 5 s spricker på ETT prov; basen klarar övningen med exakt 9 av 16
  låtar. Gör måttet robust (andel låtar under gränsen, eller tåla en grannstegsväxling) FÖRE nästa klockarena.
- IDÉBANK klocka2: k3 slagens passform som veto - lotusbanken 116 -> 121, syskonfel 5 -> 3 (övning), föll på mix_still + lotus i fas -
  prova ensam mot lotusbanken. k2:s riktade krona (k2s1/src, en rad i onsetStep): låt 9 8,3 -> 2,5 s - prova med nytt mått.
- KÄLLARFELET ÄR INTE LÖST MED MARGINAL: källarens växlingar är inte exakta syskon och går till ohörda tempon = ser ut som en svag
  låtstart; samma håll som ger källarvinsten (k2/k2b/fusion 3,97 -> 1,56) fördröjer låtbytet (mix_still 8,20 / 4,22). Behöver
  låtgränsen eller en annan signal än klockans egen.
- Den schemalagda 02:38-körningen: kör INTE arenan igen, ingen ny baslinje behövs (src orörd = 97ac0bf).


FÖRE BASMÄTNINGEN: bygg om engine/dist (`npx tsc -p tsconfig.json`) och kontrollera `git status --short src` = tomt. Ägaren var i
ladan 11-12 kväll och huvudchatten lade ut frysta kopior med `ladan.py --fran` (stegen i .arena/ladan1112/ + .arena/tempohopp/),
och --fran SKRIVER ÖVER engine/dist med den frysta kopian. Bas = dagens src, inget annat. Läs också raden LADAN 11-12 nedan
om den finns (vad ägaren godkände/underkände i ögat).

LADAN 2026-11-12 14:54-15:25 (ägaren på plats, huvudchatten lade ut ett steg i taget med `ladan.py --bara-deploy [--fran <fryst dist>]`,
env orörd): 1 tempohoppen, 2 basenergin + tilliten, 3 snabba kanterna, 4 dagens bygge (fade-reglagen i /setup, toningen i effekterna,
frame.buildProg) - ägaren sa 'nästa' efter vart och ett (inga invändningar, inget uttalat godkännande). 5 pulshalveringen: ägaren
'jag vet inte om halveringen passar på dmx' -> jämförde med halveringen helt av -> 'av, kan nog köra samma i lotus sen'.
PULSHALVERINGEN ÄR BORTTAGEN UR DMX (5d680ff, -64 rader, md5 identiskt med varianten han såg). Inget frame.pulseDiv i analysatorn
(ingen läser det). LADAN KÖR NU HEAD 5d680ff (md5 analyser 3cc1a7a3, effects 32700d6a). Övertoning m.fl. reglage: standardvärden.
Fällor: ladan.py hittar inte alltid Pi:n -> PI_HOST=<adressen ssh når>; spärren nekar fryst kopia som är äldre än src -> `touch` på
kopians .js före `--fran`; `--fran` skriver över engine/dist -> `npx tsc` efteråt (gjort, dist = HEAD).

KODEN ÄNDRAD 11-12 EM (efter att uppdraget skrevs, ingår i bas): 4d8e9d7 uttoningen ligger i effekterna (src/effects/toning.ts), output
har bara golvet mot strobe (LampGuard) - DMX-md5 identiskt; 0fd4d75 uppbyggnadens förlopp mäts i analysatorn (frame.buildProg,
tillståndsblocket STATE_LEN 26) - ljusdomaren -0,0. Pulshalveringen jämförs av en agent (.arena/pulshalv/RAPPORT.md): läggs den in
före natten står det i git-loggen. Bas = HEAD.

VARFÖR NU: i lotus väljs sedan i dag fade in, lead och fall ur klockans tempo (onsetRiseK, effektFallMs). Mätt i källaren 11-12 ~13:30:
på en låt växlade klockan 94 <-> 126 BPM (förhållandet 4:3) ungefär var 10:e sekund med låsningen av/på -> leaden hoppade 128 <-> 96 ms och
falltiden ~2200 <-> ~1540 ms. Tidigare samma dag: tempot hoppade 81-150 med låsning ~35 % på en lugn låt. Tempovalen blir aldrig
stadigare än tempot.

VAD SOM ÄR MÄTT (bas = engine/src i dag, 4d45a07 + todo):
- lotusbank 463/503 rätt. De 40 felen: 4/3 = 16, annat = 14, 3/2 = 7, dubbla = 2, halva = 1. Syskontempon (4:3 och 3:2) är alltså
  23 av 40 fel - samma familj som växlingen i källaren. Syntet 6/8 (2 dubbla).
- DMX: utflykter 1,00/min, tid i utflykt 2,93 % (127,6 min, tools/tempoHoppDiag.mjs + tempoHoppUtflykt.mjs, mängderna i
  tools/natt/flerhypotes-2026-11-10.md). Analysdomaren: mix_klocka 97,9 / 83,4 % (övning / kontroll), mix_hopp 0 / 0,67 per min,
  mix_las 2,78 / 3,02 s, mix_still 2,93 / 3,72 s, klipp_klocka 98,3 / 85,8 %.
- Förra försöket fh1 (139 hypoteser med bevissumma, prov/flerhypotes-fh1-20261110.patch, rapporten ovan): utflykter 1,00 -> 0,26/min,
  lotusbank 468, men FÖLL på svaga låtstarter (kallstart kontroll 6,5 -> 10,8 s), mix_still kontroll 3,72 -> 8,51, ned_s sämre.
  Lärdom: flaskhalsen är BEVIS vid svaga låtstarter; varje regel som sänker ribban när regenten ser död ut släpper in utflykterna igen.
- KÄLLARINSPELNINGARNA (ägaren 11-12 em: 'kör så vi ger bra underlag till arenan'): en vakt på lotus-Pi:n spelar under kvällen in
  150 s i full takt (48 kHz mono) varje gång klockan växlar tempo (>= 3 hopp > 12 % inom 60 s), högst 12 klipp, och loggar
  motorns tempo varje sekund bredvid (v-<HHMMSS>.wav + .csv, loggen vakt.log). Vakten slutar 01:45 och inspelaren stängs av 01:50.
  HÄMTA DEM FÖRST (läs bara, rör inget på Pi:n):
    mkdir -p .arena/klocka2/kallaren && scp -i ~/.ssh/id_pidmx 'pi@192.168.1.174:/home/pi/vaxling/*' .arena/klocka2/kallaren/
  Spela dem med `node tools/arena/kallarspel.mjs <lotusbygge>/dist/audio-analyser/index.js <wav> [ut.csv]` (matar som lotus bench.mjs:
  hop 128, bänkklockan; skriver tempobyten/min och tid per tempo; lotusbygget = det lotusbank.py bygger i <mapp>/lotus/dist).
  Jämför basens uppspelning mot klippets .csv: växlar bas på samma sätt som motorn gjorde live? Bara de klipp som återskapar
  växlingen räknas. Finns inga klipp (ingen växling fångad, eller Pi:n onåbar): fallet utgår, skriv det i rapporten.
- KORPUSEN har samma fel: lotus bench.mjs ger per fil klockans tempo (min/max/q25/q75 över klippet). Filer där spannet rymmer ett
  syskontempo är källarfelet på inspelat material - lista dem ur basens körning innan arenan startar.

STÄDAT FÖRE ARENAN 11-12 16:45 (ägaren: 'Är det bättre att rensa först och sen starta arenan?'): död tempokod bort ur analysatorn
(dmx 97ac0bf, lotus b65b8105 + utlagt på lotus-Pi:n md5 analyser.js 0b057e87): analyser.ts 3295 -> 2971 rader (163 kod, 147 kommentar),
frame.kickRise borta, sex olästa profilflaggor borta i båda profilerna (TEMPO_LAGMAX, GHOST_WAIT, SUBH_GUARD, SECTION_HINT_LOWCONF,
OCT_UP, SUBH_MULT). analyserClock.ts ORÖRD. Bevis: DMX-md5 identiskt hela filer (sync/inline/moments), tvavagar --snabb IDENTISK,
lotusbank 463/503 alla fält lika (agentens körning + min egen på slutläget). KARTANS RADNUMMER I analyser.ts ÄR FÖRSKJUTNA efter
städningen (klockfilens stämmer). Kvar efter arenan: kartans 4.5-4.9 (verktygslästa fält, resetTempo/resetBar, env-ringarna,
trådkoden, F_SIL-kedjan). FYND: SIL_CLEAR_PENDING saknar läsare (nollning av väntande kickar vid tystnad gäller inte) - ägarbeslut.
LADAN ligger en commit efter HEAD (städningen, identiskt beteende); nästa besök: `ladan.py --bara-deploy`.

KARTAN ÖVER LEVANDE TEMPOKOD (läs den och ge den till deltagarna i uppgift.md): tools/natt/arena-2026-11-12-klocka2/KARTA.md (11-12 em).
- ALL temposökning bor i analyserClock.ts (tgStep, tgScore, peakVote, peakScore, onsetStep, ca rad 219-405). analyser.ts har INGEN levande
  temposökning: det som där heter tempoGram, bpmHist, octaveVote, cand, evidence, shift, OCT_UP, SUBH, GHOST, UP43, FIVE4 är dött
  (städas ev. bort före natten - se git-loggen). Flaggorna TEMPO_UP43, TEMPO_FIVE4, TEMPO_EVIDENCE, TEMPO_LAGMAX, GHOST_WAIT, SUBH_GUARD,
  SUBH_MULT, OCT_UP läses aldrig, fast profilerna sätter fem av dem.
- Tempovalet läser basens dB-stigning och diskantens onset, INTE kickarna. Kickarna styr tilliten, utrullningen och upptaget efter break;
  klockans rutnät styr i sin tur kickgrinden och kickspärren i analyser.ts (ca rad 2430, 2449).
- Båda systemen kör samma klocka i workern via taktvägen; det som skiljer är vem som matar (DMX index.ts, lotus analyser.ts + publishPhase).
  lotusbank.py mäter den ODELADE vägen (klockan i process()) - den koden får inte tas bort.
- Fynd att känna till (inte arenans sak att laga): SIL_CLEAR_PENDING står som 1 i båda profilerna men enda läsaren ligger i en onåbar gren.

UPPGIFTEN (uppgift.md, ägarens ord överst ordagrant): klockan i den delade analysatorn ska hålla EN tempotolkning genom en låt.
(1) Färre växlingar mellan syskontempon (4:3, 3:4, 3:2, 2:3, dubbla, halva) inom en låt. (2) Rätt tolkning oftare (lotusbankens
4/3- och 3/2-fel). (3) Utan att låsningen efter låtbyte eller vid svaga låtstarter blir långsammare. Analysatorn MÄTER bara: ingen
utjämning som finns till för ljusets skull; en hållregel ska kunna motiveras som musikanalys (takter/fraser ur klockan, bevis över tid).

DOMAREN (bygg FÖRE körningen som `tools/arena/klockdom.py`, analysmått enbart - ägarens regel 11-10; ljusmått diskar inte):
- Sätt ihop den av det som finns, bygg inga nya mätmetoder där en finns: tvavagar.py:s tempojobb (mix_klocka, mix_las, mix_hopp,
  mix_still, klipp_klocka via tvavagarKor.mjs), tempoHoppDiag.mjs + tempoHoppUtflykt.mjs på de långa inspelningarna (utfl_min,
  utfl_tid), lotusbank.py (lotus_ratt = korpus ok; lotus_syskon = antal i klasserna 4/3 + 3/2 + dubbla + halva).
- NYTT MÅTT syskon_tid: andel av tiden (långa inspelningar + mixen) då klockan står på ett syskontempo till filens facit/dominerande
  tempo (±4 %). Fångar både växling och att sitta fel.
- NYTT FALL kallaren: tempobyten/min (> 12 %) på de källarklipp som återskapar växlingen hos bas (kallarspel.mjs mot deltagarens
  lotusbygge). Hälften av klippen (varannat i tidsordning) är övning, resten kontroll som ingen deltagare får se.
- NYTT MÅTT lotus_vaxling: antal korpusfiler (lotusbankens körning, per fil ur bench.mjs) där klockans tempo inom klippet
  spänner över ett syskontempo (q25..q75 eller min..max efter uppvärmningen, välj det som skiljer bäst hos bas och skriv vilket).
  Det är källarfelet mätt på inspelat material. lotus-light-link LÄSES bara.
- Poäng: varje mått i % mot bas (riktningen inräknad, golv som i tvavagar.py), lika vikt. Rundornas lotusbank körs med --snabb
  (126 filer); finalen med hela 503 + kontrollmängden.
- SPÄRRAR (DISK): lotus_ratt < bas; syntet < bas; lotusbanks egen spärr (on-beat-recall, fas); mix_las eller mix_still sämre än
  bas + 0,3 s; klipp_klocka sämre än bas - 1 procentenhet; upp_s/ned_s sämre än bas + 0,1 s och andelen 'high' > bas + 10 pe
  (tvavagar.py, körs på finalisterna); workerns taktväg p99 och kostnad som i tvavagar.py; nya objekt per hop i heta loopar.
- Kontrollera före start: kopia = bas +0,0 på alla mått, och att bas mot bas är stabilt (kör basen två gånger).
- Säg domarens sammansättning på en rad i rapporten. Ändra den inte under körningen.

TILLÅTNA FILER i deltagarens kopia: src/analyserClock.ts, src/analyser.ts (tempodelen: tempogram, kandidater, taktmatning),
src/split.ts, src/slowWorker.ts. Inte effects.ts, inte output.ts, inte profilen, inte tools/. Övriga fält i ramen orörda
(sektion, drop, kick, nivåer: tvavagar.py:s övriga mått ska stå på +0,0 hos finalisterna). Kodens standard, inga flaggor.

DELTAGARE: 5 (k1..k5), högst 3 mätningar var (klockdom.py --mat; egna sonder som bara kör klockan på övningsfilerna är fria).
Kontrollmängden får ingen mäta mot. STRATEGIKORTEN (olika MEKANISMER, inte olika värden):
- k1 SYSKONFAMILJEN SOM EN HYPOTES: tempon i förhållandena 4:3, 3:2 och 2:1 behandlas som EN familj. Familjen följs som i dag;
  vilken medlem som regerar avgörs för sig, med bevis över takter (inte sekunder), och byts bara när en annan medlem vunnit en hel fras.
- k2 TVÅ TIDSSKALOR: ett långt fönster (8-16 s) väljer TOLKNING, det korta följer tempot inom ±3 % av den. Låtgränsen
  (hintTrackChange) öppnar valet på nytt; annars ligger tolkningen fast.
- k3 SLAGENS PASSFORM: tolkningen väljs av hur basanslagen faller mot rutnätet. Med fel 4:3-tolkning hamnar anslagen i ett
  återkommande mönster mellan slagen; mät andelen anslag på slaget och mönstrets period för varje syskon och välj den som bär slagen.
- k4 FH1 MED LÅTSTARTEN LÖST: utgå från prov/flerhypotes-fh1-20261110.patch. Före första säkra låsningen i en låt gäller dagens
  snabba väg; flerhypotesläget styr bara BYTEN efter låsning. Målet är fh1:s utflykter utan fh1:s långsamma starter.
- k5 UNDERDELNINGEN: 4:3 och 3:2 uppstår vid trioler och punkterade rytmer. Mät var anslagen faller INOM slaget (tredjedelar mot
  fjärdedelar) och använd det för att avgöra vilket syskon som är taktens puls.
Runda 2 = fusion av topp 3 om de angriper olika delar (skillens steg 4b), annars attackrundan. Final på kontrollmängden.

EFTER FINALEN: vinnaren läggs i src/ BARA om den klarar alla spärrar på båda mängderna. Annars: ingen vinnare, patchar + mått i
idébanken (tools/natt/arena-2026-11-12-klocka2/, ALLA deltagares diff + vunna mått), "prova ensam" för måttvinnare. Vid vinnare:
commit med pathspec, manifestet (python tools/analyser_shared.py --write src), bygg dist, skriv "redo för huvudchatten att porta
till lotus" - huvudchatten portar och lägger ut i källaren. Rapport: tools/natt/arena-2026-11-12-klocka2/RAPPORT.md, siffror före ord,
tokenåtgång och tid. Skriv också vad som INTE gick och varför.

## LÄGET 2026-11-12 (huvudchatten, ägaren: 'vi måste väl lösa det som arenan försökte lösa också?' + fade-planen) - LÄS FÖRST
- INLAGT I DAG, INGET DEPLOYAT I LADAN (kodens standard, inga flaggor):
  (1) SEKTIONENS SNABBA KANTER i analysatorn (272aac7): rangen väljer VILKA partier som är 'high', en nivåkant på SEC_EDGE_DB = 4 dB
      mot referensen (lastHighDb) avgör NÄR. upp_s 12,75 -> 1,7 (kontroll 3,3 -> 1,2), ned_s 6,0 -> 2,1 (6,8 -> 1,7), traff 76 -> 93
      (71 -> 87), korta 31 -> 34 (19 -> 40, sämre), andel 'high' inom spärren. Uppbyggnaden (frame.buildUp) är INTE löst: h1:s
      frasförlopp gav bygg 13,7 på övningen men -1,3 på kontrollmängden - buildProg ligger kvar i effects.ts.
  (2) FADE-PLANEN steg 1 (15d2d99): uttoningen + minsta på-tiden = output.ts LampFade, konfigfält fadeMinS / minOnMs / chMinOnMs.
  (3) FADE-PLANEN steg 4 (4d45a07): övertoning mellan effekter i dirigenten, cfg.lookFadeMs (0 = direkt byte = standard). Reglage i /setup.
- NY BASLINJE: engine/dist = 4d45a07. `.arena/bygg/bas` och `.arena/fade/bas` är mätta mot 50e0f4a och gäller INTE längre - mät en ny
  bas (bank.py + tvavagar.py --mat ... --bas, även --holdout) innan något jämförs. Sektionsmåttens nya baslinje står i (1).
- LJUSDOMAREN OCH SEKTIONSETIKETTEN (mätfälla, läs innan du dömer en etikettändring): en ändrad etikett kastar om dirigentens hela
  lookföljd, och lookerna skiljer mer i ljusdomarens mått än etiketten (samma ljud: svall rAbest 0,37-0,52, kickregn 0,31-0,45,
  minnet 0,17-0,29; lampspridningen ±40 % mellan looker). Snabba kanterna fick -18,6 i ljusdomaren men är lika eller bättre med EN
  FAST LOOK (sex jämförelser). Döm etikettändringar med `KR_MODE=<look>` (fast look) + lookbyten/min ur konsertReplay, inte med
  bank.py rakt av. Rattar i tools/konsertReplay.mjs: KR_MODE, KR_SEED (annan lookdragning), KR_TOG (lås toggle-låt-beslutet).
  Analysdomaren har ny spärr: andelen 'high' per fil högst bas + 10 procentenheter (tvavagar.py HIGH_TOL).
- ÖGONPROV I LADAN (ägaren, i den här ordningen, en i taget): tempohoppen f757d7d; basenergin (spann 24 mot 36; ratten DMX_B_SPAN_DB är borta 12-14, provet kräver en kodändring i effects.ts B_SPAN_K,
  B_PART_DIM 0,7); snabba kanterna (kommer refrängen direkt, släpper den när musiken faller, byter dirigenten för ofta?);
  Övertoning 300 ms i /setup; Uttoning/Minsta på-tid vid behov.
- ÖPPET FÖR NATTEN (bänk, ingen deploy): (a) UPPBYGGNADEN - en mätning som håller på BÅDA mängderna (b1: det som syns före en
  höjning i ladans material är centroiden; de flesta höjningar är hopp). (b) LOOKERNAS EGEN TAKTFÖLJNING: 'minnet' följer basen
  hälften så bra som 'svall' med fast look (rAbest 0,17-0,29 mot 0,37-0,52) - mät alla looker med KR_MODE och lista de svagaste.
  (c) toggle-låt-beslutet tas vid låtens FÖRSTA lookval, ofta i introt innan basgången hörs (lang1021 144,7 s: basgång 0,00 ->
  inte toggle; 6 s senare 0,99) - ett känsligt val, värt en egen fråga till ägaren.
  (d) ETIKETTEN EFTER LÅTGRÄNS (mätt i lotus 11-12 12:20 med musik, analysatorn 272aac7): efter ett låtbyte stod etiketten 'low' i
  20 s fast levelVsHighDb låg på +0,7..+2,2 (nya låten gick in på full nivå; uppkanten kräver 4 dB höjning mot förra frasen
  och den kom före gränsen). Mät på inspelade låtbyten (megamix) hur länge 'low' står vid nivå >= referensen efter
  hintTrackChange, och pröva: buren referens + nivå på referensen i en hel fras = 'high' utan kant. Döm med tvavagar.py.


## LÄGET 2026-11-11 KVÄLL (huvudchatten, ägaren: "klockan, basenergin och tilliten ... i analysatorn" + arenan basenergi) - LÄS FÖRST
- KODEN ÄNDRAD I KVÄLL, INGET DEPLOYAT I LADAN: (1) TILLITEN i analysatorn (frame.beatTrust, trustStep i analyserClock.ts; 5b2c6de + 17e9760).
  (2) BASENERGIN i analysatorn (frame.bassEnergy / bassEnergyShort = basens nivå under frasens / taktens tak över 36 dB, taket i SLAG ur
  klockan; frame.bassLevel = partiets bastak mot refrängens). effects.ts mäter inte längre basen: pulsens dal (B_LO_S 0,25 s), ljusets spann
  (B_SPAN_DB 24, låst 12-14, ingen provratt), versens dämpning (B_PART_DIM 0,7) och dropläget ligger på effektsidan.
- ÄGARENS REGEL (11-11): analysatorn ANALYSERAR bara. Inget som formar ljuset (dal som återhämtar sig inom slaget, kurva, topp, uttoning,
  "lyft i 8 s efter drop") får ligga i analysatorn - det är effekt. Gäller alla kommande arenor och nattprov.
- NY BASLINJE: engine/dist = denna kod. Arenan basenergi (tools/natt/arena-2026-11-11-basenergi/, .arena/basenergi): mot koden före
  (backup/fore-basenergi-i-analysatorn-20261111) +3,4 i bänken och +3,3 på kontrollmängden (takt -0,6, dynamik +5,8, koreografi +2,3).
  Kör ALDRIG bank.py --bas i .arena/basenergi (bas där = gamla koden, redan bänkad).
- VÄNTAR PÅ ÄGARENS ÖGA I LADAN (i denna ordning): tempohoppen f757d7d; basenergin (spann 24 mot 36, kräver en kodändring i effects.ts B_SPAN_K sedan 12-14, om riggen mörknar i
  baslösa partier: megamix släckt +1,6 pe; versen på ~65 % vid 6 dB under refrängen = B_PART_DIM).
- IDÉBANK basenergi (prova ensam, en i taget): a2 percentiltak (takt +4,4: rA 0,349, t90 10 ms - men jitter 33 ms, plattare ljus);
  a3 snabb dal på ett kvarts slag SOM EFFEKTVAL (slagK +3,7 % - men bryter mot fade-down om den går under 250 ms: får inte);
  a4 dropläget läser taktens skala (bassNow). Kvar utanför analysatorn: volymfönstret eHi/eLo/eSm i effects.ts (bara dropens
  efterkontroll) - flytta efterkontrollen till analysatorns dropdom. Verktyg: tools/arena/basenergi.mjs (nivåoberoende + orörda ramfält).
- ARENAN BYGG KLAR 02:05 (tools/natt/arena-2026-11-11-bygg/RAPPORT.md): INGEN VINNARE, inget inlagt. b4/b3 gjorde etiketten snabb (upp_s 12,75 -> 1,4,
  ned_s 6,0 -> 1,15) och väckte buildUp (0,2 -> 20) men kallar mycket mer 'high' (kontrollmängden 41/55 % -> 65/74 %) -> lampspridningen
  -20 % = DISK i ljusdomaren. Idébank i rapporten (b4:s buildUp med dagens etikett orörd = första provet).
- DOMARENS TIDSAXEL RÄTTAD (tvavagarKor.mjs + sektionLag.mjs: etiketten 101,33 ms räknades som 100): NY BASLINJE för sektionsmåtten -
  upp_s 12,75 / ned_s 6,0 / traff 75,9 / korta 30,9 / bygg 0,2 på övningen (förr 15,35 / 2,65 / 75 / 34). Jämför aldrig med äldre siffror.
- MÄTFÄLLA: domarens kedja (konsertReplay) matar klockan med BeatFeed.update, inte hopLane.feed - det som ska stegas per hop för ramen
  måste ligga i BeatFeed.update (tillitens första bänk mätte med tillit 0).

## LÄGET 2026-11-11 (nattagenten)
- LIVE i ladan: f01fed9 (11-09 18:30). I koden men EJ deployat i ladan: TEMPOHOPPEN f757d7d (live i lotus 11-10 21:47). Inga env-rattar.
- Väntar på ägaren: fintempot (prov/fintempo-parabel-20261110.patch), flerhypotes fh1 (prov/flerhypotes-fh1-20261110.patch) - båda ändrar delade klockan.
- Natten 11-11 (tools/natt/rapport-2026-11-11.md): lampspridningsfrågan besvarad (lookvalet efter låtgränsen, inte effekterna);
  sökljusets radblink en gång per takt FÖRKASTAD av domaren (-0,8 / -0,5, tools/natt/prov/sokljus-takt-20261111.patch), src orörd.
- NÄSTA FÖR NATTAGENTEN: (a) sökljuset väljs i 157 bpm 'low' där virveln slår 3-5 ggr/s och strålen inte syns (5 % av rutorna) -
  pröva att dirigenten inte väljer det där (FIT/tempo) och se vad som väljs i stället; (b) backbeat i refräng: spridning 0,18 med
  alla fyra tända - läs effekten, mät per slag; (c) natt.py: måtträttningen r energi mot rå WAV-RMS (renergi-matt-2026-11-10.md avsnitt 7).

## HÖGSTA PRIO NATTEN 2026-11-09 -> 10: FINTEMPOT (ägaren i ladan 18:50: "Ja, lägg in fintempot till nattagenten")
LÄGET: LIVE i ladan sedan 18:30 = HEAD f01fed9 (8f89cf1 + DUBBLA 6/7). Lotus LIVE 17:37 på samma delade analysator (lotus 1f4b357e, nyckel id_pidmx).
Ladan-mätning 10 min (websocket, beatErr = kickarnas fasfel mot rutnätet): tillit >= 0,35 91 %, tempohopp bara kring låtbyten, men
FAST FASFEL PER LÅT 40-60 ms som byter tecken mellan låtarna (-55/-60 ms i en 82 bpm-låt, +28..+51 ms i en 94-96 bpm-låt) =
tempot ligger lite fel i varje låt -> rutnätet driver. Det är vad p2:s fintempo rättar.
1. RÄTTA DOMAREN FÖRST (fynd fasjobbet 11-09, verifierat): tools/arena/tvavagarKor.mjs:113 och tools/sektionLag.mjs:91 startar `let hit = -1`,
   så ett skifte som etiketten aldrig följer inom 20 s räknas som träff på -1 s (bästa möjliga) - `traff` alltid 100 %. HEAD missar 6/14 upp och
   4/11 ned på kontrollmängden. Räkna missen som miss (traff < 100 %) och dess lag som 20 s i upp_s/ned_s. Bänka om bas, säg det i rapporten.
2. MÄT gridfel PÅ SAMMA FÖNSTER FÖR ALLA: i dag räknas bara fönster där variantens EGEN tillit >= 0,35, så en variant vinner gridfel genom att
   sänka tilliten där rutnätet är fel (p2:s tydlighetsdel: megamix 128 ms, lang1011 165 ms föll ur). Använd basens fönster (eller alla låsta
   fönster) för alla varianter; behåll den gamla siffran bredvid.
3. FINTEMPOT ENSAM: .arena/fas/p2/losning.diff har två delar - (a) FINTEMPOT: parabel genom skanningens tre bästa tempon (scanS/bestC) + slaget
   i fönstrets mitt (scanRef), (b) TYDLIGHETEN ur snabba minnet (tgAccF). Bänka (a) ensam på HEAD med den rättade domaren: övning + --holdout +
   lotusbank (krav >= 463/503, syntet >= 6/8; p2 gav 462 - KISS Love Gun 147,4 på toleranskanten, enligt fasjobbet sitter lotuskostnaden i
   fintempodelen - undersök den låten). Mål: gridfel <= ladans 15,1 / 7,2 ms, ettan inte sämre, inga sektionsspärrar. Prova också (a)+(b) och (b)
   ensam mot samma fönster (METODEN: A / B / sammanslagning).
4. Vinner fintempot: gör det till KOD (ingen flagga, backup-tagg), DMX-md5-skillnad redovisad, skriv "REDO FÖR LADAN" + ladan-raden, och
   "KLAR FÖR SYNK" (delade analysatorn ändras -> huvudchatten synkar lotus och deployar efter ägarens ja). Ingen deploy, inget i lotus-light-link.
5. NYTT 22:00 (lotus i källaren, ägaren: "känns som den hänger sig då och så"): motorn fryser INTE (loop max ≤ 83 ms, BLE 53/s), men i en
   128 bpm-klubbmix ("NEW CLUB MIX 2025", Sonos) hoppar analyser.bpm till 80–87 (~2/3) i stretcher om 0,5–5 s, ~10 % av tiden. Lotus fade-tau
   = fadeIntervalK × slagintervall, så ljuset hänger kvar ~60 % längre i de stretcherna (lindrat i kväll med fadeTauMax 0,8). Ta med 2/3-hoppen
   inne i en låt som mått i fintempobänken (andel tid med tempo ≈ 2/3 eller 3/2 av facit), och pröva om fintempot/tydligheten tar bort dem.
Rapport: tools/natt/rapport-2026-11-10.md. Fasjobbets underlag: .arena/fas/p2/losning.md, .arena/fas/bas/.
KLART 2026-11-10 (nattagenten, 7b0724b): 1 domaren miss = miss (bas upp_s 15,35/14,90, traff 75/60 %); 2 gridfel i BASENS fönster (gamla =
gridfel_egen); 3 fintempot ensam = riktig fasvinst 22,9->21,45 / 8,25->6,40 ms men DISK ned_s (ett skifte/mängd), ljusdomaren övning -0,98,
lotus 462 -> EJ KOD (prov/fintempo-parabel-20261110.patch); tydligheten 0 ms i samma fönster = bara fönsterurval, stängd; 5 mix_23: kontroll
13,5 % av tiden på 2/3|3/2 (övning 0,26), fintempot ändrar inget. ÄGARENS VAL: prova fintempot i ladan på ögat (delad klocka -> lotus följer).
NÄSTA FÖR NATTAGENTEN: (a) vilka kontrollåtar står på 2/3 (mix_23) och varför; (b) r energi föll sedan e03663c (megamix 0,16 -> -0,04,
korpus från 15 s -0,06) - hitta commiten med natt.py --snabb per src-commit.
KLART 2026-11-10: (a) EN låt - Hannes Aitman Hopeless Nights står på ~100 (3/4 av 130) hela låten, låser aldrig i någon variant
(tempohopp-2026-11-10.md); (b) måttfel, inte ljuset: energiR korrelerar mot frame.intensity, mot rå WAV-RMS oförändrat (36a5bb6, d9fec01).

## HÖGSTA PRIO 2026-11-09 09:00: ARENA: EN KLOCKA FÖR BÅDA (lotus + DMX) - ägaren
"Kan vi inte samma där. Jämför delarna, och kolla vad som fungerar bäst. Skapa sedan en enda. Känns jättedumt som vi sagt hela
kvällen att köra två olika funktioner för samma sak som vi försöker förbättra och vet inte vilken som blivit förbättrad."
- I dag: lotus kör analysatorns egna sökning (OWN_TEMPO bakom sys.BEAT_FEED, 3c5b643), DMX kör analyserClock.ts. Det är två tempovägar
  i den delade analysatorn.
- Tempovalet är i stort sett lika (tools/arena/klockjmf.py):
  - övning klipp 97,7 / 98,3 %, mix 96,4 / 97,2 %
  - kontroll klipp 84,9 / 84,3 %, mix 83,2 / 82,4 % (lotus / DMX)
  - båda 0 % på hannes-aitman-hopeless-nights
- Metoden per dubblett, DEL FÖR DEL (tempoval, låsning/hopp, fas, etta, tillit, break, omlåsning): A / B / sammanslagning.
  Döms på DMX-bänken (tvavagar.py) OCH på lotus bänk (tempo-facit-pc, bench-manifestet; körs i kopia under .arena,
  skriv aldrig i lotus-light-link).
- Vinnaren = EN klocka som båda profilerna kör. Profilerna skiljer sig bara i konsumenterna.
- SYNK TILL LOTUS NÄR ARENAN ÄR KLAR (ägaren 09:10: 'När vi är färdiga så skall vi ju synka till lotus'), inte tidigare:
  huvudchatten kopierar de delade filerna och manifestet till lotus kopia, kör tsc och committar, men deployar inget. Lotus kollas i källaren.
  Fram till dess stoppar deployspärren DMX-deployer. Skriv "KLAR FÖR SYNK" + commit-id i rapporten när vinnaren är kod.

## DAGKÖRNING 2026-11-08 21:45 -> 2026-11-09 ca 19:00 (ägaren: "Starta redan nu, så har vi många timmar att köra klart. Till imorgon kväll vid 19 tiden")
- Startad för hand från huvudchatten. ÄGAREN 11-08 23:55: "Och det är detta jag vill arenan skall lösa" = ARKITEKTUREN nedan
  (analysatorn ger ALL låtinfo -> dirigenten väljer effekt -> effekten styr ljuset; motorn analyserar inget själv). Kör ARENOR i tur
  och ordning tills ca 18:30 den 9:e, och skriv sedan rapporten:
  1. ARENA: EN TEMPO I HELA MOTORN (pågår): klockan in i analysatorn, KRAV EN KÄLLA.
     KLART 2026-11-09 08:20: vinnaren mta = KOD e451800 (backup/fore-entempo-20261109, tagg entempo-mta): f0 + a2f två tempominnen +
     t1f tillit repeatRate*tgClear + m1f manusTog kräver tydlig basgång; kontrollmängden +8,90 utan DISK (latens 100->90, mix_las 4,28->2,82,
     ned_s 2,30->0,30); övningen DISK ned_s 3,00. Rapport tools/natt/arena-2026-11-09-entempo/RAPPORT.md. REDO FÖR LADAN:
     `PYTHONIOENCODING=utf-8 PI_HOST=10.171.211.218 python tools/ladan.py` (OBS deployspärren mot lotus-kopian tills lotus portat).
     Domaren under körningen: lampspr på MEDLET (domare.py 1cf4d1d), CPU ingen poäng/Pi-budget 130 us/hop, KRAV EN KÄLLA -3,0.
  2. Död kod (DUBBLA KÄLLOR 9): md5-identiskt, en commit. Ingen arena.
     KLART 2026-11-09: 177b98c (10 poster, DMX-md5 identisk); före det LOTUSPARITET 0 3c5b643 (deployspärren); MÄTFÄLLA dmxDump strömskrivna
     WAV 0365872. HÖGSTA PRIO 09:00 ARENA EN KLOCKA FÖR BÅDA KLART 13:55: e047c6f (tagg enklocka-vin, backup/fore-enklocka-20261109) -
     lotus egen sökning bort, lotus-bänk 396->463/503 syntet 6/8, DMX md5 oförändrad; KLAR FÖR SYNK skickad till huvudchatten. Rapport
     tools/natt/arena-2026-11-09-klocka/RAPPORT.md; sammanfattning tools/natt/rapport-2026-11-09.md.
  3. ARENA: ANALYS UT UR MOTORN. Allt låtanalytiskt i effects.ts flyttas in i analysatorn och publiceras i ramen:
     STEG 1 KLART 2026-11-09 15:15: 8f89cf1 (tagg analys-r0, backup/fore-analys-20261109) = EN dropdetektor + EN tystnad; övning +4,32, kontroll +0,15;
     REDO FÖR LADAN på 8f89cf1. Kvar: basen, basnot, sektionsenergin, sektionens drop-väg (tools/natt/arena-2026-11-09-analys/RAPPORT.md).
     - drop (flankStep -> en detektor; bänkens drop-mått pekar på den)
     - lyft och nästan-drop
     - basen (en källa)
     - basnot-anslag
     - sektionsenergi ("lugnt" en gång)
     - tystnad (en tröskel = cfg.silenceLevel)
     Gränsen ANALYS/REAKTION: analysatorn säger VAD som händer (drop nu, styrka, break, lugnt). Dirigenten/effekten bestämmer HUR
     ljuset reagerar (dropens längd, uttoning, lyftets form), och det flyttas INTE. Spärr: i finalen granskar orkestratorn i koden
     att effects.ts inte räknar låtinformation (fil:rad). Basen = vinnaren ur 1. a8:s basgång är godkänd i ladan, kontrollmängden avgör.
  4. Hinns det: DUBBLA KÄLLOR 5-8 (slagdjupet en ratt, minsta på-tid till output.ts, ctx-hjälpare, 2048-banden) som en sista arena
     eller som rena commits.
  Varje arenas vinnare: kod + backup-tagg + "redo för ladan" med ladan-raden. Ingen opt-in-flagga.
- Om ytterligare en nattagentkörning startar (schemat 02:38) medan den här pågår: avsluta direkt utan att röra något.
  Känns igen på en pågående arena i .arena/ eller på .arena/.banklas.
- Aldrig deploy, aldrig push, aldrig skriva i lotus-light-link (bara "DELAD FIL ÄNDRAD"-fynd).
- Basen är HEAD som den är när körningen startar (g1 + lamptrappan bort + labbets favoriter, live i ladan).
- Rapport: tools/natt/rapport-2026-11-09.md, med en rad per punkt (klart / bänkat / redo för ladan / förkastat + siffror).

## PRIORITET I NATT 2026-11-08 -> 11-09: ARENA: EN TEMPO I HELA MOTORN (ägaren i ladan 11-08 21:20) - GÅR FÖRE ALLT
Ägaren: "Ja måste vara en och inte två! Är ju extremt svårt att trimma annars. Lägg det till nattagenten. Hur löser vi en optimal?"

LÄGET (HEAD ea7bb71, live i ladan):
- Motorn söker tempo på TVÅ ställen:
  (1) analysatorns eget skuggrutnät (`frame.bpm`/`bpmConfidence`; BeatFeed.analyserCfg, "TVÅ RUTNÄT" beatFeed.ts:49 sedan 10-28);
  (2) effektklockan (`cfg.beat`: taktvägens tempogram a1r + rise-rutnätet + a5:s taktmodell för ettan).
- Skälet 10-28 var FASEN, inte tempot: rise-rutnätet flyttade analysatorns kickgrind, och sektionerna kom senare (upp 2,6 -> 4,1 s).
- Effekterna läser båda: tilliten ur `frame.bpmConfidence` (effects.ts ~1774) och frasräknaren nollas på `frame.bpm === 0` (~1674).
  Ljuset styrs alltså delvis av ett tempo det inte följer.
- Live 10 min (ws, analysatorns bpm): låst och stabilt inne i låtarna (tillit 0,80-0,96), men vacklar 30-60 s vid övergångar
  (97/101/106/148 runt minut 4, 109/113/117 tillit 0,26 runt minut 7).

MÅL (den optimala lösningen):
- EN temposökning, i långsamma vägen (taktvägen), som ger EN sanning: bpm, tillit och fasankare, publicerat i tillståndsblocket.
- Analysatorn och ljuset läser samma tempo och samma ankare.
- Fasen får ha EN fast, mätt offset per konsument (kickfas för analysatorns grind/sektioner, rise-fas för ljuset), men ingen andra sökning.
- EN tillit också (ägaren: 'varför behöver vi en separat?'): klockans tillit är den enda. `frame.bpm`/`bpmConfidence` blir samma
  värden som `cfg.beat` (eller tas bort), så ingen läser ett eget tempo eller en egen tillit (effects.ts ~1674/~1774, boundaryDetector).
- Breaket (BREAK_HOLD) och låtgränsen (boundaryDetector -> snabb omlåsning) hanteras på ETT ställe.

HUR (arena enligt dmx-arena-skillen; ägaren vill ha den optimala, så arena och inte en ensam agent):
- Domaren: tools/arena/tvavagar.py som den är, med två tillägg FÖRE körningen:
  (a) spärr: upp_s/ned_s inte sämre än bas (10-28-fällan);
  (b) mått: omlåsning efter låtgräns. mix_las finns redan; lägg till tid tills klockan står stilla inom 1 % efter varje skarv i mixen.
  Kontrollmängden och basenv som i tvavagar (basenv tom: DMX_LABFX är kod sedan ae16640).
- Bas = HEAD ea7bb71 (f2 + g1).
- Remix-rundan (dmx-arena steg 4c): r0 byggs av orkestratorn efter runda 1.
- Kort (en mekanism per kort):
  - tempogrammet som enda källa + mätt offset;
  - analysatorns sökning som enda källa;
  - ny sökning med flera hypoteser + oktavlogik;
  - snabb omlåsning vid låtgräns;
  - breaket som tillstånd i klockan;
  - tilliten som ett mått;
  - minsta diff som tar bort dubbelarbetet;
  - Pi-budget (en workertråd räcker, ARM ~170 us/hop i dag).
- Ingen deploy. Skriv "redo för ladan" med ladan-raden (`PYTHONIOENCODING=utf-8 PI_HOST=10.171.211.218 python tools/ladan.py`, eller `--fran <dist>`).
  Lotus: DELAD FIL ÄNDRAD-fynd för morgonagenten (4e).
- Kostnad ~4-5 M tokens (som tvavagar). Rapport: tools/natt/arena-2026-11-09-entempo/ med idébank (alla diffar).

### KRAV EN KÄLLA (ägaren 11-08 23:40: "Men alla får väl bara köra med en källa?") - SPÄRR i remix och final, DISK annars
I runda 1 får ett kort angripa en del. Remixarna och vinnaren MÅSTE uppfylla alla fem punkterna, och orkestratorn kontrollerar
i koden (fil:rad i losning.md) före finalen:
1. EN temposökning: analysatorns skuggrutnät (BeatFeed.analyserCfg/kickFold-skuggan, egen scoreEnv/alignScore-sökning för
   tempo) är borta. Analysatorn läser klockans bpm och ankare + en fast, mätt fasoffset.
2. EN tillit: frame.bpmConfidence (om det finns kvar) = klockans tillit. profile.beat, hasBeat, effects trust och frasräknaren
   läser samma.
3. EN takträknare: ctx.beatIdx = rutnätets index (>> 1 vid halvering); ingen fri beatCounter, en halveringsparitet.
4. EN pulskurva (beatEnv/kickEnv och beatPulse/heartPulse på samma klocka).
5. Låtgränsen = boundaryCount som enda låtbytessignal, även i taktvägen. Inga egna låtbytesslutsatser i klockan.

### ARKITEKTUREN (ägaren 11-08 23:50) - styr EN TEMPO och alla DUBBLA KÄLLOR-punkter
"Analysatorn skall ju ge all information om låten till dirigent/effekt. Dirigent skall ju välja rätt effekt och effekten skall
enbart styra ljuset såsom den effekten vill."
- EN KÄLLA = ANALYSATORN. Klockan, rutnätet, ettan och tilliten flyttas IN i analysatorns långsamma väg (beatFeed slås ihop med
  analysatorn) och publiceras i ramen och tillståndsblocket. Skuggtempot försvinner därmed. Lotus: bakom profilen, på ett ställe.
- effects.ts analyserar inget själv. Detta flyttas till analysatorn:
  - flankStep (drop-detektorn)
  - lyft och nästan-drop
  - basnot-anslag (bassNoteIdx)
  - tystnadsgränsen INPUT_OFF
  - kick/punch-envelopperna där de räknas om
  Dirigenten läser ramen; effekten styr ljuset.

### METODEN FÖR VARJE DUBBLETT (ägaren 11-09 00:35: "alla dubletter måste det ju analysera vilken är bäst eller är en ihopslagning bäst. För att sen bara köra en")
Varje DUBBLA KÄLLOR-punkt (och EN TEMPO) avgörs så här:
1. A ENSAM, B ENSAM och en SAMMANSLAGNING (det bästa ur båda i EN källa) bänkas mot samma bas och facit (tvavagar.py + kontrollmängden).
2. Vinnaren väljs av bänken, och av ägarens öga där bänken inte ser.
3. De andra TAS BORT ur koden. Ingen kvarvarande skugga och ingen flagga.
I rapporten står en tabell per dubblett: A / B / sammanslagning, med mått, val och skäl. I en arena motsvarar korten A, B och sammanslagningen.

### TILLÄGG TILL ARENAN EN TEMPO (granskningen DUBBLA KÄLLOR 11-08, tools/natt/granskning-2026-11-08-dubbla/) - ingår i samma klocka
- `ctx.beatIdx` är en FRI räknare (beatCounter, effects.ts:2013-2016), inte rutnätets index. 17 effekter läser `c.beatIdx % 4` som
  ettan, så barOff/a5:s etta når inte fram till dem; bara hjärtslagets accent (1400) och SWITCH_ON läser rutnätet.
  En klocka: ctx.beatIdx = rutnätets index (>> 1 vid halvering), med monoton spärr mot PLL-hopp bakåt.
- Två hjärtslagskurvor (beatEnv -> kickEnv, 21 effekter; beatPulse/heartPulse, 18 effekter), olika etta och paritet.
  Bugg: beatEnv fryser på ett golv upp till 0,8 när tilliten är < 0,20 men bpm > 40 (1303/1367). En pulskurva på den enda klockan.
- Två halveringspariteter (pulseCount % 2 vid 1365, halfTick vid 2013).
- Lookbytenas taktgrind räknar sectionBars utan fas (analyser.ts:3801, effects.ts:1155); predictHigh har ett eget frasgitter.
  Ska räkna på cfg.beat + barOff.
- Låtgränsen når aldrig taktvägen (index.ts:191) och klockan drar egna slutsatser om låtbyte (barReset vid > 3 % tempohopp).
  boundaryCount blir enda källan, som en flagga i hop-recordet.

## DUBBLA KÄLLOR - NÄSTA NÄTTER (efter EN TEMPO, en i taget, bänka varje; se granskningen)
1. DROP: två detektorer på samma baskropp. Ljuset kör flankStep (effects.ts:811); sektionen och BÄNKENS drop-mått kör analysatorns
   dropStep (analyser.ts:3485). En detektor (flank) i analysatorn som dropCount; peka om drop_*-måtten i tvavagar.py först.
   Drop-tillståndet har fyra lyftled + sju klockor -> två kurvor (lyft, färg). Efterkontrollen ska läsa eBass, inte eSm.
2. BASEN: tre källor (snabba banden till energin, bodyDb till drop/lyft, frame.energy till punch/registerKick) och fem följare
   med egna normalnivåer. En bas (snabba banden).
   OBS: eBass läggs på i tre led (steg 2, SPREAD, ctx.bassBody i sex effekter) och c.audio är kvar som nivå i åtta effekter.
   a8:s basgång är GODKÄND i ladan - bänka om på kontrollmängden innan något slås ihop.
3. SEKTIONSENERGI: tierEma matas av intensity men snäpps mot sectionTier; "lugnt" definieras tre gånger (tierEma, subdivEnergy, section).
4. TYSTNAD: INPUT_OFF_LEVEL 0,02 hårdkodad över Släckgränsen i /setup (0,01) och fryser energifönstren. Brusgrinden finns på fyra
   ställen; workerns cfg-kopia uppdateras aldrig (split.ts:99). En källa: cfg.silenceLevel.
5. SLAGDJUPET: FX_FLOOR lyfter nivån mellan slagen, EFFECT_HEART och SPREAD_D sänker den, med olika undantag. En ratt.
6. Minsta på-tid (MIN_ON_MS, CH_MIN_ON_MS i effects.ts; HOLD_MS i output.ts) -> output.ts (lampfysik).
7. ctx-hjälpare: ctx.beatMs (tio effekter räknar periodens längd själva förbi hasBeat/halvering), ctx.dt (fem egna), ctx.voice (fyra kopior).
8. 2048-banden för 8 band (median/MAD) läses bara av profilen och basgången -> profilen på de snabba banden.
9. DÖD KOD (md5-identiskt, kan tas direkt):
   - analyser: frame.kickRise, pushNovelty, tempoShiftCount/charShiftCount, oanvänd BeatFeed (index.ts:115), linK/riseDb (samma ring)
   - effects: upgradeHit, nearLevel, DROP_LIFT_FLOOR-raden, miniSector, mem*
   - PROV-flaggor: DMX_FX_BASS*, DMX_FX_FLOOR, DMX_E_NORM_S, DMX_FX_REN
   - moment.ts SHOW_TOP (ett andra tak)
   - dynBench.mjs räknar eSimple^10 mot motorns eBass^3

## IDÉBANK tvavagar (2026-11-08, se tools/natt/arena-2026-11-08-tvavagar/RAPPORT.md) - prova ensam, en i taget
- IDÉBANK tvavagar: a8r full tempoföljning - vad ger a8r:s ljusdomare +6,9 / latens 85 ms på kontrollmängden (g1 = -1,3 / 100 ms)?
- IDÉBANK tvavagar: a1m2 tempogrammet helt (ljusdomaren +8,0 i övningen) mot g1.
- IDÉBANK tvavagar: a2r/a4r tre biquad-band i ett svep (bit-identiskt, ~2 % huvudtråd).
- IDÉBANK tvavagar (lotus): a4r stora vägens buffertar bara när den kan slås på (-2,3 MB delat minne).
- DOMAREN: ljusdomaren saknar tajthet (g1 vann i ögat trots -1,3) - lägg in ljusLag/latens med vikt före nästa arena.

## KLART 2026-11-08 kväll (arenan tvavagar körd i huvudchatten, f2 + g1 LIVE ea7bb71, rapport tools/natt/arena-2026-11-08-tvavagar/) - KÖR INTE IGEN
ARENA: ANALYSATORNS TVÅ VÄGAR (ägaren 11-08: 'lägg till arena till natten' + 'de får ge förslag på ändringar i delade analysatorn' +
   'arenan skall tydligt veta att vi vill ha två vägar i analysatorn, de kan gärna flytta mellan/återanvända saker/ta bort/lägga till osv.
   Målet är inte enbart snabbhet (iaf inte på långsamma, där är det hur bra den analyserar som borde ge högst poäng). Snabba vägen ger högst
   poäng om den utför samma uppgift eller bättre. Snabbare'). KÖRS EFTER 'TAKTMATNINGEN IN I LÅNGSAMMA VÄGEN' (nedan) - på den nya strukturen.
   ARKITEKTUREN DELTAGARNA SKA BYGGA MOT (står i varje deltagares brief): EN analysator, TVÅ vägar.
     SNABBA VÄGEN (huvudtråden, varje hop): det ljuset behöver direkt - nivå, band, kick/anslag, drop-flanken. Mål: SAMMA uppgift eller
       bättre, på kortare tid och med kortare latens.
     LÅNGSAMMA VÄGEN (workern, egen kärna): det dirigenten behöver - tempo, rutnätets fas/ettan, taktmatningen, sektioner, build/drop-
       struktur, låtgräns. Mål: att FÖRSTÅ låten så bra som möjligt; fart räknas bara som en gräns (workern ska hinna med).
     FRITT: flytta saker mellan vägarna, återanvända (t.ex. en temposökning i stället för två), ta bort dubbelarbete, lägga till nya
       signaler. Allt i src/ får ändras FRITT, även de delade filerna (analyser.ts, split.ts, slowWorker.ts) - ägaren 11-08: 'men vi
       skall ju få ändra? är väl hela meningen med arenan? sen får vi ju bara porta till lotus'. Ingen lotus-spärr, inga profilvärden
       krävs; domaren tittar inte alls på lotus (ägaren: 'domaren behöver inte kolla på det alls i detta läget'). Lotus portas EFTER arenan och döms i lotus egen bänk. fft.js byts inte,
       men hur/hur ofta den anropas får ändras.
   DOMAREN (byggs FÖRE körningen av nattagenten ur befintliga verktyg, tools/arena/tvavagar.py - inte domare.py ensam; skriv vikterna i
   filhuvudet och ändra dem inte under körningen):
     LÅNGSAMMA (poäng 0,6): analyskvalitet i % mot bas - tempo (tools/tempoMix.mjs + taktKorpus.mjs, korpus frozen6), ettan/gridfas
       (testDownbeat.mjs, natt.py:s gridfas), sektioner (sektionMatt.mjs/sektionStat.mjs mot facit), drop (dropFacit.mjs mot de inspelade
       facit-dropsen: träff, falska, insats->drop ms), låtgräns (boundaryBench.mjs). Gräns: workern ligger efter högst X hop i realtid
       (mät bas först, sätt X = bas + 1) annars DISK.
     SNABBA (poäng 0,4): huvudtrådens CPU per hop (node --cpu-prof eller process.cpuUsage, median av 5, % mot bas) + kick->ljus-latens
       (natt.py/ljusLag). SPÄRR 'samma uppgift eller bättre': antingen DMX-md5 identisk (dmxDump/dmxDumpMoment DUMP_MOMENTS=1, HELA
       filerna) ELLER ljusdomaren domare.py v3 (dynamik/koreografi/takt) >= bas -0,5 på holdout; sämre = DISK.
     BONUS I FINALEN (ägaren 11-08: 'lägg till bonus kanske till sista rundan, hur kan vi minska latens till workern?'): upp till +3
       poäng för kortare väg till och från workern, mätt med tools/feedRealtid.mjs (realtid 300 s, lang1107 + LABFX): hop efter när
       huvudtråden läser (bas a9a411b: 1 hop 67 %, 2 hop 17 %, >=3 hop 7 %; leveransfördröjning p50 0,05 / p99 0,44 / max 16,7 ms) och
       väckningskostnaden i huvudtråden (bas ~4 µs per hop). +1 per halvering av andelen >=2 hop efter, +1 om p99 halveras, +1 om
       väckningen halveras (max +3; sämre än bas på något av dem = 0 bonus). Idéer att pröva: Atomics.notify mer sällan / batchade
       record, workern väcks på det den behöver i stället för varje hop, tillståndsblockets layout, att det ljuset behöver från takten
       (ankaret) räknas fram i huvudtråden ur workerns senaste ankare + klockan (då spelar ett hops fördröjning ingen roll).
     ALLMÄNNA SPÄRRAR: fade-down aldrig snabbare, strobe max 3/s, inget mot vitt, inte mer ljus i snitt (domare v3:s regel).
     Holdout: lang1014 + lang-20261107T154200 i finalen (ingen deltagare ser dem före).
   REGLER: 8 agenter (skillen dmx-arena: runda 1, runda 2 med attacker, final + fusion, med tvavagar.py som domare), max två bänkar
   parallellt, budget enligt skillen. Inga worktrees/junctions (kopior i .arena/tvavagar/<id>/ med egen tsconfig som extends - MÄTFÄLLA
   11-08: `tsc --rootDir <annan> --outDir` med rootDir-fel emitterar ändå och skrev 126 .js i src/). VINNAREN: bit-identisk ljusdel =
   ren ersättning i koden; ändrat beteende = DMX-profilvärde (lotus av) som ägaren dömer i ladan; backup-tagg, commit med pathspec, ingen
   deploy, ingen push. Delad fil ändrad: analyser_shared.py --write + fynd 'DELAD FIL ÄNDRAD' i analysator-fynd.md (lotus morgonagent
   kopierar och kör pariteten). Bra långsam-väg-fynd som lotus kan ha nytta av: skriv dem som ÖPPNA förslag till lotus (lotus egen bänk
   avgör, de blir inte live på lotus av sig själva).
   PROFILEN PER FUNKTION (11-08, lang1107 + LABFX, hela filen): fft.js _realTransform4 27 %, beatFeed onsetStep 9,8 % + fullStep 5,9 %
   + fullScore 2,4 % + update 2,1 % (= ~20 %), analyser process 9,1 %, fastBandStep 7,7 %, bigStep 7,5 %, scoreEnv 5,8 %, dropStep 3,8 %.
   LEDTRÅD: både analysatorn (scoreEnv/alignScore) och taktmatningen (onsetStep/fullStep, alla tempon per hop) söker tempo - pröva om
   taktmatningen gör om arbete analysatorn redan gjort, eller söker oftare/bredare än ljuset behöver (svaret måste ändå bli bit-identiskt).
   ARENAN puls2 (D) FLYTTAS EN NATT TILL (en arena per natt).
TAKTMATNINGEN IN I ANALYSATORNS LÅNGSAMMA VÄG (ägaren 11-08: 'är det inte bättre att slå ihop till en analysator, bara att i den finns
   två olika vägar, den snabba och sen den som ger dirigenten information' + 'vi borde enkelt kunna lägga flagga på långsamma vägen som lotus
   inte använder'). TAGET 2026-11-08 DAGTID av huvudchatten (ägaren: 'kör igång direkt') - nattagenten: läs commit-loggen, gör inte om. GÖRS FÖRE ARENAN I NATT (arenan optimerar sedan den nya strukturen; räcker inte natten: arenan nästa natt).
   I DAG: src/beatFeed.ts (ladans egen löpande temposökning: onsetStep/fullStep/fullScore, ~20 % CPU) körs i HUVUDTRÅDEN varje hop
   (index.ts:199 beatFeed.update(frame, cfg, analyser)) fast det är långsam-väg-arbete; analysatorn kör redan tempo/gridfas/sektion i
   workern (DMX-profilen ANALYSER_SPLIT 'worker', split.ts SAB-ring + tillståndsblock, slowWorker.ts).
   GÖR: flytta taktmatningen in i analysatorns långsamma väg (workern), bakom ett nytt värde i DMX:s analyserProfile.ts (t.ex.
   BEAT_FEED: 'slow'); lotus profil saknar värdet = som i dag. Resultatet (cfg.beat: ankare, bpm, konfidens, ettan, coast) publiceras via
   tillståndsblocket och läses in i huvudtråden; nya kommandon motor -> analysator = flagga i recordet (se lotus-analyser-split-regeln),
   inte postMessage. BEVIS: (1) lotus: analyserParity.mjs 0 avvikelser med LOTUS-profilen; (2) DMX: DMX-md5 identisk mot före på hela
   lang1021 + lang1107 + lang1014, med och utan DMX_LABFX=1, dmxDumpMoment DUMP_MOMENTS=1 - i bänkens inline/synkrona läge; (3) splitProof-
   motsvarigheten för taktmatningen (worker mot inline, 0 avvikelser); (4) profil före/efter: huvudtrådens CPU per hop ska sjunka ~20 %.
   I realtid kan workern ligga ett hop efter: mät lagMs (analyserCost.split) i en realtidskörning på PC:n och skriv det i rapporten -
   ankaret är en tidpunkt, så ett hops fördröjning ska inte flytta slagen. Backup-tagg, ingen ratt utöver profilvärdet, ingen deploy.
KLART 2026-11-08 (dagtid, huvudchatten): a9a411b, backup-tagg backup/fore-taktmatning-slow-20261108. DMX-profilen BEAT_FEED 'slow' + slowHopFeedModule
   './beatFeed.js': split.ts TAKTVÄGEN (hop-ring + eget tillståndsblock), index.ts analyser.hopLane.feed(frame, cfg, analyser) i st f beatFeed.update;
   beatFeed.update(…, now) tar hoppets klocka (förr Date.now() på 9 ställen). BEVIS: (1) lotus analyserParity 0/562 500 hop x4 varianter + splitProof
   gammal=ny; (2) DMX-md5 36/36 identiska (3 filer hela x utan env/LABFX x dmxDump/dmxDumpMoment DUMP_MOMENTS=1; odelad gammal=ny, inline gammal=ny,
   inline gammal = riktiga workern i lås-steg ny; dumparna har nu DUMP_SPLIT=inline|sync|worker); (3) tools/feedProof.mjs worker mot inline 0/562 500 hop
   (cfg.beat, beatErr, tilliten, analysatorns rutnät, hela ramen), även gammal huvudtråd mot ny worker 0; (4) profil inline gammal: beatFeed.js 21,4 % av
   huvudtråden -> 0 i nya (16,2 % av workern); realtid PC 300 s lang1107+LABFX (tools/feedRealtid.mjs, analys+takt+effekter): huvudtråden 26,5 -> 22,0
   us/hop (-17 %); (5) workern efter vid hoppets läsning: 1 hop 67 %, 0 9 %, 2 17 %, >=3 7 %; taktvägens fördröjning p50 0,05 ms, p99 0,44 ms, max 16,7 ms,
   0 tappade. Slagen flyttas inte (ankaret är en tidpunkt); rutnätets ryck (~235/min, median 23 ms) når effekterna ~1 hop (2,7 ms) senare än förr.
   KVAR: verifiera på Pi:n (ARM, Node 24) - workerns kostnad 43 us/hop på PC:n (EMA), notify per hop. Lotus-morgonagenten kopierar de tre delade filerna
   (fynd i analysator-fynd.md); till dess vägrar deployspärren om lotus-kopian ligger bredvid. Ingen deploy.

## PRIORITET I NATT 2026-11-07 -> 11-08 (ägaren: '3 och 4 har mest prio') - GÅR FÖRE ALLT, I DENNA ORDNING
NATTEN 11-08 (nattagenten, inget deployat) - KOMMANDOT FÖR LADAN NU: `python tools\ladan.py --env DMX_LABFX=1` (de tio är kodens standard;
   ladan.conf blir bara LABFX). Bevisverktyg: tools/dmxDump.mjs <dist> <wav> (DMX-md5 per lampa; bygg gamla koden med tsc --outDir .arena/x/dist och jämför).
KLART 2026-11-08: A = d539915 (cal.gamma/cal.top per lampa i output.ts + server-sanering + UI 'Kurva'/'Tak %'; minLit/sameLightK i output; DMX-md5
   identisk; gamma 2,2 på lampa 2 ändrar bara lampa 2). KVAR av kontraktet: energins DMX-procent och uttoningens tidskonstant räknar med riggens
   referensgamma (GAMMA), och moment.ts/lab*.ts toV() importerar GAMMA - flytta om en lampa med annan kurva ska få exakt rätt energi.
KLART 2026-11-08: KVAR-delen av A = b0448b1 (tagg backup/fore-lampkontrakt-20261108): ingen gamma utanför output.ts - motorn/stunderna
   räknar i andel ljus, output.ts lampLevel/lampFadeK/keepLit/sameLight per lampa; ctx.fx bort. DMX-md5 identisk (lang1021 + lang1107, av/LABFX,
   med/utan stundcykel fest..lab5); cal.gamma 2,2 på lampa 2 ändrar bara lampa 2. Kontraktskommentarer + effects/README + ARKITEKTUR i nästa commit.
   Effekternas utseende (kulörbyten, motfärg, hysteres, FX_REN) är INTE lampanpassning (ägaren 11-08) - ligger kvar i effekterna.
KLART 2026-11-08: C = e03663c (backup-tagg backup/fore-tio-standard-20261108): alla tio standard, rattarna bort, ny kod utan env = gammal kod
   + tio env bit-identiskt (DMX-md5, lang1021 + lang1107). Kvar som ratt: DMX_LABFX. Bänkrattarna DMX_B_SUBW/B_LO_S/DROP_WIN_S läses fortfarande
   (nya standardvärden 0,25/0,25/1) - de hör till energilagrets bänkfamilj.
DELVIS 2026-11-08: B = PROV DMX_FX_REN=1 (vidga blandkulör, twin vandring var 8:e slag, ripple paret var 4:e slag): dynBench lang1107 sidoBlink
   0,8 -> 0,9/min, ofriv 0,6 -> 0,6, lang1021 oförändrad -> 'redo för ladan'. Sirenens motfärg = egen ratt DMX_FX_REN_SIREN: 0,8 -> 2,6/min
   (siren 61 blink) - kulörbyte på uttonande lampa. Behållna med skäl: upptakt släckta (ägarens 'såg likadan ut på alla lampor'), drift 4 s
   hysteres (32 kulörhopp/min i en lugn effekt - effektens fladder, inte diodens), inget vitt (smak).
KLART 2026-11-08 (huvudchatten, ägaren: 'ta bort gränsen, men spåra direkt'): cb7d841 RGB_SHARE-grinden bort (1-100 % rakt mot kalibreringen;
   blink 0,8/0,6 -> 0,8/0,5, studs oförändrade - grinden var INTE F:s orsak). F:s orsak spårad (DYN_STUDS): byter effekten kulör på en lampa som
   tonar ut fick den nya kulören den hållna nivån PER KANAL (röd 40 -> magenta 40+40 = dubbla ljuset; 9 av 17 studsar). Lagat i uttoningen
   (effects.ts, UTTONINGEN STIGER ALDRIG I LJUS: ny kulör får högst gamla kulörens ljus via output.ts sameLight): studs lang1107 0,35 -> 0,08,
   lang1021 0,37 -> 0,32, blink/ofriv/dynamik oförändrade. Kvar (lang1021 minnet/gallop): fallande cyan 40 -> 43 och håll = ett svagt nytt slag
   i effekten + MINSTA PÅ-TID, effektens utseende - inte lagat. EJ DEPLOYAT, ägaren dömer i ladan.
FÖRKASTAT 2026-11-08: F = DMX_FADE_NYKANAL (patch tools/natt/prov/fadenykanal-20261108.patch): (1) ny kanal på effektens nivå utan egen
   uttoning: studs 0,35 -> 0,35, sidoBlink 0,8 -> 2,2 (rå effekt fladdrar); (2) med egen uttoning från effektens nivå: studs 0,35 -> 0,29 men
   sidoBlink 0,8 -> 1,5, ofriv 0,6 -> 1,2 (dansparet 7 -> 24): den nya kanalen startar lågt, under utgångens 6 %-grind (RGB_SHARE) mot den
   hållna gamla kanalen, och tänds/släcks av grinden. Nästa försök: grinden i output.ts ska räkna andelen mot effektens nivå, inte den hållna -
   eller en kanal som tillkommer under uttoningen får RGB_SHARE-undantag. Lagas i output, inte i effekterna.
FRÅGA 2026-11-08: G ej byggt - stunden 'show' är omskriven till dramaturgi (c8acda8: mörkret/soluppgång/frys/orkestern/pianot/bollarna), akterna
   och HJÄRTAT finns inte längre. Förslag: provLook spelas som egen stund 'prov' (8 takter effekten, 8 takter show) eller som akt efter frysen.
FÖRKASTAT 2026-11-08: E = DMX_DROP_ON_BASS (patch tools/natt/prov/droponbass-20261108.patch, mätare tools/dropBas.mjs). FACIT: i 18 av 22 show-drops
   (lang1107 14, lang1014 7, lang1021 1) har basen (sub+kick) redan slagit an 20-77 ms FÖRE flanken - flanken är alltså ~50 ms SEN mot basen, inte
   tidig. Flank före bas > 150 ms: 4 av 22 (lang1107 79,8 s +360 / 315,1 s +181, lang1014 138,7 s +211; 94,3 s +45) ≈ ägarens '1 av 8'.
   Bästa varianten (anslag 8 dB/80 ms, 'redan där' inom 100 ms, vänta högst 1 s): 315,1 -> på basen (-21 ms), 94,3 -> -8 ms, de 17 rätta orörda,
   MEN lang1014 138,7 s blev minidrop: där ligger basen jämnt ~25 dB utan anslag (den är redan där) och väntan hittar inget. 'Basen på sin
   nivå' (inom 6 dB från långsam topp, rå eller 100 ms-glättad) räddade den inte. Nästa: 'basen redan där' = sub+kick över låtens basmedian
   (inte toppen), och mät om de 18 'sena' flankerna kan fyra på anslaget i stället (tajthet -50 ms på dropen, bara uppgången).
MÄTT 2026-11-08: I(a) LABFX i natt-bänken (live-labfx): sångaren väljs ALDRIG (korpus 0 %, mixar 0 s, kvällen -), sökljuset 0,6 % av korpus;
   minnet 189 s + dansparet 75 s av mixarnas 1200 s, korpus 4,9/3,9 %. Pris: korpus r 0,22 -> 0,16 (80 av 222 klipp ändrade), kvällen
   effektivt 28,3 -> 27,0, unika 70 -> 72, hör ihop 81 -> 84 %. Sångaren tävlar i 'lugn'-poolen utan företräde vid !hasBeat - ägarens
   användningsfall (okänd takt) är inte byggt i dirigenten. Nästa: dirigenten tar sångaren när takten är okänd (H), bänka på lugnt material.
D (arenan puls2) KAN KÖRAS NÄSTA NATT: C är KLART och json-bevisad; basenv.txt = DMX_LABFX=1 (det enda som är live utöver koden).
A. KONTRAKTET + KALIBRERINGEN PER LAMPA (punkt '4'): GAMMA-läckorna ur effects.ts (E_MIN_LIT, kulörtoningen) till output.ts, sedan gamma och
   tak per lampa i cal (standard 1,6/0,95) + server.ts-saneringen + UI:ts kalibreringsflik. Json-identiskt bevisat. Se 'MÅLET MED KONTRAKTET' nedan.
B. EFFEKTERNAS DIODANPASSNINGAR BORT (punkt '3'): provratten DMX_FX_REN, mät med RGB_STRICT. Se 'ÄGAREN IGEN' nedan.
C. Om tid finns: de tio proven till standard (avsnittet nedan). Görs C inte i natt: nästa natt FÖRST.
D. ARENAN puls2 FLYTTAD TILL NÄSTA NATT (kräver C KLART). Kör den inte i natt.
F. STUDSEN I SLUTET AV FADEN (ägaren i ladan 11-07: 'när en effekt fadar en färg så kan den hacka i slutet av fade, snabbt öka ljusstyrka'
   + 'har varit lika innan också'), efter A/B. Mått: dynBench fadeStudsMin/studsLook (ny 11-07, DYN_STUDS=1 skriver exempel) - lang-20261107T154200
   med de tio: 0,27/lampa/min (eko 3, backbeat 3, slagga, hiss, rave, siren). ORSAK i hälften: effekten byter kulör på en lampa som TONAR UT;
   uttoningen (effects.ts steg 2, lampLvl * fadeK) lägger den gamla nivån på den NYA kulören -> en ny diod tänds direkt på hela uttoningsnivån
   (eko 135,8 s: R 42 tonar, B tänds på 40 = röd -> magenta, dubbelt ljus). Lagning i MOTORNS UTTONING (inte i effekterna): kanaler som
   lyste tonar exakt som i dag; en kanal som tillkommer under uttoningen får effektens egen nivå, inte den hållna. Låst: ingen fade blir
   snabbare för en kanal som lyste. Provratt DMX_FADE_NYKANAL (osatt = identiskt), mät fadeStuds + sidoBlink + takt/sprid, 'redo för ladan'.
   Resten (backbeat/rave) = effektens nästa puls som startar några rutor tidigt - lista, laga inte.
G. SHOWEN SOM PROVSCEN (ägaren i ladan 11-07: 'det kan vara ett sätt att även testa framtida effekter' + 'nu har det varit svårt när en eller
   två effekter uppdaterats, men jag vet inte när de spelas'). Stunden 'show' (src/moment.ts, 24db60d, POST /api/moment {moment:'show'})
   är en programmerad koreografi 8 akter x 8 takter. Bygg AKT 9 'PROVET': efter HJÄRTAT (= signalen) spelar den RIKTIGA effekten
   cfg.provLook (en effekt-key ur registry.ts) i 8 takter genom motorns vanliga väg (steg 1-3, samma energi/uttoning/kalibrering), sedan
   börjar showen om. Sätts med POST /api/moment {moment:'show', provLook:'<key>'} (server.ts sanerar mot registret; okänd/tom = ingen akt 9).
   Nattagenten sätter provLook till den effekt den ändrat (skriv det i rapporten: 'starta showen, akt 9 = <effekt>'). Fest orörd (w = 0),
   strobe/rök som effekten själv. Efter A/B/E/F.
H. SÅNGAREN SOM RIKTIG EFFEKT (ägaren i ladan 11-07 om showen: 'den som kör nu är grym' + 'effekten sångare är ju perfekt om takten blev
   okänd pga inte mycket bas och takt'). Förlaga: src/moment.ts showTick, grenen SÅNGAREN (281086d): EN lampa, ljusstyrkan = röstbandet
   0,25 lowMid + 0,5 mid + 0,25 highMid glättat 60 ms över ett krypande golv; ny fras (rösten åter efter >= 350 ms) = ny lampa (aldrig samma
   två gånger i rad) + ny kulör. Gör den till en effekt i registry.ts som dirigenten väljer när TAKTEN ÄR OKÄND (!hasBeat) och/eller i lugna
   partier (break/intro, låg bassline) - ägarens användningsfall. Effekten ger bara 0-100 % (kontraktet). Provratt DMX_SANGARE (osatt =
   identiskt), mät hur ofta den väljs och att takt-looks inte trängs undan när takten finns. Efter A/B/E/F.
I-STATUS 11-07 18:55: ägaren 'jag vill lägga till dom' -> 1-4 BYGGDA OCH LIVE som provratt DMX_LABFX=1 (src/effects/sangare.ts,
   dansparet.ts, minnet.ts, sokljus.ts + registry/fit/Mode/SPREAD_SKIP; ladan.conf har elva rattar). dynBench lang-20261107T154200 med de tio:
   blink 0,7 -> 0,8/min, dirigenten väljer minnet/dansparet i refrängerna (sångare/sökljus kräver lugna partier - inspelningen har nästan inga).
   KVAR för natten: (a) bänka sångaren/sökljuset på material MED lugna partier (korpus/ladan-1101) och visa att de väljs; (b) 5 (reprisen) och
   6 (fråga-svar i duel/eko) enligt nedan; (c) ägarens dom i ladan -> standard (ratten bort, som de tio). Dagens rad i C blir elva rattar.
I. LABBETS FAVORITER IN I FESTSHOWEN (ägaren i ladan 11-07: 'effekter är klart för kvällen. Lägg till de vi tyckte var bra, och kör sen
   vanliga vägen'). Kvällens experiment ligger som stunder i src/moment.ts ('show') och src/lab.ts-lab5.ts ('lab'..'lab5'), POST /api/moment.
   Gör varje favorit till en RIKTIG EFFEKT i src/effects/ + registry.ts som dirigenten väljer på sitt läge, enligt kontraktet (effekten ger
   bara 0-100 %, inget om dioderna) och riktmärket: 'tänk fest, ljuset skall hjälpa dom som dansar att dansa i takt'. En provratt per effekt
   (osatt = identiskt), bänka (dynBench blink/studs/fladder + domare v3), 'redo för ladan'. Ägarens domar, i ordning:
   1. SÅNGAREN - 'klockren, vi behåller den' (= uppdrag H, förlaga moment.ts showTick + lab.ts singer): lugnt / okänd takt; avbryts DIREKT
      när basen kommer (kick > 0,55 eller baskropp + musik på, 1,2 s) - 'avbryt sångaren så fort hög bas aktiveras'.
   2. DANSPARET - 'denna är bättre' (lab4.ts dansparet): refräng; två ljuspunkter i motfärger, ett steg per slag (STEPS), byter plats varannan takt.
   3. MINNET - 'jag gillar denna' (lab.ts memory): refräng; improviserat lampmönster per slag i första refrängen, EXAKT samma i nästa;
      slagens styrka ur kick + baskropp ('saknade att lamporna körde på energi'). Kräver låtgräns-nollställning (ny låt = nytt minne).
   4. SÖKLJUSET - 'nice' (lab2.ts sokljus): lugnt; en stråle byter lampa varje takt (300 ms glid), virveln blinkar raden kort i strålens färg.
   5. SÅNGAREN + DROPENS SLOW MOTION varannan sekund i lugna partier - 'nice' (lab.ts, calmSwap): reprisen av dropens 4 s i kvarts fart.
   6. FRÅGA-SVAR - 'ok, men tror vi har den' (lab2.ts fragasvar): förbättra duel/eko med 'samma rytm två takter senare på andra sidan' i st.f. ny effekt.
   AVVISAT (bygg inte): månen ('ingen känsla' - drift utan händelse), dragkampen i lugna partier ('passar inte'), polyrytm 3:4 och explosioner
   på minidrops ('tappar takten'), showens första version ('lik de andra effekterna'). Ej dömt: kanon, klangfärg, glöd, domino, förväntan,
   spänningen, målningen, karusellen, uppladdningen, lab5 (gunget/danssteget/virveln/hoppet/stjärnfall).
   KVÄLLENS BÄNKLÄXA: kulörbyte på en TÄND lampa = diodblink (lab2 67 -> 1,7/min när byten flyttades till takt/varv eller mörk lampa).
   Ordning: efter A/B (ägarens prio). Stunderna show/lab* får ligga kvar som provscen.
MATERIAL 11-07 kväll: tools/ladan-2026-11-07/lang-20261107T154200.wav (10 min, ladan 16:42 med ALLA TIO proven live, ingen ägarmarkering;
   analysatorn 11 drops: 10,4 / 101,7 / 220,2 / 258,7 / 340,7 / 384,1 / 449,5 / 516,6 / 530,6 / 557,5 / 585,3 s). Används i E (flank -> bas)
   och som FJÄRDE fil i arenans kontrollmängd (tools/arena/bank.py HOLDOUT: lang1107) - aldrig som bänkfil för deltagarna.
E. DROPEN FYRAR PÅ BASEN (ägaren i ladan 11-07: 'om det är en drop, att det också måste vara djup bas' + 'ibland vid drop nu bara energin
   går upp så lyser den DROP, men själva basdropen är 500 ms senare'). NY FORM (går före texten nedan): flanken ARMERAR, DROP fyrar på första
   tunga basanslaget (kickband/eBass-anslag, mät vilket) inom ett fönster (~1 s, bestäm med facit); ingen bas i fönstret = minidrop.
   Mät per drop i facit: tid flank -> basanslag (ägaren: ~500 ms), hur många av kvällens 59 som fyrar före basen, och efter ändringen
   fel i ms mot basanslaget (målet ~0 +- 30 ms). Uppvärmningsfällan/break: basen kan ligga högt före (1/11 ~71 s) - då räknas anslaget, inte nivån.
   ÄGAREN: 'kanske 1 av 8 drops som den fyrar för tidigt' -> de 7 rätta får INTE fördröjas: har flanken redan bas (basanslag inom +-30 ms)
   fyrar den direkt som i dag; BARA flank utan bas väntar på anslaget (högst ~1 s, sedan minidrop). Bevis: ändrade drops <= ~15 % av alla,
   ingen drop som redan satt på basen flyttas mer än 0 ms. Mät andelen 'flank före bas > 150 ms' i facit och jämför med ägarens 1/8.
   Provratt DMX_DROP_ON_BASS (osatt = identiskt). Ursprunglig text:
   DROP KRÄVER DJUP BAS, om tid finns efter A/B: i stepDrop
   (effects.ts, DMX:s egen - INTE delade analysatorn) får efterkontrollen ett andra krav: basbandet ska ha stigit mot nivån före dropen,
   annars minidrop. Bestäm band (kick 60-120 / sub 20-60 / båda) och tröskel MED FACIT, inte gissning: dropFacit.mjs (19 markerade),
   kvällens 59 drops (dag-20261107-drop.md), tools/ladan-2026-11-07/lang-*.wav + ägarens markeringar (.events.json). Fälla: basen kan redan
   ligga högt före (1/11-inspelningen, dropen ~71 s på taket) - mät höjningen relativt, och visa per drop: före/efter i dB, dom gammal/ny,
   facit. Provratt DMX_DROP_BASS_DB (osatt = identiskt). Mål: färre falska drops, ingen riktig drop tappad. 'Redo för ladan'.
Bänka A/B med de tio rattarna satta som env (KICKREGN_PAR, BUILD_TOPP, BREAK_HOLD_MS=20000, DROP_LAND_CAP=0.9, DROP_LIFT_FLOOR=0, DROP_WIN_S=1,
B_SUBW=0.25, B_LO_S=0.25, BASGANG=1, RGB_STRICT=1) = det som är live. Deploya aldrig; 'redo för ladan' med hela kommandot (tio + nytt).

## Från kvällen 2026-11-07 - GODKÄNT I LADAN: FYRA PROV IN I KODEN (ägaren i ladan: 'godkänt' x3 + 'perfekt'; går före allt annat)
LIVE sedan 15:55-16:10 (Pi 10.171.211.218 via hotspot, PC 10.171.211.53), ladan.conf = KICKREGN_PAR=1, BUILD_TOPP=1, BREAK_HOLD_MS=20000,
DROP_LAND_CAP=0.9, DROP_LIFT_FLOOR=0, DROP_WIN_S=1, B_SUBW=0.25, B_LO_S=0.25, BASGANG=1. Ägaren godkände i tur och ordning (a) BREAK_HOLD,
(b) drop-trion, (c) SUBW+LO_S, (d) BASGANG (arenans vinnare; 'perfekt'), och (e) KICKREGN_PAR + BUILD_TOPP ('låt båda vara i koden'), och (f) RGB_STRICT=1 (f386ddb, live 16:40: 'mycket bättre, har inte sett något ännu';
   'jag skiter i om en färg blir mer gul eller orange').
1. Gör (a)-(f) till KODENS STANDARD (RGB_SHARE 0,06 blir en konstant) och ta bort rattarna (feedback-ingen-opt-in / kodstädningen): backup-tagg först, ersätt i koden,
   gamla grenen bort. BASGANG: a8-looksens nya formler blir de enda; a7:s spridning (SPREAD_D/SPREAD_SKIP) blir standard.
2. Bevis: ny standard UTAN env = json-identiskt mot `tools/arena/bank.py <mapp> --bas` med de nio rattarna satta (dvs. dagens ladan).
3. tools/ladan.py: kommandot efteråt blir `python tools\ladan.py` UTAN --env (ladan.conf töms; alla nio är standard).
   DEPLOYA INTE - skriv 'redo för ladan' med kommandot; ägaren deployar vid nästa besök (riggen kör redan samma ljus via ladan.conf).
4. .arena/<nästa körning>/basenv.txt: TOM när (a)-(f) är standard (minnet feedback-arena-domaren-basenv).
5. Markera KLART här.
KLART 2026-11-08 (nattagenten): 1-4 = e03663c, json-/DMX-identiskt bevisat; ladan-kommandot `python tools\ladan.py --env DMX_LABFX=1` (LABFX = elfte, utan dom). Ej deployat.

ARENA: resten av looksen ska bära basgången (ägaren 2026-11-07 kväll: valde detta som nattens arenafråga; EFTER punkt 1-5 ovan)
- Bakgrund: arenan puls1 (tools/natt/arena-2026-11-07-puls1.md) skrev om de 5 mest spelade looksen (tryckvåg, gallopp, varannan, duell,
  tvilling: styrkan ur ctx.bassBody, rutnätet bara vem/när, uniforma punch/kickEnv-mattor bort). Övriga looks får bara a7:s spridning
  (SPREAD_D dämpar alla utom ledaren mellan basslagen). Frågan: ge ÖVRIGA looks basgången på riktigt - styrkan ur basen, olika saker på
  olika lampor, mörkt mellan slagen - så att hela showen blir mer lik en programmerad dansgolvsshow, utan mer ljus i snitt.
- Kör skillen dmx-arena: körning `.arena/puls2`, 8 deltagare, basenv TOM (alla nio är standard efter punkt 1; kör inte arenan om punkt 1
  inte är KLART och json-bevisad - skriv varför). Uppgiften från tools/arena/MALL-uppgift.md, med frågan ovan; tillåtna filer som i puls1.
  Deltagarna ska först mäta VILKA looks som spelas och hur mycket (a8 i puls1 hade perlook.py/ana.py i .arena/puls1/a8 - får läsas) och
  rör inte de fem som redan är omskrivna. Strategikorten ska vara olika mekanismer.
- Efter runda 1: steg 4b (final på kontrollmängden för topp 3 + EN fusionsagent, budget 4 bänkar, med en variant per delkombination).
  Vinnaren = högst holdout-poäng utan DISK; läs vinnarens diff mot de låsta reglerna själv.
- Vinnaren blir provratt (osatt = json-identiskt, satt = json-identiskt mot vinnarens mapp, båda bevisade med bank.py) + 'redo för ladan'.
  DEPLOYA ALDRIG. Rapport tools/natt/arena-<datum>-puls2.md. Markera KLART med vinnaren och poängen.

DIODFLIMMER - DELVIS LÖST 11-07 kväll av RGB_STRICT (f) ovan (orsaken: bikanalen skalades in i diodens dödzon + kulörtoningens svans 0/1
av 255); kvar i bänken: siren 4 (kulörbyte på uttonande lampa) + gallop 2 korta blinkar/10 min - ta dem bara om tid finns.
PRINCIP (ägaren 11-07: 'effekterna skall ju inte veta något om hur mina specifika lampor är mappade. Det skall ju göras i output'): allt som
beror på dioderna (tändpunkt, dödzon, när en kanal syns) lagas i src/output.ts (kalibreringen), ALDRIG i effektfilerna - siren ändras inte för
flimrets skull. Minsta på-tid per färgkanal (CH_MIN_ON_MS i effects.ts steg 2) räknar på effektens värden, inte diodens - flytta den till
output.ts som diodens på-tid (json-identiskt bevis) om tid finns.
KONTRAKTET (ägaren 11-07: 'effekt skall bara justera hur mycket 0-100 % kanaler skall lysa och inte veta något annat'): effekterna OCH motorns
steg 1-2 ger R/G/B 0..1 per lampa; gamma, tändpunkt, tak och dödzon finns BARA i output.ts. Läckor i dag: effects.ts importerar GAMMA för
E_MIN_LIT (minsta tända nivå = 'gammans första DMX-steg') och kulörtoningen (rad ~564, ljusstyrka efter utgångens gamma). LÅG PRIORITET, sist:
flytta dem till output (json-identiskt bevisat). ÄGAREN IGEN: 'effekter skall ju inte justera lamporna' - effekternas DIOD-ANPASSNINGAR
(lista alla: vidga grannkulör i st.f. blandkulör 11-02, upptakt släckt 'för att 6 % syntes som 17 % efter gamma/tändpunkt', kulörbyte bara per
fras i siren/twin/ripple/drift 'för diodblinket', mm. - grep 'diod'/'tändpunkt'/'gamma' i src/effects/) ska BORT ur effekterna: varje effekt
gör det den är tänkt att göra i 0-100 %, output (RGB_STRICT) tar dioderna. Bygg som EN provratt DMX_FX_REN=1 (osatt json-identiskt), mät
dynBench sidoBlink/ofrivBlink med RGB_STRICT (får inte stiga mot RGB_STRICT ensam - stiger den: det som blinkar lagas i output.ts, inte i
effekten), 'redo för ladan'. UNDANTAG: 'inget vitt' är ägarens smak (vitt blixtrade), inte en diodanpassning - behåll.
MÅLET MED KONTRAKTET (ägaren 11-07: 'köper jag andra lampor vill jag bara kalibrera dom, och det skall användas av output'): en ny lampa =
kalibrera i UI:t, inget annat. Finns per lampa i dag (config.json fixtures[].cal, server.ts sanerar, UI-slider/stegtest/walk-test):
on, onR/onG/onB/onW, full. GEMENSAMT i dag och ska bli PER LAMPA i cal: gamma (output.ts GAMMA 1,6) och taket (MAP_TOP 0,95) - standard
1,6/0,95 när fältet saknas = json-identiskt för ladans fyra. Förutsättning: GAMMA-läckorna i effects.ts (E_MIN_LIT, kulörtoningen) bort först,
annars blir motorns minsta nivå fel för en lampa med annan kurva. server.ts-saneringen + UI:ts kalibreringsflik får fälten. Bevis: json-identiskt
utan fälten; med cal.gamma 2,2 på EN lampa i bänken ändras bara den lampans DMX. Gamla texten:
(ägaren i ladan 11-07: 'ibland när en kanal R/G/B lyser så flimmrar fortfarande ibland en av de andra lite'; EFTER arenan,
bara om tid finns): dynBench lang1021 med de nio: sidoBlink 0,1/min (siren 2) utan BASGANG, 0,5/min med (gallop 7 - ALLA vid 221,7-221,9 s:
kulörbyte mitt i uttoningen, bikanalen glider 30 -> 2 -> 30 kring tändpunkten 16). Samma mekanism som 11-02 (twin/pendel/backbeat-svansen,
siren-bytet). Gallopps avmättnad (1 - punch*0,3) provad som orsak: ingen effekt, backad. Förslag att BÄNKA (opt-in, standard identiskt):
minsta AV-tid 100 ms för en färgkanal medan lampan är tänd (spegling av färgkanalens minsta på-tid), eller hysteres på tändpunkten för
bikanaler. Får inte röra uttoningen eller fade-down; mät sidoBlink/ofrivBlink + takt/sprid. Redo för ladan om det håller.

## DAGKÖRNINGEN 2026-11-07 MED TRE AGENTER (ägaren: 'kan man få takten att följa själva basrytmen bättre (energilagret)' + 'efter drop ... taket 95 %, men golvet 70 % dödar dynamik' + 'målet är inte mer ljus överlag, utan att takten syns bättre'; INGET deployat, inget standard ännu)
Provrattar i koden (osatt = json-identiskt, verifierat: dag-baslinje = nattens golv-av/hold-av): 99b1d53, e86932f, 88a3ec7. Rapporter: dag-20261107-rytm.md / -drop.md / -tillit.md.
1. TAKTEN EFTER DROPEN (dag-20261107-tillit.md): DMX_BREAK_HOLD_MS=20000 - syntetiska break 4/8/16 s (tools/breakSyntet.py) takt85 4,49 -> 0,26 s; nattens
   'kostnad' i dropsprång var brus (hop-förskjutning 0,40-0,50); kvällen unika 70 -> 66 är verkligt men kommer av ANALYSATORNS bpm 0 mitt i full musik
   (183 s av kvällen, 16 episoder 7-18 s) som hållet täcker. TRUST_UP förkastat (falsk tillit), TRUST_LEAK_MS verkningslös (läckan multipliceras per hop).
2. EFTER DROPEN (dag-20261107-drop.md): BUGG - efterkontrollen kräver eSm >= 1,15 x före + 0,02 och 'före' >= 0,85 i 53 av 59 drops -> omöjligt, lyftet släpps
   efter 0,6 s i ~9 av 10 drops. DMX_DROP_LAND_CAP=0.9 + DMX_DROP_LIFT_FLOOR=0 + DMX_DROP_WIN_S=1 (basfönstret ankras om på refrängen i stället för golv):
   kvällen drops med lyft 6 -> 49/59, ljus mot refrängen 1,04 -> 1,17, monotona 11 -> 3, puls/slag 0,31 -> 0,34, slag som når taket 38 -> 52 %.
   Pris lampspr pop -1 % (dalarna mörka på alla lampor samtidigt). Taket är redan 1 (= 95 %) under lyftet. Minidropens golv: behåll 1.
3. TAKTEN I ENERGILAGRET (dag-20261107-rytm.md, mått tools/rytm.py): DMX_B_SUBW=0.25 + DMX_B_LO_S=0.25 (kickbandet väger mer, dalen följer fortare):
   lang1021 rA +0,025, slagK 0,295 -> 0,312, ljusLag t90 40 -> 25 ms, ej släckt längre (mörkret hamnar mellan slagen). Pris lampspr pop -6 %, mega -2 %.
   Alternativ SUBW 0.25 + CURVE 4. FX_FLOOR förkastat (inte orsaken), E_NORM_S förkastat, mer sub sämre (lotus-fyndet gäller inte här).
   HUVUDFYNDET: energin följer basen bra (r 0,69-0,83) men ljuset följer energin svagt (r 0,35-0,54) - EFFEKTERNAS mönster styr ljuset. Ska basgången
   kännas i ögonen på riktigt är nästa steg i effekterna (vilka effekter följer basen, rytm.py per look), inte energilagret.
4. EFFEKTERNAS PULS UR BASEN (runda 3, 69d906c): låst takt gav effekternas puls (c.heart/beatPulse/kickEnv) ur RUTNÄTET och stängde av punchens
   per-slag-del - basgången nådde aldrig effekterna. DMX_FX_BASS=1 + DMX_FX_BASS_PUNCH=0.5 (ovanpå SUBW 0,25 + LO_S 0,25): lang1021 rA 0,190 -> 0,265,
   rK 0,206 -> 0,272 (dagens största vinst), dynSet ljusSteg 2,02 -> 2,39, fladder 0, refrängen starkare (1,73 -> 1,82). Pris lampspr pop -8 % / mega -4 %,
   dropsprång hög -0,02. Bandsvepet: bara sub (~lågpass 60 Hz, lotus-värdet) SÄMST, bara kick (60-120) bäst för takten, 0,25 kompromiss. PUNCH 1 = 'allt lyser'-risk.
ÖGONPROV I LADAN (ägaren, en sak i taget, i denna ordning): (a) BREAK_HOLD, (b) drop-trion, (c) SUBW 0,25 -> + LO_S 0,25, (d) + BASGANG 1 (arenans vinnare). FX_BASS UTGÅR (DISK i arenan, ljus +4,6 %). Godkänt = in i koden + ratten bort.
Fortfarande live och utan dom: DMX_KICKREGN_PAR=1, DMX_BUILD_TOPP=1.
5. DMX-ARENAN puls1 (skillen dmx-arena, tools/arena/, körningen i .arena/puls1 - gitignorerad): runda 1 med 8 agenter, domare v3 + --live-kick:
   a8 (effekterna själva: styrkan ur c.bassBody) +13,7, a1 (beatFrac på basanslaget, jitter 75 -> 33 ms) +6,2, a7 (ljusaste lampan leder) +4,8,
   ref FX_BASS DISK (ljus +4,6 %). FINAL på kontrollmängden: a8+a7 (fusion-b) +14,1 vinner, a8 +13,3; allt med a1 föll (överanpassat).
   VINNAREN = provratt DMX_BASGANG=1 (osatt json-identiskt mot bas, satt json-identiskt mot fusion-b). Rapport: tools/natt/arena-2026-11-07-puls1.md.
   MÄTFÄLLA 52 IGEN: dynBench.mjs/dynSet.py matar INTE registerKick (kickboosten statisk) - rytm.py har nu --live-kick, dynSet saknar motsvarande.
   NATTAGENTEN: lägg --live-kick i dynBench (opt, standard oförändrat) och notera skillnaden i dynamik.md.

## Från eftermiddagen 2026-11-04 - HIGH NR 3+ FÅR NÄSTA LOOK (ägaren: 'ja, låt nattagenten pröva b i natt'; går före allt annat)
Bakgrund: look-taket förkastat i dag (31ac4a9, se KLART nedan). Diagnosen: tryckvags 36 % i megamix är MANUSETS ÅTERSEENDE - high kommer
  tillbaka och tar samma look igen (effects.ts manus keep ~rad 830-840, manusHist rad 617/968), inte långa sträckor.
1. PRÖVA (b): när samma sektionsnyckel kommer tillbaka för 3:e gången (eller fler) i samma låt får den NÄSTA look ur manusHist/pickLook
   (minst spelad som passar), inte sektionens första. 1:a och 2:a gången oförändrade (återseendet ska bestå - refrängen känns igen).
   Pröva gärna varianten "från 4:e gången" som andra punkt. Rör inte drop-hold, duel eller look-taket (förkastat).
2. Döm mot SAMMA baslinje som i dag (looktak-av / json-lik): mega lookTime tryckvag (ner från 36 %), återseende (får sjunka lite, inte rasa),
   hör ihop, byten/min, korta < 8 s, ljusLag 90 %, dropsprång och lampspr (FÅR INTE FALLA - det var det som fällde taket).
   Bevisar det sig: in I KODEN som standard (ingen env-flagga), backup-tagg backup/fore-highvarv-20261104. Annars backa + spara patch + siffror.
   Deploya inte.
3. Tryckvags kanter först efter detta, mot den nya baslinjen.
KLART 2026-11-04 kväll (nattagenten): (b) BEVISAT från 4:e gången -> I KODEN som standard e03a2f4 (HIGH_VARV 4, ingen flagga, tagg
  backup/fore-highvarv-20261104, EJ deployat). Varv = gången nyckeln 'high' kommer i låten (räknas i switchLook när nyckeln byts, nollas på
  låtgräns); varv >= 4 och inte drop: minst spelad ur manusHist (utom manusets och nuvarande), annars ny ur poolen. natt --snabb, av json-lik looktak-av:
  mått              av      3:e+    4:e+ (standard)
  mega tryckvag     36 %    19 %    21 %
  mega lampspr      83      74 <-   88
  mega dropspr L/H  0,37/0,44  0,38/0,50  0,36/0,50
  mega r · kick     0,12 · 184  0,12 · 160  0,17 · 187
  ljusLag 90 % p/m/1021  15/35/40  15/15/35  15/15/40
  kvällen återseende 78 %  59 % <-  65 %;  hör ihop 84/84/81;  korta <8 s 15/16/16 %;  byten/min 2,67/2,72/2,67;  pop oförändrad med 4:e+.
  Dirigenten megamix: låt 1 high varv 5/6/7 = tryckvag/gallop/tryckvag, låt 2 frasraknare/sidokedja/frasraknare - växlar mellan låtens refränglooks.
  PRIS: återseende -13 pp (kvällen), dropsprång lugn -0,01. Ägarens öga avgör; backa = git revert e03a2f4.

## Från förmiddagen 2026-11-04 - TAK FÖR EN LOOK I STRÄCK (ägaren: 'ja, låt nattagenten pröva det i natt'; går före allt annat)
Ägaren frågade 'kör den alltid tryckvåg?': megamix 0-600 s tryckvag 218 s (36 %), sidokedja 121, gallop 112 (natt/2026-11-04.json lookTime);
  pop är spridd (backbeat 118, eko 102, drumkit 86, tryckvag 65). Orsak: LÅTMANUS byter bara vid sektionsgräns/build/drop (effects.ts ~rad 309,
  860 manus keep) och megamix första 5 min är nästan bara high -> samma look ligger kvar i långa high-sektioner/återseenden.
1. PRÖVA ETT TAK: en look får spela högst ~60 s i sträck (pröva 45/60/90 s, på slaget/frasgräns så bytet sitter musikaliskt); sedan nästa bästa
   ur samma pool (pickLook, minst spelad). Återseendet ska bestå: samma refräng som kommer tillbaka får gärna börja i sin look - taket gäller
   tid i sträck, inte vilken look som väljs. Drop-hold (high efter drop) och duel rör du inte.
2. DÖM PÅ: megamix lookTime (största andel ned från 36 %), kvällens hör ihop/återseende/byten/min (inga fler korta looks <8 s), ljusLag 90 %
   och dropsprång/lampspr (får inte falla). Bästa takvärdet byggs in I KODEN som standard (ingen env-flagga, ägarens regel; backup-tagg
   backup/fore-looktak-20261104) om det bevisar sig - annars backa och rapportera siffrorna. Deploya inte.
3. Tryckvags kanter (NÄSTA från natten 11-04) först efter detta, och mät dem mot takets nya baslinje.
KLART 2026-11-04 kväll (nattagenten, FÖRKASTAT - koden backad, patch tools/natt/prov/looktak-20261104.patch, tagg backup/fore-looktak-20261104):
  tak i sträck inom sektionen (byte på sektionens taktraster, pickLook minst spelad, manuset behåller sektionens första look). natt --snabb, av json-lik baslinjen:
  tak       av      90 s    60 s    45 s
  mega tryckvag 36 %   36 %    34 %    31 %     (mega längsta 73 / 73 / 60 / 46 s, looks 13/13/14/17, tak-byten i mega 0/0/1/5)
  mega lampspr  83     83      73      75   <- FALLER (kravet 'får inte falla'); mega dropsprång hög 0,44/0,44/0,49/0,51, kick->ljus 184/184/149/152, r 0,12/0,12/0,22/0,21
  kvällen hör ihop 84/86/84/88 %, återseende 78/77/74/74 %, korta <8 s 15/15/14/14 %, byten/min 2,67/2,80/2,91/3,16; ljusLag 90 % oförändrat 15/35/40 alla.
  DIAGNOS: tryckvags 36 % är INTE långa sträckor (bara 1 sträcka > 60 s i megamix) utan MANUSETS ÅTERSEENDE - high kommer tillbaka och tar tryckvag igen
  (och mega 0-300 s är nästan bara high). Ett tak kan därför bara ta ~5 procentenheter. Lampspr faller för att taket/kaskaden byter sidokedja -> motor.
  NÄSTA (ägarens val): (a) 45 s ändå (målet + hör ihop + drops upp, lampspr mega -8); (b) angrip återseendet: high nr 3+ i samma låt får nästa i manusHist
  i stället för första looken; (c) låt det vara. Tryckvags kanter (punkt 3) ej påbörjade - baslinjen är oförändrad.

## Från förmiddagen 2026-11-02 - DAGKÖRNING (ägaren på jobbet: 'kan vi inte sätta igång agent nu'; går före allt annat)
Ordning: (1) HYRKITET 2+3 (startlistan nedan: virvel, upptakt, blixtnedslag, glimt, kickregn, glesna; rum i party/snap/mullra/rulle) - 4 lampor
bit-identiskt; (2) BRÖLLOPSLÄGET (avsnittet nedan, steg 1-5). Hoppa över steg 3 'en idé' och tajthetsavsnittet i dag - baslinjen räcker med
--snabb efter varje commit. Väntar på ägaren (rör inte): siren/twin-blinket i motorn, SECTION_DROP_HOLD.
KLART 2026-11-02 (dagkörningen): hyrkitet 2+3 + bröllopsläget 1-5 byggt, ej deployat - se KLART-raderna i de två avsnitten nedan.

## Från kvällen 2026-11-01 (sist) - BRÖLLOPSLÄGET: MIDDAG I PARETS FÄRGER + KNAPPAR FÖR KVÄLLENS STUNDER (ägaren: 'ja'; EFTER diodblinken och hyrkitet nedan)
Varför: ett bröllop är ~70 % middag/tal - i dag står showen och väntar på dansmusik. Det här gör kitet till en bröllopsprodukt.
Det ägaren sagt ja till: en PLAN + byggt bakom knapparna; standardläget (Fest) ska vara BIT-IDENTISKT med i dag (natt --snabb json-lika).
1. LÄGET 'stund' I MOTORN: nytt cfg.moment: 'fest' | 'middag' | 'tal' | 'forstadans' | 'tartan' (standard 'fest' = dagens show, orörd).
   - middag: stilla ljus i parets färger (cfg.themeColors, 1-3 av de SEX rena kulörerna - lamporna är RGB-kluster, blandade kulörer blir
     grumliga, se hsv-snappningen), varje lampa sin färg, långsam andning (~8-12 s) och nivån följer musikens volym MJUKT (ingen takt,
     inga drops, ingen rök, ingen strobe). Tak ~50 % av mastern.
   - tal: allt stilla och dämpat (~25 %), en färg, ingen musikkoppling alls (talarens röst får inte pumpa ljuset).
   - forstadans: varmt (röd+grön = gul/amber om det inte blir grumligt, annars parets första färg), mittlamporna (c.lamp) högre, kanterna
     svaga, långsam andning på frasen - INTE takt/drops. Rök: en liten puff vid start om röken är på.
   - tartan: en kort 'ta-da' (alla upp mjukt på ~1 s, håll 20 s, tillbaka till föregående stund).
   - Övergångar mellan stunder: mjuk korstoning 2-3 s (uppgång får vara snabbare, NEDGÅNG ALDRIG snabbare än dagens fall - låst regel).
   - Fest -> dirigenten som i dag; när man lämnar fest fryses inte dirigentens minne (manus/låtminne) - tillbaka till fest = som om inget hänt.
2. EN VÄG IN: ws {type:'setMoment', value} + POST /api/moment, samma kodväg för webbknapp och fysisk knapp (som vredet: applyIntensity).
   Aktiv stund syns i framen (activeMoment) så alla klienter visar samma.
3. GÄSTSIDAN (inte /setup): fyra stora knappar under reglaget: Middag / Tal / Första dansen / Fest (+ Tårtan som liten knapp). Aktiv knapp
   tänd. Inget annat ändras på gästsidan. /setup -> fliken Ljus: välj parets färger (sex färgrutor att trycka på, max 3) + visa samma knappar.
4. FYSISKA KNAPPAR (koden nu, hårdvaran köper ägaren): cfg.momentButtons: [{chip,line,moment,activeHigh?}] | null (standard null = inget
   startas). Återanvänd src/button.ts (gpiomon) - lägg till activeHigh (bias pull-down, stigande flank = tryck) för 433 MHz-mottagare
   (YK04-typ, D0-D3 är höga medan knappen hålls). Kort tryck = den stunden, tryck igen på aktiv stund = tillbaka till Fest.
   Kolla vilka GPIO som är lediga: Codec Zero äger I2S (18-21), I2C (2/3), SW1 27 och sina lysdioder; vredet (intensityKnob) och DMX-UART
   (14/15) - lista lediga i rapporten. LED i knapparna: INTE nu (väntar på ägarens hårdvaruval).
5. BEVIS: bänk som spelar korpusen med moment = middag/tal/forstadans och mäter att det INTE följer takten (kick->ljus-korrelation ~0),
   att nivån inte faller snabbare än i dag, ingen strobe, ingen lampa under tändpunkten; fest json-identisk. Skärmdump av gästsidan i mobilvy.
REGLER: inget deployas, en commit per steg, ingen opt-in-flagga (standard fest = dagens kod), rapportera i scoreboard + här.

BRÖLLOPSLÄGET: EJ PÅBÖRJAT 2026-11-02 (natten gick till diodblinken + hyrkitet 1/4).
KLART 2026-11-02 (dagkörningen, ej deployat): 1-5. src/moment.ts (MomentLayer blandas in i steg 1: fest*(1-w) + stund*w, följer inte
  släckgränsen/ingången; övergångar linjärt 2,5 s, tårtan upp 1 s; ingen strobe/blinder/hazer, rök bara manuell + dansens puff via
  fogTrigger-vägen), cfg.moment/themeColors/momentButtons (standard saknas = fest, parets färger magenta+röd), ws setMoment/setThemeColors,
  GET/POST /api/moment, frame.activeMoment, gästsidan 4 knappar + Tårtan, /setup Ljus: sex färgrutor (max 3), button.ts activeHigh.
  Bevis tools/momentBench.mjs (pop 60-210 s, render 5 ms): takt fest 0,17 / middag 0,01 / tal 0,00 / dans 0,02 / tårta 0,00; strobe 0,
  under tändpunkt 0; snabbaste fall fest 3400 DMX/s, stunderna <= 600, övergångar <= 1200; tal med tyst ingång lyser kvar 73/255 (29 %);
  middag median 128/255. kick-korrelationen är ~0 även för festen (måttet skiljer inte) - takt-måttet är beviset. Fest json-identisk:
  natt --snabb --tag brollop. Lokal server: knapparna, tryck på aktiv = fest, färgvalet [5,0,2] sparat - verifierat i mobilvy.
  LEDIGA GPIO för knapparna (BCM): 5, 6, 13, 26 (+ 12, 16, 17, 22-25 i reserv). Upptagna: 2/3 I2C, 14/15 DMX-UART, 18-21 I2S, 27 SW1,
  10 SPI0 (ringen, avstängd). Codec Zeros lysdioder: kolla kortets dokumentation före 22-25 (ej verifierat här). Exempel i config:
  momentButtons: [{chip:"gpiochip0",line:5,moment:"middag",activeHigh:true}, ...6 tal, 13 forstadans, 26 fest]. Tårtan via webben.
  ÖPPET FÖR ÄGAREN: nivåerna (middag 50 %, tal 25 %, dans 60 %), andningens längd, dansens gula (om grumligt: parets första färg),
  rökpuffens längd = fog.burstMs (2,5 s, inte 'liten').

## Från kvällen 2026-11-01 (sent) - HYRKITET: 8 LAMPOR I TVÅ STATIV (ägaren: 'förbered för det'; efter diodblinken nedan, före allt äldre)
Ägaren hyr ut kit för bröllop/studentfester utan ljustekniker. Standardkitet blir 2 stativ x 4 PAR (rgb7, samma som ladans), ett på var
sida om dansgolvet, adresser i ordning VÄNSTER stativ (lampa 1-4) -> HÖGER stativ (lampa 5-8) = en rad på 8 tvärs över rummet, 'mitten'
= lamporna närmast golvet (c.lamp 3-4). Effekterna är framtagna och trimmade på 4 lampor - inget är bänkat på 8.
1. BÄNKEN PÅ 8: ge tools/effectDyn.mjs och tools/dynBench.mjs en flagga --lampor N (bygg N rgb7-fixturer med adresser i följd, samma
   kalibrering som ladans 4; standard = som i dag så 4-lampssiffrorna är oförändrade). Kör session_mono + facit3 med 4 och 8.
2. GRANSKA ALLA EFFEKTER PÅ 8 (lampa-för-lampa-trace, mall scratchpad fx3/trace.mjs): hitta de som ser fel ut på 8 - hårdkodat 4
   (beatIdx % 4 som lampindex, 'ett lamppar' i lamptrappan SPARSAM/fxSparse som bara tänder 2 av 8, party-hålet en lampa av 8, slaggans
   vandring som tar två takter, mittparet i sidokedja/tryckvag = e >= (n-1)/4 -> 4 lampor), c.idx där c.lamp behövs, mönster som blir för
   glesa/täta. Mått på 8 mot 4: effectDyn sprid/rum/takt/niva + dynBench sidoBlink/fladder. Rätta så att 8 ser lika bra ut - KRAV:
   4-lampsriggen (ladan) ska vara bit-identisk (natt --snabb json-lika + effectDyn-siffrorna på 4 oförändrade).
3. SPEGLA ELLER RAD: pröva om speglade stativ (lampa 5-8 = 4-1, båda stativen gör samma sak) ser bättre ut än en rad på 8 för de
   rumsliga effekterna (chase/bounce/slagga/frasraknare). Rapportera med siffror och en rekommendation; bygg INTE en ny inställning utan
   ägarens ja (en ratt räknas som lager - ägaren vill ha simpelt).
4. STROBE-KONTROLL (ägarens video 11-01 18:48: ~2 s strobe på ~10 Hz, var 3:e videoruta svart, under ett lookbyte): enda effekten som ber
   om lampornas strobe-kanal är fyrverkeri (want.strobe 0,5 vid dropEnv > 0,9). Bekräfta orsaken i bänk/trace; LÅST REGEL strobe <= 3/s -
   om det är fyrverkeri: ta bort strobe-önskan (blinder får vara kvar). Rapportera om något annat kan ge snabb strobe på rgb7-kanal 7.
REGLER: inget deployas, ingen opt-in-flagga i motorkoden (verktygsflaggan --lampor i bänkarna är ok), en commit per effekt/steg.

KLART 2026-11-02 (delvis): 1 = --lampor N i effectDyn/dynBench (b6c0dd5, 4 lampor oförändrat); 4 = strobe BEKRÄFTAD fyrverkeri (want.strobe 0,5 -> DMX 127 så länge dropen hålls ~2 s) och BORTTAGEN d2ee3b4. 2/3 EJ gjorda - startlista ur effectDyn mega 4->8: virvel takt 0,30->0,19 rum 0,64->0,42, upptakt rum 0,62->0,33, glimt, blixtnedslag takt 0,27->0,15, kickregn, glesna; rum halveras i party/snap/mullra/rulle.

KLART 2026-11-02 (dagkörningen, ej deployat): 2 = src/effects/rig.ts slotSize(n): på 8+ lampor körs en-lampa-i-taget-effekterna över 4 platser
  om n/4 grannlampor (virvel, upptakt, glimt, kickregn, blixtnedslag, glesna, party-hålet, snap, mullra, rulle, slagga, ankomst, kaskad,
  uppvarmning, viska) + c.group inre/yttre = ytterplatserna (8: 0,1,6,7 mot 2-5; förr 2 mot 6). effectDyn mega 60-240 s, takt 4 -> 8 före ->
  efter: virvel 0,35 -> 0,23 -> 0,35, glimt 0,29 -> 0,17 -> 0,31, kickregn 0,36 -> 0,22 -> 0,36, blixtnedslag 0,31 -> 0,17 -> 0,30,
  glesna 0,22 -> 0,16 -> 0,22. 4 lampor bit-identiskt (effectDyn-utskriften lika, natt --snabb --tag hyrkit). 'rum' faller ändå på 8
  (virvel 0,65 -> 0,43): lampordningen utifrån-in/inifrån-ut gör platserna till SPEGLADE par (0+7, 1+6 ...) - tyngdpunkten står i mitten
  och måttet ser 0, ögat ser ett symmetriskt svep. 3 = SPEGLA ELLER RAD (scratch standDyn, mega på 8): 'ett stativ helt mörkt' median 1 %
  av tända rutor, men 5 effekter > 30 %: ankomst 61 % (93 före platserna), upptakt 44, virvel 41, bounce 40, glesna 40 - alla glesa
  build/intro/break-effekter. REKOMMENDATION: behåll RAD (inget nytt reglage): spegling ger samma 4-lampsbild i båda stativen men tar bort
  det enda som kitet har mer än ladan, svepet tvärs över golvet; ordningsväxlingen ger redan speglade svep halva tiden. Ögat avgör vid
  första uthyrningen - om ett mörkt stativ i builden stör: spegla bara de fem glesa effekterna (ej byggt).

## Från kvällen 2026-11-01 - DIODBLINK I DE ÄLDRE EFFEKTERNA (ägaren i ladan: 'lägg till nattagent att fixa de äldre, men i övrigt ser det fint ut nu'; går före allt annat)
LÄGET: LIVE sedan 18:30 = ff83da2 (tempo-helsok; 42ae94a snabbspolad hit från agent-work/warmup-gc + minidropen: bara tända lampor till
fullt i egen kulör, miniColEnv-looken borttagen - ägaren: 'blev riktigt snyggt', GODKÄND), ladan.conf DMX_WARMUP_GC=1 + DMX_STAIR_BREAK=1.
Nytt i dag (ägaren: 'ser fint ut nu'): flimmerfixen (rampen sänker taket, 600ac30), nytt mobil-UI med flikar, rökhungern (nästan-drop),
DROP_LIFT_FLOOR 0,7 + drop sätter liftAt/nearAt, drop-looker kräver beat >= 0,8, tre nya refrängeffekter slagga/sidokedja/tryckvag med
mjuk puls och UTAN vitt, lookbyte direkt när sektionen går high inom 2 s efter en analysator-drop som blev minidrop (ee8d19b).
Refrängfiltret beat >= 0,7 provades och BACKADES (911fcdd): ägaren vill ha refrängens lugna basslag-effekter (droppar/famn/svall) kvar och
inga hårda av/på-pulser - 'de får gärna köra men med mjuka stigningen och ner igen'.
1. DIODBLINKEN (huvuduppdraget): ägaren: 'R och G lyser men B bara blinkar till, vilket inte är snyggt'. dynBench session_mono
   (rgb.blinkLook, sidoBlink < 300 ms, 15 min, före vit-fixen): vidga 33, siren 19, twin 14, backbeat 10, pendel 7, slagga 7 (vitt - fixat
   42ae94a), eko 4, gallop 3, tryckvag 3 (fixat), duel 2, droppar 2. Hitta orsaken PER EFFEKT med en lampa-för-lampa-trace (mall:
   scratchpad fx3/trace.mjs i huvudsessionen, eller tools/dynBench.mjs DYN_HIST): kandidater (a) hsv() snäpper mättnad < 0,5 till VITT
   -> en kort vit topp tänder den släckta dioden; (b) tvåfärgad kulör (gul/cyan/magenta) nära tändpunkten - diodernas tändpunkter skiljer
   sig (cal.onR/onG/onB), så ena dioden växlar när ljuset pumpar svagt (output.ts calibrate: alla färgkanaler samma colK); (c) kulörbyte
   mitt i en puls. Rätta i EFFEKTEN (inte motorn/utgången) så karaktären består; mät blinkLook före/efter + effectDyn --sec high
   (takt/sprid/rum får inte falla, hopp/kulhopp inte stiga). Blir (b) en generell orsak: rapportera ett förslag för utgången, bygg inte.
2. MJUK PULS I DE ÄLDRE REFRÄNGEFFEKTERNA som ägaren upplever som av/på (party, snap, rave, gallop, backbeat - fråga inte, mät:
   'hopp' i effectDyn och antal 0<->full-språng per slag): samma mönster som slagga/sidokedja/tryckvag (soft(f, 0,12 slag smoothstep upp,
   exp ut)). Takten ska synas lika tydligt (takt-måttet), uppgången bara mjukare. Uttoningen (fade-down) rörs aldrig.
3. ÖPPET, BARA ANALYS: 'dropen efter minidroppen' - inspelningen corpus/ladan-1101/lang-20261101T165711.wav (start 17:57:11,9): full drop
   58,8 s (ägaren: 'minidrop'; efterkontrollen dömer den falsk 59,41 s men smällen har gått och SHOW_DROP_GAP_MS 12 s är förbrukad),
   riktiga dropen ~71 s (ägaren: 'drop') gav INGEN flank-kant och ingen analysator-drop. Förklara med siffror varför (fdC-taket efter
   58,8? FLANK_GONE_DB? break-längd?) och föreslå minsta ändring; bygg bara som opt-in-bänk, inget i koden.
REGLER: inget deployas, ingen opt-in-flagga i koden (ägaren: backup-tagg + ersätt), en commit per effekt, låsta regler som vanligt.
OBS: agent-work/refrain-fx (gren refrain-fx, 5 commits ovanpå 7344384) har förbättrade frasraknare/backbeat/vagbrytare/drops/gallop
(takt +0,02..+0,15) - EJ live, ej granskade av ägaren. Bygg inte ovanpå dem; nämn i rapporten om dina ändringar krockar.

KLART 2026-11-02 (delvis): 1 = vidga FIXAD d384205 (+0,08 blandkulör -> grannkulör; blinkLook 33 -> 0, sidoBlink 1,8 -> 1,3). twin/pendel/backbeat = kulörtoningens svans + pump (klippt svans 1/48 och 1/16 gav ~0 -> backat, motorn orörd); siren = kulören byts direkt på uttonande lampa (mörk övergång i effekten 16 -> 22, backad; förslag till motorn i rapporten, ej byggt); tryckvag 9 = drop-lookens vita kärna. 2 (mjuk puls äldre) EJ gjord. 3 analys KLAR: basen tillbaka ~66 s med 9-13 dB dipp (ingen break för flanken), vid 71 s ligger basen på taket -> flanken kan inte se den; fynd 11-02 till lotus (sektion break 67,3-71,3 med full bas).

## Från kvällen 2026-10-27 - GALLOP/TAKTGRIDET VIDARE + UPPVÄRMNINGEN (ägaren: 'nya test för natten'; går före allt annat)
Läget: inget nytt live sedan 10-26 18:06. Nattens prov 491f9c7 DMX_FEED_RISE=1 rättade gridet (gallop +134 -> -32 ms, taktKorpus 67,1 ->
83,2 %) men flyttade showen (sektion upp 2,6 -> 4,1 s, kvällen hör ihop 71 -> 62 %, mega r 0,15 -> 0,03). Lotus bygger det omättade
kickfältet (fynd 10-27 TAGET). Låsta regler som vanligt; uttoningen och delade analysatorn rörs inte. Inget deployas.
(20:04 ÄNDRAT: FEED_RISE ÄR NU STANDARD - ägaren godkände i ladan. Punkt 1 gäller fortfarande men vänt: rise-gridet är kod, så målet är
   att ta tillbaka sektionerna (upp 4,1 -> ~2,6 s, hör ihop 62 -> ~71 %) UTAN att flytta gridet från kicken. Bänkvarianten = analysatorn
   på en cfg-kopia med den GAMLA vikningen; opt-in-provet = cfg.beat (analysatorn) viks som före 10-27, effektklockan behåller rise-gridet.
   Gallop-fasen och taktKorpus 83 % får inte gå ner.)
1. ISOLERA KOPPLINGEN (hypotes: analysatorns kickgrind/sektion läser cfg.beat - --delad-cfg - så ett flyttat grid flyttar sektionerna).
   BEVISA/FÄLL FÖRST: kör FEED_RISE=1 med analysatorn på en egen cfg-kopia vars beat följer den GAMLA vikningen (bänkvariant, ingen
   motorändring). Kommer sektion upp 2,6 s / hör ihop 71 % / mega r 0,15 tillbaka medan gallop-fasen står kvar på ~-32 ms -> hypotesen håller.
   HÅLLER DEN: bygg opt-in DMX_FEED_RISE=2 i beatFeed.ts: två rutnät - cfg.beat (det analysatorn läser) viks som förr, effektklockan
   (beatFrac/beatIdx/beatPulse) får rise-rutnätet. Döm: gallop-fasen (fas.py-metoden nedan), taktKorpus (effektklockans tempo), natt --snabb:
   sektion upp <= 2,7 s, hör ihop >= 70 %, återseende >= 83, mega r >= 0,14, drops 60, av json-identiskt. Läs dirigentens rader på gallop-klippet.
   FALLER DEN: hitta vad som flyttar sektionerna (taktfasen/barShift? resetTempo-anropen? tilliten?) - ett steg i taget, siffror.
2. GRIDFASEN SOM NATTMÅTT: lägg in gridets fas mot basens ansats i natt.py + scoreboard (ny kolumn), så varje natt mäter om takten sitter
   på slaget. Nattens skrapskript (konsertReplay-kopia med DBG-rader + fas.py, se NATTEN 2026-10-27) gav R ~0 på hela filer - mät per 10 s-
   fönster med låst takt och bara starka subansatser (+6 dB, >= 0,6 slag isär), rapportera median fasfel och andel inom +-40 ms. Material:
   gallop-klippet (ladan-2026-10-26/video-...-x4-norm17.wav, ej i git), pop, megamix, lang1021. MÄTFÄLLA: lang-/mix-wav har nframes=0 i
   headern - läs rått från offset 44.
3. UPPVÄRMNINGEN (B från i natt, ej byggd): global.gc() direkt när warmUpInBackground är klar (--expose-gc finns på Pi:n) och släpp
   skrapinstanserna. Bänk med Node 24 (tools/liveLab.mjs/skrap): första 2 min major/minor GC, heap och loop-max före/efter; showen måste
   vara bit-identisk (natt --snabb json-lika). Kolla också om workerns isolat (långsamma sidan) behöver egen uppvärmning (worker-tidens
   p99 första minuten). Bit-identiskt -> 'redo för ladan' (python tools/ladan.py), mät /api/perf första 5 min vid nästa besök.
4. OM LOTUS HAR LEVERERAT det omättade kickfältet (läs analysator-fynd.md 10-27 + lotus morning-todo): prova att vika det i beatFeed i
   stället för den egna dB-stigningen (samma domar som punkt 1). Annars hoppa över.
RAPPORT: avsnitt 'Gallop och uppvärmning' i artifacten; redo för ladan bara om alla domar håller.

## Från kvällen 2026-10-26 - LATENS OCH OPTIMERING (ägaren: 'natten vill jag att agenterna skall jobba med latensen och optimering'; går före allt annat)
Ersätter 10-21:s 'INTE NU: mer latensjakt' för i natt. Läget: de fyra proven är STANDARD + ute sedan 18:06 (se LADAN 2026-10-26) -> kör
baslinjen först (ny nivå: kvällen hör ihop 71 / återseende 84). Showen (vilka looker, när) får INTE ändras av nattens arbete: allt som bara
gör saker snabbare/billigare ska vara bit-identiskt (natt --snabb json-lika + konsertReplay kvällen i ett svep lika). Det som ändrar
ljuset (uppgången) är opt-in med bevis. Låsta regler gäller: fade-down/uttoningen rörs aldrig, delade analysatorn ändras inte (fynd ->
analysator-fynd.md, lotus-morgonagenten har samma uppdrag i morgon bitti), strobe <= 3/s.
PRIORITET EFTER ÄGARENS VIDEOR (punkt 5 nedan, 5 klipp 18:25-18:43): kedjan ljud->ljus är MÄTT live till ~35-45 ms (video 5, drop i
slowmotion; handklappen rättad: ~10-30 ms till första rörelse) - jaga inte den vidare. Ordning i natt: (A) gallop-felet (punkt 5: stora
steget ~150 ms efter slaget), (B) UPPVÄRMNINGEN efter omstart (punkt 3, rättad nedan), (C) latensbudgeten (punkt 1) som tabell med videons
livevärde som facit, (D) uppgången (punkt 2) bara om tid finns.
RÄTTELSE 19:53 (perf-ladan-2026-10-26-kvall.json, 98 min drift): 'major ~1/min under musik' var de första minuterna efter deployens
omstart, inte stabilt läge. Stabilt läge (18:37-18:51, musik): major 0, minor 8-11/min (max 8,5 ms), render 0,19 ms snitt / max 6 ms,
loop p99 11,2 / max 20 ms, heap 21-24 MB; totalt sedan start 4 major (max 61 ms), forcedGc 0. Flaggorna på Pi:n: node24 --heap-growing-
percent=200 --expose-gc --max-old-space-size=96 --min/max-semi-space-size=4, DMX_GC_DARK=0.6, MemoryMax 340M, MALLOC_ARENA_MAX=2.
=> optimeringen gäller UPPVÄRMNINGEN (1:a minuten: minor 92, major 1-2/min i 5 min, loop max 1144 ms, render max 8 ms) - kan den
flyttas före musiken (warmup.wav körs redan vid start) eller göras billigare? Och de få render-topparna 2-6 ms i stabilt läge.
LIVE-BASLINJE ur ladan 10-26 17:06-17:12 med musik, nya koden (tools/natt/perf-ladan-2026-10-26.json, /api/perf, Node 24, Pi load 0,6, 34 °C):
  render 200 Hz snitt 0,18-0,26 ms, max 3,6-8,4 ms, over5 0-7/min; loop p99 10,3-12,7 ms (10 ms-intervall), max 21-81 ms;
  minor GC 6-28/min (max 4-8 ms); MAJOR GC ~1/min UNDER MUSIK (19-72 ms, 17:08 72 ms = loop max 81 ms); heap 18-30 MB; 1:a minuten
  (uppvärmning) minor 92, loop max 1144 ms. Mörkerstädningen (gc-dark, forcedGc) ska ta de stora i tystnad - här kom de mitt i musiken.
1. LATENSBUDGETEN ljud -> lampa, hela kedjan i ms (det mesta är omätt sedan 10-21: 'kedjan ljud->DMX ~30 ms kompenseras inte'):
   arecord/ALSA (period/buffer i audio.ts), analysatorns hop (128 @ 48 kHz) och fönster per fält (faltLatens.mjs), beatFeed, render-
   steget (200 Hz = upp till 5 ms väntan), DMX-sidovagnen/SPI (dmx.ts setMaxHz, sidovagnens 200 Hz-tak, ramlängd 24..512 slots),
   lampans egen ramp. Tabell: steg, ms medel/max, källa (mätt i bänk / räknat ur kod / gissat). Peka ut de 2 största som går att korta.
2. UPPGÅNGEN: ljusLag ger korskorr 5-10 ms men 90 % av toppen först 35-60 ms (pop 45, mega 60, 1021 35) - var sitter de 30-50 ms mellan
   första rörelse och 90 %? (effektens envelope/attack, FX_FLOOR, tändpunkt, gamma, minsta på-tid, energins uppgång, 25 ms-raster i bänken
   vs 5 ms live). Prova EN förkortning på uppgången som opt-in, döm med ljusLag (90 %) + natt --snabb (inget annat ner). Aldrig nedgången.
3. OPTIMERING (se RÄTTELSE ovan: stabilt läge är bra): uppvärmningens major GC/loop-toppar och render-toppar > 2 ms. Vad fyller gamla generationen (18-30 MB) i 1-minutstakt? Mät med
   tools/liveLab.mjs + tools/skrap (winAlloc, andra varvet = stabilt läge, mätfälla 50 och bänkklockan som överskattar). Kandidater att
   granska: dirigentens Map/arrayer (lookPlayMs, manusHist, recentLooks, LOG-rader), sektions-/palettspår, inspelningens ringbuffert,
   console-strängar som byggs fast quiet. Kolla också varför gc-dark inte tog dem (villkoren: tystnad >= 1,5 s, släckt ram, gamla >= 60 %).
   Varje fix: bit-identiskt bevisad, µs/ruta och kB/s före/efter (Node 24 i bänken). Uppvärmningens första minut (1144 ms loop) som egen rad.
4. Fynd i den delade analysatorn (FFT-kostnad, skräp i process(), fältlatens) -> analysator-fynd.md med siffror.
5. ÄGARENS VIDEO 10-26 18:25 (tools/ladan-2026-10-26/: PXL_20261026_182512747.mp4 10 s 30 fps, ljudet ur den som wav, x4 + norm -17 för
   bänken, skripten lag/ev/sub2/bench.py - inte i git), ägaren: 'vad tror du om latensen?'. Huvudsessionens mätning: musiken 127-128 BPM, look
   gallop. FÖRSTA ljusrörelsen ~50 ms efter kickens början i videon (inkl. kedja, telefonens A/V och ljudets väg ~10-15 ms) - bänken +5..14 ms.
   Men det STORA steget (alla 4 lampor/hela bilden +20-30 %) kommer +145..+190 ms efter kicken, slag efter slag (7,69/8,16/8,63/9,10 s).
   Bänken på samma ljud (konsertReplay --step 5 --delad-cfg --live-kick --trace, varv 3): grupp 2+4 upp +12 ms (0,29 -> 0,85), grupp 1+3 upp
   i ETT steg vid +130 ms (0,18 -> 0,74), nästa kick +479 ms. gallop.ts säger grupp B på 0,5 och 0,75 av slaget (+234/+352), inte +130 ->
   REDA UT: vad lyfter grupp B vid +130 (beatFrac-fasen? kickEnv/punch? minsta på-tid? rutnätets fas mot kicken; varv 4 glider +30 -> +163 ms)?
   Är det designat (galoppfigur) eller ett fasfel? Om fasfel: fix (opt-in) så att det STORA steget kommer på slaget. Det är det ögat ser som
   'latens' - kedjans egen latens är liten. Mät också med ljusLag/showTight om 90 %-måttet fångar detta.
   VIDEO 2 (18:33, PXL_20261026_183344151.mp4, ~135 BPM, look med paren L1+L3 / L2+L4 omlott; ana.py = generell mätning): paret på kicken
   tar sitt största steg i median +39 ms efter kicken (13 slag, -37..+72, ±17 ms bildruta), första rörelse +48 ms, andra paret en halv takt
   senare som tänkt. Samma metod på video 1: första rörelse +35 ms men stora steget +189..+222 ms -> kedjan är bra, GALLOP är avvikaren.
   (Bänken valde en annan look på video 2:s ljud - looken live går inte att återskapa ur 10 s.)
   VIDEO 3 + 4 (18:36 / 18:37) ÄR SLOWMOTION: com.android.capture.fps=120, spelas i 30 -> 4x långsammare, LJUDET OCKSÅ (kick ~64 Hz
   hamnar på ~16 Hz). Verklig tid: 3,2 / 3,4 s, ~126 BPM (bastoppar var ~488 ms), 8,3 ms per bildruta. Mät med slow.py (FAC 4) + rt2.py
   (basen 25-150 Hz i tidsdomän, 10 ms envelope; kickens start = där basen lämnar golvet +3 dB). Video 4, 7 slag: basen sväller ~145 ms
   från golv till topp (pumpande bas, inte kort kick); ljuset 10 % +66, 50 % +112, 90 % +160 ms efter basens start = 50 % ~30 ms FÖRE och
   90 % ~vid basens topp -> ljuset följer basens energi utan synlig fördröjning. Video 3 (5 slag): 10 % +55, 50 % +110, 90 % +126 ms
   (basens topp +148). Osäkert: slowmotion-ljudets synk mot bilden, och var örat hör slaget (trummans ansats) - en transientmätning
   (rt3) gav artefakter och är förkastad. Slutsats för uppdraget: kedjan är snabb; där ljuset KÄNNS sent är det för att ljuset följer
   basens kropp (sub+kick 20-120 Hz) som i pumpande musik toppar 100-150 ms efter ansatsen, och gallop (video 1) som har eget fel.
   Video 4 mörknar ~2,3-3,4 s verklig tid (hela 45 -> 15, L3/L1 släcks 1,2 / 1,8 s) trots samma bas - inte utrett.
   VIDEO 5 (18:43, PXL_20261026_184340254.mp4, slowmotion 4x, 3,3 s verklig) = BÄSTA LATENSMÄTNINGEN: break (basen borta 0,65-1,45 s) och
   drop. Ljudet lämnar golvet 1,464 s (brett band -46 -> -39 dB), basen halvvägs ~1,490, topp 1,536. Ljuset (8,3 ms rutor): oförändrat t.o.m.
   1,4933, +12 % vid 1,5016, ~75 % vid 1,5099, 100 % vid 1,535. => ljud -> första ljus ~+33 ms, ~75 % ~+46 ms, fullt ~+71 ms (= basens topp);
   + ljudets väg till telefonen (~3 ms/m) => ~35-45 ms ljud->ljus. Stämmer med bänken (~40 ms) + kedjan. Dropen är tajt. (Slowmotion-ljudets
   synk mot bilden overifierad.)
   VIDEO 6 (18:47, PXL_20261026_184737063.mp4) = HANDKLAPP i slowmotion, synktest: ljudets ansats 2,223 s (fil), händerna möts mellan ruta
   2,302 (sida vid sida, oskärpa) och 2,335 (pressade) -> LJUDSPÅRET LIGGER ~20-28 ms (verklig tid) FÖRE BILDEN i telefonens slowmotion
   (klapp-montage.jpg). Rättat video 5: ljud -> första ljus +29..+38 - ~24 = ~+5..+14 ms, ~75 % ~+22 ms, fullt ~+47 ms; plus ljudets väg
   högtalare -> telefon (~3 ms/m, avstånd okänt) => ljud -> ljus ungefär 10-30 ms till första rörelse, ~25-40 ms till 75 %. Samma rättelse
   (-~24 ms) gäller video 3/4. Kedjan är alltså SNABBARE än bänkens uppskattning 40 ms + 30 ms - latens är inte problemet; gallop är det.
(A) KLART 2026-10-27 (nattagenten): GALLOP = FASFEL I RUTNÄTET, inte i gallop.ts. onset.kick är 0/1 och står på 1 i spridda hop under
  hela bas-svallet (+0..+165 ms) -> beatFeeds vikning lägger slaget där ettorna är tätast: median +134 ms efter subbens ansats (p10 35 /
  p90 197). Grupp A (beatPulse) tänds då +130 ms, grupp B:s 0,75-puls hamnar på kicken = videons 'stora steget sent'. PROV 491f9c7
  DMX_FEED_RISE=1 (viker basens dB-stigning i stället): gridet -32 ms (showLead 47 före, rått +15), taktKorpus 67,1 -> 83,2 % (>= 60 %
  102 -> 133), ljusLag mega 90 % 65 -> 35, 1021 35 -> 25. MEN sektion upp 2,6 -> 4,1 s, kvällen hör ihop 71 -> 62 %, återseende 84 -> 79,
  mega r 0,15 -> 0,03 - EJ redo för ladan. Av json-identiskt. NÄSTA: isolera kopplingen (analysatorns kickgrind läser cfg.beat) - t.ex.
  prova rise-vikningen bara för effektklockan, eller vänta på lotus omättade kickfält (fynd 10-27 i analysator-fynd.md).
(B) DELVIS 2026-10-27: skrivbordsanalys, ingen Pi att mäta på. warmup.ts värmer bara huvudtrådens analysator (roll 'all') + skrapmotorn;
  workerns isolat (långsamma sidan) värms inte, och skrapinstanserna blir skräp när uppvärmningen är klar (~1-2 min) = trolig källa till
  1:a minutens major GC. Förslag (ej byggt): global.gc() direkt när warmUpInBackground är klar (--expose-gc finns) - mät live /api/perf.
(C) KLART 2026-10-27: budgettabell i artifacten (ALSA period 128 = 2,7 ms + buffer upp till 21 ms, hop/fält ~5 ms med FAST_BANDS, render
  0-5 ms, DMX-ram ~1-23 ms beroende på slots, live mätt 10-30 ms). Största att korta: ALSA-bufferten och DMX-ramlängden (räknat, ej mätt).
RAPPORT: eget avsnitt 'Latens och optimering' i artifacten: budgettabellen, nattens fix(ar) med före/efter, vad som är redo för ladan
(`python tools/ladan.py` för bit-identiska fixar, `--env` för uppgångsprovet) och vad som ska mätas live nästa besök (/api/perf).

## LADAN 2026-10-28 (ägaren i ladan, Pi 10.100.168.218 via hotspot, PC 10.100.168.53)
19:05 UTE: PROV DMX_FEED_RISE=2 i ladan.conf (7ea12f8: analysatorn eget rutnät med gamla vikningen, effektklockan rise) + lotus kickRise
  (analyser.js, nytt fält). md5 lika (beatFeed 7765ec48, index 591c4d4f, analyser b9aa0555), NRestarts 0, warmup klar 27,6 s. arecord
  pcm_read I/O error 5 s efter omstart (fällan 10-23), arecord startade om själv. Långinspelning 600 + 300 s startad (taket 600 s/fil).
  TITTA: refrängens look snabbare efter nivåhöjning? gallop kvar på slaget? Backa: `PI_HOST=10.100.168.218 python tools/ladan.py`.
19:25 Långinspelningen hämtad: tools/ladan-2026-10-28/lang-20261028T180531.wav (600 s) + T181533 (300 s), ej i git, 0 markeringar.
  sektionLag på dem utan/med provet: fladder 11/41 -> 6/38, upp 11,6 s båda (bara 3 skiften), gridfas +17 ms båda, MEN p25 -20 -> -115 ms med provet.
19:43 STANDARD (ägaren: 'känns inte sämre', sedan '1' = gör till standard) -> KOD, flaggan bort (backup-tagg backup/fore-feed-rise2-2026-10-28).
  Bevis natt --snabb utan env json-identisk med provet. Deployat utan env, ladan.conf borta, md5 lika (beatFeed cdc82149, index 69e9e6ef), NRestarts 0.
  NÄSTA FÖR NATTAGENTEN (KLART 2026-10-29, se NATTEN 10-29: 1+4 förklarade, 2+3 förkastade): (1) gridfasens p25 -115 ms med två rutnät på kvällens inspelning - vilka fönster, låser effektklockan en halv takt
  fel (huvudfeeden gör inte längre analysatorns resetTempo)? (2) 'hör ihop' 71 -> 61 sitter i effektklockan - hitta vad i rise-gridet som
  ändrar dirigentens val. (3) prova lotus frame.kickRise i stället för egna dB-stigningen. (4) minidrop 62 på 10 min i kvällens inspelning.

## LADAN 2026-10-27 (ägaren i ladan, Pi 10.100.168.218 via hotspot, PC 10.100.168.53)
19:56 UTE: PROV DMX_FEED_RISE=1 i ladan.conf (gallop-rättningen 491f9c7, bänken blandad: grid på kicken + taktklocka 67 -> 83 %, men
  sektion upp 2,6 -> 4,1 s, hör ihop 71 -> 62 %). beatFeed.js md5 lika (8bb7870a), flaggan i unit-env, NRestarts 0, warmup klar 31 s.
  TITTA: gallop på slaget? kommer refrängens look i tid? Backa: `PI_HOST=10.100.168.218 python tools/ladan.py`.
20:04 GODKÄNT (ägaren: 'Det ser bra ut, behåll FEED_RISE och gör det till standard') -> KOD, flaggan bort (9b92301, backup-tagg
  backup/fore-feed-rise-2026-10-27). Bevis: natt --snabb utan env json-identisk med provet (2026-10-27-feedrise-std.json == -feedrise.json).
  Deployat utan env, ladan.conf borta, beatFeed.js md5 lika (b57008bd), NRestarts 0. NY BASLINJE = feedrise-raden (sektion upp 4,1 s,
  kvällen hör ihop 62 % / återseende 79 %, mega r 0,03) - jämför i natt mot den, inte mot 10-27 00-raden.

## LADAN 2026-10-26 (ägaren i ladan, Pi 10.54.139.218 via hotspot Pixel_9285, PC 10.54.139.53)
17:57 UTE: PROV DMX_MANUS_TOP=2 DMX_SWITCH_ON=1 DMX_BREAK_CALM=1 DMX_TAGFIX=1 i ladan.conf (ägaren: 'alla fyra i en körning').
  Bara effects.js + effects/registry.js skilde; md5 lika med dist, NRestarts 0, alla fyra i unit-env. Väntar på ögat.
  TITTA: lookbyte på slaget, refrängen släkt med versen, lugnt break, pulse/stegring/sug i uppbyggnaden.
  Backa ett: kör om utan dess --env; alla: `PI_HOST=10.54.139.218 python tools/ladan.py`. Godkänt -> konstant i koden, flaggan bort.
18:06 GODKÄNT (ägaren: 'Standard') -> alla fyra KOD, flaggorna bort (d3248b5, backup-tagg backup/fore-fyra-prov-2026-10-26): MANUS_TOP 2,
  SWITCH_ON 1, break tar toggles bara ur sina egna, taggarna rättade i effektfilerna. Bevis: natt --snabb utan env json-identisk med
  provet (2026-10-26-fyra-std.json == -fyra.json). Deployat utan env, ladan.conf borta, md5 lika (9 filer), NRestarts 0.

## LADAN 2026-10-23 (ägaren i ladan, Pi 10.153.152.219 via hotspot)
15:58 UTE: flaggstädningen (DMX + delade analysatorn) + UI-städningen + PROV DMX_SECTION_EARLY_DB=1.5. md5 lika, NRestarts 0.
  Ett arecord-läsfel 5 s efter omstarten (pcm_read I/O error), ramar kom ändå; vid omdeployen 16:08 inget fel, arecord kör.
16:05 GODKÄNT (ägaren: 'nu börjar jag även kunna se de olika effekterna mer när ljuset har mer dynamik', 'ser bra ut') ->
  STANDARD i DMX-profilen SECTION_EARLY_DB '1.5' (backup-tagg backup/fore-early-db-2026-10-23). Profil = provet byte-identiskt
  (konsertReplay 3 lang + pop). 16:08 deployat utan env, ladan.conf borta, md5 lika, NRestarts 0.

## FLAGGSTÄDNINGEN 2026-10-22 (ägaren: 'allt som är standard ... inga massa flaggor, koden skall vara optimal') - KLART, inget deployat
DMX-sidan d1dae8a: 71 env-rattar = konstanter (ladans värden, DMX_GC_DARK 0,6), konsertläget + delflaggor enda vägen, avstängda prov bort.
Delade analysatorn (båda repona, dmx b1a3fb8+42905b4, lotus 3d992a2, md5 8c771759): lika i båda = kod, av i båda = bort, tempoTracker.ts
raderad. Bevis: konsertReplay 25 lang + mixar byte-identiska, natt.py identisk, lotus analyserParity 0/787 500 hop. Bortvalda prov: minnet
feedback-kodstadning-flaggor (föreslå inte igen utan nytt skäl). NY REGEL: rattar finns inte som env längre - ett live-prov = tillfällig
env-flagga i koden, godkänt -> konstant, underkänt -> bort. Nästa `ladan.py` tar med städningen (ljuset identiskt) + flyttar tempoTracker.js.

## Från kvällen 2026-10-21 - DIRIGENTENS FÖRSTÅELSE (ägaren: nattens uppdrag, går före allt annat, i denna ordning)
Ägaren i ladan 10-21: "inte latensen det största, utan hur snabbt dirigenten förstår typ av sektion/låt". Latensen är nu ~40 ms till första
rörelse (FAST_BANDS standard) - jaga den INTE vidare. Läget: LADAN 2026-10-21 KVÄLL nedan (fem prov blev standard 23:4x).
1. LÅTSTARTEN: efter låtgräns står sektionen 'intro' i 20 block (rangen kräver 20 s historik). Kvällens inspelning
   (tools/ladan-2026-10-21/lang-20261021T203952.wav, ej i git): ny låt ~140 s, 'high' först 151 s och sedan fladder. MÄT med
   tools/sektionLag.mjs + en ny del i den: tid från låtgräns (LATGRANS/boundaryCount) till första rätta sektion och första look som håller
   >= 8 s, på 24 lang + kvällens. PROVA i DMX-profilen först (SECTION_CARRY, SECTION_EARLY_S, ...); behövs ändring i delade analysatorn
   (t.ex. bär nivåskalan från förra låten / jämför mot kvällens block i stället för bara låtens 20) -> analysator-fynd.md (eller bygg opt-in
   med paritet i båda repona som 10-21 FAST_BANDS, om ägaren sagt till). Målet: rätt sektion inom ~5 s efter låtstart utan mer fladder.
2. NATTENS MÅTT: natt.py:s 'kick->ljus' mäter från frame.kick, som är brus (fynd 10-19). Lägg in tools/ljusLag.py (riggens ljus mot ljudets
   basanslag: korskorr + 90 % av toppen) och tools/sektionLag.mjs (etikett mot ljudets nivåskifte upp/ned + fladder) i natt.py och
   scoreboard.md, så varje natt mäter det ägaren bryr sig om. Ny baslinje-rad efter bytet.
3. RÖDA TRÅDENS TAPP: med FAST_BANDS sjönk 'hör ihop' 81 -> 77 % och återseende 67 -> 64 % (24 lang; SECTION_WIN 2 tog tillbaka en del:
   återseende 76 %). Hypotes: beatFeed viker nu det snabbare onset.kick -> rutnätet flyttas ~20 ms -> kickgrinden -> sektionerna skiljer 8 %.
   Bevisa/fälla hypotesen (t.ex. mata beatFeed med 2048-vägens onset i en bänkvariant) och föreslå en fix som behåller tajtheten.
4. KICKFLAGGAN (fynd 10-19, öppet hos lotus): frame.kick fyrar på kylningens kant (66-94 ms före slaget) och driver KICK-BYPASS-rendern,
   registerKick och tilliten. Följ upp med lotus via analysator-fynd.md; DMX-sidan får prova att ersätta KICK-BYPASS/registerKick med
   onset.kick-toppen (nu 5 ms efter ljudet) - opt-in med bevis.
1-2 KLART 2026-10-22: latStart.mjs + natt.py bank v3 (ljusLag/sektionLag); låtstartens fel = starka låtstarter (hiStart 38 %), inte intro -> prov EARLY_DB 1,5.
3 KLART 2026-10-22: --feed2048 == FAST_BANDS=0 (sektion/look 0 % olika) - mekanismen bekräftad, men med dagens standard ger FAST_BANDS återseende 73 -> 76, hör ihop 76 -> 79: inget tapp, ingen fix.
4 KLART 2026-10-22: mätfälla 52 (bänkarna utan registerKick/KICK-BYPASS, konsertReplay --live-kick, ±5 ms); onset.kick klampad 0/1 -> kick på toppen kräver analysatorn (fynd 10-22).
5. FACIT: be ägaren (i rapporten) om fler långinspelningar med 'Drop!'/'Minidrop!'-markeringar och gärna refrängstarter - det mesta i kväll
   vilar på bänkens egna mått.
INTE NU: mer latensjakt, snabb dropkropp (FAST_BANDS '2'-varianten gav drops 68 -> 57; kräver omkalibrering mot facit).

## Från kvällen 2026-10-20 - DEN TVÅDELADE ANALYSATORN (ägaren: nattens uppgift, går före allt annat)
Ägaren: "analysera den tvådelade analysatorn. Kan vi förbättra den och göra fördelningen bättre? Ena med mål snabbaste latens och andra
bästa analys." PRINCIPEN (ägaren): SNABBA DELEN = LJUSSTYRNINGEN (det ljuset reagerar på direkt: kick/onset, basenergi, nivå,
drop/minidrop-smällen, taktens puls) - minsta latens och jitter, inget annat. LÅNGSAMMA DELEN = INPUT TILL DIRIGENTEN (tempo, taktfas,
sektion, karaktär/profil, build/refräng, låtgräns) - bästa analys, får ta tid. Mät varje fält mot den regeln. KEDJAN HELA VÄGEN (ägaren):
snabb analys -> EFFEKTEN (render per ruta, ljusstyrning) och långsam analys -> DIRIGENTEN -> EFFEKTEN (vilken look, palett, tier, manus).
Kartlägg även gränsen dirigent -> effekt: dirigenten (stepDirigent/switchLook, stepPalette) körs i dag inne i render() varje ruta (200 Hz)
i motorns tråd fast den fattar beslut några gånger per minut - vad kostar den per ruta (µs, skräp), vad behöver den läsa varje ruta, och
kan den köras sällan/utanför den heta vägen (t.ex. på långsamma sidans takt) så att render bara gör effekt + energi + kalibrering?
Undantag som MÅSTE vara snabba: dropens/minidropens lookbyte och smäll (drop-steget). Förslag med µs per ruta före/efter och bevis
att showen är identisk (konsertReplay 24 lang, natt --snabb). Dirigenten och effects.ts är DMX:s egna - får provas (opt-in/bevis). DMX kör delningen live (analyserProfile.ts ANALYSER_SPLIT 'worker' sedan 09-24): snabba sidan i motorns tråd, långsamma
(tempo/gridfas/sektion) i slowWorker på egen kärna. GÖR:
1. KARTA: vad räknas var i dag (analyser.ts + split.ts + slowWorker.ts + beatFeed.ts), per hop: µs, vilka fält ljuset läser direkt från
   den snabba sidan (kick, onset, bodyDb, nivå, drop/mini) och vilka som kommer från den långsamma (med hur många hop/ms fördröjning).
   Mät med Node 24 (Pi:ns version) i bänken: process() p50/p99 per sida, recordens storlek/frekvens, kö/fördröjning snabb -> långsam -> tillbaka.
2. FELPLACERAT: det som ligger på snabba sidan men inte behövs inom ett hop (flytta ut = lägre latens/jitter), och det som ligger på
   långsamma sidan men borde vara snabbt (drop/onset-beslut som väntar), eller som fick sämre analys för att det tvingades vara billigt
   (kortare fönster, grövre upplösning, färre tempokandidater) - där den långsamma sidan har budget för mer. Även beatFeed.ts (DMX-sidan,
   viker onset.kick var 250 ms i motorns tråd) - hör den hemma på långsamma sidan?
3. FÖRSLAG med siffror: snabba sidans µs/hop och kedjan ljud -> DMX före/efter; analysens kvalitet (tempo/sektion/drop mot facit,
   konsertReplay 24 lang) före/efter. Bit-identiskt där bara platsen byts (splitProof).
REGLER: delade filerna (analyser.ts, split.ts, slowWorker.ts, tempoTracker.ts) ändrar du INTE - förslagen skrivs i analysator-fynd.md
(lotus-morgonagenten bygger dem i båda repona). DMX-sidan (beatFeed.ts, index.ts, analyserProfile.ts) får du prova, med bevis. Rapportera
i artifacten under egen rubrik. Inget deployas.
KLART 2026-10-21 (nattagenten): karta + förslag i tools/natt/delning-2026-10-21.md, fynd P1/P5 + kick-tillägg i analysator-fynd.md.
  Node 24 PC: snabba 13,6-15,8 ms/s (FFT:erna ~61 %), långsamma 2,5-2,8 (~40x marginal), dirigenten 0,15 ms/s (lämnas i render).
  Ljusets bandfält ur 2048-FFT:n 21-27 ms efter ljudet = största latensen (P1 till lotus). DMX_ONSET_LAG_MS=15 provad och förkastad.

## LADAN 2026-10-19 KVÄLL
19:21 LÖPANDE TAKT UTE (ladan.py utan env, md5 lika, NRestarts 0). Ägaren: 'takten sitter bra nu' -> GODKÄND, är redan kodens enda väg.
19:27 PROV LIVE (ladan.conf): DMX_SECTION_BODY_HIGH=2000 DMX_SECTION_BODY_HIGH_DB=2 (grundfixen, delade analysatorn de111d4) - väntar på ögat.
19:32 GODKÄND (ägaren: 'refrängen håller efter dropen') -> STANDARD i DMX-profilen (SECTION_BODY_HIGH 2000 / _DB 2, backup-tagg
   backup/fore-section-body-high-2026-10-19), env-provet = profilen byte-identiskt (2 lang), deployat utan env, ladan.conf tom, md5 lika.

## LADAN 2026-10-21 KVÄLL
23:4x STANDARD (ägaren: 'kör standard'; backup-tagg backup/fore-kvallens-prov-2026-10-21): DROP_SEC_HIGH (enda vägen), MINI_ENERGY (enda
vägen, golv DMX_MINI_E_MIN_MS 250), SECTION_UNIT_MIN_MS 4000 -> 2000, DMX-profilen FAST_BANDS '1' + SECTION_WIN '2'. Bevis: env-provet ==
ny standard byte-identiskt (natt --snabb + kvällens inspelning). Deployat utan env, ladan.conf borta, md5 lika, NRestarts 0.
22:37 UTE (Pi 10.38.24.218 via hotspot Pixel_9285): lotus-fixen 19bebf7 + FAST_BANDS-koden (analyser.js, effects.js, md5 lika) och
PROV i ladan.conf: DMX_DROP_SEC_HIGH=1 DMX_FAST_BANDS=1. NRestarts 0, båda flaggorna i processens env. Första körningen avbröts av
'Unable to open channel' i warmup-steget (Pi:n uppe 2 min) efter filkopian - omkörning gick igenom. Väntar på ägarens öga.
Backa ett prov: `python tools/ladan.py --env <det andra>`; båda: `python tools/ladan.py`.
22:39 LIVEINSPELNING 5 min (tools/ladan-2026-10-21/lang-20261021T203952, ej i git): perf render 0,20 ms, minor 8-12/min max 4-6 ms.
  Tajthet på kvällens ljud (ljusLag): 90 % av toppen 105 -> 40 ms med FAST_BANDS, korskorr 90 -> 10 ms.
ÄGAREN: 'inte latensen det största, utan hur snabbt dirigenten förstår typ av sektion/låt'. Live: ny look 4-6 s efter sektionsbytet
  (SECTION_UNIT_MIN_MS 4000), sektionsetiketten själv 3-8 s efter ljudet. 22:5x PROV DMX_SECTION_UNIT_MIN_MS=2000 (replay: 4,0 -> 2,0 s,
  korta looker 3 -> 2, minidrops lika). + ÄGAREN: minidrop efter energin -> opt-in DMX_MINI_ENERGY=1 (look+stöt 0,60 -> 0,31 s,
  tillbaka 3,9 -> 0,9 s). ladan.conf nu: DROP_SEC_HIGH, FAST_BANDS, SECTION_UNIT_MIN_MS=2000, MINI_ENERGY. Väntar på ögat.
  SEKTIONSETIKETTEN MÄTT (tools/sektionLag.mjs, 25 inspelningar 150 min, ljudets nivåskifte >= 5 dB -> etikett): WIN 4 (i dag) upp 0,7 s /
  ned 2,9 s (p75 5,2), korta delar 165/513, 3,12 byten/min; SECTION_WIN=2: upp 0,3 / ned 1,3 s (p75 4,2), korta 143/467, 2,83/min (snabbare
  OCH mindre fladder). RUN 3 snabbare ned men fladder 233/649 - nej. 23:1x PROV DMX_SECTION_WIN=2 i ladan.conf (5 prov nu).
  Showen 24 lang (konsertReplay, kvällens 4 prov -> + WIN 2): byten 2,87 -> 2,62/min, återseende 73 -> 76 %, hör ihop 77 -> 78 %, kort look
  16 -> 15 %, dropens look kvar +10 s 68 -> 76 %, drops 68 -> 66. (Före kvällens prov: byten 2,79, återseende 67, hör ihop 81.)

## NÄSTA LADAN-BESÖK (ägaren 10-19: vänta till dess)
ÄGAREN 10-26: ALLA FYRA PROV I EN KÖRNING (Pi:n nåddes inte 10-26, PC på hemmanätet): `PI_HOST=<ip> python tools/ladan.py --env DMX_MANUS_TOP=2
  --env DMX_SWITCH_ON=1 --env DMX_BREAK_CALM=1 --env DMX_TAGFIX=1`. Bänk ihop (natt/2026-10-26-fyra.json): kvällen hör ihop 56 -> 71 %, återseende
  73 -> 84, unika 61 lika, effektivt 25,8 -> 21,9, byten 2,57 -> 2,66, drops 60 lika; pop r 0,32 -> 0,31, mega r 0,17 -> 0,15, mega 90 % 60 -> 65 ms.
+ PROV (natt 10-26): `--env DMX_BREAK_CALM=1` (lugnt break, se NATTEN 2026-10-26) och `--env DMX_TAGFIX=1` (10-25) kan läggas i samma körning.
PROV (natt 10-24 + 10-25, ett paket): `PI_HOST=<ip> python tools/ladan.py --env DMX_MANUS_TOP=2 --env DMX_SWITCH_ON=1` - refrängen släkt med
  versen (hör ihop 56 -> 71 % hela kvällen) + lookbytet på slaget (2 -> 72 %). Backa ett: kör om med bara det andra; båda: utan --env.
KLART 2026-10-23 (STANDARD + UTE, se LADAN 2026-10-23): `PI_HOST=<ip> python tools/ladan.py --env DMX_SECTION_EARLY_DB=1.5` - bara
  DMX-profilens ratt (ingen ändring i delade analysatorn, dist = main 5fd4a8e). Tidiga-refrängspärren (första 45 s efter låtgräns kräver
  high +3 dB över låtens median, men medianen räknas på förra låtens bärda block) sänkt till 1,5 dB. 25 lang (latStart.mjs): high i
  låtens första 20 s 38 -> 49 %, fel 28 -> 25 %, etikett upp p75 4,1 -> 3,0 s, fladder 143 -> 141, hör ihop 79 -> 77 %, drops 66 -> 67;
  mixarna lika. TITTA: kommer refrängens look direkt när en låt startar stark (kvällens 10-21: låten 144 s, high först 151 s)?
  Backa: `python tools/ladan.py` (utan --env). Godkänt -> SECTION_EARLY_DB '1.5' i analyserProfile.ts (standard).
FÖRBERETT 2026-10-21 (ägaren: 'förbered båda') - lotus-fixen 19bebf7 + DMX_DROP_SEC_HIGH=1 i EN körning:
  Lokalt kontrollerat: tsc bygger, node --check 0 fel på dist, deployspärren (analyser_shared.check) ok, flaggan finns i dist/effects.js,
  24 lang (konsertReplay --step 5 --delad-cfg) ladan nu 68/85 % -> båda 70/85 %, dropens look kvar +10 s 67 -> 71 %, drops 67 -> 68.
  1. PC på hotspot Pixel_9285, hitta Pi:n (senast 10.38.24.218).
  2. `PI_HOST=<ip> python tools/ladan.py --dry --env DMX_DROP_SEC_HIGH=1 --env DMX_FAST_BANDS=1` - väntat: analyser.js (+ effects.js,
     beatFeed/split om de skiljer) och ladan.conf med DMX_DROP_SEC_HIGH=1 och DMX_FAST_BANDS=1; inget annat.
  3. `PI_HOST=<ip> python tools/ladan.py --env DMX_DROP_SEC_HIGH=1 --env DMX_FAST_BANDS=1` - en omstart; kolla md5 lika och NRestarts 0.
     (Ägaren 10-21: snabba banden MED i paketet.)
  TITTA: ligger looken kvar genom refrängen när dropen kommer direkt ur en uppbyggnad? Godkänt -> flaggan blir kodens enda väg.
  Backa flaggan: `python tools/ladan.py` (utan --env, ladan.conf skrivs om tom). Lotus-fixen backas bara med gammal dist (a2999d9).
  + SNABBA BANDEN (10-21 kväll, opt-in i delade analysatorn): `--env DMX_FAST_BANDS=1` i samma körning. Ljusets bandfält (spec, onset,
  trumenveloper) 5 ms efter ljudet i stället för 21-27; drops identiska; riggens ljus 15 ms tidigare (korskorr, 19/24 filer). Pris i bänken:
  röd tråd återseende 70 -> 67 %, hör ihop 85 -> 75 % (med DMX_DROP_SEC_HIGH). TITTA: känns ljuset tajtare på trummor/bas? Tappar
  looken sammanhanget mellan vers och refräng? Backa: utan --env DMX_FAST_BANDS=1.
3. PROV (natt 10-20, 171720b): `python tools/ladan.py --env DMX_DROP_SEC_HIGH=1` - en drop som kommer i samma ruta som build-
   inträdet sparades i build-manuset (dropens basstarka look blev låtens build-look) och refrängen bytte bort droplooken 5-10 s efter
   smällen (10 av 67 drops). Med provet blir dropens look refrängens manus-look och ligger kvar. 24 lang: återseende 68 -> 71 %, hör ihop
   85 -> 89 %, drops/minidrops lika. TITTA: ligger looken kvar genom refrängen efter en drop som kommer direkt ur en uppbyggnad?
   Godkänt -> enda vägen (ta bort flaggan, ingen opt-in kvar). (Punkt 1 nedan är UTE sedan 10-19 19:32.)
4. LOTUS-FIXEN 19bebf7 (10-20 morgon, delade analysatorn, ingen flagga - följer med vilken `ladan.py` som helst): SECTION_BODY_HIGH även
   i intro efter låtgräns. Kontroll 10-20 (24 lang): ensam återseende 68 -> 67 %, hör ihop 85 -> 81 %, drops 67 -> 68, minis 383 -> 388;
   ihop med DMX_DROP_SEC_HIGH=1: 70 % / 85 %, dvs provet ger samma +3/+4 ovanpå. TITTA på båda samtidigt.
   OMKÖRT 10-21 (24 lang, konsertReplay --step 5 --delad-cfg, ladan nu = före 19bebf7): ladan nu 68 % / 85 %, + flaggan 71 / 89,
   + lotus-fixen 67 / 81, båda 70 / 85. Dropens look kvar +10 s: 67 -> 72 % med flaggan (lotus-fixen 0). Sektion high efter drop
   +2/+4/+8 s 90/79/79 % i alla fyra. Lotus-fixen = +1 drop, +5 minidrops, annars brus/svagt minus för DMX; flaggan = liten vinst.
1. GRUNDFIXEN (ägaren 10-19, ersätter nattens DMX_DROP_NO_BUILD_S som togs bort): `python tools/ladan.py --env DMX_SECTION_BODY_HIGH=2000
   --env DMX_SECTION_BODY_HIGH_DB=2` (delade analysatorn de111d4). Bänk 24 lang (konsertReplay --delad-cfg --step 5, av -> på): high +2 s
   efter drop 12 -> 33, +8 s 22 -> 36, build 0,5-8 s efter drop 21 -> 14, korta looker 20 -> 16 %, lookbyten 404 -> 413, drops 66 -> 69,
   sektionsbyten 2,64 -> 3,08/min. Nå Pi:n: PC på telefonens hotspot Pixel_9285, Pi:n hamnade där på
   10.38.24.218 senast (port 22-skanning av hotspotnätet hittar den) -> `PI_HOST=<ip> python tools/ladan.py ...`.
0. LÖPANDE TAKT (10-19, i koden, d51f8da; backup-tagg backup/fore-lopande-takt-2026-10-19): rutnätet på kickbandets anslag i stället
   för kick-PLL + tempospärr. Bänk: rutnätets fel mot ljudet 132 -> 28 ms (24 lang), pop 144 -> 6, megamix 198 -> 9. Följer med
   `python tools/ladan.py`. TITTA: sitter gallop/chase/siren/rulle på slagen nu? Backa: deploya taggen.
2. /api/perf efter en kväll: `major` nära 0, `forcedGc` efter pauser (Node 24 + heap-flaggan, ute sedan 10-18).

## TAGGRÄTTNINGEN 2026-10-25 (ägaren: 'rätta taggarna ... som prov med bevis i bänken', inget deployat)
ROTORSAK (kvällen i ett svep, 217 lookval med dirigentlogg): de 16 aldrig valda var blockerade av taggar, inte av passform. Build-trion
  (pulse/stegring/sug) taggad build men saknas i BUILD_LOOKS (36/36 build-val filtrerade bort dem); sju i rutor som nästan aldrig inträffar
  (svall/famn/droppar lugn x refräng 4/66, startskott/blixtnedslag/mellanslag full x intro 7/42 - alla via toggle-tvånget, pump full x vers
  2/49); andrum föll på 90-spärren 21/24; tide även needsBass 0,30 (ladans median 0,23); airglow needsBright 0,40 (19 ggr); 58 % av valen
  toggle-tvång.
PROV REDO: DMX_TAGFIX=1 - build-trion in i BUILD_LOOKS, de sju ett tier-steg till 'fart' (registry.TIER_FIX), andrum/tide ur CALM_ONLY.
  Kvällen i ett svep: av = byte-identisk med kv-baslinjen; på: pulse 6, stegring 4, sug 3 (alla i build), pump 2 (vers), startskott/
  blixtnedslag/mellanslag 1 var (intro); unika 61 -> 67, effektivt 25,8 -> 26,2, återseende 73 -> 74, hör ihop 56 lika, byten 2,57 -> 2,56,
  drops 60 lika; mixarna json-lika i allt (natt/2026-10-25-tagfix.json). Fortfarande 0: svall/famn/droppar, andrum, tide, airglow, breathe,
  dyning, urladdning - toggle-tvånget (refräng och break) och krav, inte taggar. `python tools/ladan.py --env DMX_TAGFIX=1`.
  TITTA: build-trion under uppbyggnaden, startskott/pump när de dyker upp. Godkänt -> taggarna rättas i effektfilerna, flaggan bort.

## FÖRMIDDAGEN 2026-10-30 - TEMPOT (ägaren: 'försöka förbättra takt mm så vi kan få rutnätet att ha rätt tempo'; inget deployat)
KLART: ny bänk tools/tempoMix.mjs (korpusklippen skarvade till kontinuerlig mix med katalogfacit, --all 161 klipp/99 min) + steg i natt.py
  (raden 'tempo'). Baslinje: effektklockan rätt 75,8 % (klipp för klipp 81,7 %), lås efter låtbyte median 5,1 s, aldrig rätt 9/161 -
  andra sökcentrum var analysatorns bpm (frame.bpm 74 % rätt i mixen), som står kvar på förra låten / harmoniskt syskon.
PROV REDO (gren tempo-helsok, main orörd): beatFeed.ts HELA TEMPOOMRÅDET - basens stigning vikt över alla tempon 80-160 (1 %, ett varv/0,6 s,
  ett tempo var 3:e hop), domare bland 3/2-, 2/3-, 4/3-, 3/4-syskon på bas x virvel/diskant, aldrig oktavbyte, hysteres 1,5. tempoMix:
  75,8 -> 84,5 %, lås 5,1 -> 2,8 s, inom 5 s 78 -> 127/161, aldrig 9 -> 2, hopp 0,90 -> 0,57/min; taktKorpus 81,7 -> 91,3 %, byten 1,29 -> 1,20.
  natt (2026-10-30-helsok4.json): sektion/gridfas/korpus identiska, hör ihop 61 -> 63, återseende 83 -> 85, ljusLag 1021 40 -> 35,
    drops mixar 56 -> 57; MEN effektivt 25,6 -> 22,8, r mega 0,17 -> 0,15, kick->ljus pop 96 -> 101 / mega 67 -> 91 (looken: mega backbeat -> gallop 118 s).
  Kostnad beatFeed 12 -> 17 µs/hop (PC). Prova: `git checkout tempo-helsok` + `python tools/ladan.py`; backa: main + ladan.py.
  TITTA: takteffekterna på slaget direkt efter låtbyte i mix, inga halv/hel-fart-hopp i 150-160-låtar, refrängens look.
FÖRKASTAT: samma tempo till analysatorns rutnät (agrid 60,8 -> 67,1 % men sektion upp 2,6 -> 4,1 s), HMM-utjämning, bekräftelse två varv,
  0,5 %-steg, hysteres 1,0 (gridfas 10-21 95 -> 27 %) och 1,25. Fynd till lotus: helsökningen slår frame.bpm (analysator-fynd 10-30).

## KVÄLLEN 2026-11-03 (huvudsessionen, ej deployat - läggs in nästa gång ägaren är i ladan)
KLART: duel tillbaka på trumdetektorns envelopes (ligger på ljudet) med stigning 50 ms och eko-fall tau 0,4 s: ljusLag 10-21 90 % 130 -> 40 ms
  (som före 428e5d9), hopp pop/mega 0,032/0,025 -> 0,028/0,024, blink 0,31/0,43 -> 0,11/0,28. Rör inte duel i natt.
UTREDT, INGET BYGGT: diodblinket frasraknare 8/pendel 6 (session_mono 15 min). Inte kulörtoningens svans (0,002 -> 0,02: identiskt);
  skarpt byte vid svagt ljus (v < 0,35) gav frasraknare 8 -> 4, pendel 6 -> 6 - för lite för ett motoringrepp. Pendels blink sitter vid dropen
  (vit kärna: alla tre dioder -> 255) = ägarens öppna beslut om drop-lookens vita kärna. Lägg ingen natt på detta.
KLART: dropen håller high är STANDARD i den delade analysatorn (ägaren 11-03 'sätt som standard direkt'), flaggan SECTION_DROP_HOLD
  borttagen i båda repona (97dc4d0 / lotus 5c7ac6ce, backup/fore-drop-hold-20261103). LIVE i ladan 11-03 19:45 med duel (172a4b2). Kombinerad bänk:
  megamix t90 -5 -> 35, kick->ljus 152 -> 184, hör ihop 88 -> 84 - ägaren i ladan: 'låt ligga kvar'. Backa INTE drop-hold; vill du vinna tillbaka
  megamix: titta på vilka refrängeffekter som nu spelas längre efter dropen och deras ansats. Ny baslinje i natt innehåller den - jämför sektionsmåtten med det i minnet.

## Från eftermiddagen 2026-11-05 - DAGKÖRNING 2 (ägaren borta 2 h: 'kör på'; går före allt annat, var klar inom ~1,5 h)
Baslinje = 6e448a3 (high-varv + omtaggning kickregn->intro+high, kaskad->high+low+break, standard). Kör först en baslinje-rad (--tag bas).
Förkastat i dag (rör inte): bounce/ripple/split -> versen/fart (pop lampspr 76 -> 64, patch prov/omtagg-gles-trio-20261105.patch); VARV_STEG; tryckvags kanter.
Rör inte drop-hold, duel, high-varv, BUILD_TOPP (väntar på ägarens öga). En ändring i taget mot samma baslinje. Deploya inte.
Fortsätt varför-tabellen i dynamik.md (aldrig valda), en omtaggning per prov:
1. svall, famn, tyngdlyft (fart-tier men bara high; high med full tier har bara full-poolen och de är inte toggles): pröva tier full.
2. bounce, ripple, split: annan plats än versen - pröva break (breaket är lugnt, LAMPTRAPPAN I BREAKET gör glesa looker rätt där) ELLER
   ta bort dem ur SPARSAM i refrängen bara när basen inte är hård. Välj det enklaste, ett prov.
3. gravity (krav + full-tier i low): om tid finns.
Döm: hör ihop, återseende, unika/effektivt, byten/min, korta < 8 s, ljusLag 90 % (alla tre), pop/mega lampspr och dropsprång FÅR INTE FALLA.
Håller det: in i koden som standard, backup-tagg backup/fore-<namn>-20261105. Annars backa + patch + siffror i dynamik.md.
KLART 2026-11-05 (nattagenten, inget deployat): 1 HÅLLER = STANDARD 655cba0 (svall/famn/tyngdlyft tier full; kvällen unika 69->70, effektivt 28,4->28,6,
  allt annat json-likt, korpus identisk; kvällen svall 170 s/famn 31/tyngdlyft 9, förr 0; tagg backup/fore-tierfull-20261105). 2 FÖRKASTAT (trio även break: unika 70->65,
  effektivt 28,6->27,5, pop lampspr 77->76; patch prov/omtagg-trio-break-20261105.patch). 3 utan effekt (gravity fart, + krav 0,10: json-identiskt - spärren sitter i passform/pick;
  patch prov/gravity-fart-krav-20261105.patch). Siffror i dynamik.md.

## Från morgonen 2026-11-05 - DAGKÖRNING (ägaren borta 6 h: 'kör det direkt'; går före allt annat)
Baslinje = natt/2026-11-05.json (high-varv standard e03a2f4). Tryckvags kanter är STÄNGDA (tre nätter, se NATTEN 2026-11-05) - rör dem inte.
Rör inte drop-hold, duel eller high-varv. En ändring i taget mot samma baslinje. Deploya inte (high-varv väntar på ladan när ägaren är där).
1. 35 EFFEKTER ALDRIG VALDA I MIXARNA (bl.a. duel, ripple, pendel, eko-familjen): ta fram VARFÖR per effekt (pool/tier/section-krav,
   fitScore, rotation av, toggle-krav, MANUS_TOP/MIX_TOP_FRAC-fönstret, pickLook). Skriv en tabell i dynamik.md: effekt, orsak, åtgärd
   (släpp in / gallra / låt vara). Pröva högst EN regeländring som släpper in de bästa (döm: hör ihop, återseende, byten/min, korta < 8 s,
   ljusLag 90 %, dropsprång och lampspr får inte falla). Gallra inget ur koden - lista förslagen för ägaren.
2. ÅTERSEENDET 65 % efter high-varv: kan det höjas utan att tryckvagen kommer tillbaka (mega lookTime tryckvag ska stanna nära 21 %)?
   T.ex. att high nr 4+ växlar mellan två looks ur manusHist i stället för en ny. Döm som ovan + mega tryckvag.
Bevisar något sig: in i koden som standard, backup-tagg backup/fore-<namn>-20261105. Annars backa + patch + siffror.
KLART 2026-11-05 kväll (nattagenten, inget deployat): 1 = tabellen överst i tools/natt/dynamik.md (instrumenterad dirigent, filtersteg per beslut).
  Mixarna har bara 34 fria lookval på 80 effekter (41 av 75 beslut = återseende) -> '58 aldrig valda' är mest för få val. Kvällen (238 fria val): 12 aldrig valda.
  Spärrarna: build MANUS_TOP 2 (pulse/stegring/sug/gryning), toggle-tvånget i refrängen (snap/fyrverkeri/drumkit), tier (svall/famn/tyngdlyft/kickregn/kaskad),
  SPARSAM i refrängen (bounce/ripple/split - taggade bara high = i praktiken döda), krav (gravity/tide). Inget gallrat - förslagen i tabellen.
  PROV HÅLLER som opt-in DMX_BUILD_TOPP=1 (5a8e6d5, av json-identiskt): kvällen unika 68->72, effektivt 27,7->28,9, korta 16->15 %, resten lika; builds 12->16 olika,
  men lugna build-looks 3->15 av 39 (siren/hiss/rulle 17->4) - ägarens öga: blir uppbyggnaden för lugn? `python tools/ladan.py --env DMX_BUILD_TOPP=1`.
  2 = FÖRKASTAT DMX_VARV_STEG=2 (byt vart 2:a varv från nr 4): återseende 65->67, men mega tryckvag 21->28 %, lampspr 88->85, r 0,17->0,13 (patch prov/varvsteg-20261105.patch).

## Från ladan 2026-11-06 em - TAKTEN EFTER DROPEN (ägaren i ladan: 'efter drop så tog det kanske 2-3 sekunder innan den tydligt visade takten igen'; går före allt annat)
LIVE i ladan sedan 11-06 15:11: 9914aab + ögonprov DMX_KICKREGN_PAR=1 och DMX_BUILD_TOPP=1 (ägarens dom väntar - rör dem inte).
Bevis: tools/natt/ladan-20261106-drops.jsonl (ws-frames 15 min, ~20 Hz, loggare tools/wslog.mjs; fält t, lv, e, k=kick, b=beat, bpm, bc=bpmConfidence,
  dc=dropCount, m=look, pb=profile.beat). 6 drops. Tydligaste: dc 2->3 vid 184,7 s - analysatorn tappade tempot i breaket (bpm 0 från 174,3 s, 14,6 s)
  och låste först 4,2 s EFTER dropen (bpm 143, bc 1,0). Dc 6->7 (792 s): bpm 154 -> 146 -> 144 och bc 0,64 vid dropen, full tillit först ~4 s efter.
  Dessutom: DROP_LIFT_FLOOR 0,7 håller energin >= 70 % i ~8 s efter dropen -> bastrycket pulsar bara 0,7..1 (svagare takt även när tempot finns).
1. TEMPOT GENOM BREAKET (delade analysatorn, båda repona, analyser_shared.py): när takten tystnar i ett break, behåll senaste låsta tempo + fas i stället
   för bpm 0, och när dropen kommer: ta upp det gamla rastret direkt; dropträffen är nästan alltid en etta -> förankra fasen på dropen.
   Bänka mot korpus + syntet + mixarna (tempo/fas får inte bli sämre vid låtbyten - ghost-wait/guard finns, se pi-dmx-tempo-transitions).
   Mått: tid från drop till låst takt (bc >= 0,8) i mixarna + ladan-loggen (offline-replay om möjligt), mål < 1 s.
2. LYFTETS GOLV: pröva DROP_LIFT_FLOOR 0,7 -> 0,5 (och 0,6). Döm dropsprång, lampspr, ljusLag 90 %, kick->ljus de första 8 s efter dropen.
   OBS ägaren 11-01 ville INTE ha monotont efter dropen och 10-17 inte att energin dör - golvet får inte bort lyftet.
Håller det: in i koden som standard (backup-tagg backup/fore-<namn>-20261106; analysatorn i båda repona + manifest). Deploya inte.

KLART 2026-11-07 (nattagenten, inget deployat): 1 tempot genom breaket = FÖRKASTAT i DMX:s effektklocka (DMX_BREAK_HOLD_MS=20000, patch prov/breakhold-20261107.patch):
  mega lås (tillit >= 0,8 efter drop, tools/dropTakt.mjs) median 1,73 -> 0,67 s, > 1 s 12 -> 10 av 24, klockan borta före drop 2 -> 0, tempoMix 84,5 -> 86,9 %, grid40 62 -> 67 %,
  MEN mega dropsprång hög 0,50 -> 0,46, kvällen unika 70 -> 66. Bara dropens upptag: lås 4,0 s (sämre). Analysatorns del -> analysator-fynd.md (ÖPPET 2026-11-07).
  2 golvet = opt-in DMX_DROP_LIFT_FLOOR (737a126, standard 0,7 json-identiskt): 0,5 -> puls p90-p10 0,8-8 s efter drop pop 0,36 -> 0,40, mega 0,60 -> 0,61, medelljus -0,01,
  lampspr pop 76,8 -> 76,3, dropsprång lika/upp, dirigent lika. REDO: python tools/ladan.py --env DMX_DROP_LIFT_FLOOR=0.5 (ögat: pulsar det efter dropen utan att lyftet dör?).

## NATTEN 2026-11-07 (nattagenten, inget deployat; commits på tempo-helsok, pushad)
Baslinje 4f81d7b (full) json-identisk med 11-06. Brister: (1) megamix: 12 av 24 drops når tillit >= 0,8 först efter > 1 s (median 1,73 s; 178,9/310/392 s aldrig inom 15 s) -
  det är tilliten, inte klockan (borta bara före 2 drops); (2) korpus r 0,35 (kickregn-paret väntar på ögat); (3) ljusLag 90 % lang1021 40 ms mot 15.
  Tajthet oförändrad: kick->ljus pop/mega/korpus 123/187/136 ms, ljusLag 90 % 15/15/40. Uppdragen ovan KLART.
  NÄSTA (förslag): tillitens uppgång efter drop (0,12 per kick = ~12 kickar till 0,8) utan att hålla rutnätet i breaket - det var hållet som kostade dropsprånget.

## NATTEN 2026-11-06 (nattagenten, inget deployat; commits på tempo-helsok, pushad)
KLART: inga nya kvällsuppdrag. Baslinje a6df6a8 (full) json-identisk med 11-05 tierfull-full. Brister: (1) korpus r 0,38 -> 0,35 sitter i 5 klipp där
  kickregn (en lampa av fyra) tar refrängen efter tryckvag/drops: energiR15 139 0,60 -> -0,18, 176 0,83 -> 0,09, 112 0,62 -> -0,04 (refrängen mörkare än versen);
  (2) 58 effekter aldrig valda i mixarna (34 fria val, känt); (3) ljusLag 90 % lang1021 40 ms mot 15 i mixarna.
  PROV HÅLLER som opt-in DMX_KICKREGN_PAR=1 (3bb1b2b, av json-identiskt): i 'high' tänder kicken lampan + den mittemot. Korpus r 0,345 -> 0,374, energiR15 0,325 -> 0,330,
  de fem klippen +0,55/+0,45/+0,27/+0,11/+0,04 (178 -0,07), korpus lampspr 89,95 -> 89,70; mixarna/kvällen/ljusLag identiska (kickregn väljs inte där).
  Tajthet oförändrad 123/187/136 ms, ljusLag 90 % 15/15/40. Analysatorfynd: inga nya.
  REDO FÖR LADAN: python tools/ladan.py --env DMX_KICKREGN_PAR=1 (ögat: ser regnet fortfarande ut som regn med två lampor i refrängen?).

## NATTEN 2026-11-05 sent (nattagenten, inget deployat; commits på tempo-helsok, pushad)
KLART: dagkörning 2 (se KLART ovan). Baslinje 606fef8 (full): mixarna = omtagg-kk; KORPUS r 0,38 -> 0,35 (energiR15 0,335 -> 0,325, nivaR15 0,457 -> 0,453) sedan 457c75c
  = kickregn/kaskad-omtaggningen 6e448a3 (dagkörningen mätte bara --snabb, korpusen syns inte där). Mest i uppvärmningen; rätt mått faller 0,01 - ägarens öga, inte backat.
  655cba0 (tierfull) full: korpus identisk med 606fef8. Tajthet oförändrad: kick->ljus pop/mega/korpus 123/187/136, ljusLag 90 % 15/15/40. Analysatorfynd: inga nya.
  REDO FÖR LADAN: python tools/ladan.py (kod: high-varv, omtaggningarna kickregn/kaskad + svall/famn/tyngdlyft) eller --env DMX_BUILD_TOPP=1.
  NÄSTA (förslag): gravity och trion bounce/ripple/split kommer inte in med taggar - gallring är ägarens val; korpus-r efter 6e448a3 värd en titt (vilka klipp).

## NATTEN 2026-11-05 kväll (nattagenten, inget deployat; commits på tempo-helsok, pushad)
KLART: dagkörningens två uppdrag (se KLART ovan). Baslinje 457c75c json-identisk med 01ca9c5. Tajthet oförändrad: kick->ljus pop/mega/korpus 123/187/136 ms,
  ljusLag 90 % 15/15/40. Analysatorfynd: inga nya. NÄSTA (förslag): ägaren tittar på BUILD_TOPP i ladan; taggfrågan för bounce/ripple/split (bara high + SPARSAM) och
  kickregn/kaskad (fel tier för sin enda sektion) - omtaggning eller gallring är ägarens val.

## NATTEN 2026-11-05 (nattagenten, inget deployat; commits på tempo-helsok, pushad)
KLART 2026-11-05: inga nya kvällsuppdrag. Baslinje natt/2026-11-05.json (01ca9c5) json-lik med 11-04-highvarv (ingen ny kod): kick->ljus pop/mega
  123/187, r 0,29/0,17, ljusLag 90 % 15/15/40, lampspr 76/88, dropsprång hög pop/mega 0,26/0,50, återseende 65 %, hör ihop 81 %.
  PROV FÖRKASTAT (DMX_TRYCK_ANSATS, koden backad, patch tools/natt/prov/tryckansats-20261105.patch, av json-identiskt): tryckvags kanter med
  trumkickens ANSATS (stigning 50 ms) men klockans utklingning (tau 0,3 slag, räknad i slag):
    mått                av      1 (bara trum)  2 (max m. klockan)
    mega kick->ljus / r 187/0,17  149/0,18     173/0,19
    ljusLag 90 % p/m/1021  15/15/40  30/15/35    15/15/35
    dropsprång hög pop/mega  0,26/0,50  0,21/0,50  0,24/0,49
    lampspr pop/mega    76/88   79/87          76/84
  SLUTSATS efter tre nätter (TRYCK_DRUM 1/2, ANSATS 1/2): varje sätt att flytta kanternas topp mot trumslaget sänker pops dropsprång (kanterna lyser
  på fel slag/mer före dropen) - kick->ljus-vinsten i megamix kostar alltid drop-kontrast. Lägg INTE fler nätter på tryckvags kanter utan ägarens ord.
  NÄSTA (förslag): 35 effekter aldrig valda i mixarna (bl.a. duel, ripple, pendel, eko-familjen) - gallring/varför-analys; återseendet 65 % efter high-varv.

## KVÄLLEN/NATTEN 2026-11-04 sent (nattagenten, inget deployat; commits på tempo-helsok, pushad)
KLART: baslinje 21e88dd json-identisk med looktak-av. High-varv 4+ standard e03a2f4 (se KLART under eftermiddagens uppdrag). REDO FÖR LADAN:
  python tools/ladan.py (kodändring, ingen env). NÄSTA: tryckvags kanter (trumenvelop som ansats, klockans utklingning) mot NY baslinje e03a2f4.

## NATTEN 2026-11-04 (nattagenten, inget deployat; commits på tempo-helsok, pushad)
KLART 2026-11-04: inga nya kvällsuppdrag (11-03-kvällens 'rör inte duel', 'ingen natt på diodblink' följda). Baslinje natt/2026-11-04.json (e63993a = live
  duel+drop-hold): json-lik med 11-03-duel-drophold. Mot 11-03-baslinjen: mega kick->ljus 152 -> 184, r 0,16 -> 0,12, ljusLag mega 90 % -5 -> 35,
  10-21 130 -> 40 (duel), hör ihop 88 -> 84, återseende 82 -> 78, korta 27 -> 23 - allt drop-hold + duel, ingen ny kod.
  Megamix lookar: motor 128 s -> sidokedja 121 s (drop-holds basstarka drop-look), tryckvag 218 s (0-300 s nästan bara tryckvag i high).
  DIAGNOS mega t90 35: INTE lyftet som håller i refrängen (rad 1569 av som diagnos: t90 35 kvar). Medelljusets topp ligger 115 ms efter
  basanslaget = tryckvags kanter på effektklockans soft(0,12 slag).
  PROV FÖRKASTADE (koden backad, av-läget json-identiskt sido-av):
  (1) DMX_SIDO_DRUM=1 sidokedjans ytterpar på trumdetektorns kick (duels stigning 50 ms/tau 0,4): mega kick->ljus 184 -> 163, r 0,117 -> 0,107,
      ljusLag hela megamix 600 s oförändrat (90 % 35 -> 35, lyft 0,44 -> 0,45) - showTight:s frame.kick-mått flyttar sig, ljudmåttet inte.
  (2) DMX_TRYCK_DRUM=1 tryckvags kanter på trumenvelopen: mega kick->ljus 184 -> 144, r 0,115 -> 0,141, medeltopp 115 -> 35 ms, MEN ljusLag pop
      90 % 15 -> 30 ms, dropsprång pop hög 0,26 -> 0,22, lyft mega 0,45 -> 0,40.
  (3) DMX_TRYCK_DRUM=2 max(klockans soft, trumenvelopen): mega r 0,115 -> 0,134, medeltopp 115 -> 50 ms, lyft 0,45 -> 0,47, ljusLag lika (1021 40 -> 35),
      MEN dropsprång pop hög 0,26 -> 0,23 / mega lugn 0,37 -> 0,36, lampspr mega 83 -> 74, träff mega 0,42 -> 0,39. Kanterna lyser mer mellan
      slagen -> mindre kontrast mot mitten och mindre drop-språng.
  NÄSTA: tryckvags kanter - trumenvelopen som ANSATS men samma utklingning/golv som klockans soft (0,15 + 0,85*soft, tau 0,3 slag), så kanterna
  inte lyser mer mellan slagen; döm på ljusLag-medeltoppen + dropsprång + lampspr. Diodblink/duel: rör inte (ägaren 11-03).

## NATTEN 2026-11-03 (nattagenten, inget deployat; commits på tempo-helsok, pushad)
KLART 2026-11-03: inga nya kvällsuppdrag (11-01/11-02 alla KLART, live 11-02 18:42). Baslinje natt/2026-11-03.json (2fe89b7 = live): mixar/kvällen
  json-lika med 11-02-effektsvep (MINI_LIFT 4 -> 2 s syns inte i mixarna). Mot 11-02-baslinjen (4ee495b): kick->ljus pop 136 -> 123 / mega 147 -> 152,
  hör ihop 80 -> 88, ljusLag 90 % pop 15 / mega -5 / 10-21 40 -> 130 ms (effektsvepet 428e5d9: duel på effektklockan med soft i stället för trumenveloper).
  OBS mätfälla: ljusLag korskorr på 10-21 är platt (0,82-1,00 över -50..200 ms) - 10 <-> 120 ms är brus, döm på t90 + medelkurvan.
  Diodblink session_mono (dynBench): sidoBlink 1,3 -> 0,6/lampa/min; kvar frasraknare 8, pendel 6, twin 6, eko 4 (siren/tryckvag 0).
  PROV FÖRKASTAT DMX_SOFT_LEAD=0.12 (soft-effekterna läser klockan 0,12 slag före så toppen landar på slaget): kick->ljus pop 123 -> 120, mega 152 lika,
  r +0,01, MEN ljusLag 90 % pop 15 -> 30 / mega -5 -> 35 ms. Toppen styrs av energilagret (basen ~0,1 slag efter klockan), inte effektens fas. Koden backad.
  NÄSTA: diodblinket i frasraknare (ny soft 28fb258) och pendel; ljusLag 10-21 t90 130 ms - pröva duel med trumenvelopen som ansats + soft-utklingning.

## NATTEN 2026-11-02 (nattagenten, inget deployat; commits på tempo-helsok, pushad)
Baslinje natt/2026-11-02.json (4ee495b = gårdagens kod): hör ihop 66 -> 80, återseende 86 -> 82, kick->ljus pop 104 -> 136 / mega 107 -> 147
  (sidokedja/tryckvag med mjuk stigning tog duel/rave:s platser; tryckvag 216 s av mega 600), ljusLag 90 % pop 45 -> 15, r mega 0,20 -> 0,16.
  Snabbkörningen med d384205 + d2ee3b4 json-identisk (vidga/fyrverkeri väljs inte i mixarna). REDO FÖR LADAN: python tools/ladan.py (kodändringar).
  NÄSTA: hyrkitet 2/3 (startlistan ovan), mjuk puls i äldre refrängeffekter, bröllopsläget; siren/twin-blinket kräver motorbeslut (ägaren).

## NATTEN 2026-11-01 (nattagenten, inget deployat; checkouten står på tempo-helsok = det som kör i ladan, commits där, ej pushad gren)
KLART 2026-11-01: inga nya kvällsuppdrag. Baslinje natt/2026-11-01.json (2405334): mot 10-30 hör ihop 61 -> 66, återseende 83 -> 86, effektivt
  25,6 -> 23,6, r mega 0,17 -> 0,20, kick->ljus mega 67 -> 107 (lookvalet: gallop 112 s), ljusLag 1021 40 -> 35 - helsökningen + drop-fixarna 10-30.
  NÄSTA 10-30 (gridfas 71 %) KLART: mätfel - provet hade ~235 ansatser mot ~513 (konfidensgrinden 0,35 släppte färre fönster). natt.py visar nu n.
  10-27 punkt 3 KLART som opt-in 5d0c558 DMX_WARMUP_GC=1 (en full GC när uppvärmningen är klar; PC 12 ms, 34,0 -> 16,6 MB) - mät live /api/perf min 1-5.
  PROV REDO d12b12e DMX_STAIR_BREAK=1 (lamptrappan även i sektion break): break mega 2,25 -> 1,58 lampor, alla fyra 63 -> 25 %; dropsprång efter
    lugnt mega 0,366 -> 0,392; drops/kvällen lika; r mega 0,20 -> 0,19. Av json-identiskt. `python tools/ladan.py --env DMX_STAIR_BREAK=1`.
  Kvar för ladan: FLANK_SILENT_LV (2405334) ej deployad - går före; ett i taget.

## NATTEN 2026-10-30 (nattagenten, inget deployat)
KLART 2026-10-30: inga nya kvällsuppdrag. Baslinje natt/2026-10-30.json json-identisk med 10-29 i alla delar.
  BRIST: effektklockans tillit mäts mot frame.kickAtMs, som grindas på ANALYSATORNS rutnät - mot effektklockan slump (kvällssvepet: på slaget
    50,5 %, fasfelet jämnt; lang-180531 R 0,02-0,15 mot effektklockan, 1,00 mot analysatorns 128 BPM i en låt på 90). Fynd 10-30 till lotus.
  FÖRKASTAT: DMX_TRUST_RISE=1 (tilliten på basens ansatser +6 dB / 0,6 slag): hör ihop 61 -> 61, r pop 0,31 -> 0,19, mega 0,17 -> 0,14,
    kick->ljus pop 96 -> 117, drops mixar 56 -> 52; MEN gridfas 62 -> 71 % inom 40, ljusLag pop 90 % 45 -> 15. Av json-identiskt, koden återställd.
  NÄSTA: isolera vad i provet som gav gridfas 71 % (coastens nollning läser onBeatRate -> clockDetBpm/gridCoasting) - eget prov utan att röra tilliten.
  Uppvärmningens gc (10-27 punkt 3) fortfarande ej gjord: PC:n Node 22.

## NATTEN 2026-10-29 (nattagenten, inget deployat)
KLART 2026-10-29: baslinje natt/2026-10-29.json = 10-28 feedrise2-std i mixar/ljusLag/sektionLag/kvällen (korpus+ladan1008 nya: korpus 125 ms/0,41/r 0,32).
  LADAN 10-28 NÄSTA (1) KLART: gridfas p25 -115 = EN låt (89,7 BPM) i 180531: analysatorns skuggrutnät (onset.kick-vikningen) hittar ingen topp och
    fryser på 127,5 BPM; effektklockans fas hoppar ett halvt slag. Analysatorns rutnät på icke-harmoniskt tempo: pop 13 / mega 32 / kväll 34-45 % av
    tiden; tilliten kvällen 0,82 (ett rutnät) -> 0,73. Ett rutnät: samma fönster +12..+29 ms. Skript: scratch gridWin.mjs/gm.mjs (sektionLag-kopia, --one).
  (2) FÖRKASTAT: tre prov där analysatorns rutnät följer vid fel tempo (tempo+fas / bara tempo / frame.bpm): hör ihop 61 -> 68/71/67, MEN sektion upp
    2,6 -> 7,4/4,6/4,6 s, drops 60 -> 57/55/59, effektivt 25,6 -> 23,8/22,1/20,7 - sektionerna är inställda på det felaktiga rutnätet. Fynd 10-29 till lotus.
  (3) FÖRKASTAT: beatFeed läser frame.kickRise - inte bit-identiskt (beatFeeds ring pausar vid bpm 0): gridfas 62 -> 66 %, hör ihop 61 -> 59.
  (4) KLART: minidrop 62/10 min = analysatorns miniDropCount, oläst av DMX sedan 10-11 (MINI_SPACING_MS 1 -> en per slag i low/eko). Ingen ljuseffekt.

## NATTEN 2026-10-28 (nattagenten, körd på kvällen, inget deployat)
KLART 2026-10-28: baslinje natt/2026-10-28.json json-identisk med 10-27 feedrise-std. Kvällens uppdrag 10-27:
  1 KLART: kopplingen bevisad (analysatorns kickgrind/taktfas läser cfg.beat). PROV 7ea12f8 DMX_FEED_RISE=2 (skugg-BeatFeed med gamla
    vikningen till analysatorn via BeatFeed.analyserCfg + setBeatGrid, effektklockan behåller rise): sektion upp 4,1 -> 2,6 s, korta 27/80,
    återseende 79 -> 83, mega r 0,03 -> 0,17, drops 58 -> 60, gridfas +23 -> +22 ms; MEN hör ihop 62 -> 61 (tappet 71 -> 62 sitter i
    effektklockan, inte analysatorn), ljusLag 1021 90 % 25 -> 40 ms. Av json-identiskt, liveLab röktest ok. `python tools/ladan.py --env DMX_FEED_RISE=2`.
  2 KLART: gridfas i sektionLag + natt.py (bank v5, sista kolumnen): median ms slaget efter basens ansats / andel inom +-40 ms.
  3 EJ GJORT: PC:n har Node 22 (inte 24) - uppvärmningens gc kräver mätning live (/api/perf) eller Node 24.
  4 Lotus levererade frame.kickRise (493b5ce) under kvällen - ej provat i beatFeed än (nästa).

## NATTEN 2026-10-27 (nattagenten, inget deployat)
KLART 2026-10-27: baslinje natt/2026-10-27.json json-identisk med 10-26 fyra-std (c62d20d). Kvällens uppdrag A/B/C ovan.
PROV (EJ REDO) 491f9c7 DMX_FEED_RISE=1 - se (A) ovan. Fynd till lotus: onset.kick-klampningen flyttar gridet +130 ms (analysator-fynd.md 10-27).

## NATTEN 2026-10-26 (nattagenten, inget deployat)
KLART 2026-10-26: baslinje natt/2026-10-26.json json-identisk med 10-25 (5a12e80). Inga nya kvällsuppdrag, inga nya inspelningar.
PROV REDO (b8c6553): DMX_BREAK_CALM=1 - i break tas toggle-tvånget bara ur breakets egna effekter (förr ur hela TOGGLE_POOL:
  'manus break: last takt (15 toggles) -> varannan/bounce/motor'). Kvällen i ett svep: break 9,6 min toggle 62 -> 36 %, breakets egna
  väljs (glesna, morkerslag, dyning, skuggor, urladdning, fyr), återseende 73 -> 76, unika 61 -> 65, effektivt 25,8 -> 26,6, hör ihop 56,
  byten 2,57 och drops 60 lika; mixar r -0,01 (pop 0,32 -> 0,31, mega 0,17 -> 0,16); av json-identiskt. `python tools/ladan.py --env DMX_BREAK_CALM=1`
  (kan tas i samma körning som MANUS_TOP/SWITCH_ON/TAGFIX). TITTA: blir breaket lugnt och glest i stället för stegande lampor?
ÖPPET: eko-överstyrningen efter valet (bassline >= 0,6) ger eko 22 % av break och 19 % av vers - ägarens val 10-11, rörs inte utan ägaren.
  Mega lampAntalR 0,14 (pop 0,27). Skript: scratch secLooks.mjs/breakSeg.mjs (look per sektion ur konsertReplay-json) - kopiera till tools/ om de behövs igen.

## NATTEN 2026-10-25 (nattagenten, inget deployat)
KLART 2026-10-25: 'kvällen i ett svep i natt.py' (NÄSTA 10-24) - bank v4 (cf804de): 10-11-kvällen skarvad (kvall-svep.wav, ej i git) genom
  konsertReplay som live + rodTrad i varje körning, även --snabb (~6 min). Baslinje json-identisk med 10-24; kvällen hör ihop 56 / återseende 73 %.
PROV REDO (490be1e): DMX_SWITCH_ON=1 - sektionens lookbyte på slaget. konsertReplay --slag: i dag 1-2 % av sektionsbytena på en tick
  (p50 261 ms efter slaget; phraseOk-reserven nästan alltid sann, secBarOk-fönstret missade ticken -> 2 takter extra). Med =1: kvällen på
  slaget 72 %, återseende 73 -> 84, hör ihop 56 -> 61, sektion->look >4 s 61 -> 43; 25 lang 1 -> 72 %, återseende 76 -> 78, drops lika;
  mixarna r -0,01. Ihop med MANUS_TOP=2: hör ihop 71 %, återseende 85 %, unika 61 -> 55. =4 (ettan) förkastat (återseende 58-78).
  `python tools/ladan.py --env DMX_SWITCH_ON=1 --env DMX_MANUS_TOP=2`. TITTA: byter looken på slaget/smällen i stället för mitt i takten?
NÄSTA: gallringen av 16 aldrig valda (ägarens öga); ettan-varianten kräver att sektionsstarten följer barShift (analysator) - inte nu.

## NATTEN 2026-10-24 (nattagenten, inget deployat)
KLART 2026-10-24: baslinje natt/2026-10-24.json = 10-23 + SECTION_EARLY_DB 1,5 (identisk med provet edb15 10-22): sektion upp 4,1 -> 2,6 s, ljus 1021 40 -> 35 ms.
MÄTFÄLLA 53: bänken kör varje lang-fil med NY motor -> kvällens minne (lookPlayMs i pickLook, seenLooks, recentLooks, prevSongLook) nollas
  per fil -> bäst passform (duel) vinner i varje fils början. 10-23-bristen 'duel 33 % av refrängen' = BÄNKARTEFAKT: 10-11-kvällens 23 lang
  skarvade till EN wav (141 min, scratch-skript: rå PCM efter 44-bytes huvud, mono 48k) -> duel 15 %, topp3 43 %, effektivt 11,8 (fil för fil 7,7).
  Men live-bristen syns bara där: hör ihop 56 % (fil för fil 83 %) - pickLook tar minst spelade bland topp 80 %, rel väger noll.
PROV REDO (ce9269e): `python tools/ladan.py --env DMX_MANUS_TOP=2` - med manus väljs bara bland de 2 bäst rankade. Kvällen i ett svep:
  hör ihop 56 -> 63 %, återseende 73 -> 76, refrängen effektivt 11,8 -> 11,1, unika 61 -> 56, drops 60 lika; 25 lang fil för fil och mixarna
  oförändrade; av = 25/25 byte-identiska. TITTA: refrängens look släkt med versens även sent på kvällen? Godkänt -> konstant, flaggan bort.
FÖRKASTAT 2026-10-24: kvällsminne-straff i rankingen (DMX_KVALL_REF) - 0 effekt, rankingen väljer inte när alla ryms i topplistan.
NÄSTA: [KLART 2026-10-25: bank v4] lägg kvällen i ett svep i natt.py (röda tråden mäts där); 16/77 effekter aldrig valda på hela kvällen (breathe pulse airglow tide
  stegring andrum sug svall famn startskott droppar dyning blixtnedslag mellanslag pump urladdning) - ägarens öga om gallring.

## NATTEN 2026-10-23 (nattagenten, inget deployat)
KLART 2026-10-23: baslinje natt/2026-10-23.json json-identisk med 10-22 (UI-städningen c1aa111 ljusneutral). Inga nya kvällsuppdrag.
BRIST: refrängen likadan i varje låt - 25 lang: duel 33 % av refrängtiden, duel+gallop+backbeat 66 %; kvällen 35/77 effekter, effektivt 17.
  Rotorsak: manusTog = takt || bas och löpande takten ger tillit ~1,00 -> nästan varje låt toggle-låt; i high lämnar SPARSAM + tempokrav
  rave/gallop/duel/backbeat (17/20 refrängval hade 2-3 kandidater).
FÖRKASTAT 2026-10-23: (a) toggle-låt bara vid basgång (+takt-förtur): unika 35 -> 42, hör ihop 81 -> 72; (b) utan förtur: hör ihop 64;
  (c) ny helrigg-toggle 'kors' (DMX_KORS, patch tools/natt/kors-2026-10-23.patch): duel i refrängen 33 -> 17 men kors 27 %, mega r 0,17 -> 0,13,
  lampspr 80 -> 71 / 53 -> 45, hör ihop 81 -> 79. Toggle-tvånget är det som håller ihop vers/refräng.
NÄSTA SPÅR: fler helrigg-toggles för high som inte vinner passformen var för sig, eller kvällsminne (straff efter speltid i kvällen) i
  toggle-grenen. Mät med scratch-mönstret: konsertReplay 25 lang --step 5 --delad-cfg --live-kick + rodTrad + refrängens lookandel.

## NATTEN 2026-10-21 (nattagenten, inget deployat)
KLART 2026-10-21: baslinje natt/2026-10-21.json (50e487f) json-identisk med 10-20 i mixarna (pop 99/0,48 r 0,33; mega 37/0,38 r 0,13;
  korpus 117/0,42 r 0,30). Nytt ärligt tajthetsmått tools/ljusLag.py (riggens ljus mot ljudets basanslag): 24 lang medelljusets 90 %
  50 ms efter anslaget (median), korskorr 25 ms.
FÖRKASTAT 2026-10-21: DMX_ONSET_LAG_MS=15 (rutnätet på ljudet: -16 -> -0,5 ms, men riggens ljus oförändrat över 24 lang). Reverterat.
ÖPPET: analysatorfynd P1 (bandfälten ur snabb väg, -15..-20 ms) och kickflaggan (10-19) - lotus.

## NATTEN 2026-10-20 (nattagenten, inget deployat)
KLART 2026-10-20: baslinje natt/2026-10-20.json (a2999d9): pop kick->ljus 99 ms/träff 0,48 r 0,33; mega 37 ms/0,38 r 0,13; korpus 117/0,42
  r 0,30. Mot 10-19: kick->ljus är nu per lampa till topp (showTight a23d4c3, mätfälla 51) + löpande takt + SECTION_BODY_HIGH.
KLART 2026-10-20: 24 lang baslinje (rodTrad): byten 2,77/min, återseende 68 %, kort look 17 %, hör ihop 85 %, drops 67, unika 31/77.
KLART 2026-10-20: opt-in DMX_DROP_SEC_HIGH=1 (171720b), se NÄSTA LADAN-BESÖK punkt 3. Av = 24/24 byte-identiska.
ÖPPET: återseende-missarna (37/116): 24 = sektionsbytet kommer ~4 s in (SECTION_UNIT_MIN_MS 4000, median 4,1 s, p90 7,5) så förra
  sektionens look dominerar korta delar - rörs inte (ägaren backade =0 10-17). 22 av 77 effekter valda i mixarna, 31 på 24 lang.
  Analysatorfynd 10-20: drops i 'intro' efter låtgräns når inte 'high' (12/29).

## NATTEN 2026-10-19 (nattagenten, inget deployat)
KLART 2026-10-19: baslinje natt/2026-10-19.json byte-identisk med 10-18 (pop 125/0,46 r 0,30; mega 150/0,41 r 0,12; korpus 125/0,44 r 0,26).
KLART 2026-10-19: opt-in DMX_DROP_NO_BUILD_S=8 (dc6c64c) - build inom 8 s efter show-drop = dropens landning, ingen build-look förrän
  sektionen lämnat build. 24 lang: kort look 20 -> 17 %, drop->build-korta 12 -> 0, lookbyten 404 -> 377, återseende 80 -> 82 %, hör ihop
  70 -> 74 %, drops 62 lika; mega byten 3,7 -> 3,0/min, ljus full 0,52 -> 0,60. ERSATT 10-19 av grundfixen SECTION_BODY_HIGH (ägaren) - koden borttagen.
ÖPPET: sektionen high bara 4/68 vid show-drop, 22/68 efter 8 s (analysator-fynd 10-19); lugn-effekterna (20) väljs inte i mixarna;
  sektionsfladder 31 av 76 korta looker.

## LADAN-BESÖKET 2026-10-18 15:45-16:20 - ALLT NEDAN ÄR UTE (PC på telefonens hotspot, Pi:n 10.38.24.218, PI_HOST=...)
Resultat: små städningar 15/min -> 8-13/min, längsta liten 4-7 ms på Node 24, render snitt 0,25 -> 0,20 ms. Node 18 (apt nodejs/npm
+ 130 node-paket) AVINSTALLERAD efter ägarens beslut; node/npm/npx = länkar till /opt/node24 i /usr/local/bin. Stora städningar och
mörkerstädningen (forcedGc) ej färdigutvärderade - läs /api/perf nästa gång (efter pauser mellan låtar).

### (checklistan som den var)
1. `python tools/ladan.py` (utan --env; ladan.conf ska vara tom sedan drop-proven blev standard 10-17). Tar med allt sedan 10-17 15:53:
   skräpjakten (render i steg, doubleFields, hsv direkt import + tabell, kalibreringens tal via fält, --interrupt-budget=32768 på Node 18
   i v8Tiering.ts, perfStats skräpfri, BLE borttaget), nattens 10-18-fixar, computeBpm orörd. Ljuset byte-identiskt.
2. Efter 15 min musik: `curl http://<pi>/api/perf` - jämför med 10-16 16:58-17:11 (minor 15/min, längsta 6-10 ms, major ~0, loop max
   14-22 ms). Väntat (bänk Node 18): ~25-45 kB/s skräp -> en liten städning var 1,5-3 min.
3. BLE BORTTAGET UR DMX (10-18, ägaren: 'om det inte är exakt samma BLE-modul som lotus, ta bort den' - DMX hade @abandonware/noble i
   sidovagnen pi-dmx-ble, lotus @stoprocent/noble i motorn). Punkt 1 tar ut motorn utan BLE (bleClient, /setup-sidans BLE-kort, ws-
   meddelandena); sidovagnen + bluetoothd städas bort av punkt 5. Ingen ljusändring - BLE läste bara den färdiga ramen.
4. HEAP-FLAGGAN + STÄDA NÄR RIGGEN ÄR MÖRK (portat från lotus 10-18, där: 0 storstädningar på 28 min med flaggan, tvingad GC ~93 ms):
   EFTER punkt 1: `python tools/ladan_heap.py` (torrkörning) och sedan `--kor` - lägger --heap-growing-percent=200 --expose-gc i heap.conf
   och gc-dark.conf (DMX_GC_DARK=0.6: full GC bara när tystnadsgrinden är stängd >= 1,5 s, ramen helt släckt och gamla minnet >= 60 % av
   gränsen; src/gcDark.ts). Läs /api/perf `forcedGc` (paus, fyllnad) efter en paus mellan låtar + `total.gc.major`. Backa: `--backa`.
5. NODE 24 (10-18, ägaren: 'ta backup och kör på Node 24 i stället för extra kod och toggles'). EFTER punkt 4 (heap-flaggan läggs
   på node-raden oavsett sökväg): `python tools/ladan_node24.py` (torrkörning: arkitektur måste vara aarch64) och sedan `--kor`:
   backup /home/pi/dmx-backup-node18-20261018.tgz (enhetsfil + drop-ins + spi.node) -> Node 24.18.0 i /opt/node24 (tarbollen från
   ~/node24dl på PC:n, sha256-kontrollerad) -> ExecStart pekas om -> spi.node byts mot tools/node24/spi-node24-arm64.node (byggd på
   lotus mot 24.18.0, require + ESM-import provade) -> pi-dmx-ble + bluetooth bort -> omstart, skriver health/perf/journal.
   Stegen provkörda mot en låtsasrot på lotus (backup, byte, sed i drop-ins, återställning). LED-RINGEN ÄR AVSTÄNGD TILLSVIDARE (10-18, ägaren) -
   spi-device laddas inte alls, spi.node-bytet är bara för en framtida påslagning. Kontrollera /api/perf efter 15 min musik mot punkt 2 (bänk: 34 mot 43 kB/s på Node 22 mot 18). v8Tiering.ts väljer själv
   --invocation-count-for-turbofan=100 på V8 >= 12. Backa: `--backa` (packar upp backupen, omstart). Live-allokeringsprofil som på
   lotus (SIGUSR1 + HeapProfiler inkl. bortstädat) går nu även här.

## Från kvällen 2026-10-17 - SKRÄPJAKTEN (ägaren: nattens ENDA uppgift natten till 10-18, se engångsundantaget i nattagentens SKILL.md)
Läget efter dagen (allt på PC, stabilt läge, med V8-flaggan): DMX-motorn 112 kB/s (effects.js 35, boundaryDetector.js 32, analysatorn 21);
lotus-motorn 203 kB/s (tickInner 75 utspritt över ~20 anropsställen med decimaltal, analysatorn 56 med låtbyten, alsaMic 31).
Klart 10-17: delade analysatorn (dmx 6b4963e / lotus 4e264e9, LIVE på lotus 14:04), v8Tiering.ts i båda (dmx a8966ee, lotus 1a0365a LIVE
14:45), lotus micvägens periodbuffert (LIVE 14:45). Ladan: allt väntar på nästa `python tools/ladan.py`.
GÖR i natt: (A) lotus tickInner + helpers (bassBody.step, subKickDb, pulseSplit, trustSmooth, updateBeatClock, processOnset, processDrop,
emitBands) och (B) DMX effects.ts + effects/*.ts + boundaryDetector.ts med recepten; bevisa byte-identiskt efter varje steg; deploya inte.
+ (ägaren ~15:05) FÖRST: mät båda motorerna med Node 18.20.4 (Pi:ernas version, portabel zip i C:/Users/richa/node18, nedladdningen godkänd
av ägaren - se SKILL-undantaget) mot Node 22 med/utan flagga; gör jakten med Node 18 som huvudmått; rapportera 'skulle Node 22 på Pi:erna
hjälpa?' med siffror och risker. Uppgradera inget på Pi:erna.
LADAN 10-17 14:58: deployat utan env (skräpfixar + FLANK_SHORT/STOP_MINI/SUBKICK standard); 15:00 LIVE prov DMX_SECTION_UNIT_MIN_MS=0
(ladan.conf), väntar på ägarens öga. MÄTFÄLLA 49: Pi:erna kör Node 18 (V8 10.2) - flaggan finns inte där.
15:09 BACKAT (ägaren: 'den missar en hel del minidrops iaf') - ladan kör 14:58-läget utan ladan.conf. Bänken (24 lang) gav inte färre
minidrops med provet (390 -> 395); orsaken okänd tills ägarens öga/inspelning med Mini!-markeringar säger mer. Rör inte SECTION_UNIT i natt.
15:5x LIVE (ladan.conf, väntar på ögat): DMX_DROP_LIFT_MS=8000 DMX_DROP_LIFT_FALL_MS=3000 DMX_DROP_LIFT_HIGH=1 DMX_TEMPO_PERSIST_S=3
DMX_DROP_BASS_LOOK=1 (a653837/80039f8/53156e4). Skräpjakten i natt ska bevisas identisk även MED dessa env (kör konsertReplay-beviset med dem också).
KLART 15:53: ägaren 'dropparna känns bra nu' -> alla fem är KODENS STANDARD (2273bb9) och deployat utan env (ladan.conf tom). Natten jämför
mot den nya standarden (ingen env behövs). Ny baslinje natt/2026-10-17-drop-std.json: pop kick->ljus 125 ms (var 100), r 0,30 (0,33).
KLART 2026-10-18 (nattagenten, skräpjakten, inget deployat): stabilt läge = ANDRA VARVET av materialet (första varvet = deopt vid nya
grenar, en rigg med dagars drift ligger i andra). Node 18 (Pi:ns V8) DMX 113 -> 74 kB/s (79ba733 låtgränsen, 85f650a effekterna,
fb70598 dirigenten), lotus 85 -> 41 (9e6501c, 153f7aa, d3cd59d, pushat). Allt byte-identiskt (DMX 24/24 lang + dropTiming + natt
--snabb; lotus engineReplay). MÄTFÄLLA 50: Node 18:s heap-profilerare visar bara överlevare -> tools/skrap/winAlloc.mjs (+ skrapReplay
--varv/--mode, n18compat, probe.py PROBE_RET). Största orsaken på Node 18: decimaltal i modulvariabler (let) boxas vid varje skrivning.
Kvar: analysatorn 20-27 kB/s (analysator-fynd 10-18, computeBpm 0 % TurboFan på Node 18) och DMX-effekterna ~40 kB/s (billiga som fast
look, 70-145 B/anrop i rotation; V8 slutar inlina hsvToRgb i långkörande processen - olöst, fxLab.mjs/fxHook.mjs). Node 22 på Pi:erna:
bara med flaggan (v8Tiering sätter den) DMX 74 -> 49, lotus 41 -> 39; utan flaggan sämre (lotus 94) - rekommendation i rapporten: inte nu.
Nästa deploy `python tools/ladan.py` tar med skräpfixarna (ljuset byte-identiskt) - titta på GET /api/perf mot 10-17.

## Från kvällen 2026-10-17 - SKRÄPET HITTAT (DMX-sessionen, ägaren: 'målet var att få bort allt skräp analysatorn skapar löpande')
Mätt i stabilt läge (allocProf --fran 300, lang-1014): motorn 450 kB/s, analysatorn 183, effects 146, boundaryDetector 47. Störst: V8 optimerar
om en funktion först efter 3000 anrop - computeBpm (4 Hz) och dropStep deoptas på sällsynta grenar och kör sedan otolkat i minuter (TurboFan bara
44 % av tiden), och då boxas alla tal. Flaggan `--invocation-count-for-turbofan=100`: motorn 450 -> 187 kB/s (effects 146 -> 35, analysatorn
183 -> 95), ljuset byte-identiskt på 3 inspelningar. Analysatorns kodfixar (decimaltal via fält, sällsynta grenar i egna metoder, scratch-
buffertar) -> lotus-morgonagenten (analysator-fynd.md 10-17 kväll + lotus morning-todo); med flaggan + kodfixarna 138 kB/s.
I KODEN SEDAN 10-17 (src/v8Tiering.ts, först i index.ts, följer med nästa `python tools/ladan.py`; 24/24 inspelningar byte-identiska).
Titta efter deployen på GET /api/perf mot 10-16 (minor ~15/min, längsta ~10 ms, major ~0 i stabilt läge).
Nattagenten: mät effects.js i stabilt läge med flaggan (vad som är kvar av 35 kB/s) och boundaryDetector (32 kB/s).

## Från eftermiddagen 2026-10-16 - KORT BREAK + STOPP-MINI GODKÄNDA I LADAN (går före allt annat)
LIVE 15:23/15:3x (main 1d5a3de + ladan.conf DMX_FLANK_SHORT_S=1, DMX_STOP_MINI_S=0.6; deploy med nyckel ~/.ssh/id_pidmx, 97da1f6).
Ägaren: 'dropparna känns bra' (kort break), 'minidropparna känns bra, behåll stopp-minidroppen'. GÖR: lyft båda till kodens standard
i effects.ts (FLANK_SHORT_S 1, STOP_MINI_S 0,6; =0 = av), bevisa natt --snabb + dropTiming --step 5 bit-identiska med env-proven, commit,
och skriv i rapporten att nästa deploy är `python tools/ladan.py` utan --env (tömmer ladan.conf).
+ ~15:5x DMX_BASS_SUBKICK=1 LIVE ihop med de två, ägaren: 'sub+kick känns bättre, behåll den' -> lyft även den till standard (basenergin
ur sub+kick; =0 = bodyDb som förr), samma bevis. (Lotus-omdömet 10-15 gällde gamla koden - bass-body kom aldrig ut på lotus-Pi:n.)
KLART 2026-10-17 (nattagenten, 5ebefe5): FLANK_SHORT_S 1, STOP_MINI_S 0,6, BASS_SUBKICK 1 är kodens standard (=0 = av); natt --snabb json-identisk
med gårdagens env, dropTiming --step 5 lang-1014 byte-identisk. NÄSTA DEPLOY: `python tools/ladan.py` utan --env (tömmer ladan.conf).
NYTT PROV 2026-10-17 (nattagenten, ingen kodändring): `python tools/ladan.py --env DMX_SECTION_UNIT_MIN_MS=0` - looken byts PÅ sektionsgränsen
i stället för 4 s in (24 lang: återseende 84 -> 94 %, kort look 13 -> 9 %, byten 2,55 -> 2,70/min; pop kick->ljus 100 -> 125 ms). Titta: kommer
refrängens look på refrängens första slag, och fladdrar det vid korta sektioner? Förkastat: build före drop ur basen borta (precision ~0,2).

## Från kvällen 2026-10-15 - LOTUS: BASEN SOM DMX, SUB+KICK GODKÄND I KÄLLAREN (porterat, opt-in, ej deployat i ladan)
Lotus fick DMX:s basenergi (LOTUS_BASS_BODY, lotus a5e972d/668ffc3). Ägaren: =1 (baskroppen 20-250 Hz) 'lite mörkare, ok, men följer inte bara
bas'; =2 (bara sub+kick 20-120 Hz) 'känns bättre'. Porterat till DMX som opt-in DMX_BASS_SUBKICK=1 (effects.ts BASENERGIN; flank-dropen läser
fortfarande bodyDb). natt --snabb: av json-identiskt; på: kick->ljus pop 125 -> 100 ms, megamix 150 -> 125 ms, r energi 0,34/0,09 oförändrat,
mörkt 0,02/0,03 oförändrat. Lotus-bänken (samma källa): r mot 250-1200 Hz 0,20 -> 0,15 (ladan-wav). REDO FÖR LADAN:
`python tools/ladan.py --env DMX_BASS_SUBKICK=1`. Nattagenten: mät gärna energiMatt med sub+kick som referens.
KLART 2026-10-16 (nattagenten): konsertReplay --bas-ref subkick (716eefa), 24 lang-*.wav (151 min, energiMatt): med sub+kick som referens
lyfter DMX_BASS_SUBKICK=1 r bara +0,01-0,02 (high r_bas 0,49 -> 0,50, r_bas_hp 0,42 -> 0,44; build hp 0,42 -> 0,44), diskanten ner (high r_disk
0,19 -> 0,17), refrängens dal 0,09 -> 0,07, slagdjup/sving lika. Mot bodyDb-referensen oförändrat. Liten skillnad i bänken - ägarens öga avgör.

## Från kvällen 2026-10-14 - KULÖRTONINGEN GODKÄND I LADAN (går före allt annat)
LIVE ~18:55 via ladan.conf DMX_HUE_GLIDE_MS=400 (commit "Kulörtoning opt-in"). Ägaren: "känns mer polerat nu". GÖR: standard 400 i effects.ts
(DMX_HUE_GLIDE_MS=0 = av), bevisa natt --snabb bit-identisk med --env DMX_HUE_GLIDE_MS=400, commit; rapporten: nästa deploy utan --env.
KLART 2026-10-14 ~19:2x (huvudsessionen): standard 400 + SAMMA LJUS SOM EFFEKTEN (ägaren: 'påverkade även energin ... fade är bara när
det går' -> glidkulören skalas till effektens ljus efter gamman, annars skarpt), deployat utan env, 0 filer skiljer. Nattagenten: mät gärna
skarpa kulörhopp på tända lampor (hue-sond: rgb ur eng.universe, hopp > 1/12 per renderruta) och hur ofta toningen faller till skarpt.
KLART 2026-10-15 (nattagenten): tools/hueSond.mjs (--delad-cfg --step 5) på lang-1014: skarpa hopp 149 -> 69 (14,9 -> 6,9/min) med 400 ms;
toningen faller till skarpt pga ljuskravet i 95 av 4760 glidbara byten (2 %); resten av hoppen = drop/mini/fastLight (38) och nytända (52).

## Från kvällen 2026-10-14 - NY LÅNGINSPELNING MED ÄGARENS MARKERINGAR (går före allt annat)
tools/ladan-2026-10-14/lang-20261014T161434.wav (+ .events.json, marks.jsonl; gitignorerad, ligger lokalt): 18:14:34-18:24:34, 10 min,
ladans nivå, kod = main med sektionsstandarden (RUN 5/RUN_IN 3/CARRY 20), TRUST_REPEAT, flank-drop, manus-return, minidrop-kulören.
Ägarens knappar (s från start): drop 54, mini 67, drop 108, drop 173, mini 181, drop 209, mini 262, drop 273, mini 304, drop 341,
mini 447, drop 530, drop 598. GÖR: kör konsertReplay --delad-cfg --step 5 + dropTiming på filen; jämför showens drops/minidrops mot
markeringarna (träff/miss/falsk, fördröjning) och mot events.json (det som hände live); sektionMatt på filen (fladder, intro-andel).
Rapportera vad markeringarna säger om drop-/minidrop-gränsen (ägaren tryckte Drop! 8 ggr på 10 min - fler än showens ~0,3/min?).
KLART 2026-10-15 (nattagenten): live-takt (dropTiming --step 5). Showen gav full drop vid 2/8 drop-markeringar (273, 597); 5 av de 6 övriga
låg på analysatorns fyrning (±1,1 s) efter bara 1,1-2,0 s basbreak (en takt) och blev minidrop pga flankens 4 s-krav; 341 = minidrop.
Mini-markeringar: 2/5 fick minidrop-look (262 blev drop, 304), 3/5 inget (67, 181 = bara nästan-drop 73 %, 447). Omarkerad show-drop: 333.
Analysatorns miniDropCount räknar i skurar (140 på 10 min) -> analysator-fynd 10-15. Idé byggd: DMX_FLANK_SHORT_S=1 (opt-in, 9f417c0):
break >= 1 s räcker om breaket ligger >= 24 dB under taket -> 7/8 drop-markeringar, 1 mini-markering blir drop; 23 filer 0,31 -> 0,72/min,
rätt 34 -> 87, falska 3 -> 7. REDO FÖR LADAN: `python tools/ladan.py --env DMX_FLANK_SHORT_S=1`. NÄSTA: de 3 missade minidrop-markeringarna.
KLART 2026-10-16 (nattagenten, de 3 missade): alla tre (67, 181, 447) = basen borta ~1 s mitt i refrängen och tillbaka; nästan-dropen
fyrar där men ger inget ljus i konsertläget (V123), energilyftet ser inte en dipp som återgår (67 dessutom blockerad av nästan-dropens 4 s-spärr).
Prov 972feb2 DMX_STOP_MINI_S=0.6 (opt-in): stopp 0,6-3 s i high -> minidrop-looken utan energilyft. Live-takt: mini-markeringar 2/5 -> 4/5
(+ drop-markeringen 341 som mini), 2 nya omarkerade; 151 min: minidrops 2,20 -> 2,73/min, drops identiska. Kostnad: blixt 0,1-0,3 s före
10/62 drops (dropSprångHög mega 0,35 -> 0,29). REDO FÖR LADAN: `python tools/ladan.py --env DMX_STOP_MINI_S=0.6` (ihop med
DMX_FLANK_SHORT_S=1 på lang-1014 live-takt: mini-markeringar 2/5 -> 4/5 även där, +1 omarkerad (291), drops lika).
IHOP MED LOTUS 10-15: lotus föreslog MINI_SPACING_MS 1500 (profilen, i stället för 1) mot skurarna; kört ihop med FLANK_SHORT på lang-1014 i
live-takt: bit-identiskt (konsertläget läser inte miniDropCount) -> ingen ljusvinst, bara läsbara loggar. Inte infört.

## Från kvällen 2026-10-14 - SEKTIONSPROVET GODKÄNT I LADAN (går före allt annat)
LIVE 17:57 (main 983d76b + ladan.conf DMX_SECTION_RUN=5, DMX_SECTION_RUN_IN=3, DMX_SECTION_CARRY=20). Ägaren i ladan: "mycket go känsla nu".
GÖR: lyft de tre till kodens standard i DMX-profilen (src/analyserProfile.ts sys: SECTION_RUN '5', SECTION_RUN_IN '3', SECTION_CARRY '20' -
profilen, inte delad kod), bevisa att natt.py/sektionMatt med standard = gårdagens körning med env (bit-identiskt), commit, och skriv
i rapporten att ladan.conf ska tömmas vid nästa deploy (`python tools/ladan.py` utan --env).
KLART 2026-10-14 ~18:1x (huvudsessionen, ägarens 'gör det till standard direkt'): profilen ändrad, sektionMatt 23/23 bit-identisk med
ladans env, deployat utan env (ladan.conf tom, bara analyserProfile.js skilde). Nattagenten: inget att göra här, bara baslinje.

## ANALYSATORN - ÄGARENS PRIORITERING 10-13 (i denna ordning; mät före/efter på alla lang-*.wav i tools/ladan-2026-10-11/, kör
## även konsertReplay --step 5 = live-takt; den delade analysatorn src/analyser.ts ändras INTE utan att lotus-sidan tar samma sak -
## lös i profilen (analyserProfile.ts) och/eller DMX-sidan (effects.ts/egen modul), eller lägg förslaget i analysator-fynd.md)
1. SEKTIONER SOM HÅLLER + INGA FALSKA LÅTGRÄNSER: sektionen fladdrar (low/build/high/intro byts på 5-20 s) och låtgränsdetektorn
   ger 'ny låt' mitt i låtar. Röd tråd, sektionstaket och build-valen hänger på det. Mål: sektioner >= 8 s (andel byten kortare än
   8 s ner kraftigt), falska låtgränser ~0 mot inspelningarnas riktiga låtbyten (lyssna/räkna dem en gång, spara som facit-fil).
   KLART 2026-10-14 (nattagenten, sektionsdelen, ej deployat, INGEN kodändring - befintliga profilrattar): REDO FÖR LADAN
   `python tools/ladan.py --env DMX_SECTION_RUN=5 --env DMX_SECTION_RUN_IN=3` (ur refrängen/mellanlägen kräver 5 raka 1 s-block i
   stället för 3, IN i refrängen fortfarande 3). 23 lang-*.wav (tools/sektionMatt.mjs + sektionStat.mjs): fladder (kort, ej build, ej
   nollning) 41 -> 17, sektionsbyten 3,12 -> 2,34/min, < 8 s 23 -> 18 % (resten = build 4-7 s före refrängen, avsiktligt kvar), high-start
   oförändrad (medel -0,04 s), tid high 40 -> 45 %, low 24 -> 21 %, build 13 % oförändrad. konsertReplay --delad-cfg --step 5: lookbyten
   3,14 -> 2,58/min, återseende 71 -> 81 %, hör ihop 77 -> 80 %, kort look 16 -> 14 %, variation 26 -> 27 looker 11/15 rutor. Showens drops
   bit-lika (dropTiming 44, rätt 35/sen 5), minidrop-looker 320 -> 312. energiMatt (ladans nivå): r_bas high 0,45 -> 0,48, slagdjup lika.
   Kostnad: megamix (överstyrd) r energi 0,18 -> 0,08, pop 0,37 -> 0,33. Svagare alternativ utan r-kostnad: DMX_SECTION_REPEAT=32
   (fladder 41 -> 28, byten 3,0/min). Prövat och förkastat: SECTION_HYST 0,25 (build 13 -> 10 % = emot prio 2).
   ÖPPET: falska låtgränser - facit saknas (kräver öron: 49 gränser på 141 min, flera 127 -> 127 BPM med grund nivådipp i 15:xx-seten
   är misstänkta). Efter varje gräns är sektionen 'intro' 20 s (17 % av tiden) -> analysator-fynd.md 10-14.
2. UPPBYGGNADEN TIDIGARE: analysatorns buildUp är död på ladans nivå (morgonagenten 10-12: ingen ersättare med AUC > 0,56);
   motorns buildProg börjar först när sektionen säger build. Ägaren (10-11): 'dirigenten skall bli snabbare att byta till BUILD
   innan drops'. Mål: känna igen builden 4-8 takter före dropen (facit = flank-dropparna, tools/dropTiming*.mjs), utan att
   fyra i verser.
3. BASGÅNG SOM SKILJER: profile.bassline ligger 0,62-0,77 i median i ALLA sektioner -> 'tydlig basgång' (toggle-låt, eko
   >= 0,85) är grov. Mål: ett basgångsmått relativt låtens egen nivå som skiljer en vers med melodisk basgång från pumpande sub.
4. TAKTSÄKERHET: beatConf ofta 0,3-0,6 i ladan, tempohopp inom låt (81 -> 144 -> 108). Mål: färre tempohopp inom låt (bänken
   396/503 + ladans inspelningar), högre tillit där takten är tydlig.
   KLART 10-13 (nattagenten, branch, ej deployat): TILLITEN = MÖNSTRET ÅTERKOMMER (beatFeed.ts TRUST_REPEAT, DMX_TRUST_REPEAT=0 = av):
   kick räknas som bevis om den ligger på slaget ELLER upprepar en kick 2 slag tidigare (±6 %). Ladan 141 min (konsertReplay
   --delad-cfg --step 5): tillit > 0,5 52,6 -> 98,8 %, bpmConfidence median 0,41 -> 0,99; tempo/drops bit-lika, minidrop-looker
   321 -> 318, lookbyten 447 -> 438. Korpus (tools/taktKorpus.mjs): klockan 81,5 % oförändrad; gamla måttet gynnade FEL tempo
   (AUC 0,43), nya 0,64. Tempohoppen (2,9/låt) är kvar - två DMX-ersättare förkastade, förslag i analysator-fynd.md.
   MÄTFÄLLA 47 (konsertReplay --delad-cfg: live får analysatorn motorns cfg -> kickgrinden på) och 48 (setVirtualClock(EPOCH+t) =
   dubbel epok, kickarna 1,7e12 ms före Date.now(): effekternas slag satt godtyckligt från kickarna i ALLA bänkar som gör så -
   rättat i konsertReplay/taktKorpus, övriga bänkar (concertBench, showTight, dropTiming, dynBench, ...) har kvar felet).
5. STARTEN EFTER OMSTART (~15 s uppvärmning, ojämnt ljus/snabba lookbyten) - morgonagenten har tagit uppvärmningen (analysator-fynd).
6. RENDERRUTOR -> TID: gå igenom allt i effects.ts (och effekter) som räknar i antal renderingar/rutor i stället för tid
   (mätfälla 46: live 200 Hz, bänk 40 Hz) och jämför konsertReplay --step 25 mot --step 5; allt ska ge samma.


## 10-13 NATT (huvudsessionen, MERGAT I MAIN, EJ DEPLOYAT): RÖD TRÅD + FLANK-DROP + TIDSBASERAD HISTORIK
- RÖD TRÅD (låtmanus, branch 4586c1c mergad): en look per sektionstyp per låt som återkommer, byten bara vid sektion/build/drop,
  en kulörfamilj per låt, refrängen släkt med versen. Kedja 141 min: lookbyten 5,2 -> 3,1/min, unika looker/låt 12 -> 5,
  återseende 2 -> 78 %, variation över kvällen kvar (71 looker, 15/15 rutor). Drops/minidrops oförändrade. Mått: tools/rodTrad.mjs.
- FLANK-DROP (83ce52c mergad, OPT-IN DMX_FLANK_DROP=1, DMX_FLANK_BREAK_S 3): rätt drops 33 % -> 78 % (4 s: 80 %, 0,31/min),
  falska 17 -> 2, median 91 -> 24 ms. Förslag till ägaren: slå på med break 4 s i ladan.
- HISTORIKEN TIDSBASERAD (be586f7): energilyftets/nästan-dropens fönster räknades i renderrutor - live 200 Hz gav 5x kortare
  fönster än bänken (live 3,4 minidrops/min mot bänkens 2,1). MÄTFÄLLA 46: allt som räknar i renderrutor måste vara tidsbaserat;
  konsertReplay --step 5 kör som live.


## NATTEN 2026-10-13 (nattagenten, inget deployat)
KLART 2026-10-13: baslinje natt/2026-10-13.json (pop 125/0,42 r 0,42 byten 3,1/min; mega 125/0,42 r 0,22 3,7/min; korpus 125/0,42 r 0,46;
  kickträff 0,50 -> 0,42 = basenergin följer bodyDb, inte varje kick; 54 aldrig valda i mixarna = röd tråd, kvällen 37 looker/14 rutor).
KLART 2026-10-13: opt-in DMX_MANUS_RETURN=1 - när sektionens look faller (tier 2 steg, ögonblickskrav punch/beat) prövas låtens tidigare
  looker för sektionen först, utan ögonblickskraven. 23 inspelningar: omval inom låt 15 -> 6, återseende 78 -> 83 %, hör ihop 82 -> 79 %,
  drops/mini/ljus oförändrade, av json-identiskt. Redo: ladan.py --env DMX_MANUS_RETURN=1.
ÖPPET: halva resten av återseende-missarna = looken byts först sekunder in i sektionen (fras/raster); refrängens slagdjup 0,56 < vers 0,61
  (dal 0,17); minidrop-kontrasten nu ok (median +0,54, 5/38 svaga, alla i hög refräng).

## ÄGARENS UPPDRAG 10-12 KVÄLL: RÖD TRÅD - "nu känns det bara som olika effekter hoppar hela tiden. Kan man få någon bra röd tråd,
## mer som att den är förprogrammerad?" (går före situationsrutnätet; drop-timingen nedan är lika viktig)
MÅLET I ÄGARENS ORD (tillägg): "så allt mer känns anpassat efter låten och som att de hänger ihop" - looken ska matcha LÅTENS
karaktär (tempo, basgång, energi, lugn/fart/full) och delarna ska höra ihop (samma kulörfamilj/gruppering genom låten, refrängen
en förhöjd version av versen snarare än en helt annan effekt, builden leder in i refrängens look).
Läget (main 41e06a5, LIVE 19:05): 78 effekter, dirigenten byter look 4,9 ggr/min (median ~12 s per look) och väljer ~60 olika looker
per 2 h; orsaker (replay 22 filer): sektion ~40 %, fras ~30 %, basgång, karaktär, drop, build, tempo. Sektionsdetektorn fladdrar
(low/build/high/intro byts ofta på 5-20 s, falska låtgränser -> 'ny låt: glömmer looker'), och varje fladder blir ett lookbyte.
En ljustekniker programmerar en låt: få looker per låt som ÅTERKOMMER (vers-look, build-look, refräng-look, break-look), byten på
riktiga sektionsgränser, en kulörfamilj per låt, variation inom looken (kulör per fras, lampordning) i stället för nya looker.
GÖR: (1) mät 'röd tråd' i bänken (tools/konsertReplay.mjs): lookbyten/min, unika looker per låt, andel byten som sker vid en
sektionsgräns som håller >= 8 s, återseende (samma sektionstyp i samma låt -> samma look), hur ofta en look visas < 8 s; (2) föreslå
EN ersättning som ger tydlig röd tråd, t.ex. 'låtens manus': vid låtstart väljs en liten uppsättning looker per sektionstyp ur
rutnätet (tier x sektion x basgång/kick) som sedan återanvänds hela låten; fras/basgång/karaktär byter inte look (bara kulör/
lampordning/gruppering), sektionsbyte kräver att sektionen hållit sig X s (eller att det är build/drop), nya looker bara vid ny låt;
(3) bevisa i bänken att drops/minidrops/energi är oförändrade och att variationen över en kväll finns kvar (alla rutor används över
många låtar). 'Ersätt, lägg inte till lager/rattar'. Deploya aldrig - 'redo för ladan' med siffror före/efter.


## 10-12 EFTERMIDDAG: NY ENERGIKEDJA I MAIN (ej deployad) - läs först
Ägaren: 'energin kändes inte ... vill att ljuset följer basgången, sub-känslan i ögonen, svänga mycket, taket sänks efter var i låten'.
Tre agenter: granskning (dubbelmodulering: kickdipp 3-4 ggr, SPOT/UNIFORM förbi energin, golv som låser energin, E_CURVE 10 binär,
TAKET TVÅ GÅNGER via dimmern rgb7 -> vers 0,65 blev ~0,42), mätning (branch worktree-agent-aea10e8f12cc72c8a, ej mergad: energin
6-13 % av svingen, lagren tar ut 4/5 av varandra, beatK följer inte basen r~0), prototyp MERGAD (89dde8f via merge): basenergi ur
frame.bodyDb (topp glider 10 s, dal 1 s, min 6 dB, kurva 3), golven/beatK/SPOT/UNIFORM-mdSel/död kod borta, taket bara på färgen.
Bänk 23 filer: följer basen r 0,12-0,18 -> 0,32-0,47 (diskant ~0,1), topp vers 0,40 -> 0,76, refräng 0,80 -> 0,95; drops/mini/
lookbyten identiska. 'Tak i vers' (cfg.verseCeil, /setup, 0,65) justerbart. Öppet: refrängens relativa slagdjup (0,52) < versens
(0,56) - tät bas lyser mellan slagen; uttoningen får inte bli snabbare.


## ÄGARENS UPPDRAG 10-12 (går först): FULL DROP-TIMINGEN - "känns som bara var 3:e träffar rätt"
Ägaren i ladan 10-12 13:0x. Två källor till riktiga drops (live sedan 10-11 kväll / 10-12):
  (a) analysatorns drop ([dropfire] i journalen: rise/underPeak/goneSpan/edgeAgo; edgeAgo = tid från baskroppens stigande flank till
      fyrningen - 10-12 12:45:55 var edgeAgo 2160 ms (!), 12:46:45 224 ms; 10-11 21:52:43 202 ms 'sen'), kräver 2 s bastystnad
      (BODY_GONE_MIN_MS 2000) och kroppen inom 3 dB från toppen (DROP_QUALITY_DB) - väntan på toppen gör den sen;
  (b) LYFT + SPRÅNG (effects.ts DROP_JUMP_DB 17, DROP_PAIR_MS 600): energilyftet (0,6 s-medel >= 10 dB) och nästan-drop-språnget
      samtidigt - kräver 0,6 s medel, alltså byggt för att komma efter flanken.
  + gemensam spärr SHOW_DROP_GAP_MS 12 s; en spärrad drop blir minidrop.
INSPELNING MED FACIT 10-12: tools/ladan-2026-10-11/lang-20261012T110658.wav (13:06:58-13:16:58, 10 min) + journalens [dropfire]/
  [dirigent] 13:06-13:18 (felsökning på). Ägarens rapporter (skrivtid, händelsen ~3-15 s före): 13:06:59 'drop, lite sen', 13:11:13
  'drop, ok', 13:12:31 'drop, full körde mini' (ville full drop, fick minidrop ~13:12:13-26), 13:13:34 'drop, kunde vart mini'
  (lyft+språng-drop 13:13:28), 13:13:57 'drop miss', 13:14:21 'förra skulle dock vara mini', 13:14:30 'minidrop miss', 13:14:46 'fel
  drop skulle vara mini' (lyft+språng 13:14:37), 13:15:07 'drop miss' (fick minidrop 13:15:04), 13:15:32 'sen drop' (dropfire 13:15:29),
  13:15:42 'kunde också vart mini'. Analysatorns drops med edgeAgo 4795 ms (13:17:44) och 13675 ms (13:16:23) = fyrar SEKUNDER efter
  flanken - huvudmisstänkt för 'sen'. EFTER detta (13:21 LIVE): lyft+språng-dropen BORTTAGEN (lyft = minidrop), riktiga drops bara
  från analysatorn, spärr 12 s, spärrad drop -> minidrop. Ägaren: 'hellre öka gränsen till riktig drop, bara minidrops kör vidare'.
GÖR: mät timingen per källa mot ljudet - var är smällen (baskroppens/kickens flank, onset) och när fyrar ljuset (inkl. kedjan:
fade-in 30 ms, BLE/DMX-latens ~0)? Fördelning tidig/rätt/sen per källa på alla långinspelningar (tools/ladan-2026-10-11/, och nya
från 10-12 om de finns), facit = ägarens rapporter (tider i todo ovan: 'sen' 21:29:57, 21:52:5x; 'lite tidig' 10-12 ~12:47;
'rätt' 21:31:12, 12:46:0x; 'fel drop' 12:46:0x) + ihållande baslyft (konsertReplay + analys-2026-10-11.md). Hitta varför 2 av 3
känns fel (för sen? för tidig? fel ställe?) och föreslå EN ersättning bevisad i bänken (t.ex. fyra på flanken när bastystnaden
varit lång nog, i stället för att vänta på toppen). Ändra inte den delade analysatorn (analyser.ts) - profilen (analyserProfile.ts)
och effects.ts går bra. Deploya aldrig; 'redo för ladan' med siffror.
REDO FÖR LADAN 10-12 (agent, ej deployat): DMX_FLANK_DROP=1 (effects.ts 'FULL DROP PÅ FLANKEN'): motorn tar riktiga drops själv på
  frame.bodyDb - break >= 3 s (0,6 s-topp >= 10 dB under taket) och fyr på flanken (taket - 6 dB, >= 12 dB på 0,5 s); analysatorns drop
  utan egen flank = minidrop. Bänk 23 filer/141 min (tools/dropTiming*.mjs): 46 -> 55 drops (0,33 -> 0,39/min), på baslyft 63 -> 96 %,
  rätt 15 -> 43, sen 11 -> 6, falsk 17 -> 2, fördröjning p50 91 -> 24 ms, p75 155 -> 43; 1012-filen: före 264/328 falska, 510 sen (ägaren
  'sen drop'/'kunde vart mini'), 565 5 s efter takten - efter 225,7 + 250,7 ('drop, ok' 13:11:13) + 315,1 ('full körde mini' 13:12:31).
  Lookbyten/ljus oförändrade (+-3 byten, +-0,01), minidrop-looker 277 -> 321. Färre: DMX_FLANK_BREAK_S=4 (44 drops, 0,31/min, 95 %).
  Kvar: 486 s ('drop miss' 13:15:07 - kroppen sjunker gradvis, break < 3 s) och 415 s (bara 5 dB baslyft) fångas inte.


## NATTEN 2026-10-12 (nattagenten, inget deployat)
KLART 2026-10-12: baslinje natt/2026-10-12.json (pop 125/0,50 r 0,42; mega 175/0,50 r 0,07; korpus 150/0,48; 22 aldrig valda).
KLART 2026-10-12: refrängen ljusare än builden -> opt-in DMX_EKO_HIGH=0 (56c6527): eko-förstavalet vid basgång gäller inte i high.
  Ljus high 0,28->0,36 / 0,38->0,42 (ladan 21:17/21:34), pop 0,34->0,45, mega 0,36->0,43; build oförändrad. Redo: ladan.py --env DMX_EKO_HIGH=0.
ÖPPET: minidrop-kontrasten - 4/26 minidrops på kvällens inspelningar har ljus 0,73-0,93 redan före (ingen synlig skillnad);
  förslag blixt på lampans strobe-kanal när DROP_STROBE är kalibrerad. Mega kick->ljus 150<->175 = 25 ms-rastrets kant (ej regression).
  Analysatorfynd: buildUp död (0,000 även i build). Situationsrutnätet (nya effekter) ej påbörjat i natt.

## LADAN 10-11 KVÄLL 21:15-22:15 (allt LIVE, ägarens live-omdömen i parentes)
- V123 live 21:16 (se nedan + analys-2026-10-11.md).
- BODY_GONE_MIN_MS 1000 -> 2000 (analyserProfile): falska drops var 30:e s på pumpande bas ('falsk' x3).
- 'Builden landar i refrängen' BORTTAGEN (falsk 21:42:39) -> LYFT + SPRÅNG = DROP: energilyft och nästan-drop >= 17 dB inom 600 ms
  (DROP_JUMP_DB). Bänk: 0,27/min, 91 % på baslyft. 14 dB provat och backat (ägaren: 'vill inte ha fler riktiga drops').
- Minidrop: energilyft 4 s + 1,5 s uttoning ('perfekt'), looken 600 ms (var 350; 'såg inte att det ens blev minidrop' - energin
  stod redan på max i starka partier -> minidropen syns bara som kulören. NÄSTA: kontrast, t.ex. kort svärta före eller vitare kärna).
- Huvuddropen: max 700 ms (var 1300), energilyft efter 4 s (var 2) - 'energin ska fortsätta efter'.
- Lampordningen växlar framåt/bakåt/utifrån-in/inifrån-ut per look och var 32:a slag (ctx.idx; c.group orörd).
- Uppbyggnaden laddar: motorns buildProg (32 slag från builden start) ersätter analysatorns DÖDA buildUp i build-effekterna
  + energigolvet stiger med förloppet under build-looker ('kändes inte som den laddade'). Bänken visar liten ökning i medelljus -
  mät hellre antal tända lampor/takt mot slutet. Efter: 'träff', 'perfekt', 'nja inte 100'.
- NÄSTA LADAN-BESÖK (ägaren 22:2x): kalibrera ingångsnivån - riktvärde för Flow 8 MON-reglaget till Pi:n (EQ rak, fast nivå;
  10-11 kväll låg ingången ~10 dB under eftermiddagen, fönster -35..-24 dB, ljuset mörkare). Geminis lågpass < 120 Hz AVRÅTT
  (takt, riser, virvel, sektioner, låtgränser behöver hela spektrumet).
- ÖPPET: 'sen' drops (analysatorn väntar tills kroppen är inom 3 dB från toppen, edgeAgo ~200 ms; QUALITY 6,5 gav bara fler
  drops); falska låtgränser mitt i låtar (sektion -> intro, 'ny låt: glömmer looker') ger lookbyte vid refrängen;
  'energi dog efter' 21:31 = sektionen high -> break 7 s efter dropen.
- Inspelningar med ägarens rapporter: lang-20261011T191741 (21:17-21:27), 193430 (21:34-21:40) i tools/ladan-2026-10-11/.
  Rapporttiderna finns i chattloggen (ej marks.jsonl): 21:18:42 falsk (dropfire 21:18:38), 21:20:56 miss, 21:28:36 miss
  (lyft + 27,7 dB), 21:29:11 träff, 21:29:57 sen, 21:31:12 rätt, 21:31:37 falsk, 21:32:26 miss, 21:42:1x miss, 21:42:45 falsk,
  21:49:0x miss, 21:52:5x sen, 22:12:18 'nja' (lyft + 14,6 dB).

## ANALYSEN AV KONSERTLÄGET 10-11 KVÄLL (läs först: tools/natt/konsert/analys-2026-10-11.md)
Showen reagerar 9,3 ggr/min men bara 15 % på riktiga baslyft (nästan-dropen = slump, analysatorns minidrops 17/min); build-looker
32 % av tiden mot sektion build 12 %; refrängen inte ljusare än builden. Provad ersättning V123 (ingen look/blixt från minidrops/
nästan-drop, build bara på sektion build, ny lyftdetektor 0,6 s ≥ 10 dB) -> 2,7 reaktioner/min, 42 % på lyft, build-look 15 %.
GODKÄNT AV ÄGAREN 10-11 kväll ("jag vill testa 123") och INFÖRT i src/effects.ts (bänken identisk med provet: 2,7/min, 42 % på lyft,
build-look 15 %). Nästa: refrängen ljusare än builden (ljus high 0,32 mot build 0,34), sedan drops mot ägarens Drop!-markeringar.

## FACIT FRÅN ÄGAREN: MINIDROP-/DROP-MARKERINGAR (10-11 kväll, går först när det finns markeringar)
Knapparna "Minidrop!"/"Drop!" i /setup (0dc7885): ägaren trycker när hen HÖR en minidrop/drop. Tiderna finns i långinspelningarnas
.events.json ("marks": [{wallMs, kind}]) och i snippets/marks.jsonl. Inspelningarna hämtas till tools/ladan-2026-10-11/ (och senare datum).
GÖR: per markering, vad gjorde detektorerna +-2 s (analysatorns drop/minidrop, DMX-sidans nästan-drop, energilyft, sektionslyft,
'builden landar', minidrop-looken miniColEnv) - träff/för sen/miss, och vilka fyrningar som saknar markering (falska). Ställ in
trösklarna (LIFT_DB, PRE_DROP_*, NEAR_*, BUILD_DROP_*, MINI_GAP_MS, analysatorprofilens drop-krav) mot markeringarna med bänken
(tools/window.mjs-mönstret i scratch: replay av wav med 100 ms-utskrift). Ägarens definition: minidrop = "från lugnt till ett tydligt
energilyft (även om det är lägre) med basslag"; riktiga drops: inga timrar, snävt mål. Allt nytt opt-in, redo för ladan.
Live 10-11 kväll (efter 1cff9df..0dc7885): drops utan timrar (BODY_GONE 1000, RISE 20, QUALITY 3), sektionslyft, energilyft, build
landar i refrängen = drop, energilyft avslutar build, minidrop-look 350 ms + lyft 1 s, basslagen i energilagret KICK_E 0,8,
konsertgolv 0,4, dropen bär in i refrängen (4 s), eko förstaval vid basgång, enhetliga effekter med energi på utvalda lampor,
tide/aurora/andrum bara < 90 BPM, fem nya effekter (fyllning, pingpong, virvel, fyr, rullandning).

## STORA PROJEKTET: SITUATIONSRUTNÄTET, ÖVER 100 EFFEKTER (ägaren i ladan 2026-10-11, går före gallring/rattar)
Ägaren: "den skall ju kunna välja - lugn låt och intro och få några val. Fartfylld låt, refräng, tydlig basgång, och få några val
osv. så kanske över 100 effekter". Dirigenten känner igen LÄGET och har 4-6 effekter byggda för just det läget.
AXLAR (finns redan som taggar/signaler): (1) låtens fart = tier lugn/fart/full (EffectDef.tier, tierEma), (2) del av låten =
section intro/low(vers)/build/high(refräng)/break (EffectDef.section, frame.section), (3) vad musiken gör = tydlig basgång
(bassline >= 0,6, EffectDef.toggle-poolen, eko förstaval), tydlig kick/låst takt (beatTrust >= 0,85), ingen takt (hasBeat falskt).
LÄGET 10-11 (50 effekter, "rumsl" = lamporna lyser olika; tools/effectDyn.mjs spridning >= 0,3):
  tier/sektion | intro       | low(vers)    | build       | high(refräng) | break
  lugn         | 11 (8 rumsl)| 6 (5)        | 0           | 0             | 7 (4)
  fart         | 0           | 14 (11)      | 11 (7)      | 8 (7)         | 1 (0)
  full         | 0           | 2 (2)        | 0           | 15 (12)       | 0
KLART 2026-10-12 (dagsession, ej deployat): 8 nya - svall (lugn x high), gryning (lugn x build), ankomst (fart x intro), glimt
  (fart x break), rulle (full x build), kickregn (full x intro), efterskalv (full x break), motor (full x low). effectDyn spridning
  1,00 alla. Replay 22 ladan-filer: valda 5,8 % av tiden (ankomst 2,2, gryning 0,9, motor 0,9, rulle 0,8, kickregn 0,6, svall 0,4);
  glimt/efterskalv 0 - ladans 'break' har nästan alltid basgång (eko/toggle-poolen tar dem). BUILD_LOOKS + gryning, rulle.
  c.lamp = fysisk lampa (ring-effekterna), c.idx = växlande ordning.
KLART 2026-10-12 (dagsession): BASGÅNGSGRÄNSEN - bassline är hög i ALLA sektioner (median 0,62-0,77, break 0,69) -> eko-förstavalet
  (>= 0,6) tog 30 %. Ny standard: eko förstaval bara >= 0,85 och aldrig i refrängen (nattagentens EKO_HIGH=0 nu standard, brytaren
  borta). De 14 nya effekterna fick FIT/SPATIAL i fit.ts (saknades -> neutral passform, valdes nästan aldrig). Replay 22 filer:
  eko 30 -> 10 %, variation (2^entropi) 21 -> 34, nya 6 -> 16 %, break-effekter valda. Toggle-gränserna (CLEAR_BASS 0,78/0,85)
  spelade nästan ingen roll.
KLART 2026-10-12: REFRÄNGEN STARKAST OCH TYDLIGAST TAKT (ägaren: takten ska kännas mest i refrängen, lamporna ska lysa olika).
  MÅTTET = LJUSASTE LAMPAN + slagdjup (topp/dal i 0,6 s-fönster), INTE medel över riggen (det belönar att tända fler lampor).
  Tak per sektion på ljusaste lampan (vers/intro/break 0,65, build 0,65 -> 0,85 med förloppet, refräng/drop 1), taktdipp 60 % i
  refrängen (50 annars), energigolv 0,8 i refrängen, build laddar halvt, siren 0,25+0,45p. Replay: topp refräng 0,76 / build 0,66 /
  vers 0,62 (före ~0,78 överallt), slagdjup refräng 68 %, tända lampor oförändrade. Förkastat: grundton på mörka lampor, kickblixt på alla.
KLART 2026-10-12 (dagsession): alla rutor >= 2 (ägaren: "gärna att alla har minst 2 st") - flod (lugn x build), famn (lugn x high),
  spaning (fart x intro), startskott (full x intro), siren (full x build), skuggor (full x break). 64 effekter. Närmaste syskon
  flod-rullandning 0,78. effectSimilarity saknade c.lamp/trebleEnv/airEnv (rättat). Replay: 14 nya = 6,3 % av tiden, 47 olika looker;
  break-rutorna (glimt, efterskalv, skuggor) väljs aldrig - ladans 'break' har basgång (eko 30 %). NÄSTA: rutorna till 4-6.
GÖR, några rutor per natt (5-8 nya effekter), tomma rutor först: lugn x high (lugn låts refräng), lugn x build, fart x intro,
fart x break, full x build, full x intro, full x break, full x low. Sedan varje ruta upp till 4-6, och inom rutan minst en per
musikdimension (basgång / kick / ingen takt). REGLER för en ny effekt: egen signal ur rutan (inte en dubblett), rumslig (spridning
>= 0,3 i effectDyn, aldrig alla lampor lika - de enhetliga får energi på utvalda lampor), kulör ur paletten via c.hueIdx (kulörsvansen
vid frasbytet ska finnas kvar - ägaren gillar den), ingen vitning (avmättnad <= 0,35), fastLight bara om stegen är kortare än 150 ms,
strobe <= 3 Hz synkront. ÄGAREN 10-12: INGET SKA KÄNNAS SOM STROBE - högst 1 blink per slag och LAMPA (som rulle: grupper får
turas om), kulörbyten högst 1 per slag. Mät med effectDyn 'blink/slag' (alla 78 <= 0,42 den 10-12). Bevis per effekt: effectDyn (spridning/rörelse/nivå), effectSimilarity mot syskonen i rutan (< 0,9), att
dirigenten väljer den i rätt läge (showTight/concertBench lookTime på mixar + ladan-2026-10-11-inspelningarna). Effekter på tagg
(section/tier/toggle) räcker för att dirigenten ska hitta dem; kontrollera att poolen inte töms (fallbacks i effects.ts).
Deploya aldrig - "redo för ladan" med listan av nya effekter, ägaren tittar.

## LÄGET 2026-10-11 12:31 - KONSERTLÄGET ÄR ENDA LÄGET (LIVE i ladan, ägaren: "mycket bättre, gör det till enda läget")
Live sedan 12:31 (a3ce847, deployad, ingen env utöver DROP_MIN_GAP_S): CONCERT = true i koden = sektionspalett, frasbyten, lamptrappa v2,
kulör per fras, full öppnar 0,6, aldrig enhetliga effekter (UNIFORM), BUILD före drop (kroppen borta 5 dB/1,5 s; build-sektion direkt),
effekten leder (energins golv 0,6), varje slag (dämpning mellan slagen 0,3 i steg 1), energi per lampa (EffectWants.energy, SPOT-regeln).
STÄMNINGARNA chill/fest/galet BORTTAGNA: vredet/slidern = bara ljustak (master 0,2..1). Bänken = live nu (natt.py kör samma kod).
Mått (enda-laget): lampspr 99/74, kickTraff 0,47/0,39, build före drop 0,50/0,47. Ny baslinje: natt/2026-10-11-enda-laget.json.
UPPBYGGNAD + MINIDROPS LIVE 12:5x (3eeab5a): effekten upptakt (en lampa pendlar, farten dubblas var 4:e takt) tar builden, enhetliga
build-effekter ur poolen; minidrop = högst en per 2 s och alla fyra lamporna samma kulör fullt en kort stund. Ägaren hade sett att
"uppbyggnad och mindre drops" var svagast - mät dem på långinspelningen nedan och föreslå förbättringar.
FÖRSTA LÅNGINSPELNINGEN: tools/ladan-2026-10-11/lang-20261011T103310.wav (10 min, 48 kHz, ladans nivå, ägaren spelade låtar med builds
och drops; .events.json har drop/minidrop/sektion/look per 100 ms MED DEN GAMLA build-logiken före 3eeab5a). Inte i git (gitignore
ladan-*). ANDRA: lang-20261011T105428.wav (10 min, MED nya build/minidrop-logiken 3eeab5a - jämför de två). TREDJE: lang-20261011T112342.wav (10 min, MED build som håller och landar 1feda46 - en drop per build, mät att dropen landar på smällen). Kör showTight/concertBench/dropFacit på dem: breaklängd före riktiga drops (4 s-kravet), build före drop, minidrops.
ÄGAREN GILLADE 10-11 ~13:3x: "när den fadar av på sekundära färgen sen byter, det var riktigt snyggt" - MITT I en effekt (inte efter
blink/drop). Troligen kulörbytet per fras (HUE_PHRASE) + uttoningens svans (gamla kulörkanalen tonar 0,25 s, nya tänds direkt). Den
"kulörsvans" som förr räknades som en brist ska BEHÅLLAS. Ta inte bort den, och tänk på den när effekter görs om.
MINIDROPS 08188fc: energilyft (lugnt -> basslag) + lyft som håller 0,5 s; ägaren: minidrop = "från lugnt till ett tydligt energilyft
(även om det är lägre) med basslag". Mät på långinspelningarna om lyften sitter på rätt ställen.
ÖPPET FRÅN ÄGAREN: "mindre drops [minidrops] ska vi kanske justera så att alla lampor då lyser lika iaf eller något, vet ej exakt än" -
förbered förslag med mått (t.ex. minidrop = alla fyra lamporna lyfts lika en kort stund, i steg 1), bygg som opt-in, ägaren avgör.
GALLRING att föreslå: UNIFORM-effekterna (breathe, snap, mono, pulse, party, airglow, hjarta, tyngdlyft, strobe) väljs aldrig längre i
smart-läget - bara manuellt. Föreslå gallring eller omgörning till spatiala varianter; gallra inte utan ägaren.

## (äldre) LÄGET 2026-10-11 eftermiddag (ersätter äldre "LÄGET"-rader nedan där de krockar)
KÖR LIVE i ladan (deploy 10-10 20:27): TRE STEG, Lägsta nivå 0,2, 4 s break före riktig drop, minidrop byter inte look, toggle-effekter
utan grundnivå + föredras vid låst takt, arecord FIFO 60. COMMITTAT MEN EJ DEPLOYAT (identiskt i bänken, ägaren kör `python tools\ladan.py`):
beatFeed.ts, långinspelningen (/setup "Spela in 5 min"), reglagerensningen (döda flaggor, env-brytare, dwell = fast 45 s, gamma en källa,
släckgräns bara /setup). OPT-IN SOM VÄNTAR PÅ ÄGARENS ÖGA (rör inte deras standard; mät gärna mer):
  DMX_SECTION_PALETTE=1, DMX_PHRASE_SWITCH=1, DMX_LAMP_STAIR=1 (v2: glesa lamppar i vers/intro), DMX_HUE_PHRASE=1  = konsertpaketet
  DMX_TIER_OPEN=0.6 (full ljusare än fart)   DMX_DROP_STROBE=<DMX> (lampans strobe-kanal vid drop, ≤ 3 blixtar/s, kalibreras i ladan)
  Siffror: tools/natt/konsert/*.json, rapport-artifacten (tools/natt/artifact.txt). Bänk: tools/concertBench.mjs, lampCount.mjs, knobSweep.py.
NÄSTA FÖR NATTAGENTEN, i ordning:
  1. Om ägaren spelat in lang-*.wav (snippets, hämtas i ladan): lägg dem i bänken (natt.py-mängd), mät drops med historik (dropFacit.mjs),
     breaklängd före riktiga drops (är 4 s rätt?), och om de "döda" rattarna i tools/natt/rattar.md (SECTION_UNIT_RESERVE_MS, SYNC_ERR_FRAC,
     DROP_CALM_BUILD, DROP_LAND_GAIN, E_RELEASE_MS, MIX_UNSEEN_BONUS, NEAR_FULL_DB) är döda även på riktigt material -> ta bort med json-bevis.
  2. Lugn-effekterna (breathe, mono, airglow) väljs aldrig - mixarna har ~60 s lugnt. Mät på långinspelningar/lugna korpusklipp innan gallring.
  3. Kick->ljus 150 ms (bara uppgången får kortas) - ny baslinje sedan beatFeed (mätfälla 43); budgeten i rapporten.
  4. Konsertshowen vidare om ägaren godkänt paketet: fler SPARSAMMA effekter (egna 1-2-lampsvarianter), kulör per sektion i fler effekter.
AGENTERNA 10-11: nattagentens instruktion omskriven (kortare, dagens ljusväg; gamla i tools/natt/agent-backup/). Analysatorfel skrivs till
tools/natt/analysator-fynd.md - lotus-morgonagenten läser den varje morgon (dess steg 4e) och fyller i Status.
Mätfällor sedan 10-10: 43 = bänkens taktmatning (nu beatFeed som live), 44 = korpusens första 15 s (analysatorns uppvärmning; använd energiR15).

## STANDARD ÄNDRAD 2026-10-10 19:50 (ladan): "Lägsta nivå" energyFloor 0 -> 0,2 (låtbyten och tysta intron var svarta 10-15 s: energifönstret mindes förra låten + brant kurva). Ny baslinje i bänken - kör om natt.py-baslinjen före jämförelser.

## LÄGET 2026-10-10 20:30 (ladan, kvällens fem fixar - båda STANDARD, filerna på Pi:n md5-verifierade, aktiva vid nästa omstart)
1. LÅSNINGARNA LÖSTA (e5012f0): "låser sig ibland" var att ljudet slutade komma 0,5-2 s ~15-22 ggr/h (I2S SYNC error efter varje omstart
   av capturen). Orsak: arecord låg på kärna 3 med vanlig prioritet bredvid dmx-helperns FIFO-50-tråd -> 21 ms-bufferten rann över.
   Fix: audio.ts spawnar `chrt -f -p 60` på arecord. Prov 15 min: 0 avbrott (väntat ~5). Kodekens state är rätt (127 kontroller jämförda).
   RÖR INTE: arecords prioritet/kärna, DMX_ALSA_BUFFER eller audio.ts STALL_MS utan nytt ladanprov. Bänken (PC) påverkas inte.
   Rapportera bara om du ser något i koden som kan svälta arecord igen (t.ex. ny realtidstråd på kärna 3).
2. "Svart vid låtbyte" = energifönstret minns förra låten ~10 s + brant kurva (e 0,4 -> md 0) - inte släckgränsen. Därför energyFloor 0,2
   (193beaf, se nedan). Ägaren: "nu är låtbytena bättre, lyser hela tiden". Om du rör energin: låtbyten och tysta intron får inte bli svarta
   igen - mät mörker de första 10 s efter en låtgräns i bänken (mixarna) före/efter.
3. FÄRRE RIKTIGA DROPS (cd1d932, live 20:07): BODY_GONE_MIN_MS 2000 -> 4000 i DMX-profilen (riktig drop kräver 4 s break). Ägaren:
   "hellre färre drops, mini fångar dom", "minidrop gör inget om de blir fler". Bänk: megamix 27->15, pop 4->2, minidrops 23->25.
   OBS drop-facit (uppgift 1b): bänken fyrade 2/10 på ladan-2026-10-10 före, 0/10 nu - mät klippen med 4000 och skriv hur långt
   breaket före varje riktig drop är (fyrade de live med 2 s-kravet bara för att breaket var 2-4 s?). Sänk inte kravet utan ägaren.
4. MINIDROP BYTER INTE LOOK (93bfae1, live 20:18): minidropen lyfter bara ljuset. Ägaren: "minidrop måste ju inte orsaka look-byten".
   Bänk: byten/min oförändrat (pop 6,2->6,0, megamix 6,8) - MIN_HOLD 8 s styr takten, bytena hamnar nu på nästan-drop/sektion/basgång.
   Ägaren: "låt 8 sekunder ligga" - rör inte MIN_HOLD. Minidrops är redan många (pop 11/min, megamix 58/min vid MINI_RISE_DB 10):
   sänk inte minidrop-kravet. showTight.mjs räknar nu minidrops (tajt.minidrops).
5. PARVISA EFFEKTER SYNS (6b8603d, live 20:27): toggle-effekter (EffectDef.toggle, nu även backbeat) får ingen FX_FLOOR - golvet lyfte
   'av'-gruppen till ~55 %, kontrast (max-min)/max bara 0,03-0,12 (tools/pairBench.mjs). Dirigenten tar varannat look-byte ur toggle-
   poolen när takten är låst och beatTrust >= 0,85 (ägaren: "är bpm låst och tydlig takt så vill jag att dirigenten föredrar dom").
   Bänk: toggle-andel pop 0,25->0,44, megamix 0,35->0,48, lampspr 50->64 / 28->40, ljus p50 0,59->0,50 / 0,70->0,64.
   MÄTFÄLLA 43 (gäller ALLA bänkar - showTight/pairBench/dynBench): bänken sätter cfg.beat.anchorMs = fr.beatAnchorMs varje hop, live
   (index.ts) har en PLL som nudgar ankaret. I bänken hoppar ctx.beatFrac 0,00->0,45 på 27 ms varje slag (halverad effektklocka +
   ankarhopp -> halfTick flippar fel), så grupp A:s topp ritas aldrig. UPPGIFT: gör bänkens taktmatning som live (bryt ut PLL-delen
   ur index.ts och använd den i bänkarna, bevisa identisk), mät sedan pairBench igen och skriv kontrasten per toggle-effekt. Kolla
   också om halfTick-flippen kan ske live (beatTick vs beatFrac-wrap när ankaret nudgas). Ändra aldrig den delade analysatorn.

## Från 2026-10-10 eftermiddag — NYA DROP-KLIPP + LÅNG INSPELNING (efter "FÄRRE REGLAGE")
KLART 2026-10-10 natt (8a3f782): (1) tools/dropFacit.mjs - bänken 0/10 fulla drops men minidrop vid dropen 10/10 (±0,4 s, rise 10-27 dB);
klippen börjar 15 s före dropen så analysatorn ser aldrig kropp->borta->tillbaka (live hade minuters historik) - breaklängden går inte
att mäta ur dem. (2) "Spela in 5 min" i /setup (src/longRecord.ts, /api/longrec; egen modul, recorder.ts är delad med lotus), alltid
tillgänglig, ingen kostnad i vila. NÄSTA: när ägaren spelat in lang-*.wav - kör dropFacit/showTight på dem (drops med historik).
Ägaren i ladan 10-10 ("ja, lägg in båda"). LÄGET: kodens standard deployad 10-10 ~14:10 (TRE STEG, dimmern konstant, minsta på-tid
lampa 150 ms / färgkanal 100 ms med EffectDef.fastLight (strobe), Släcktid 3 s, Lägsta nivå 0 % (energins golv), energin släcker aldrig
en tänd lampa). Live-mätning 10-10: 19 looks/3 min, färg DMX p5/50/95 18/75/215, max 242, DIM 255.
1. DROP-FACIT: tools/ladan-2026-10-10/ = 10 klipp à 30 s (recorder, Aux -18 dB, 0 % klippt, RMS p50 -15..-25 dBFS), kind "drop":
   riggen fyrade en RIKTIG drop vid 15,0 s i varje (prerollSamples 720000; motorns live-flaggor i *.events.json "flags").
   (a) Lägg klippen i bänken (dynSet/natt.py, egen mängd "drop1010") och mät ljusets språng 0-2 s efter 15,0 s mot 1 s före,
       drop-looken (blackout före, dropfärg/vit kärna), nästan-drops - oavsett om bänkens detektor fyrar.
   (b) Bänken (showTight, även med DMX_DROP_SONG_HOLD_S=0) fyrar bara 2/10 drops + 3 minidrops: ta reda på varför - för kort
       historik före dropen (15 s; detektorns baslinjer/uppvärmning), låtstartsregler, eller en verklig skillnad mot live
       (jämför med flags i events.json). Ändra ALDRIG den delade analysatorn för att få bänken att träffa; skriv fyndet.
2. LÅNG INSPELNING I APPEN: knapp i /setup "Spela in 5 min" (eller 2-3 min) som tar ett sammanhängande stycke ljud + motorns
   händelser till /var/lib/audio-dmx-engine/snippets (Recorder.startRaw finns: max 150 s full takt / 420 s 16 kHz - bygg det som
   behövs för 5 min 48 kHz mono ≈ 29 MB, eller dela i flera filer). Bara aktiv när DMX_RECORDER=1 (realtidsprincipen) - eller
   föreslå hur den kan vara på utan att belasta showen. Status i UI (spelar in / klar / fil). Deploya aldrig; "redo för ladan".

## Från 2026-10-10 kväll — KONSERTSHOW ⭐ (efter de två ovan; "löser du det får du en stjärna i kanten")
STEG 1+2 KLART 2026-10-10 natt (51c237b, rapport-artifact v4): tools/concertBench.mjs + sektionspalett opt-in DMX_SECTION_PALETTE=1
(paletter/sektion 2->1, palettbyte på gräns 0,1->0,97, återseende 0,23->1,0; av json-identisk; resultat i tools/natt/konsert/).
ÄVEN BYGGT samma natt (opt-in, av json-identisk): DMX_PHRASE_SWITCH=1 frasbundna byten (cf67e68; pop bytePaFras 0,22->0,45,
megamix 0,09->0,18), DMX_LAMP_STAIR=1 lamptrappa via dirigenten (712ee4b; pop allaTanda 0,81->0,69, versRefrang 0,06->0,21,
natt r 0,17->0,34; PRIS 11 aldrig valda mot 5). Alla tre ihop: tools/natt/konsert/*-alla3.json. VÄNTAR PÅ ÄGARENS ÖGA i ladan.
10-11 FÖRMIDDAG (sessionen): (a) KLART a0b4b22 - lamptrappan glesar ut icke-sparsamma effekter till ett lamppar i vers/intro
(steg 1) i st.f. att begränsa poolen: allaTanda pop 0,53, megamix 0,74, versRefrang 0,26/0,29, aldrig valda 4. (b) KLART 24a0109 -
DMX_HUE_PHRASE=1 (ctx.hueIdx): kulörbyten/min 17->13 / 21->16. ALLA FYRA ihop (tools/natt/konsert/*-alla4.json): kulörbyten 11/14,
kulörer/sektion 3, paletter/sektion 1, allaTanda 0,54/0,76, versRefrang 0,25/0,28, aldrig valda 8. (c) KLART 9bca6cd: DMX_DROP_STROBE=<DMX> = lampornas EGEN strobe-kanal under drop-smällen (RGB kan inte strobea -
uttoningen; snabbare fade förbjudet). KALIBRERAS I LADAN med lågt värde, max 3 blixtar/s. Röken var redan rätt (drop + hunger 300 s).
VÄNTAR PÅ ÄGARENS ÖGA i ladan (alla opt-in).
FART->FULL (nattagentens brist) KLART 9bca6cd: DMX_TIER_OPEN=0,6 (energins golv höjs med andelen full): full mot fart korpus
0,29->0,35 (fart 0,28), megamix 0,61->0,66 (fart 0,63), pop 0,56->0,63 (fart 0,50); r upp överallt. Opt-in, redo för ladan.
RATTSVEPET KLART 9bca6cd: tools/knobSweep.py -> tools/natt/rattar.md. Döda på mixarna: DWELL_MS (env-standarden 45 s vinner
alltid över cfg.smartDwellMs -> stämningarnas/UI:ts 'Byter effekt' är verkningslös), SECTION_UNIT_RESERVE_MS, SYNC_ERR_FRAC,
DROP_CALM_BUILD; nära noll DROP_LAND_GAIN/E_RELEASE_MS/MIX_UNSEEN_BONUS/NEAR_FULL_DB/NEAR_MIN. Dubbletter rättade: DMX_GAMMA en källa
(output.ts), DMX_SILENCE_LEVEL bort (/setup enda källan). NÄSTA: avgör per död ratt om den är död även live (lugnt material,
lång-inspelningarna) innan borttagning. DWELL KLART 58fcdff (ägaren: 'kör på vad du rekommenderar'): fast 45 s, smartDwellMs/UI bort.
Ägaren: "Hur kan vi få ljusshowen mer lik en riktig konsert-show?" Riggen: 4 RGB-parlampor (dimmer konstant, R/G/B bär allt),
rökmaskin, inga movers; allt i realtid ur aux (ingen låtlista, inget låtminne). Arkitekturen är fast: TRE STEG (effekt -> energi ->
kalibrering), effekterna äger färg/styrka/lampa, dirigenten väljer look.
1. ANALYS (skriv i rapporten, kort): vad gör en ljusdesigner på en riktig konsert som vår show INTE gör? Tänk t.ex. på: dramaturgi per
   sektion (återhållsam vers, stor refräng, kontrast/blackout i break), EN palett (2-3 kulörer) per låt eller sektion i stället för nya
   färger hela tiden, "hits" på accenter (snare/stab) och tystnad mellan, antal tända lampor som dynamik (1 -> 2 -> 4), symmetri och
   rörelse över riggen (chase/sweep i takt, spegling), bygg-och-släpp kring drops, strobe och rök sparsamt och vid rätt ögonblick,
   att samma sektion ser likadan ut när den kommer tillbaka (igenkänning), och övergångar som följer frasen (4/8/16 takter).
   Mät det som går att mäta i bänken (mixarna + ladan-klippen): t.ex. kulörer per minut, hur ofta riggen är helt tänd, lampspridning,
   skillnad vers/refräng, look-byten mot frasgränser - jämför med vad en konsertshow skulle ha. Döm på kurvan, inte på gehör.
2. EN idé, bevisad, som ger mest "konsert" för ögat - t.ex. sektionspalett (dirigenten låser 2-3 kulörer per sektion och byter palett vid
   sektionsgräns), eller "lamptrappa" (antal tända lampor följer sektionens energi), eller frasbundna byten. Opt-in, json-identisk av,
   före/efter-mått, "redo för ladan" med exakt kommando. Bryt aldrig: inget lager efter effekten får lyfta/vitna, fade-down aldrig
   snabbare, energin släcker aldrig en tänd lampa, ändra aldrig den delade analysatorn. Deploya aldrig.
3. Resten av idéerna som en rangordnad lista (nytta för ögat / insats) i rapporten - ägaren väljer nästa.

## Från 2026-10-10 — FÄRRE REGLAGE (går före allt annat)
KLART 2026-10-11 natt (16e43da): av-brytarna MIX_V2/SECTION_SWITCH/SECTION_UNIT/HALVE_SHOW/BOUNDARY_SOFT + döda DMX_EXPECT_LEAD_MS bort, effects.ts env-läsningar 52 -> 47, json-identisk (mixar + 222 klipp + ladans 20). Kvar som eget spår: inventeringstabellen med mätt effekt per numerisk ratt + dubbletterna.
DELVIS KLART 2026-10-10 kväll (sessionen, allt json-identiskt mot natt/2026-10-10-baslinje-beatfeed.json): 7 döda config-/UI-flaggor
(4177e02: beatPulse, calmDecay, energyCeiling, clubMode, ambientGlow, strobeUnlimited, regiPro), oanvända konstanter (4ed3851),
5 env-brytare (2f0c662), SECTION_REUSE (66d5f5c), ENERGY_FALLBACK. KVAR: av-brytarna för
MIX_V2/SECTION_SWITCH/SECTION_UNIT/HALVE_SHOW/BOUNDARY_SOFT (många användningar - en i taget med json-bevis), inventeringstabellen (steg 1) med
mätt effekt per numerisk ratt, dubbletterna (steg 3). Behåll som prov: DMX_PHASE_FOLLOW (lotus gridfas 0,95 mot kick-PLL 0,49 -
kandidat för bättre takt, kräver GRID_PHASE i DMX-profilen) och DMX_AUDIO_CLOCK (omätt på Pi-DMX). OBS ny baslinje: kick->ljus 125->150 ms
i bänken är MÄTNINGEN (beatFeed som live, mätfälla 43), inte koden.
Ägaren 10-10: "kolla om vi kan minska antal reglage ännu mer, om de inte gör något eller om t.ex. två gör nästan samma sak, går de
kombinera m.m." Ljuset styrs nu på TRE ställen (effekt -> energi + en uttoning -> kalibrering, se pi-dmx/TRIMRATTAR.md); allt annat
som rör ljuset är borta (backup-taggar backup/fore-ett-ljus-2026-10-10, backup/fore-tre-steg-2026-10-10).
GÖR:
1. INVENTERA alla reglage: env-rattar (effects.ts 55, index.ts 10, server.ts 3, output.ts 2, audio.ts 2, analyserProfile DMX-delen),
   config-fält (src/config.ts), stämningarna (src/moods.ts) och /setup (public/index.html). Tabell: namn, standard, var den läses,
   vad den gör, MÄTT effekt (natt.py --snabb + dynSet med ratten på ett annat värde - ger den 0 skillnad = död).
2. STARTLISTA (10-10, grep): config-fält som effects.ts inte läser alls: ambientGlow, energyCeiling, calmDecay, clubMode,
   beatSyncStrength (kolla index.ts/analysator), strobeUnlimited, regiPro, beatPulse (45 träffar i src men 0 som cfg i effects.ts -
   kolla vad som läser den) - och stämningarna/vredet som sätter dem. Om ingen läser dem: bort ur config, moods, server, UI.
3. DUBBLETTER: rattar som gör nästan samma sak (t.ex. flera golv/tak, dropEnv/dropColEnv-vägar, MINI_*/NEAR_*-par, sektionsrattar)
   - föreslå EN, mät att showen blir densamma (eller bättre), slå ihop.
4. Varje borttagning: json-identisk (natt.py --snabb) om ratten var död; annars mät före/efter och skriv i rapporten. En commit per
   grupp. Deploya aldrig. TRIMRATTAR.md uppdateras. Markera "KLART <datum>: <antal före -> efter>".

## Från 2026-10-10 — RENSA DEN DÖDA PULSKODEN (EN VÄG FÖR LJUSET)
KLART 2026-10-10 (i dagsessionen): -196 rader, json-identisk.
Ägaren 10-10: "kör ren kod utan massa toggels" - dimmern är en konstant och dimmerpulsen är borta (backup: git-taggen
backup/fore-ett-ljus-2026-10-10). Kvar i effects.ts är koden som RÄKNAR pulsen (beatMulNow: ENERGY_FB/transientpuls, ENERGY_RISE_K
'energi direkt', PULSE_GAP_*, BEAT_MIN, BEAT_FLUTTER_RELEASE, HEARTBEAT/hbEnvelope, BEAT_LIFT) men den når inga lampor längre.
Ta bort det som inte läses av något annat (kolla index.ts telemetri frame.beatMul, effekternas ctx.beatPulse/heartPulse - de är
EFFEKTENS puls och ska vara kvar). Bevis: natt.py --snabb json-identisk före/efter, dynSet identiskt. En commit per block.
Markera "KLART <datum>".

## Från kvällen 2026-10-09 — KVÄLLENS LADAN-ENV BLIR KODENS STANDARD (går före allt annat)
KLART 2026-10-10: tolv prov → kodens standard (TEMPO_* via DMX-profilen), E_SLOW_MS/HUE_CUT_MS/DIM_PULS/CH_MAP borta; mixar + effektval json-identiska mot ladans env, ladans 20 klipp identiska i allt ljus; TRIMRATTAR uppdaterad. Nästa ladan: `python tools\ladan.py` utan --env.
Ägaren i ladan 10-09 ("nu kör!" → "ja, gör dem till standard i natt"). Det som kör på Pi:n nu (ladan.conf, deployat ~10-09 kväll)
utöver SHOW_ENV (DMX_DROP_MIN_GAP_S=15):

  DMX_HUE_CUT=1  DMX_ALLA_LOOKER=1  DMX_E_CURVE=10  DMX_E_TOP=0.95  DMX_E_WIN_S=10  DMX_E_GATE=1
  DMX_GAMMA=1.6  DMX_E_NORM_S=2  DMX_E_LIN=1  DMX_FX_FLOOR=0.6  DMX_TEMPO_SHIFT=1  DMX_TEMPO_HOLD=1

GÖR (ägarens princip: ersätt, lägg inte till lager - flaggan försvinner, den gamla vägen tas BORT, värdet blir koden):
1. BASLINJE FÖRST: `python tools\natt.py --snabb --tag fore-standard --env <alla tolv ovan>` + `python tools\dynSet.py --env <alla tolv>`
   (spara json). Det är facit: efter varje steg ska `python tools\natt.py --snabb` UTAN --env ge json-identiska mixar mot den.
2. Gör standard, ett steg i taget, en commit per steg, json-identisk efter varje:
   - effects.ts: HUE_CUT (postprocess.ts: per-lampa-vägen blir enda vägen, kanalvisa ballistiken för färg bort), ALLA_LOOKER
     (registry.ts: REQ_ALLA blir REQUIREMENTS; effects.ts: build-inträdet + minst-spelad blir enda vägen, gyllene snittet bort),
     E_CURVE 10, E_TOP 0,95, E_WIN_S 10, E_GATE (fönstret uppdateras bara över ingångsgränsen), E_NORM_S 2, E_LIN, FX_FLOOR 0,6.
   - output.ts: GAMMA 1,6 som standard i LUT:en (ratten kan bli konstant).
   - TEMPO_SHIFT och TEMPO_HOLD ligger i den DELADE analysatorn: sätt dem i DMX:s egen PROFIL (src/analyserProfile.ts, sys:
     TEMPO_SHIFT '1', TEMPO_HOLD '1') - INTE som ändrad standard i analyser.ts (då ändras lotus). analyser.ts orörd ⇒ md5 orört.
3. TA BORT rattar som provats 10-09 och inte används: DMX_E_SLOW_MS, DMX_HUE_CUT_MS (och hueRatio), DMX_DIM_PULS (förkastad i ögat),
   DMX_CH_MAP + output.intent om HUE_CUT gör den onödig (mät ofrivBlink i dynSet före/efter - ska vara 0 kvar), E_STAT finns inte.
   Bevisa json-identitet mot steg 1 efter borttagningen.
4. ladan.py: SHOW_ENV oförändrad (bara DROP_MIN_GAP_S). Deploya ALDRIG - ägaren kör `python tools\ladan.py` (utan --env) nästa
   gång; då skrivs ladan.conf om och showen ska se exakt likadan ut som i kväll. Skriv det i rapporten.
5. TRIMRATTAR.md + ARKITEKTUR.md: uppdatera energin (fönster 10 s, tystnad räknas inte, topp 0,95, kurva 10 i DMX-procent efter
   gamma 1,6, effektens topp normerad 2 s, grundnivå 0,6), färgen (kulör direkt, ljusstyrkan tonar), dirigenten (alla 44 nås).
   Markera detta avsnitt "KLART <datum>: <en rad>".
Mätfällor från kvällen: bänkens nivå är -17 dBFS sedan 10-09 (mätfälla 42); dynBench mäter med cal.on 16 (standardconfigen saknar
cal); jämför json, inte scoreboardrader; ingen ändring i analyser.ts (lotus-agentens fil, md5-spärr).


## Från kvällen 2026-10-08 — LEVANDE DYNAMIK UTAN FLADDER (går före kodoptimeringen nedan)
KLART 2026-10-09: instrument dynBench/dynSet (+ natt.py -> dynamik.md); R/G/B = DMX_CH_MAP=1 (ofrivillig blink 4,3 -> 0/min/lampa, alla3 0,022 -> 0,038, json-identisk av); dynamik-kandidat DMX_E_CURVE=3 (spann 0,78 -> 1,18 steg, kontrast 1,50 -> 1,68, fladder 1,6 -> 1,1/min, ljus p50 -6 %); pulsen pa foljande fonstret = ingen matbar skillnad (kan bytas som ren forenkling). Redo for ladan, EN i taget.
Ägaren i ladan, ordagrant: "jag vill att nattagenten kollar över detta med dynamiken så ljuset känns levande, börjar bli bra.
Men tror vi kan göra det bättre. Då utan att de fladdrar."

LÄGET (godkänt och live 10-08 kväll, läs pi-dmx/TRIMRATTAR.md och memory/pi-dmx.md sista avsnitten):
- Ingången: Aux −18 dB (klippte förut - ALLA gamla ladan-inspelningar är klippta, nivåspann ~5 dB; mät INTE dynamik mot dem).
- Energin: ingångens volym (levelVU) i dB i ett FÖLJANDE fönster (E_WIN_S 20, E_MIN_DB 4) → kurva E_CURVE 2 → avklingning 100 ms →
  EN dämpningsfaktor på effektens RGB (aldrig > 1). Ägaren: "mycket bättre nu".
- Minidrop: lyft 0,9 i MINI_BANG_MS 150, ingen spärr. Nästan-drop 0,5–0,85. Ägaren: "drop-lyftet hjälper dynamiken".
- Utgång: en mappning (färg 1 % → släck+1; DIM golv+1..0,95 × fullpunkt 255; bara full drop till 255).
- Puls: effekternas c.heart + energipulsen ("energi direkt") som fortfarande läser det GAMLA dB-fönstret (liveLevelSm/lightLoud) -
  samma sak mäts alltså på två ställen. Kandidat: låt pulsen läsa samma följande fönster (en signal).

GÖR:
1. INSTRUMENT FÖRST: skriv/utöka en bänk som mäter (a) LEVANDE: energifaktorns spann i STEG (log2(p90/p10) av md), ljusets
   1 s-envelopp mot ingångens dB (r), och lugnt-mot-högt-kontrast; (b) FLADDER: per lampa antal riktningsbyten i ljuset med
   amplitud > 5 % av fullt inom < 150 ms som INTE ligger på ett slag/kick (±60 ms) - det är fladder, slagpuls är inte fladder;
   rapportera fladder/min. Kontrollera instrumentet: en konstant ton ska ge ~0 fladder, en ren kickloop fladder ~0 och puls = kickar.
2. MÄT läget med de NYA inspelningarna: tools/ladan-2026-10-08/*.wav (20 klipp à 30 s, 48 kHz mono, inspelade av motorns recorder
   i ladan 10-08 med Aux −18 dB: 0 % klippta sampel, 100 ms-RMS p10/p50/p90 −25,8/−17,4/−12,7 dBFS = 13 dB spann; .events.json/.json
   bredvid). Kör showTight på dem UTAN --norm (de ÄR ladans nivå). De gamla pop/megamix_ladan är klippta - räkna dem inte för dynamik.
   Lägg gärna till klippen i natt.py som en tredje mängd ("ladan10-08") så dynamiken följs natt mot natt.
3. EN idé, bevisad: mer levande (spann i steg upp, r upp) med fladder/min inte upp. Kandidater: pulsen på samma följande fönster;
   E_WIN_S/E_MIN_DB/E_CURVE; energins uppgång (attack) när volymen stiger; per-lampa-dynamik (inre/yttre). Fallhastighet får INTE
   ökas för lampan (DMX_FADE_MIN_S); energins egen avklingning ägs av ägaren (100 ms nu).
4. Allt som opt-in env, "redo för ladan" med exakt kommando. Ägarens princip: ersätt, lägg inte till lager.
5. STABILARE R/G/B (ägaren 10-08: "få lamporna att köra stabilare på r g b dioderna. nu kan tex R lysa och B fladdra till"):
   TROLIG ORSAK: en svag SIDOKANAL (t.ex. B i en rödaktig kulör) skalas med lampans ljusstyrka (energi/puls via colK i
   output.ts calibrate) och passerar diodens fysiska tändpunkt (~16) upp och ner -> B tänds/släcks i takt med LJUSSTYRKAN, inte
   med färgen. Förr fanns DISTINKTA FÄRGER (HUE_RATIO_ON 0,25 / OFF 0,15: sidokanal tänd/släckt efter sin ANDEL av starkaste
   kanalen, med hysteres) - den låg på !LOW_PURE-vägen och togs bort i steg 1 10-08 som död. Återinför DEN REGELN på den levande
   vägen i output.ts (färggrenen): sidokanalens andel avgör på/av med hysteres; tänd sidokanal hålls minst på sin tändpunkt+1 så
   den inte blinkar vid låg ljusstyrka; släckt = 0. Kulörens förhållande bevaras i övrigt. Mät med colorBench (per kanal) + ett
   nytt mått: antal på/av-växlingar per sidokanal och minut (ska ner mot 0 när färgen står still). Opt-in först, redo för ladan.
   FÖRSTAHANDSVAL (ägaren 10-08: "den skall ju kunna köra 50% blå och 30% röd") = PER-KANAL-MAPPNING: i output.ts färggren mappas
   VARJE färgkanal för sig: 0 = släckt, 1..255 -> den kanalens tändpunkt+1 (onR/onG/onB, annars on) .. tak - i stället för att
   alla kanaler skalas med den starkaste kanalens faktor (colK). Då kan ingen kanal som effekten säger är PÅ hamna under sin
   tändpunkt, och 50 % B + 30 % R lyser båda stabilt. Ägarens regel "1 % = släck+1" per diod. Ingen hysteres/andelsregel behövs.
   Bevaka: (a) avrundning - energi/puls kan skala en svag kanal till raw 0 (8 bitar) -> av/på nära botten; mät och räkna i
   flyttal hela vägen till mappningen om det fladdrar; (b) kulören blir något ljusare nära botten (ej proportionell) - acceptabelt.
   (Alternativ B, kvantiserad kulör, STRUKEN: klarar inte blandningar som 50/30.) Alternativ A (andelsregeln) bara om
   per-kanal-mappningen mäter sämre.

## Från kvällen 2026-10-07 — KODOPTIMERING AV LJUSVÄGEN

PÅGÅR 2026-10-08 (körd i dagsessionen, datorn sov i natt): steg 1 klart (output.ts 19→3 rattar, 467→335 rader), steg 2 klart
(gamla energins döda delar + DIM-taket/LiveRange bort; dB-fönstret KVAR - det matar pulsens 'energi direkt' och drop-landningen),
steg 3 väntar på ägarens beslut om HARD_GATE, steg 4 ej påbörjat, steg 5 klart (pi-dmx/TRIMRATTAR.md). Alla steg json-identiska
mot baslinjen 10-08 (mixar + 222 klipp). Render 62→55 µs/ruta (timeProbe.mjs). Nästa: steg 4 (effects.ts 98 env-rattar).

Ägarens mål (ordagrant): "allt jag vill med detta är att koden skall bli snabbare, tydligare och enklare att trimma till rätt"
och "vi skall inte lägga massa olika spärrar på ljuset, blir ju till slut omöjligt att styra".

GRUNDKRAV (ägaren 10-07): "så simpelt och snabbt som möjligt, men få ut effekten". Ersätt vägar, lägg aldrig till lager.
Kvällens opt-in-prov (HARD_GATE, DIM_MAX, PULSE_GAP_BEAT, MINI_FULL, ENERGY_SRC, ENERGY_GAMMA, ALSA_BUFFER, FAST_RECOVER, NEAR_*) ska
antingen bli standard med gamla vägen BORTTAGEN, eller tas bort helt - de får inte bli kvar som parallella rattar.

ÄGARENS LJUSKONTRAKT (bestämt i ladan 10-07, går före allt äldre):
- Ända till output kör vi 0–100 %. Effekter/dirigent/energi vet INGET om hårdvaran (tändpunkt, golv, DIM-mättnad).
- 0 % = släckt, och det är dirigentens/effektens beslut. Effektens 1 % mappas till lampans SLÄCK+1.
- Mappningen är SISTA steget i output (`output.ts` LIN_MAP, standard sedan 10-07). Ingen annan modul känner till den.
- Effekt 100 % = 95 %; bara drop (dropEnv som tal till calibrate) öppnar de sista 5 %.
- Energilagret får bara MINSKA. Snabbare fade-down är fortfarande förbjudet.
- Ingångens lägsta: EN hård, justerbar gräns (Släckgräns i /setup) på analysatorns nivå, inga tider (prov DMX_HARD_GATE=1).

REGEL FÖR VARJE STEG: showen ska vara BIT-IDENTISK med kodens standard + ladans SHOW_ENV före och efter
(`python tools\natt.py --snabb` + korpus, jämför json, inte bara scoreboardraden). Ett steg = en commit. Faller identiteten:
revertera och skriv varför. Deploya aldrig (ägaren kör ladan.py). Rör aldrig analysatorn.

STEG I ORDNING (gör så många som hinns, ett i taget):
1. `output.ts`: ta bort de vägar som är döda med LIN_MAP som standard — CAL_V2 + dess 8 rattar (förkastat prov 10-06),
   klampningsgrenen (LIN_MAP=0), 10 %-regeln LOW_ON/OFF_CH, HUE_LIFT/HUE_RATIO (gäller bara utan LOW_PURE), MIN_DIM,
   LOW_PURE-flaggan om den nu alltid är på. Mål: ~3 rattar kvar (golv FLOOR_CH, MAP_TOP, DIM_MAX) och en calibrate
   som går att läsa på en skärm. Kolla att tools/ (calProbe m.fl.) inte bryts — gallra verktyg som bara mätte döda vägar.
2. ÄGARENS MODELL (10-07 kväll, ordagrant): "energilagret, följer det inte bara inputs energinivå med liten fade out?" - JA, så
   ska det vara. I dag: basens dB (LIVE_BASS_W 1 = bara bodyDb) -> 10 dB-fönster mot 120 s-ankare med särregler -> 3 utjämningar i
   rad (350 ms, 25/150 ms, log-release) -> TVÅ vägar (md på RGB golv 0,25 + uppbyggnad/drop/sektionsgas; vu på DIM golv 0,20, 0,45/1,2 s)
   -> sektionsdämpning. Bygg den enkla vägen: en energisignal, direkt upp, EN kort avklingning, ETT golv, applicerad EN gång (DIM).
   PROV LIVE 10-07: DMX_ENERGY_SRC=intensity (analysatorns frame.intensity 0,05..0,85 -> 0..1 i stället för dB-fönstret) gav i bänken
   pop r 0,20 -> 0,48, megamix 0,09 -> 0,45 - läs memory/pi-dmx.md om ägaren godkänt den; då är intensity energisignalen.
   GODKÄNT 10-07 ~20:20 ("mycket bättre energiföljning nu"): ENERGY_SIMPLE är STANDARD. Steg 2 = TA BORT den gamla energikedjan
   som nu är död: LIVE_LEVEL-fönstret/ankaret (LIVE_WIN_DB, LIVE_OFFSET_DB, LIVE_ANCHOR_*, LIVE_RELEASE_MS, LIVE_BASS_W, LIVE_CEIL),
   lightShapeSm/lightLoud/log-release/soft-snap, md0 med LIGHT_FLOOR/buildUp/dropEnv-påslag, sektionsgas (secGain/dynGain/RANK/
   EXPECT_LIFT), vu/range/CEIL_FLOOR/ceilMul-vägen, ENERGY_GAMMA, ENERGY_SRC - allt som bara matade md/ceilMul. Kolla vad ANNAT
   som läser samma fält (lightLoud används t.ex. av dirigent/tier? tierEma?) innan något tas bort; bevisa med natt.py att showen
   är bit-identisk med ENERGY_SIMPLE före och efter borttagningen.
   (Historik) Energin på ETT ställe med EN ratt: i dag multiplicerar energin både effektens RGB (md, golv LIGHT_FLOOR 0,25) och DIM
   (ceilMul, golv CEIL_FLOOR 0,20) — två golv som multipliceras. Effekterna äger RGB enligt kontraktet, så energin hör
   hemma på DIM. Kartlägg först (siffror), föreslå i rapporten, bygg som opt-in om det inte kan vara bit-identiskt.
   OBS ladans stegtest 10-01: DIM mättar vid ~85 (prov DMX_DIM_MAX=85 live 10-07 kväll, ägarens öga avgör).
3. Ingångsgränsen: om ägaren godkänt DMX_HARD_GATE (står det i memory/pi-dmx.md) — ta bort gamla tystnadsgrinden
   (SILENCE_MS, SILENCE_RELEASE_S, gain-skalning, START_FADE_MS, låtstartsflanken). Annars: lämna.
4. `effects.ts` (101 env-rattar, 2 114 rader): gallra rattar som aldrig blivit standard och vars standard gör grenen död.
   Lista först alla rattar med standardvärde + om grenen körs med SHOW_ENV; ta bort döda grenar några per natt.
5. Skriv/uppdatera EN tabell över trimrattarna som finns kvar på ljusvägen (fil, ratt, standard, vad den gör) i
   pi-dmx/ARKITEKTUR.md eller en egen TRIMRATTAR.md — det är ägarens trimyta.

Mät också: rader och env-rattar per fil före/efter, och process()/render-tid per ruta (snabbare = ett av målen).
HÄNG (ägaren i ladan 10-07 ~20:55: "känns som motorn hängde sig ett tag"): Pi-loggen visade 0 krascher/watchdog/OOM - bara
kvällens 5 deploy-omstarter (efter omstart 10-20 s utan taktlås/nivå). Mät ändå på PC:n i bänken: max och p99 för
render()-tid per ruta och för analyser.process per hop över hela mixarna, och vilka steg som kostar (effekter, dirigent,
postprocess, output). Ta bort onödiga beräkningar i ljusvägen (allokering per ruta, strängbyggen, döda grenar) - ägaren tror
att det är där hänget försvinner. Rapportera före/efter i ms.
Rapportera under egen rubrik. Markera detta avsnitt "KLART <datum>: <en rad>" när steg 1–5 är gjorda
(annars "PÅGÅR <datum>: steg X klart").

## Från kvällen 2026-10-07 (sent) — INGÅNGEN VAR ÖVERSTYRD
Ladans inspelningar pop_ladan.wav/megamix_ladan.wav är tagna med en ÖVERSTYRD ingång (22–29 % klippta sampel, 97–99 % av
sekunderna i 0 dBFS, nivåspann 5 dB). Ingången är sänkt 13,5 dB som standard (server.ts: Aux 49, Mixin PGA 3) och ägaren:
"mycket bättre nu". Konsekvens för bänken: mixarna motsvarar inte längre riggen för energi/nivå/tystnad — skriv det i
rapporten, jämför inte energimått mot gamla rader, och be ägaren spela in nya ladan-mixar (DMX_RECORDER=1) nästa gång.
Simulera inte nivåsänkningen på de klippta filerna (klippningen går inte att ta bort i efterhand).
