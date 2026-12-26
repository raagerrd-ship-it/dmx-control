# dmxDirigent.ts - DIRIGENTEN, anteckningar

Kommentarerna som stod i `kedjan/dmxDirigent.ts` till 12-25, då filen delades i tre och koden fick korta kommentarer. Ordagrant och i gammal ordning, utom de kortaste radkommentarerna. Raden före varje anteckning är koden den stod vid, med de gamla namnen. En del beskriver sådant som är borttaget. Nya anteckningar skrivs överst.

## Namnen före 12-25

| förr | nu |
|---|---|
| stepDirigent | stegLook + nycklarna + energiniva |
| stepPalette | stegPalett + partietsKulor |
| `pickPalette` | `nyPalett` |
| `SWITCH_ON` | `SWITCH_BEATS` |
| `MIN_HOLD` | `MIN_HOLD_MS` |
| `NEAR_LAND_HOLD_MS` | `NEAR_HOLD_MS` |
| `SAMMA_MS` | `SAME_EVENT_MS` |
| `phraseBeats` | `PALETTE_BEATS` |
| `lastBuildStart / lastMiniSeen` | `lastBuildCount / lastMiniCount` |
| `lastLiveSection` | `lastLiveSec` |
| `frasGrid` | `frasLast` |
| `slagV` | `slagOppen` |
| b*-fälten (bFrame, bTier ...) | LookFraga i dmxLookVal.ts |
| `landForce` | `LookFraga.landning` |

## Äldre anteckningar

`import { isLogOn } from "../quiet.js";`

DIRIGENTEN (ladan, ritningen steg 8, 2026-11-30): läser analysatorns information och VÄLJER - vilken effekt (look) som spelas, låtens
palett och showens drop- och minidrop-ögonblick. Ordagrant flyttad ur EffectEngine (effects.ts: stepDrop, stepLifts, stepDirigent,
switchLook, stepPalette, softenRange) - samma ordning inom rutan, DMX-md5-identiskt. Motorn (motor.ts, samma fil som lotus) kör
dirigenten FÖRE effekten och för valet (DmxVal) vidare till effekten. Effekten formar ljuset av valet; dirigenten rör inget ljus.

Ordningen i en ruta (som den låg i render):
  TAKTEN        analysatorns rutnät med dirigentens försprång (showLead): slaget gick fram (SLAG), varje ruta, även i blackout/testläge
  (blackout/testläge: inget mer, som förr - effekten visar mörkt eller testläget)
  DROPEN        stepDrop: analysatorns drop/minidrop-räknare -> dropens fönster, lyftet, spärrad drop = minidrop
  MINI TILLBAKA analysatorns baskropp föll tillbaka (frame.dropMiniBack) -> minidropens stöt och lyft släpps
  LYFTEN        stepLifts: nästan-drop, sektionslyft, stopp-mini, energilyft (fireMini)
  LOOKEN        stepDirigent + switchLook (bara läget smart): nyckelknipporna öppnar ett byte, manuset/poolen väljer looken
  PALETTEN      stepPalette: låtens kulörfamilj (effekten sätter den med setPalette)
  SPELTIDEN     lookens speltid (minst spelad, pickLook)
  FRAS          frasräknaren stegas (FRAS läser förra rutans värde, som förr)
Låtgränsen (softenRange) anropas av kopplingen (hopp.ts) per hopp, mellan rutorna, som förr.

SLAG OCH FRAS (planens steg 8: "läser analysatorns takt med dirigentens egen offset i stället för effektens räknare"): förr läste
nycklarna effektens taktklocka (tickNow/lastBeatIdx) och takträknare (beatCounter). Nu räknar dirigenten samma sak ur ramen
(frame.bpm/bpmConfidence/beatPhaseMs) med samma försprång (cfg.showLeadMs - GRID_EARLY_MS) och samma formel. FRAS:s räknare har
kvar två saker ur effektens takträknare för att ljuset ska vara exakt detsamma: en helt-takts-förskjutning (frasK) när låset kommer
tillbaka, och att den utan takt stegar på kickarna. Det är "takträknaren på kickar" i planens steg 13 (ägarens beslut, ljuset ändras).

RITNINGEN STEG 11 (2026-12-01): den hållna sektionsenergin (förr dirigentens tierEma) räknas i analysatorn (frame.intensityHold, 11a)
och paletten väljs ur låtens klangprofil frame.profile.bright i stället för ögonblickets frame.centroid (11b).
DEN DELADE DIRIGENTEN (ritningen steg 14, 2026-11-30): nyckelknipporna körs av kedjan/dirigent.ts (samma fil som lotus): den håller
nycklarna, väntnyckeln SLAG och väljer första knippan som öppnar (steg ett, skälet); switchLook väljer sedan looken ur DMX:s lista
(steg två, byt). Den här filen var kedjan/dirigent.ts till steg 14.

`import { Dirigent, type EffektVal, type DirigentVal } from "./dirigent.js";`

DEN DELADE DIRIGENTEN (samma fil som lotus, ritningen steg 14)

`const BUILD_LOOKS: Mode[] = ['upptakt', 'nedrakning', 'fyllning', 'pingpong', 'virvel', 'gryning', 'rulle', 'f`

SEKTIONSPALETT (opt-in DMX_SECTION_PALETTE=1, natt 2026-10-10, KONSERTSHOW - agaren: 'mer lik en riktig konsert-show'): paletten
 (3 kulorer) byts vid SEKTIONSGRANS i stallet for var 32:e slag, och samma sektionstyp far SAMMA palett igen i samma lat
 (igenkanning: refrangen ser ut som refrangen). Latgransen (softenRange) glommer paletterna. Av = som forr (frasraknaren).
 10-12: LÅTMANUS - EN palett per lat (inte per sektionstyp), se MANUS_REL.

`const LAND_HOLD_MS = 6000, LAND_ABSORB_MS = 24000;`

ALLA LOOKER (prov 2026-10-09, STANDARD sedan 2026-10-10 - agaren i ladan; kraven ligger i registry.ts). Tva dirigentregler:
 (a) BUILD-INTRADE: analysatorns sektion 'build' kom bara 8 ganger pa 20 min mix, och "byt aldrig mitt i en uppbyggnad" blockerade
     allt annat -> build-poolen (pulse/stegring/sug) valdes 1 av 122 byten. Nu raknas en uppbyggnad som hallit i ALLA_BUILD_S
     (inRiser/buildUp ar fladdriga: 355 flanker, de flesta < 0,3 s) som intrade: ETT byte till build-poolen (look hallen > 4 s).
 (b) MINST SPELAD: bland de basta kandidaterna (passform + nyhet, samma topp-urval som forr) tas den som spelats minst sedan
     start, i stallet for gyllene snittets turordning - sa varje look som alls kommer i fraga till slut far sin tur.

REALTIDSSEKTIONER som bytesskal + identitet: alltid sedan 10-11 (brytarna DMX_SECTION_SWITCH/DMX_SECTION_UNIT borttagna).

SEKTIONEN AR ENHETEN (2026-09-23, agaren: "jag vill inte att dirigenten bara byter effekt hela tiden, utan mer skapar en anpassad
 show till laten"; opt-in DMX_SECTION_UNIT=1, kraver DMX_SECTION_SWITCH=1). Tva saker:
 (1) BYTE bara vid sektionsgrans, build och drop - inte pa tierflapp, halvering eller dwell-timern (se LÅTMANUS).
 (2) IGENKANNING for live-sektioner: samma look varje gang samma sektionstyp kommer tillbaka (refrangen ser ut som refrangen,
     versen som versen) - nyckel = etiketten, inte sektionsparet. Var avstangd sedan 09-21 20:33 ("samma effekt igen") for att
     detektorn da satt fast pa high; rotorsaken (ingen nollning vid latbyte) ar rattad 09-23. Sedan 10-12: LÅTMANUS.

SECTION_UNIT (ladan 16:45): forvarningens 'high' 600 ms fore en forutsedd refrang och drop-fonstrets 'high' raknas INTE som sektionsgrans
 (de gav high<->low-hopp pa 1-2 s nar refrangen uteblev). Bara den raa sektionen, och den maste vara minst DMX_SECTION_UNIT_MIN_MS gammal.

LANDNINGEN (a7): minsta hålltid före landningsbytet; sektionsbyten inom fönstret efter tas inte

`const SAMMA_MS = 300;`

EJ NYSS: ett byte inom 0,3 s efter förra är samma händelse (ögonprovet 11-23: NASTAN EFTER -> DROP FEL LOOK inom 56 ms)

`const GAP_HOLD_MS = 4000;`

I LUCKAN: spärren efter uppbyggnadssignalen släpper senast efter 4 s (signal -> landning median 1,8 s)

`const BUILD_UP_MIN = 0.8;` `const BUILD_RELEASE_MS = 1000;`

UPPBYGGNADEN (12-26, UFO med Vigiland): effekten kom 5 s efter att basen drogs ur, eller inte alls. Luckans spärr startar på samma signal som
uppbyggnaden, och sektionen stod ofta redan på high. Nu har BUILD IN och BUILD inte EJ LUCKA. I stället krävs buildUp 0,8, alltså basen borta i
ungefär 3 s, så att den korta luckan före ett drop aldrig räcker. Partiet är build så länge det gäller, och 1 s till, så att dropet byter look och
inte partiet strax före. Mätt på UFO och de fyra märkta inspelningarna, före och efter: långa uppbyggnader med sin effekt 2 av 9 blev 9 av 9,
uppbyggnadslooker mindre än 1 s före landningen 1 blev 0 (närmast 2,2 s), andra byten mindre än 2 s före ett drop 1 och 1, lookbyten 153 blev 162.
Prövat och sämre: 0,5 utan den extra sekunden (6 uppbyggnadslooker mindre än 1 s före landningen) och 0,65 med den (3).

`const DK = { TRAFF: 0, ENERGI: 1, HALLEN: 2, EJ_BASSTARK: 3, NY_DEL: 4, REFRANG: 5, DROP_NYSS: 6, EJ_LANDAT: 7`

DIRIGENTENS NYCKLAR OCH KNIPPOR (steg 42, ägarens nyckelmodell 11-22): villkoret och hålltiden står en rad per nyckel i stepDirigent.
 En knippa per bytesskäl; ett byte när ALLA dess nycklar hålls. Ordningen = företräde ('land' prövas bara om ingen annan knippa öppnar).

`knippa('DROP FEL LOOK', 'drop', DK.TRAFF, DK.ENERGI, DK.EJ_BASSTARK, DK.EJ_NYSS),`

konsertläget: dropen avslutar builden direkt

`knippa('DROP IN', 'byte', DK.NY_DEL, DK.REFRANG, DK.DROP_NYSS, DK.EJ_LANDAT),`

refrängen efter en drop som blev minidrop: direkt (ingen hålltid/fras/slag)

`knippa('STUND', 'byte', DK.STUND_FEL, DK.SLAG),`

knappen Middag / Tal mitt i festen: festens look byts på nästa slag (natt 12-08: den stod kvar 1-121 s, median 21 s, tills sektionen bytte)

`knippa('BUILD IN', 'byte', DK.BUILD, DK.GRANS, DK.HALLEN_2S, DK.SLAG, DK.EJ_LUCKA, DK.EJ_BUILDLAS, DK.UPPBYGGN`

konsertläget: in i build direkt

`knippa('BUILD UT', 'byte', DK.BUILDLOOK, DK.REFRANG, DK.SLAG, DK.EJ_LUCKA),`

refrängen kom utan drop -> lämna builden direkt

`const TIER_LO = 0.22, TIER_HI = 0.55;`

ÅTERVÄNDANDE MANUS (STANDARD sedan 10-13 kväll, ägaren i ladan; DMX_MANUS_RETURN=0 = av. Från natten 10-13): när sektionens look inte passar längre (tier två steg bort, krav)
prövas lookerna sektionen redan haft i låten innan en ny väljs - refrängen full -> lugn -> full får tillbaka sin första look
(lang-191741: gallop -> duel -> kaskad -> rave blir gallop/kaskad). Manusets looker prövas utan ögonblickskraven (punch/beat i
rutan vid bytet - looken klarade dem när låten valde den; gallop föll på beat < 0,35 mitt i refrängen). Av = bit-identiskt.

se DMX_TIER_LO/HI i render

`export class DmxVal {`

DIRIGENTENS VAL (ritningen steg 8): det motorn för till effekten. Samma objekt varje ruta; talfälten är decimaltal från start.

`effekt: Mode = "wave";`

Effekten som spelas: dirigentens look i läget smart, annars läget som är valt (cfg.mode).

`lookNr = 0;`

Lookbytenas räknare (smartCount): effektens gruppering och lampordning växlar per look.

`palett: number[] = ALL_SECTORS;`

Paletten (låtens kulörfamilj, PALETTES[i].sectors; manuella lägen ALL_SECTORS). Effekten sätter den (setPalette) före effekterna.

`kulor = 0;`

PARTIETS KULÖR (12-16): platsen i paletten som effekternas grundkulör tas från. Varje sorts parti får sin första gången det
 kommer i låten och samma tillbaka varje gång (stepPalette). Effekten ger den till setPalette.

`fart = 1;`

FART PER PARTI (12-19, ägaren: "2 och 6"): mönstrets fart, 0,5 i vers och intro (effekternas stegräknare går på vartannat slag),
 1 annars. Pulsen och energin rörs inte. Effekten läser den i stegräknaren (effects.ts).

`drop = false;`

Analysatorns drop (full drop på flanken) i denna ruta.

`mini = false;`

En minidrop eller nästan-drop i denna ruta (rökbeslutet).

`dropBangUntil = 0; dropLiftUntil = 0; miniBangUntil = 0; miniLiftUntil = 0; miniFore = 0;`

Showens fönster (väggklocka, ms): dropen (dropBangUntil), dropens lyft (dropLiftUntil), minidropens stöt (miniBangUntil) och
 lyft (miniLiftUntil). miniFore = minidropens stöt som den stod före rutans lyft (stepLifts): stötens mål räknas på den, som förr.

`takt = false;`

SÄKER TAKT (12-14, portat från lotus, ägaren "kör"): analysatorns lås (beatClock hasBeat) i TAKT_SAKER.ms i följd med tempot
 inom TAKT_SAKER.andel; släpper direkt. EN källa: dirigentens nycklar och effekten läser den här.

`export const TAKT_SAKER = { ms: 2000, andel: 0.05 };`

Säker takt: låst så här länge (ms) i följd med tempot inom andel (lotus 12-14: efter låtbyten slog takten av/på 12 gånger på 30 s).

`const HALVOR: Mode[] = ["fyllning", "kaskad", "pulse", "snap", "startskott", "svall", "vagbrytare"];`

Looker som spelar vänstra halvan mot den högra (effects/rig.ts halva).

`readonly val = new DmxVal();`

Rutans val till effekten (samma objekt varje ruta).

`private get showLead(): number { return (this.cfg.showLeadMs ?? SHOW_LEAD_DEFAULT) - GRID_EARLY_MS; }`

Showens försprång (samma formel som effektens showLead): SLAG och FRAS läser analysatorns rutnät så här långt fram.

`private rNowP = 0; private rNowWall = 0; private rDtT = 0;`

RUTANS KLOCKA (ur INPUT: info.nu, vagg, dtT)

`private beatTrust = 0;`

analysatorns tillit till takten (frame.beatTrust), läst en gång per ruta

`private slagNu = false; private slagIdx = -1; private frasRaknare = 0; private frasGrid = false; private frasK`

TAKTEN FÖR SLAG OCH FRAS (se filhuvudet): slagIdx/slagNu = rutnätets index och om det just gick fram (bara framåt; backar ankaret
 följer indexet med utan slag). frasRaknare = rutnätets index + frasK (helt-takts-förskjutning, multipel av 4, sätts när låset
 kommer); utan takt stegar den på kickarna.

`private lastBassClearForSwitch = false;`

tydlig basgang vid senaste look-bytet (CLEAR_BASS)

`private seenLooks = new Set<Mode>();`

MIX_V2 (6): effekter som valts sedan start

`private smartMode: Mode = "wave";`

"smart" mode: which effect the feel-chooser currently delegates to.

`private buildSince = -1; private buildEntered = false; private lookPlayMs = new Map<Mode, Float64Array>();`

ALLA_LOOKER (speltid per look i en cell: ett decimaltal som Map-värde packades in vid varje set, per ruta - 10-18)

`private rFrame: Frame | null = null;`

rutans frame (tierEma nedan)

`get tierEma(): number { return this.rFrame ? this.rFrame.intensityHold : 0.5; }`

Den hållna sektionsenergin (analysatorns frame.intensityHold, ritningen steg 11a) - för verktygen (showBench, showTight).

`private lastDropCount = 0;`

senast hanterade frame.dropCount → edge-säker drop-flank

`private lastDemoted = 0; private lastSpaced = 0; private lastStopCount = 0;`

analysatorns monotona räknare (a3: dropDemoted/dropSpaced/stopCount)

`private anaDropAt = -1e12;`

analysatorns drop som blev minidrop (se REFRÄNGEN DIREKT EFTER EN MINIDROP-DROP)

`private lastBuildStart = 0; private lastMiniSeen = 0; private gapUntil = -1;`

I LUCKAN (11-16): inget lookbyte från uppbyggnadssignalen tills basen är tillbaka

`private buildLookAt = 0; buildUpgrades = 0;`

BUILD SOM HÅLLER OCH LANDAR

`private lastMiniBack = 0;`

minidrop efter energin: analysatorns frame.dropMiniBack

`private miniBangUntil = 0; private lastMiniWall = -1e12; private miniLiftUntil = 0; private dropLiftUntil = 0;`

ENERGILYFT + SEKTIONSLYFT   // minidrop-flank + kort stot

`private dropBangUntil = 0;`

drop-fönster (max-håll upp till ~8s efter träff)

`private manus = new Map<string, Mode>(); private manusHist = new Map<string, Mode[]>(); private secVisits = ne`

LÅTMANUS: sektionstyp -> låtens look för den (se MANUS_REL). Glöms bara på en verklig låtgräns (softenRange).

manusHist: MANUS_RETURN, sektionens looker i låten

`private songPal = -1;`

LÅTMANUS: låtens kulörfamilj (palettindex), -1 = väljs vid nästa sektion

`private partiKulor = new Map<string, number>(); private kulorKey = '';`

LÅTMANUS: partiets kulör i låten (se stepPalette) och partiet som har den nu

`private songNo = 0; private manusTog: boolean | null = null;`

LÅTMANUS: låtnummer och om låten är en toggle-låt (null = ej avgjort)

`softenRange(): void {`

Misstänkt låtbyte → låt auto-rangen kalibrera om snabbt mot nya nivåer.

`this.partiKulor.clear(); if (this.kulorKey) this.partiKulor.set(this.kulorKey, this.val.kulor);`

pågående partiet behåller sin kulör över gränsen, som looken bärs

`this.carryKey = carryLook ? carryKey : '';`

LÅTGRÄNS MITT I SEKTIONEN (arena tvavagar a6, 11-08): gränsen kommer ~9 s efter skarven (bakdaterad) och mitt i en sektion. Den
pågående sektionens look bärs tills sektionen byts - då väljer nya låtens manus (förra låtens look straffas som förr). Förr bytte
looken direkt på gränsen: ett bryskt byte mitt i frasen, och med fler (rätta) gränser drog lotteriet ljuset uppåt (megamix +21 %).

(rullande nivarangen borttagen 10-08 - den matade bara DIM-taket)

`private carryKey = '';`

sektionstypen vars look bärs över låtgränsen (se softenRange)

`private recentLooks: Mode[] = [];`

MIX_V2: de senast valda lookerna (nyhetsstraff)

`switchWhy = '';`

DIAGNOSTIK (2026-10-06, natt-banken): VARFOR senaste look-bytet skedde, och hur manga byten som skett.
 Skrivs bara - inget beslut i motorn laser dem, sa showen ar bit-identisk. 'dwell' betyder att klockan var
 det ENDA skalet, alltsa ett byte utan musikalisk grund; alla andra varden ar nagot i laten.

`switchKnippa = '';`

knippan som öppnade senaste bytet (steg 42)

`private readonly dir: Dirigent<DmxInfo>;`

DEN DELADE DIRIGENTEN (kedjan/dirigent.ts, samma fil som lotus, ritningen steg 14): KNIPPOR i företrädesordning + BEHÅLL (tom
 knippa = reserven: ingen knippa öppnar, looken står kvar). Nycklarna läser rutans villkor (dk, en rad per nyckel i stepDirigent);
 SLAG är väntnyckeln. Steg två (valjEffekt = byt): knippans skäl -> switchLook väljer looken ur DMX:s lista.

`private taktSedan = NaN; private taktBpm = 0;`

SÄKER TAKT: när låset började med nuvarande tempo (NaN = olåst)

`private slagV = false; private slagMaxMs = 0;`

SLAG denna ruta: villkoret (ettan eller ingen säker takt) och längsta väntan

`private bFrame: Frame | null = null; private bBpm = 0; private bTier: Mode[] = []; private bTierName = ''; pri`

rutans fakta till steg två (byt)

`private prevSongLook = new Map<string, Mode>();`

noteCharShift: bytesskal giltigt 6 s               // SECTION_UNIT: sektionsgrans passerad men bytet blockerat (riser/MIN_HOLD) -> gor det sa fort det gar

SECTION_UNIT: forra latens look per sektionstyp (straffas sa nasta lat far en annan)

`private lastSmartSwitchMs = 0;`

tidsstämpel för senaste effektbyte → minsta-intervall

`private phraseBeat = 0;`

Regi-lager: fras-räknare + aktiv palett (byts var N:e takt).

`private phraseBeats = 32;`

taktslag per musikalisk fras → palettbyte

samma cfg som effekten (motorns block, kedjan/skal.ts)

`valj(info: DmxInfo): DmxVal {`

EN RUTA (motorn: före effekten). Ordningen = den som låg i EffectEngine.render (se filhuvudet).

`let slag = false;`

TAKTEN (SLAG): analysatorns rutnät med försprånget, samma formel som effektens stepBeatClock - bara framåt (BARA FRAMÅT, effects.ts).

`if (this.cfg.mode === "blackout" || testlage(this.cfg) !== 0) { this.foljRaknarna(frame); return v; }`

blackout/testläge: effekten visar mörkt/testläget (som förr)

`const utanMini = this.cfg.miniDrop === false;`

DROP OCH MINIDROP AV (12-07, cfg.drop / cfg.miniDrop, reglage i /setup som kvällens knappar skriver, moment.ts; ägaren: "drop borde
vara en toggle som vi kan ställa in på olika presets, samt minidrop"): pågående fönster stängs här, nya öppnas inte (stepDrop,
fireMini). Räknarna följs som vanligt, så inget gammalt drop fyrar när reglaget slås på igen.

`if (frame.dropMiniBack !== this.lastMiniBack) {`

MINIDROP EFTER ENERGIN: analysatorns baskropp föll tillbaka -> släpp stöten och lyftet

`v.miniFore = this.miniBangUntil;`

stötens mål (effekten) räknas på fönstret före lyften, som förr

`{ const dtMs = info.dt * 1000; let cell = this.lookPlayMs.get(this.smartMode); if (!cell) this.lookPlayMs.set(`

SPELTIDEN (pickLook: minst spelad)

`if (hasBeat) {`

FRASRÄKNAREN (FRAS läser den nästa ruta): samma formel som effektens takträknare (EN TAKTRÄKNARE r0/a1r, effects.ts).

`} else this.frasGrid = false;`

ingen takt: räknaren står (ritningen steg 13b; förr stegade den på kickarna)

`v.drop = dropHit; v.mini = !utanMini && (this.lastMiniWall === nowWall || this.nearAt === nowWall);`

minidrop = fireMini eller nästan-drop i denna ruta

`private foljRaknarna(frame: Frame): void {`

Blackout och testläge: det som händer i låten under tiden är förbi när ljuset kommer tillbaka (inget gammalt drop eller lyft).

`private foljSektionsraknarna(frame: Frame): void { this.lastBuildStart = frame.dropBuildCount; this.lastMiniSe`

Räknarna som bara läget smart läser (stepDirigent): följs även när en fast look är vald.

`private pickPalette(bright: number) {`

Välj ny palett vid frasbyte, biasad av låtens klang (analysatorns klangprofil frame.profile.bright, ritningen steg 11b; förr
 ögonblickets centroid < 0,42 / > 0,60). Gränserna 0,56 / 0,78 ger samma andel varmt/kallt som förr (81 % / 1 %, ladan 11-13).

`const intensity = this.cfg.energyDrivesMode ? frame.intensityHold : 0.5;`

Energi styr läget → lokal intensitet väljer pool; annars fast medel.
Energi RELATIVT låtens eget snitt: en komprimerad signal ligger jämnt
högt, så absolut nivå säger inget. Jämför istället mot en långsam
baslinje (~30s) → mitten (snittet) = Fart, tydligt över snittet (drop/
topp) = Full Fart, tydligt under (breakdown) = Lugn. ±0.15 ger full sving.
Sektionsenergin KOMMER FRÅN ANALYSATORN (frame.intensity). Orkestratorn
analyserar inte själv — den regisserar bara: väljer tier och effekt.
IHALLANDE energi, inte ogonblicksvarde. Tiern lases av i BYTESOGONBLICKET
och effekten spelar sedan hela sin dwell (15s+), sa en enda sekunds topp
rackte for att lasa in en fullfart-effekt i ett helt mellanparti.
  MATT: FULL-effekter spelade 39% av tiden trots att intensiteten lag
  over FULL-troskeln (0.78) bara ~7%.
En 5s-EMA aker inte med pa spikar men foljer en verklig sektionsandring
inom nagra sekunder. Uppat gar den LANGSAMT (maste fortjanas) och nedat
snabbt (musiken slapper -> showen ska folja med direkt) - samma
dramaturgi som breakdown-regeln.
SEKTIONENS EGEN ENERGI SLAR REALTIDENS MEDELVARDE.
`tierEma` ar en 5 s-EMA over intensiteten — den kan per definition bara
beratta vad som REDAN hant, och en sektion ar oftast igang i flera
sekunder innan medelvardet hunnit ikapp. Minnet vet i stallet vad hela
sektionen vager redan nar den BORJAR, for tvatten har matt den fardigt
pa hela laten. Det ar precis den skillnaden som gor att showen kan MOTA
en refrang i stallet for att komma efter den.
Realtidsvagen ar orord for okanda latar och som fallback.
(Utjämningen, drop-snappet och sektionssnappet ligger i analysatorn sedan ritningen steg 11a: frame.intensityHold.)

`const LUGN = TIER.lugn;`

Three tiers by intensity + tempo; user checkboxes (cfg.rotation) pick
which modes are in play. Full Fart kräver BÅDE hög energi och högt BPM.

`const bpm = frame.bpm;`

takten ur ramen (ritningen steg 4; förr cfg.beat?.bpm ?? 0, samma värde)

`const loThr = TIER_LO, hiThr = TIER_HI;`

Fasta trösklar på (relativ) energi. Ingen bpm-sänkning längre — den
pushade mellanenergi till Full Fart och byggde på ett opålitligt
bpm-oktavvärde. Full Fart kräver en TYDLIG topp långt över snittet
(0.78) → reserverad för riktiga drops, inte varje energiskt parti.
ENV-STALLBARA (2026-09-22, ladan). Trosklarna ar satta mot en intensitet som spanner 0..1, men pa ladans
komprimerade PA ligger frame.intensity pa 0,00-0,49 (matt i [lagniva]-loggen) - FULLFART (0,78) var alltsa
OATKOMLIG, och dirigenten plockade kvall efter kvall ur samma lugn/fart-pooler ("kor nastan bara samma
effekter"). Aven drop-snappen stannar pa 0,75, dvs under troskeln. Defaulten ar oforandrad; ladan sanker
via DMX_TIER_HI. Ratt langsiktig fix ar ett nivamatt som spanner skalan (lotus dB-fonster), inte en lagre
troskel - den har raden gor bara poolen atkomlig under tiden.

env lases en gang (modulniva), inte per ruta

`const HYST = 0.08;`

TIER-HYSTERES: utan den flaxar tiern så fort intensiteten pendlar kring en
gräns → tierChanged blir sann om och om → effektbyte varje minsta-hålltid
(mätt: byte var 8.0s spikrakt). Kräv att man går TYDLIGT förbi gränsen för
att LÄMNA nuvarande tier (in vid gränsen, ut först HYST därbortom).

`if (bpm > 0 && bpm < 100 && tier === FULLFART) tier = FART;`

Låg-BPM-spärr: en tryckare/ballad ska ALDRIG gå Full Fart, även om dess
relativa energi toppar. (bpm 0 = ej låst → ingen spärr.)
RÄKNAD MOT 80..160-INTERVALLET (exakt en oktav): en ballad på 85 bor kvar
som 85 och fångas av spärren, medan hardstyle 150 ligger tryggt över. Att
spärra högre än 100 hade dödat hardstyle helt, så bandet stannar där.

`if (info.stund === 1 && tier === FULLFART) tier = FART;`

FÖRFEST (12-02, moment.ts): festens show, men aldrig full fart

`if (info.stund === 3) tier = LUGN;`

MIDDAG (12-07, ägaren: "middag ska följa musiken mjukt som lotus"): bara de lugna effekterna

`const tierChanged = this.cfg.energyDrivesMode && tierName !== this.lastSmartTier;`

EFFEKT-ORKESTRERING. En effekt ska hinna LÄSAS av publiken innan nästa
kommer — därför byter vi bara på MENINGSFULLA händelser, och alltid med
en minsta hålltid:
  (a) TIER-BYTE — musiken byter karaktär (breakdown ↔ fart ↔ full fart)
  (b) DROP — det dramatiska ögonblicket (rate-limitat, se nedan)
  (c) DWELL-timern — showens grundpuls (per stämning)
Borttaget: det gamla "bigJump" (|Δintensitet|>0.1). Det var en SJÄLV-
ÅTERLADDANDE spärrhake — deltat mättes mot intensiteten VID SENASTE BYTET,
som nollställdes vid varje byte, så under en energi-ramp klättrade det
förbi tröskeln igen direkt efter varje byte → byte var 2.5:e sekund genom
hela uppbyggnaden. Tier-byte + drop täcker de verkligt musikaliska
ögonblicken; energi-variation INOM en tier ska effekten själv svara på.

`const MIN_HOLD = 8000;`

en effekt lever ALLTID minst 8s (drop-bytet: samma hålltid, detektorn fyrar tätt på pulsande musik)

`const liveSec = frame.section || '';`

Drop-byte bara när energin får driva → en LUGN stämning (chill, energyDrivesMode av) byter ENBART på dwell-timern, aldrig på drops.
(minidrop byter INTE look sedan 2026-10-10, agaren i ladan: 'minidrop maste ju inte orsaka look-byten' - den lyfter bara ljuset)
REALTIDSSEKTION (DMX_SECTION_SWITCH=1, 2026-09-21): analysatorns egen sektion (DMX_SECTION=1: intro/low/build/high/break)
ar ett bytesskal precis som latminnets sektionsgrans, och etiketten ger IDENTITET (samma look nar 'high' kommer tillbaka).

bara raa sektionen (forvarningens/drop-fonstrets 'high' raknas inte, se SECTION_UNIT_MIN_MS)

`if (liveSec !== '' && liveSec !== this.lastLiveSection) { if (this.lastLiveSection !== '') console.log(´[dirig`

(intro glommer inte lookerna langre - LÅTMANUS glomms bara pa en verklig latgrans)

`if (liveSecChanged && this.carryKey && liveSec !== this.carryKey) { this.manus.delete(this.carryKey); this.car`

CARRY_SLAPP (ägaren 11-29): låtgränsens burna look släpps när sektionen LÄMNAR den burna typen, även utan lookbyte. Förr släpptes
den bara i switchLook: gick nya låten high -> intro -> build utan byte bar refrängen förra låtens look tyst (200719 'tryckvag' 164 s).

`if (liveSecChanged) this.pendingSecSwitch = nowWall >= this.landAbsorbUntil;`

LANDNINGEN: detektorns sena byte efter landningen är redan gjort

`const memSection = liveSecChanged && nowWall >= this.landAbsorbUntil;`

(latminnets sektionsgrans mem* borttagen 11-09 - sattes aldrig)

`const bassClear = (frame.profile.bassline ?? 0) >= (this.lastBassClearForSwitch ? CLEAR_BASS - 0.2 : CLEAR_BAS`

BASGANG: tydlig basgang styr VALET av look (toggle-poolen), men byter inte look (LÅTMANUS).

`const landHit = frame.miniDropCount !== this.lastMiniSeen && !dropHit;`

I LUCKAN (11-16): spärren följer analysatorns uppbyggnadssignal (25 av ägarens 29, den gamla riser/build-regeln 0 av 29) och släpper på drop/minidrop

LANDNINGEN (a7): basen tillbaka efter luckan = ny del, på ettan

`const inBuild = frame.section === 'build';`

bara build-poolens inträde (allaBuild)

`const tierS = tier;`

(preDrop - kroppen borta 1,5 s -> build-looken - borttagen 10-11 kväll, V123: valde build-looker mitt i verserna; build-look 32 % av tiden mot sektion build 12 %)
ETIKETTEN STYR INTE NIVÅN (mätt 2026-08-08: refrängerna 0,31-0,83 i samma låt): etiketten styr IDENTITET (samma look återkommer)
och NÄR bytet sker (sektionsgränsen), men inte hur starkt det lyser.

`const k = this.dk;`

DIRIGENTENS NYCKLAR (steg 42, ägarens nyckelmodell): en rad per nyckel = villkoret och hålltiden. Ett lookbyte sker när ALLA
nycklar i en knippa hålls (KNIPPOR, en knippa per bytesskäl, ordningen = företräde). Loggen säger knippan och dess nycklar.

`k[DK.TRAFF] = dropHit;`

analysatorns drop, denna ruta

`k[DK.ENERGI] = !!this.cfg.energyDrivesMode;`

energin får driva (inte chill)

`k[DK.EJ_BASSTARK] = !this.bassStrong(this.smartMode) || DROP_GLES.includes(this.smartMode);`

looken är ingen droplook: inte basstark (build-lookerna är det aldrig) eller gles (steg 51)

`k[DK.NY_DEL] = liveSecChanged;`

sektionen bytte, denna ruta

`k[DK.DROP_NYSS] = nowWall - this.anaDropAt < 2000;`

analysatorns drop som blev minidrop, hålls 2 s (ladan 11-01 17:48)

`k[DK.EJ_LANDAT] = nowWall >= this.landAbsorbUntil;`

inte i landningens skugga (LAND_ABSORB_MS 24 s)

`k[DK.GRANS] = this.pendingSecSwitch;`

sektionsgräns passerad, hålls tills bytet (eller manuset höll looken)

`k[DK.FRAS] = !hasBeat ||`

EN TAKTGRIND (steg 13a): förr också tillit < 0,5

`(liveSec !== '' && secBars > 0) || this.frasRaknare % 16 === 0 || held > MIN_HOLD + phraseMs;`

LÅTMANUS: sektionens raster (slaget tar tajmningen), annars frasen; utan säker takt öppen

`k[DK.EJ_LUCKA] = nowWall >= this.gapUntil;`

I LUCKAN: uppbyggnadens spärr (GAP_HOLD_MS 4 s, släpps av drop/minidrop)

`k[DK.EJ_BUILDLAS] = !(this.buildLookAt > 0 && BUILD_LOOKS.includes(this.smartMode) && nowWall - this.buildLook`

BUILD SOM HÅLLER: build-looken får 30 s

`k[DK.BUILD_NY] = this.buildSince >= 0 && !this.buildEntered && now - this.buildSince >= 500;`

ALLA_LOOKER (a): uppbyggnaden hållit 0,5 s, ett byte per uppbyggnad

`k[DK.TOPP] = (frame.intensity ?? 0) >= 0.95;`

ladan 17:09 'miss': upptakt låg kvar 10 s i int 0,9-1,0

`k[DK.INGEN_DEL] = liveSec === '';`

ingen analys än: tier/dwell som förut

`k[DK.NASTAN] = this.nearBigAt === nowWall && !dropHit;`

STOR NÄSTAN-DROP (NEAR_LAND_DB), denna ruta

`k[DK.UPPBYGGNAD] = (frame.buildUp ?? 0) >= BUILD_UP_MIN;`

analysatorns uppbyggnad (knippan LUCKA+AKTIV+DISKANT, steg 40), ~3 s in (förr 0,25, ~0,9 s)

`k[DK.EJ_NYSS] = held > SAMMA_MS;`

inget byte de senaste 0,3 s (samma händelse: ett byte, inte två)

`k[DK.EJ_INTRO] = liveSec !== 'intro';`

delen är inte analysatorns intro (lugnt parti mitt i låten)

`k[DK.STUND_FEL] = info.stund === 3 && EFFECT_MAP.get(this.smartMode)?.tier !== 'lugn' && this.lugnFinns();`

middag (moment.ts) och looken som spelas är inte lugn (festens look vid knapptrycket, eller startlooken)

`this.slagV = !(hasBeat && bpm > 0) ||`

SLAG (BYTE PÅ SLAGET, SWITCH_ON): sista nyckeln, väntnyckeln i den delade dirigenten. Väntan börjar när resten av en slagknippa hålls; öppen på ettan, utan säker takt, eller efter SWITCH_ON x 1,25 slag.

EN TAKTGRIND (steg 13a): förr också tillit >= 0,5

`this.bMiddag = info.stund === 3; this.bFrame = frame; this.bBpm = bpm; this.bTier = tier; this.bTierName = tie`

Fakta till steg två (byt), läses bara inne i dir.valj.

`private byt(door: number): Mode {`

STEG TVÅ (den delade dirigentens valjEffekt): knippan som öppnade (door = plats i KNIPPOR; BEHÅLL = ingen) -> switchLook väljer
 looken. Ordagrant ur stepDirigent (ritningen steg 8). Lämnar looken som spelas.

`const kn = KNIPPOR[door], n0 = this.switchCount; this.switchKnippa = kn.namn;`

Fakta till valet (samma för alla knippor): vilken del, build in/ut, drop.

`if (utTopp) this.buildEntered = true;`

builden har haft sitt byte (BUILD IN kan ha öppnat innan BUILD NY höll): ut ur den, inte in igen

`const buildEntry = k[DK.BUILD] && k[DK.GRANS];`

MIX_V2 (2): ett byte IN i build-poolen tillats (hålls tills ettan)

`const secEntry = this.pendingSecSwitch && liveSec !== 'build';`

SECTION_UNIT: sektionen sager att risern ar over -> inBuild far inte halla kvar build-looken i refrangen

`this.landForce = true;`

basen är tillbaka: aldrig lugna poolen (tierEma bär fortfarande luckan)

`const upp = tier === LUGN && !this.bMiddag;`

middag (moment.ts) stannar i de lugna effekterna även när basen kommer tillbaka

`private stepPalette(frame: Frame, beatTick: boolean): void {`

PALETTEN: låtens kulörfamilj / frasbyte (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning).

`if (this.songPal < 0) { this.pickPalette(frame.profile.bright); this.songPal = this.paletteIdx; }`

LÅTMANUS: EN kulorfamilj per lat - valjs (efter klangen) vid latens forsta sektion och galler tills en verklig latgrans
(softenRange). Kuloren inom familjen foljer partiet (12-16, se nedan). (Sektionspaletten - en palett per sektionstyp - ersatt 10-12.)

`} else if (frame.bpm === 0) this.phraseBeat = 0;`

tyst/ej låst → nollställ frasen

`else if (beatTick && this.val.takt && ++this.phraseBeat >= this.phraseBeats) {`

Räkna bara takter när BPM är PÅLITLIGT (confidence) → palettbytena
hamnar på riktiga fraser, inte på ett hoppigt/osäkert tempo.

EN TAKTGRIND (steg 13a): förr konfidens > 0,35

`this.val.palett = PALETTES[this.paletteIdx].sectors;`

effekten sätter paletten (setPalette) före effekterna

`this.val.palett = ALL_SECTORS;`

manuella lägen: obegränsad färg

`const parti = this.cfg.mode === "smart" ? this.visitKey : frame.section ?? '';`

KULÖREN FÖLJER PARTIET (12-16, ägaren valde "Kulören följer partiet"; förr stegade effekternas kulörklocka var 16:e slag oavsett
parti). Partiet = manusets nyckel (visitKey, sätts i lookbytet; manuella lägen har inget manus och följer analysatorns sektion).
Första gången i låten får partiet den minst använda kulören som varken förra partiet har eller motparten i paret vers/refräng,
sedan samma varje gång. Låtgränsen nollar (softenRange).

`this.val.fart = this.kulorKey === 'low' || this.kulorKey === 'intro' ? 0.5 : 1;`

FART PER PARTI: vers och intro i halv fart
