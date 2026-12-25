/**
 * DIRIGENTEN (ladan, ritningen steg 8, 2026-11-30): läser analysatorns information och VÄLJER - vilken effekt (look) som spelas, låtens
 * palett och showens drop- och minidrop-ögonblick. Ordagrant flyttad ur EffectEngine (effects.ts: stepDrop, stepLifts, stepDirigent,
 * switchLook, stepPalette, softenRange) - samma ordning inom rutan, DMX-md5-identiskt. Motorn (motor.ts, samma fil som lotus) kör
 * dirigenten FÖRE effekten och för valet (DmxVal) vidare till effekten. Effekten formar ljuset av valet; dirigenten rör inget ljus.
 *
 * Ordningen i en ruta (som den låg i render):
 *   TAKTEN        analysatorns rutnät med dirigentens försprång (showLead): slaget gick fram (SLAG), varje ruta, även i blackout/testläge
 *   (blackout/testläge: inget mer, som förr - effekten visar mörkt eller testläget)
 *   DROPEN        stepDrop: analysatorns drop/minidrop-räknare -> dropens fönster, lyftet, spärrad drop = minidrop
 *   MINI TILLBAKA analysatorns baskropp föll tillbaka (frame.dropMiniBack) -> minidropens stöt och lyft släpps
 *   LYFTEN        stepLifts: nästan-drop, sektionslyft, stopp-mini, energilyft (fireMini)
 *   LOOKEN        stepDirigent + switchLook (bara läget smart): nyckelknipporna öppnar ett byte, manuset/poolen väljer looken
 *   PALETTEN      stepPalette: låtens kulörfamilj (effekten sätter den med setPalette)
 *   SPELTIDEN     lookens speltid (minst spelad, pickLook)
 *   FRAS          frasräknaren stegas (FRAS läser förra rutans värde, som förr)
 * Låtgränsen (softenRange) anropas av kopplingen (hopp.ts) per hopp, mellan rutorna, som förr.
 *
 * SLAG OCH FRAS (planens steg 8: "läser analysatorns takt med dirigentens egen offset i stället för effektens räknare"): förr läste
 * nycklarna effektens taktklocka (tickNow/lastBeatIdx) och takträknare (beatCounter). Nu räknar dirigenten samma sak ur ramen
 * (frame.bpm/bpmConfidence/beatPhaseMs) med samma försprång (cfg.showLeadMs - GRID_EARLY_MS) och samma formel. FRAS:s räknare har
 * kvar två saker ur effektens takträknare för att ljuset ska vara exakt detsamma: en helt-takts-förskjutning (frasK) när låset kommer
 * tillbaka, och att den utan takt stegar på kickarna. Det är "takträknaren på kickar" i planens steg 13 (ägarens beslut, ljuset ändras).
 *
 * RITNINGEN STEG 11 (2026-12-01): den hållna sektionsenergin (förr dirigentens tierEma) räknas i analysatorn (frame.intensityHold, 11a)
 * och paletten väljs ur låtens klangprofil frame.profile.bright i stället för ögonblickets frame.centroid (11b).
 * DEN DELADE DIRIGENTEN (ritningen steg 14, 2026-11-30): nyckelknipporna körs av kedjan/dirigent.ts (samma fil som lotus): den håller
 * nycklarna, väntnyckeln SLAG och väljer första knippan som öppnar (steg ett, skälet); switchLook väljer sedan looken ur DMX:s lista
 * (steg två, byt). Den här filen var kedjan/dirigent.ts till steg 14.
 */
import { isLogOn } from "../quiet.js";
import type { EngineConfig, Mode } from "../config.js";
import type { Frame } from "../analyser.js";
import { beatIndex, hasBeat as beatLocked, GRID_EARLY_MS } from "../beatClock.js";
import { EFFECT_MAP, TIER, sectionPool, meetsRequirements, TOGGLE_POOL } from "../effects/registry.js";
import { fitScore, fitDistance, FIT } from "../effects/fit.js";
import { PALETTES, ALL_SECTORS } from "../effects/palette.js";
import { doubleFields, SHOW_LEAD_DEFAULT } from "../effects.js";
import { testlage } from "./output.js";
import type { DmxInfo } from "./input.js";
import type { DirigentBlock } from "./motor.js";
import { Dirigent, type EffektVal, type DirigentVal } from "./dirigent.js";   // DEN DELADE DIRIGENTEN (samma fil som lotus, ritningen steg 14)

/** SEKTIONSPALETT (opt-in DMX_SECTION_PALETTE=1, natt 2026-10-10, KONSERTSHOW - agaren: 'mer lik en riktig konsert-show'): paletten
 *  (3 kulorer) byts vid SEKTIONSGRANS i stallet for var 32:e slag, och samma sektionstyp far SAMMA palett igen i samma lat
 *  (igenkanning: refrangen ser ut som refrangen). Latgransen (softenRange) glommer paletterna. Av = som forr (frasraknaren).
 *  10-12: LÅTMANUS - EN palett per lat (inte per sektionstyp), se MANUS_REL. */
/** BUILD SOM HÅLLER OCH LANDAR (ägaren i ladan 10-11: "uppbyggnad och drop missa den precis, den va jättetydlig"): (1) build-poolen
 *  är bara BUILD_LOOKS, och när en build-look väl börjat bryts den bara av drop/nästan-drop (långinspelningen: upptakt -> eq -> basgang
 *  på 4 s, avbrutet av basgång/fras/sektion); (2) en NÄSTAN-DROP 2..20 s efter att build-looken började räknas som en RIKTIG drop i
 *  showen (drop-look, rök, drop-look-byte) - analysatorns 4 s-break-krav missar dropen efter en trumvirvel-build. */
const BUILD_LOOKS: Mode[] = ['upptakt', 'nedrakning', 'fyllning', 'pingpong', 'virvel', 'gryning', 'rulle', 'flod', 'siren', 'stjarnor', 'mullra', 'hiss', 'tratt', 'pulse', 'stegring', 'sug'];   // + build-trion (taggrättningen, standard 10-26)   // + gryning (lugn) och rulle (full), situationsrutnätet 10-12   // 10-11: tre nya build-effekter (ägaren: fler per gren)
/** NÄSTAN ENHETLIGA (ägaren i ladan 10-11: "finns någon effekt där alla lampor har samma effekt och bara energi fadas lite svagt, den
 *  borde ha bpm-spärr, under kanske 80"): spridning < ~0,16 i båda mixarna (tools/effectDyn.mjs). Analysatorn rapporterar 80..160 BPM
 *  (DMX-profilen BPM_MIN 80, långsamma låtar vikes upp) - 'under 80' finns inte, så de får bara väljas under CALM_BPM (90). */
const CALM_ONLY: Mode[] = ['aurora'];   // tide/andrum ut 10-26 (taggrättningen, standard)   // andrum föll på 90-spärren 21/24 (break-effekt, analysatorn ger 80..160)
const CALM_BPM = 90;
/** MINIDROPEN LYFTER OCH HÅLLER (ägaren i ladan 10-11: "låten ökar energi, kör minidrop men ljuset visar inget"): bänken visade att
 *  blinken kom (0,40 -> 0,95) men bara i 150 ms - sedan föll ljuset tillbaka. Nu släpper energin helt i MINI_LIFT_MS efter minidropen
 *  (effekten lyser med full egen styrka) och glider tillbaka på MINI_LIFT_FALL_MS. Bara mindre dämpning. */
const MINI_LIFT_MS = 2000;   // 4000 -> 2000 (ladan 11-02 18:40: 'korta kanske minidrop'; fallet orört)   // 400/400 -> 4000/1500 (ladan 10-11 21:50, efter V123 när minidropen bara kommer på riktiga lyft: 'med dessa miss skulle jag önskat minidrop med ökad energi')   // 1000/800 -> 400/400 (ägaren: 'bara allt lyser')   // 500/600 -> 1000/800 (kandes inte)   // ägaren: 'behöver inte vara 2 s' - 2 s bara med felsökning på (synligt kvitto)
/** ENERGILYFT (ägaren i ladan 10-11: "jag ser allt från att det varit lugnt till ett tydligt energilyft (även om det är lägre) med
 *  basslag som minidrop"): analysatorns minidrop/nästan-drop jämför mot de senaste sekunderna, som efter ett lugnt parti har anpassat
 *  sig. Här: basens kropp (nearB, 120 ms) medlad över 0,6 s mot medlet för 6..2 s sedan; LIFT_DB över det -> samma minidrop-look
 *  (alla lampor lika + lyft). Högst en per LIFT_REFRACT_MS. Bara DMX-sidan (frame.bodyDb), delade analysatorn orörd.
 *  V123 (analysen 10-11 kväll, tools/natt/konsert/analys-2026-10-11.md, ägaren: "jag vill testa 123"): 0,6 s-medel, 10 dB, 8 s,
 *  inget kick- eller över-toppen-krav. Ensam: 72 % av fyrningarna på ett ihållande baslyft, fångar 85 %, latens 0,11 s; fyrar vid
 *  alla sju av ägarens markeringar. Lyftet (+ sektionslyftet) är nu ENDA källan till minidrop-looken. */
const LIFT_REFRACT_MS = 8000;   // (LIFT_DB och lyftets mätning i analysatorn sedan 11-09, a3: frame.liftDb)
/** STOPP-MINI (opt-in DMX_STOP_MINI_S, natt 10-16, ägarens mini-markeringar lang-1014 67/181/447 s): basen borta en kort stund mitt i låten
 *  (baskroppen > 12 dB under 8 s-normalnivån i minst STOP_MINI_S s, högst 3 s) och tillbaka till normalnivån i refrängen (sektion high) = ett 'stopp' före nästa fras ->
 *  minidrop-looken (600 ms, utan minidropens energilyft). Nästan-dropen ger inget ljus i konsertläget och energilyftet ser inte en dipp som går tillbaka till samma nivå. 0 = av. */
// (STOP_MINI_S 0,6 och stoppets mätning i analysatorn sedan 11-09, a3: frame.stopCount/stopS)
/** MINIDROP EFTER ENERGIN (STANDARD ladan 10-21, ägaren 'kör standard'; ägaren: 'inte på fast tid utan beroende på energin, så återhämtar den
 *  sig snabbare, men ändå ett drop som syns'). Minidropens stöt (MINI_BANG_MS) och takets lyft (MINI_LIFT_MS) släpps när analysatorn säger
 *  att baskroppen fallit tillbaka (frame.dropMiniBack, analyserDrop.ts miniBackStep; sedan 11-22, förr räknat här) - senast
 *  de fasta tiderna som förr. Bara när de SLÄPPS ändras; uttoningarna (stöt 1 s, kulör 0,6 s, tak 2 s) är orörda (fade-down låst).
 *  Mätt på ladans 5 min 10-21: halva baslyftet ligger kvar median 0,26 s (73 % < 0,6 s, 18 % > 4 s). */
const MINI_GAP_MS = 2000;
/** DROPEN BÄR IN I REFRÄNGEN (ägaren i ladan 10-11: "efter drop känns som energin dör varje gång"): dropen är det starkaste
 *  ögonblicket och drar upp energifönstrets topp - refrängen efter mäts mot den och dämpas. Efter en drop släpper energin helt i
 *  DROP_LIFT_MS och glider tillbaka på DROP_LIFT_FALL_MS. Bara mindre dämpning. */
/** LYFTET HÅLLER I REFRÄNGEN (opt-in DMX_DROP_LIFT_HIGH=1, ägaren i ladan 10-17: 'energi efter drop dör fort ... blev det refräng så skall
 *  den ju fortsätta energin'): så länge sektionen är high efter en drop förlängs lyftet (minst DROP_LIFT_MS, sedan så länge refrängen varar,
 *  med 1 s marginal mot kort fladder); när refrängen tar slut glider energin tillbaka på DROP_LIFT_FALL_MS som förut. 0 = av (som före). */
/** BASSTARK LOOK EFTER DROPEN (opt-in DMX_DROP_BASS_LOOK=1, ägaren i ladan 10-17: 'dirigenten borde bli bättre på effekten som väljs direkt
 *  efter drop, att den kör på med mycket energikänslan (känner basljudet)' -> 'alltid ny look vid drop och välj en basstark full-effekt'):
 *  (1) en show-drop byter look direkt om looken inte redan är basstark (förr bara om looken hållit DROP_HOLD 8 s: 24 lang 30 av 62 drops
 *      behöll looken från före dropen); en basstark look som redan kör behålls;
 *  (2) looken är en basstark full-effekt (passform bas >= 0,6 och punch >= 0,75, bäst först) - låtens refrängslook behålls om den redan är
 *  basstark och inte är looken från före dropen; annars väljs en ur listan och blir låtens refrängslook (manuset). 0 = av (som före). */
/** DROPEN GÅR FÖRE BUILDEN I MANUSET (natt 10-20; STANDARD ladan 10-21, ägaren 'kör standard', backup-tagg
 *  backup/fore-kvallens-prov-2026-10-21): när dropen kommer i samma ruta som build-inträdet (allaBuild) valdes looken förr i build-manuset -
 *  dropens basstarka look sparades som låtens build-look och refrängens manus fick den aldrig (10 av 67 drops, 24 lang). Nu räknas
 *  dropen till 'high' som andra drops (se secKey i switchLook). */
const DROP_BEAT_MIN = 0.8;   // basstark drop-look måste också ha tydlig takt (passform beat, se bassStrong)
const DROP_LIFT_MS = 8000;   // 4000/1500 -> 8000/3000 STANDARD 10-17 (ägaren i ladan: 'energi efter drop dör fort' -> 'känns bra nu')   // 2000 -> 4000 (ladan 22:0x: 'se till så energin efter fortsätter', som minidropens lyft som var 'perfekt')   // 4000/3000 -> 2000/1500 (ägaren: 'bara allt lyser')
/** FRASBUNDNA LOOK-BYTEN (opt-in DMX_PHRASE_SWITCH=1, natt 2026-10-10, KONSERTSHOW idé 1): konsertbanken mätte att bara 9-22 % av
 *  look-bytena landar på en 4-taktsgräns (slumpen ger 19 %) - gridOk hängde på låtminnets grid som är borttaget. Med takten låst
 *  (tillit >= 0,5) väntar vanliga byten (inte drop/nästan-drop/uppbyggnad) på frasens första slag (effektklockans beatIdx % 16 = 0),
 *  högst en fras extra. Av = som förr. */
/** SPARSAMMA LOOKS (förr LAMPTRAPPA, natt 2026-10-10; motorns tvångssläckning av ett lamppar borttagen 11-08 - bara dirigentens val kvar): en ljusdesigner sparar hela riggen till refrängen - här
 *  var alla fyra lamporna tända 81-88 % av tiden. Dirigenten (inte energin: den släcker aldrig en tänd lampa) väljer i vers/intro bara
 *  SPARSAMMA looks och i refrängen inga sparsamma. Listan är MÄTT (tools/lampCount.mjs, pop+megamix): snitt <= ~2,9 tända lampor av 4.
 *  10-11 ("fler sparsamma effekter, så att lamptrappan inte kostar variation"): vers/intro väljer ur HELA poolen igen, men en effekt som
 *  inte är sparsam tänder bara ETT lamppar (ctx.group, paret byts varje fras) - i steg 1 (effektNiva), aldrig i energin. Drops tänder allt. */
/** EKO SOM FÖRSTAVAL (standard 10-12, ägaren: "analysera vilken gräns för basgång för att få igång mer variation"): basgångsvärdet
 *  (profile.bassline) är högt i ALLA sektioner på ladans musik (median 0,62 intro .. 0,77 refräng, break 0,69), så gränsen 0,6 gjorde
 *  eko till förstaval nästan jämt - 30 % av tiden. Nu bara vid tydlig basgång (>= 0,85) och aldrig i refrängen (nattagentens
 *  DMX_EKO_HIGH=0: eko tände 1,1 lampa och refrängen blev mörkare än builden). Replay 22 ladan-filer: eko 30 -> 10 %, variation
 *  (effektivt antal looker) 21 -> 34, nya rutnätseffekter 16 %, break-effekterna väljs. Eko finns kvar i poolerna. */
const EKO_BASS = 0.85;
const SPARSAM: Mode[] = ['basgang', 'chase', 'split', 'bounce', 'eko', 'vidga', 'varannan', 'nedrakning', 'eq', 'ripple'];
const DROP_GLES: Mode[] = ['dansparet', 'minnet'];   // droppen landar inte här (ägaren 11-22, .arena/dropdod: 1,3 / 2,5 av 8 lampor efter smällen)
/** FULL HEL (standard 2026-11-28, ägaren i ladan): refrängen i full väljer inte heller de glesa (DROP_GLES) -
 *  landningen drog minnet/dansparet i full så att full blev mörkare än fart (151659: full 0,19 mot fart 0,25 på 2 av 4 frön). */
const MINI_BANG_MS = 600;   // 350 -> 600 (ladan 10-11 22:14: 'jag såg inte att det ens blev minidrop' - energin stod redan på max, bara looken syns)   // 150 -> 350 (ladan 10-11 16:0x: minidropen 'kandes inte'; minidrops har nu 2 s-sparr i konsertlaget)   // 350 -> 150 STANDARD 2026-10-08 (minidrops utan sparr holl annars ljuset pa 0,9)
/** NASTAN-DROP (agaren 2026-10-07: "analysen av NASTAN-drops, sa de aterspeglas pa nagot bra satt i ljuset"), opt-in
 *  STANDARD sedan 2026-10-07 (DMX_NEAR_DROP=0 stanger av). Allt som bygger mot en small utan att bli en full drop (partiella drops som kvalitetsgrinden nekar
 *  tyst, minidrops, en build som landar halvt) har samma ljudavtryck: baskroppen (frame.bodyDb, ra dB) DYKER under
 *  latens normalniva och KOMMER TILLBAKA. Hur djupt den dok och hur hart den kom tillbaka ar hur nara en drop det var.
 *  Graderad: dropEnv far ett golv NEAR_MIN..NEAR_MAX (50-85 % av en full drop) i MINI_BANG_MS, sedan samma 1 s-utton
 *  som allt annat (fallet rors inte). Inget look-byte, ingen rok. Analysatorn rors inte - bara redan exporterade falt.
 *  Sond pa pop_ladan (10 min): sprang >= 10 dB efter dipp >= 8 dB ~1 per 30 s, de flesta pa minidrops/drops. */
// (NEAR_RISE_DB 10 / NEAR_DIP_DB 8 och nästan-dropens mätning i analysatorn sedan 11-09, a3: frame.nearDropDb/nearDipDb)
// (NEAR_FULL_DB/NEAR_MIN/NEAR_MAX - nastan-dropens ljusgolv nearLevel - borttagna 11-09: nivan lastes aldrig, nastan-dropen ger inget ljus, bara lookbyte.)
const NEAR_REFRACT_MS = 4000;
const NEAR_LAND_DB = 20, NEAR_LAND_HOLD_MS = 2000;   // STOR NÄSTAN-DROP = LANDNING (grans g6)
/** NASTAN-DROP BYTER LOOK (alltid; av-brytaren DMX_NEAR_DROP_SWITCH borttagen 10-10) (agaren i ladan 10-07: "far aven dirigenten denna info och kan byta direkt"): en nastan-drop
 *  ar ocksa ett bytesskal - looken byts direkt, med samma regel som minidropen (looken maste ha hallits MIN_HOLD 8 s). */
/** (MINI_DELAY_MS borttagen 2026-10-08, agaren: 'varfor, bara vaxla till full annars?' - minidropen lyfter direkt; kommer en riktig
 *  drop tar den over. Vantan fran 09-12 gallde nar minidropen blixtrade vitt/dropfargat.) */
/** TYDLIG BASGANG -> TOGGLE-EFFEKTER (agaren 2026-09-12: "tydlig basgang = inner/outer; inte alltid men foredragen";
 *  ladan 2026-09-21: "kanns inte som den aktiverar den vid basgang - gor det tydligare att den skall valja dom").
 *  Forr: profile.bass (lag-endens ANDEL, 8 s trog) >= 0,4, bara innerouter, bara med DMX_HALVE_SHOW, tva av tre byten.
 *  Nu: analysatorns profile.bassline (basNOT-anslag per slag, ~1 s) >= CLEAR_BASS ->
 *   (1) basgangens ankomst ar EN EGEN BYTESORSAK (efter MIN_HOLD, inte i uppbyggnad), och
 *   (2) dirigenten valjer da ALLTID ur toggle-poolen (effektfilernas `toggle: true`, snitt med sektionens pool nar det gar).
 *  Sa lange basgangen ligger kvar sker vanliga byten (sektion/tier/dwell) ocksa inom toggle-poolen. DMX_CLEAR_BASS=tröskel,
 *  hysteres 0,2 nedat. MATT (tools/basslineProbe.mjs, andel av tiden >= 0,7): basdrivna Stranden 81 %, dansband 78 %,
 *  pop-facit 27 %, megamix 12 %, real.wav 1 %. */
const CLEAR_BASS = 0.78;
/** EFFEKTMIX v2 (2026-09-23, agaren: "vi korde pa hoga effekter och hade inte sa manga"; tools/effectMix.mjs pa ladans 10-min-mixar:
 *  20 av 43 effekter, 23 aldrig valda, chase/varannan/eko/bounce = 46 % av tiden). Tre orsaker, tre rattningar (alltid sedan 10-11, brytaren DMX_MIX_V2 borttagen):
 *  (1) basgangsregeln ersatte HELA poolen sa fort bassline >= 0,7 (nastan all pop) -> nu: pool-ersattning bara >= CLEAR_BASS_HARD (0,85)
 *      och vartannat byte; daremellan bara en boost (+CLEAR_BASS_BOOST) at toggle-effekterna i rankingen;
 *  (2) "byt aldrig mitt i en uppbyggnad" blockerade aven bytet IN i build-poolen -> stegring/sug/nedrakning valdes aldrig; nu tillats
 *      ett byte vid intradet i 'build' (sedan haller uppbyggnaden som forr);
 *  (3) ingen nyhetsstraff -> samma look kom tillbaka direkt; nu -MIX_RECENT_PENALTY for de MIX_RECENT_N senast valda. */
const CLEAR_BASS_HARD = 0.85;
const CLEAR_BASS_BOOST = 0.25;
const MIX_RECENT_N = 8;   // 4 -> 8 (ladan 10-01 godkant)
const MIX_RECENT_PENALTY = 0.2;
const MIX_TOP_FRAC = 0.8;   // 0,5 -> 0,8 (ladan 10-01 godkant)
/** (6) OSEDD-BONUS (2026-09-23, effektoversynen): +DMX_MIX_UNSEEN_BONUS i rankingen for effekter som inte valts sedan start -
 *  med 46 effekter och ~50 byten per 10 min blev annars samma 20-25 valda och resten aldrig (effectMix: 18-19 aldrig valda).
 *  Bonusen forsvinner sa fort effekten setts en gang, sa den styr bara FORSTA chansen. 0 = av. */
const MIX_UNSEEN_BONUS = 0.10;
/** MANUS-TOPP (natt 2026-10-24, standard 2 sedan 2026-10-26 i ladan): pickLook tar minst spelade i kvällen bland topp-MIX_TOP_FRAC,
 *  så när poolen är liten ryms alla och släktskapen med låtens manus (rel) väger noll - 10-11-kvällen körd i ETT svep: 'hör ihop' 56 %
 *  (fil för fil 83 %, där kvällens speltid nollas per fil). Med N: när låten redan har ett manus (anchor) väljs bara bland de N bäst rankade. */
const MANUS_TOP = 2;
/** BYTE PÅ SLAGET (natt 2026-10-25, standard 1 = nästa slag sedan 2026-10-26 i ladan): sektionens lookbyte släpptes när sektionen var
 *  SECTION_UNIT_MIN_MS gammal - phraseOk:s reserv (held > MIN_HOLD + en fras) är nästan alltid sann efter en hållen look, så bytet landade
 *  var som helst i takten (konsertReplay --slag). Med N väntar bytet (wantSwitch/buildEntry, inte drop/build-händelserna) in nästa
 *  taktklocka-tick med beatIdx % N = 0 (1 = nästa slag, 4 = ettan), högst N slag x 1,25. */
const SWITCH_ON = 4;   // fras r0: ettan
/** HIGH-VARV (standard 2026-11-04, ägaren: 'pröva b'; megamix tryckvag 36 % = manusets återseende): när refrängen (high) kommer tillbaka
 *  för 4:e gången eller fler i samma låt får den NÄSTA look - minst spelad ur sektionens manusHist, annars ny ur poolen - i stället för
 *  manusets. 1:a-3:e gången oförändrade (refrängen känns igen). Drop-bytet orört. natt --snabb: mega tryckvag 36 -> 21 %, lampspr 83 -> 88,
 *  dropsprång hög 0,44 -> 0,50, r 0,12 -> 0,17, ljusLag mega 35 -> 15 ms; återseende 78 -> 65 %, hör ihop 84 -> 81. Från 3:e: lampspr 83 -> 74. */
const HIGH_VARV = 3;   // 4 -> 3 (12-16, ägaren i ladan: 'känns som många lika just nu', ja till tredje gången; live 8 min: 12 effekter på 30 byten, 3-5 per låt)
/** BUILD_TOPP (STANDARD 2026-11-08, ladan 11-07 godkänt; förr PROV DMX_BUILD_TOPP): i builden väljs bland topp-MIX_TOP_FRAC av poolen i stället för MANUS_TOP
 *  (kvällen: 38 av 39 fria build-val hade ankare -> bara topp-2 av 16, pulse/stegring/sug/gryning valdes aldrig). */
/** ALLA LOOKER (prov 2026-10-09, STANDARD sedan 2026-10-10 - agaren i ladan; kraven ligger i registry.ts). Tva dirigentregler:
 *  (a) BUILD-INTRADE: analysatorns sektion 'build' kom bara 8 ganger pa 20 min mix, och "byt aldrig mitt i en uppbyggnad" blockerade
 *      allt annat -> build-poolen (pulse/stegring/sug) valdes 1 av 122 byten. Nu raknas en uppbyggnad som hallit i ALLA_BUILD_S
 *      (inRiser/buildUp ar fladdriga: 355 flanker, de flesta < 0,3 s) som intrade: ETT byte till build-poolen (look hallen > 4 s).
 *  (b) MINST SPELAD: bland de basta kandidaterna (passform + nyhet, samma topp-urval som forr) tas den som spelats minst sedan
 *      start, i stallet for gyllene snittets turordning - sa varje look som alls kommer i fraga till slut far sin tur. */

// REALTIDSSEKTIONER som bytesskal + identitet: alltid sedan 10-11 (brytarna DMX_SECTION_SWITCH/DMX_SECTION_UNIT borttagna).
/** SEKTIONEN AR ENHETEN (2026-09-23, agaren: "jag vill inte att dirigenten bara byter effekt hela tiden, utan mer skapar en anpassad
 *  show till laten"; opt-in DMX_SECTION_UNIT=1, kraver DMX_SECTION_SWITCH=1). Tva saker:
 *  (1) BYTE bara vid sektionsgrans, build och drop - inte pa tierflapp, halvering eller dwell-timern (se LÅTMANUS).
 *  (2) IGENKANNING for live-sektioner: samma look varje gang samma sektionstyp kommer tillbaka (refrangen ser ut som refrangen,
 *      versen som versen) - nyckel = etiketten, inte sektionsparet. Var avstangd sedan 09-21 20:33 ("samma effekt igen") for att
 *      detektorn da satt fast pa high; rotorsaken (ingen nollning vid latbyte) ar rattad 09-23. Sedan 10-12: LÅTMANUS. */
/** SECTION_UNIT (ladan 16:45): forvarningens 'high' 600 ms fore en forutsedd refrang och drop-fonstrets 'high' raknas INTE som sektionsgrans
 *  (de gav high<->low-hopp pa 1-2 s nar refrangen uteblev). Bara den raa sektionen, och den maste vara minst DMX_SECTION_UNIT_MIN_MS gammal. */
const LAND_HOLD_MS = 6000, LAND_ABSORB_MS = 24000;   // LANDNINGEN (a7): minsta hålltid före landningsbytet; sektionsbyten inom fönstret efter tas inte
const SAMMA_MS = 300;   // EJ NYSS: ett byte inom 0,3 s efter förra är samma händelse (ögonprovet 11-23: NASTAN EFTER -> DROP FEL LOOK inom 56 ms)
const GAP_HOLD_MS = 4000;   // I LUCKAN: spärren efter uppbyggnadssignalen släpper senast efter 4 s (signal -> landning median 1,8 s)
/** DIRIGENTENS NYCKLAR OCH KNIPPOR (steg 42, ägarens nyckelmodell 11-22): villkoret och hålltiden står en rad per nyckel i stepDirigent.
 *  En knippa per bytesskäl; ett byte när ALLA dess nycklar hålls. Ordningen = företräde ('land' prövas bara om ingen annan knippa öppnar). */
const DK = { TRAFF: 0, ENERGI: 1, HALLEN: 2, EJ_BASSTARK: 3, NY_DEL: 4, REFRANG: 5, DROP_NYSS: 6, EJ_LANDAT: 7, GRANS: 8, DEL: 9, BUILD: 10, HALLEN_2S: 11, FRAS: 12, SLAG: 13, EJ_LUCKA: 14, EJ_BUILDLAS: 15,
  BUILD_NY: 16, BUILDLOOK: 17, BUILDLOOK_2S: 18, TOPP: 19, INGEN_DEL: 20, TIER: 21, DWELL: 22, LANDNING: 23, HALLEN_LAND: 24, BASDEL: 25, NASTAN: 26, HALLEN_NARA: 27, EJ_BUILD_BREAK: 28, EJ_BUILD_BREAK_HIGH: 29,
  EFTER_DL: 30, EJ_EFTER_DL: 31, EJ_INTRO: 32, UPPBYGGNAD: 33, EJ_NYSS: 34, STUND_FEL: 35 } as const;
const DK_NAMN = Object.keys(DK).map((s) => s.replace(/_/g, ' '));
type Knippa = { namn: string; typ: 'drop' | 'byte' | 'land'; n: readonly number[] };
const knippa = (namn: string, typ: Knippa['typ'], ...n: number[]): Knippa => ({ namn, typ, n });
const KNIPPOR: readonly Knippa[] = [
  knippa('DROP', 'drop', DK.TRAFF, DK.ENERGI, DK.HALLEN),
  knippa('DROP FEL LOOK', 'drop', DK.TRAFF, DK.ENERGI, DK.EJ_BASSTARK, DK.EJ_NYSS),   // konsertläget: dropen avslutar builden direkt
  knippa('DROP IN', 'byte', DK.NY_DEL, DK.REFRANG, DK.DROP_NYSS, DK.EJ_LANDAT),   // refrängen efter en drop som blev minidrop: direkt (ingen hålltid/fras/slag)
  knippa('STUND', 'byte', DK.STUND_FEL, DK.SLAG),   // knappen Middag / Tal mitt i festen: festens look byts på nästa slag (natt 12-08: den stod kvar 1-121 s, median 21 s, tills sektionen bytte)
  knippa('SEKTION', 'byte', DK.DEL, DK.GRANS, DK.HALLEN, DK.FRAS, DK.SLAG, DK.EJ_LUCKA, DK.EJ_INTRO),
  knippa('BUILD IN', 'byte', DK.BUILD, DK.GRANS, DK.HALLEN_2S, DK.SLAG, DK.EJ_LUCKA, DK.EJ_BUILDLAS, DK.UPPBYGGNAD),   // konsertläget: in i build direkt
  knippa('BUILD', 'byte', DK.BUILD, DK.BUILD_NY, DK.HALLEN_2S, DK.SLAG, DK.EJ_LUCKA, DK.EJ_BUILDLAS, DK.UPPBYGGNAD),
  knippa('BUILD UT', 'byte', DK.BUILDLOOK, DK.REFRANG, DK.SLAG, DK.EJ_LUCKA),   // refrängen kom utan drop -> lämna builden direkt
  knippa('BUILD UT TOPP', 'byte', DK.BUILDLOOK, DK.BUILDLOOK_2S, DK.TOPP, DK.SLAG, DK.EJ_LUCKA),
  knippa('TIER', 'byte', DK.INGEN_DEL, DK.TIER, DK.HALLEN, DK.FRAS, DK.SLAG, DK.EJ_LUCKA),
  knippa('DWELL', 'byte', DK.INGEN_DEL, DK.DWELL, DK.HALLEN, DK.FRAS, DK.SLAG, DK.EJ_LUCKA),
  knippa('LANDNING', 'land', DK.LANDNING, DK.HALLEN_LAND, DK.BASDEL),
  knippa('NASTAN', 'land', DK.NASTAN, DK.EJ_BUILD_BREAK, DK.EJ_EFTER_DL, DK.HALLEN_NARA),
  knippa('NASTAN EFTER', 'land', DK.NASTAN, DK.EJ_BUILD_BREAK_HIGH, DK.EFTER_DL, DK.HALLEN_LAND),
];
/** LÅTMANUS (10-12 kväll, ägaren: "olika effekter hoppar hela tiden ... mer som att den är förprogrammerad" + "allt mer känns anpassat
 *  efter låten och som att de hänger ihop"). ERSÄTTER frasväxlingen (A/B-look var 8:e takt), basgångs-, karaktärs- och tempobytet,
 *  reservklockan och 'ny låt' på sektionen intro. Låten får ETT manus: första gången en sektionstyp (intro/low/build/high/break) kommer
 *  väljs dess look ur rutnätet (tier x sektion x basgång/takt, passform mot låtens profil) och sedan ÅTERKOMMER den varje gång typen
 *  kommer tillbaka i låten. Refrängen/versen väljs som SLÄKT med låtens första look (samma gruppering, nära passform, refrängen gärna en
 *  tier upp - MANUS_REL). Look byts bara vid sektionsgräns som hållit SECTION_UNIT_MIN_MS, build och drop (dropen landar i refrängens
 *  look). Inom looken varierar kulören per fras, lampordningen och grupperingen som förut. En kulörfamilj (palett) per låt.
 *  Manuset glöms bara på en VERKLIG låtgräns (softenRange från gränsdetektorn) - analysatorns sektionsnollning (intro mitt i låten)
 *  glömmer inget längre. Förra låtens manus straffas (prevSongLook) så nästa låt får andra looker. */
const MANUS_REL = 0.5;
// ÅTERVÄNDANDE MANUS (STANDARD sedan 10-13 kväll, ägaren i ladan; DMX_MANUS_RETURN=0 = av. Från natten 10-13): när sektionens look inte passar längre (tier två steg bort, krav)
// prövas lookerna sektionen redan haft i låten innan en ny väljs - refrängen full -> lugn -> full får tillbaka sin första look
// (lang-191741: gallop -> duel -> kaskad -> rave blir gallop/kaskad). Manusets looker prövas utan ögonblickskraven (punch/beat i
// rutan vid bytet - looken klarade dem när låten valde den; gallop föll på beat < 0,35 mitt i refrängen). Av = bit-identiskt.
const TIER_LO = 0.22, TIER_HI = 0.55;   // se DMX_TIER_LO/HI i render

/** DIRIGENTENS VAL (ritningen steg 8): det motorn för till effekten. Samma objekt varje ruta; talfälten är decimaltal från start. */
export class DmxVal {
  /** Effekten som spelas: dirigentens look i läget smart, annars läget som är valt (cfg.mode). */
  effekt: Mode = "wave";
  /** Lookbytenas räknare (smartCount): effektens gruppering och lampordning växlar per look. */
  lookNr = 0;
  /** Paletten (låtens kulörfamilj, PALETTES[i].sectors; manuella lägen ALL_SECTORS). Effekten sätter den (setPalette) före effekterna. */
  palett: number[] = ALL_SECTORS;
  /** PARTIETS KULÖR (12-16): platsen i paletten som effekternas grundkulör tas från. Varje sorts parti får sin första gången det
   *  kommer i låten och samma tillbaka varje gång (stepPalette). Effekten ger den till setPalette. */
  kulor = 0;
  /** FART PER PARTI (12-19, ägaren: "2 och 6"): mönstrets fart, 0,5 i vers och intro (effekternas stegräknare går på vartannat slag),
   *  1 annars. Pulsen och energin rörs inte. Effekten läser den i stegräknaren (effects.ts). */
  fart = 1;
  /** Analysatorns drop (full drop på flanken) i denna ruta. */
  drop = false;
  /** En minidrop eller nästan-drop i denna ruta (rökbeslutet). */
  mini = false;
  /** Showens fönster (väggklocka, ms): dropen (dropBangUntil), dropens lyft (dropLiftUntil), minidropens stöt (miniBangUntil) och
   *  lyft (miniLiftUntil). miniFore = minidropens stöt som den stod före rutans lyft (stepLifts): stötens mål räknas på den, som förr. */
  dropBangUntil = 0; dropLiftUntil = 0; miniBangUntil = 0; miniLiftUntil = 0; miniFore = 0;
  /** SÄKER TAKT (12-14, portat från lotus, ägaren "kör"): analysatorns lås (beatClock hasBeat) i TAKT_SAKER.ms i följd med tempot
   *  inom TAKT_SAKER.andel; släpper direkt. EN källa: dirigentens nycklar och effekten läser den här. */
  takt = false;
}

/** Säker takt: låst så här länge (ms) i följd med tempot inom andel (lotus 12-14: efter låtbyten slog takten av/på 12 gånger på 30 s). */
export const TAKT_SAKER = { ms: 2000, andel: 0.05 };

/** Looker som spelar vänstra halvan mot den högra (effects/rig.ts halva). */
const HALVOR: Mode[] = ["fyllning", "kaskad", "pulse", "snap", "startskott", "svall", "vagbrytare"];

export class DmxDirigent implements DirigentBlock<DmxInfo, DmxVal> {
  /** Rutans val till effekten (samma objekt varje ruta). */
  readonly val = new DmxVal();
  /** Showens försprång (samma formel som effektens showLead): SLAG och FRAS läser analysatorns rutnät så här långt fram. */
  private get showLead(): number { return (this.cfg.showLeadMs ?? SHOW_LEAD_DEFAULT) - GRID_EARLY_MS; }
  private rNowP = 0; private rNowWall = 0; private rDtT = 0;   // RUTANS KLOCKA (ur INPUT: info.nu, vagg, dtT)
  private beatTrust = 0;   // analysatorns tillit till takten (frame.beatTrust), läst en gång per ruta
  /** TAKTEN FÖR SLAG OCH FRAS (se filhuvudet): slagIdx/slagNu = rutnätets index och om det just gick fram (bara framåt; backar ankaret
   *  följer indexet med utan slag). frasRaknare = rutnätets index + frasK (helt-takts-förskjutning, multipel av 4, sätts när låset
   *  kommer); utan takt stegar den på kickarna. */
  private slagNu = false; private slagIdx = -1; private frasRaknare = 0; private frasGrid = false; private frasK = 0;
  private lastBassClearForSwitch = false;  // tydlig basgang vid senaste look-bytet (CLEAR_BASS)
  private seenLooks = new Set<Mode>();     // MIX_V2 (6): effekter som valts sedan start
  /** "smart" mode: which effect the feel-chooser currently delegates to. */
  private smartMode: Mode = "wave";
  private delad = false;   // riggens form (info.delad)
  private buildSince = -1; private buildEntered = false; private lookPlayMs = new Map<Mode, Float64Array>();   // ALLA_LOOKER (speltid per look i en cell: ett decimaltal som Map-värde packades in vid varje set, per ruta - 10-18)
  private rFrame: Frame | null = null;   // rutans frame (tierEma nedan)
  /** Den hållna sektionsenergin (analysatorns frame.intensityHold, ritningen steg 11a) - för verktygen (showBench, showTight). */
  get tierEma(): number { return this.rFrame ? this.rFrame.intensityHold : 0.5; }
  private smartDwellUntil = 0;
  private lastDropCount = 0;   // senast hanterade frame.dropCount → edge-säker drop-flank
  private lastDemoted = 0; private lastSpaced = 0; private lastStopCount = 0;   // analysatorns monotona räknare (a3: dropDemoted/dropSpaced/stopCount)
  private anaDropAt = -1e12;   // analysatorns drop som blev minidrop (se REFRÄNGEN DIREKT EFTER EN MINIDROP-DROP)
  private landForce = false; private landAbsorbUntil = -1;   // LANDNINGEN (a7)
  private lastBuildStart = 0; private lastMiniSeen = 0; private gapUntil = -1;   // I LUCKAN (11-16): inget lookbyte från uppbyggnadssignalen tills basen är tillbaka
  private nearAt = -1e12; nearCount = 0; private nearBigAt = -1;   // NASTAN-DROP
  private buildLookAt = 0; buildUpgrades = 0;   // BUILD SOM HÅLLER OCH LANDAR
  private lastMiniBack = 0;   // minidrop efter energin: analysatorns frame.dropMiniBack
  private miniBangUntil = 0; private lastMiniWall = -1e12; private miniLiftUntil = 0; private dropLiftUntil = 0; private liftAt = -1e12; liftCount = 0; private prevRawSec = ''; private lastHighWall = -1e12;   // ENERGILYFT + SEKTIONSLYFT   // minidrop-flank + kort stot
  private dropBangUntil = 0;     // drop-fönster (max-håll upp till ~8s efter träff)
  private lastLiveSection = '';   // DMX_SECTION_SWITCH
  dropCalmDenied = 0;
  /** LÅTMANUS: sektionstyp -> låtens look för den (se MANUS_REL). Glöms bara på en verklig låtgräns (softenRange). */
  private manus = new Map<string, Mode>(); private manusHist = new Map<string, Mode[]>(); private secVisits = new Map<string, number>(); private visitKey = '';   // manusHist: MANUS_RETURN, sektionens looker i låten
  private songPal = -1;   // LÅTMANUS: låtens kulörfamilj (palettindex), -1 = väljs vid nästa sektion
  private partiKulor = new Map<string, number>(); private kulorKey = '';   // LÅTMANUS: partiets kulör i låten (se stepPalette) och partiet som har den nu
  private songNo = 0; private manusTog: boolean | null = null;   // LÅTMANUS: låtnummer och om låten är en toggle-låt (null = ej avgjort)

  /** Misstänkt låtbyte → låt auto-rangen kalibrera om snabbt mot nya nivåer. */
  softenRange(): void {
    const carryKey = this.visitKey, carryLook = carryKey ? this.manus.get(carryKey) : undefined;
    this.songPal = -1; this.songNo++; this.manusTog = null;
    if (this.manus.size) { for (const [k, m] of this.manus) this.prevSongLook.set(k, m); console.log(`[dirigent] latgrans: nytt manus (forra: ${[...this.manus].map(([k, m]) => k + '=' + m).join(' ')})`); this.manus.clear(); this.manusHist.clear(); }
    this.secVisits.clear(); this.visitKey = '';
    this.partiKulor.clear(); if (this.kulorKey) this.partiKulor.set(this.kulorKey, this.val.kulor);   // pågående partiet behåller sin kulör över gränsen, som looken bärs
    // LÅTGRÄNS MITT I SEKTIONEN (arena tvavagar a6, 11-08): gränsen kommer ~9 s efter skarven (bakdaterad) och mitt i en sektion. Den
    // pågående sektionens look bärs tills sektionen byts - då väljer nya låtens manus (förra låtens look straffas som förr). Förr bytte
    // looken direkt på gränsen: ett bryskt byte mitt i frasen, och med fler (rätta) gränser drog lotteriet ljuset uppåt (megamix +21 %).
    this.carryKey = carryLook ? carryKey : '';
    if (carryLook) this.manus.set(carryKey, carryLook);
  }   // (rullande nivarangen borttagen 10-08 - den matade bara DIM-taket)
  private carryKey = '';   // sektionstypen vars look bärs över låtgränsen (se softenRange)
  private smartCount = 0;
  private recentLooks: Mode[] = [];   // MIX_V2: de senast valda lookerna (nyhetsstraff)
  private pendingSecSwitch = false;
  /** DIAGNOSTIK (2026-10-06, natt-banken): VARFOR senaste look-bytet skedde, och hur manga byten som skett.
   *  Skrivs bara - inget beslut i motorn laser dem, sa showen ar bit-identisk. 'dwell' betyder att klockan var
   *  det ENDA skalet, alltsa ett byte utan musikalisk grund; alla andra varden ar nagot i laten. */
  switchWhy = '';
  switchCount = 0;
  switchKnippa = '';   // knippan som öppnade senaste bytet (steg 42)
  private dk: boolean[] = new Array(DK_NAMN.length).fill(false);   // nycklarna denna ruta (DK)
  /** DEN DELADE DIRIGENTEN (kedjan/dirigent.ts, samma fil som lotus, ritningen steg 14): KNIPPOR i företrädesordning + BEHÅLL (tom
   *  knippa = reserven: ingen knippa öppnar, looken står kvar). Nycklarna läser rutans villkor (dk, en rad per nyckel i stepDirigent);
   *  SLAG är väntnyckeln. Steg två (valjEffekt = byt): knippans skäl -> switchLook väljer looken ur DMX:s lista. */
  private readonly dir: Dirigent<DmxInfo>;
  private taktSedan = NaN; private taktBpm = 0;   // SÄKER TAKT: när låset började med nuvarande tempo (NaN = olåst)
  private slagV = false; private slagMaxMs = 0;   // SLAG denna ruta: villkoret (ettan eller ingen säker takt) och längsta väntan
  private bFrame: Frame | null = null; private bBpm = 0; private bTier: Mode[] = []; private bTierName = ''; private bBassClear = false;   // rutans fakta till steg två (byt)
  private bLiveSec = ''; private bMemSection = false; private bTierChanged = false; private bMiddag = false;
  // noteCharShift: bytesskal giltigt 6 s               // SECTION_UNIT: sektionsgrans passerad men bytet blockerat (riser/MIN_HOLD) -> gor det sa fort det gar
  private prevSongLook = new Map<string, Mode>();  // SECTION_UNIT: forra latens look per sektionstyp (straffas sa nasta lat far en annan)
  private lastSmartTier = "";
  private lastSmartSwitchMs = 0;   // tidsstämpel för senaste effektbyte → minsta-intervall
  // Regi-lager: fras-räknare + aktiv palett (byts var N:e takt).
  private phraseBeat = 0;
  private phraseBeats = 32;   // taktslag per musikalisk fras → palettbyte
  private paletteIdx = 2;     // start: Primär
  private paletteRot = 0;

  constructor(readonly cfg: EngineConfig) {
    const k = this.dk;
    const nycklar = DK_NAMN.map((namn, i) => i === DK.SLAG
      ? { namn, villkor: (): boolean => this.slagV, vantaMs: (): number => this.slagMaxMs }
      : { namn, villkor: (): boolean => k[i] });
    const lista: EffektVal<DmxInfo>[] = KNIPPOR.map((kn) => ({ namn: kn.namn, knippa: kn.n.map((i) => nycklar[i]) }));
    lista.push({ namn: 'BEHALL', knippa: [] });
    this.dir = new Dirigent<DmxInfo>(lista, (i: DmxInfo): number => i.nu, (v: DirigentVal): string => this.byt(v.index));
    doubleFields(this); doubleFields(this.val);
  }   // samma cfg som effekten (motorns block, kedjan/skal.ts)

  /** EN RUTA (motorn: före effekten). Ordningen = den som låg i EffectEngine.render (se filhuvudet). */
  valj(info: DmxInfo): DmxVal {
    this.delad = info.delad;
    const frame = info.frame!, v = this.val, nowWall = info.vagg;
    this.rNowP = info.nu; this.rNowWall = nowWall; this.rDtT = info.dtT; this.rFrame = frame;
    // TAKTEN (SLAG): analysatorns rutnät med försprånget, samma formel som effektens stepBeatClock - bara framåt (BARA FRAMÅT, effects.ts).
    let slag = false;
    if (beatLocked(frame)) {
      const idx = beatIndex(frame, nowWall + this.showLead);
      if (idx > this.slagIdx) { this.slagIdx = idx; slag = true; }
      else if (idx < this.slagIdx) this.slagIdx = idx;
    }
    this.slagNu = slag;
    if (!beatLocked(frame)) this.taktSedan = NaN;
    else if (!(this.taktSedan === this.taktSedan) || Math.abs(frame.bpm - this.taktBpm) > TAKT_SAKER.andel * this.taktBpm) { this.taktSedan = nowWall; this.taktBpm = frame.bpm; }
    v.takt = beatLocked(frame) && nowWall - this.taktSedan >= TAKT_SAKER.ms;
    if (this.cfg.mode === "blackout" || testlage(this.cfg) !== 0) { this.foljRaknarna(frame); return v; }   // blackout/testläge: effekten visar mörkt/testläget (som förr)
    this.beatTrust = frame.beatTrust ?? 0;
    // DROP OCH MINIDROP AV (12-07, cfg.drop / cfg.miniDrop, reglage i /setup som kvällens knappar skriver, moment.ts; ägaren: "drop borde
    // vara en toggle som vi kan ställa in på olika presets, samt minidrop"): pågående fönster stängs här, nya öppnas inte (stepDrop,
    // fireMini). Räknarna följs som vanligt, så inget gammalt drop fyrar när reglaget slås på igen.
    const utanMini = this.cfg.miniDrop === false;
    if (this.cfg.drop === false) { this.dropBangUntil = 0; this.dropLiftUntil = 0; }
    if (utanMini) { this.miniBangUntil = 0; this.miniLiftUntil = 0; }
    const dropHit = this.stepDrop(frame);
    const dropActive = nowWall < this.dropBangUntil;
    if (frame.dropMiniBack !== this.lastMiniBack) {   // MINIDROP EFTER ENERGIN: analysatorns baskropp föll tillbaka -> släpp stöten och lyftet
      this.lastMiniBack = frame.dropMiniBack;
      if (this.miniBangUntil > nowWall) this.miniBangUntil = nowWall;
      if (this.miniLiftUntil > nowWall) this.miniLiftUntil = nowWall;
    }
    v.miniFore = this.miniBangUntil;   // stötens mål (effekten) räknas på fönstret före lyften, som förr
    this.stepLifts(frame, dropActive);
    const hasBeat = v.takt;
    if (this.cfg.mode === "smart") v.effekt = this.stepDirigent(info, frame, dropHit, hasBeat);
    else { v.effekt = this.cfg.mode; this.foljSektionsraknarna(frame); }
    this.stepPalette(frame, slag);
    { const dtMs = info.dt * 1000; let cell = this.lookPlayMs.get(this.smartMode); if (!cell) this.lookPlayMs.set(this.smartMode, cell = new Float64Array(1)); cell[0] += dtMs; }   // SPELTIDEN (pickLook: minst spelad)
    // FRASRÄKNAREN (FRAS läser den nästa ruta): samma formel som effektens takträknare (EN TAKTRÄKNARE r0/a1r, effects.ts).
    if (hasBeat) {
      const want = this.slagIdx;
      if (!this.frasGrid) this.frasK = this.frasRaknare === 0 ? 0 : 4 * Math.ceil((this.frasRaknare - want) / 4);
      if (!this.frasGrid || want + this.frasK > this.frasRaknare) this.frasRaknare = want + this.frasK;
      this.frasGrid = true;
    } else this.frasGrid = false;   // ingen takt: räknaren står (ritningen steg 13b; förr stegade den på kickarna)
    v.drop = dropHit; v.mini = !utanMini && (this.lastMiniWall === nowWall || this.nearAt === nowWall);   // minidrop = fireMini eller nästan-drop i denna ruta
    v.dropBangUntil = this.dropBangUntil; v.dropLiftUntil = this.dropLiftUntil; v.miniBangUntil = this.miniBangUntil; v.miniLiftUntil = this.miniLiftUntil;
    v.lookNr = this.smartCount;
    return v;
  }

  /** Blackout och testläge: det som händer i låten under tiden är förbi när ljuset kommer tillbaka (inget gammalt drop eller lyft). */
  private foljRaknarna(frame: Frame): void {
    this.lastDropCount = frame.dropCount; this.lastDemoted = frame.dropDemoted; this.lastSpaced = frame.dropSpaced;
    this.lastStopCount = frame.stopCount; this.lastMiniBack = frame.dropMiniBack;
    const sec = frame.section ?? '';
    if (sec !== '') this.prevRawSec = sec;
    if (sec === 'high') this.lastHighWall = this.rNowWall;
    this.foljSektionsraknarna(frame);
  }
  /** Räknarna som bara läget smart läser (stepDirigent): följs även när en fast look är vald. */
  private foljSektionsraknarna(frame: Frame): void { this.lastBuildStart = frame.dropBuildCount; this.lastMiniSeen = frame.miniDropCount; }

  /** Valet bland topp-kandidaterna: den som spelats minst sedan start (ALLA LOOKER b; gyllene snittets turordning borttagen 10-10). */
  private pickLook(top: { m: Mode }[]): Mode {
    // RIGGENS FORM (12-25, info.delad): står ställningarna isär räknas en look som spelar halvorna mot varandra bara halva tiden, så den tas oftare.
    let best = top[0].m, bt = Infinity; for (const x of top) { const t = (this.lookPlayMs.get(x.m)?.[0] ?? 0) * (this.delad && HALVOR.includes(x.m) ? 0.5 : 1); if (t < bt) { bt = t; best = x.m; } } return best;
  }

  /** Välj ny palett vid frasbyte, biasad av låtens klang (analysatorns klangprofil frame.profile.bright, ritningen steg 11b; förr
   *  ögonblickets centroid < 0,42 / > 0,60). Gränserna 0,56 / 0,78 ger samma andel varmt/kallt som förr (81 % / 1 %, ladan 11-13). */
  private pickPalette(bright: number) {
    const wantWarm = bright < 0.56, wantCool = bright > 0.78;
    let cands = PALETTES.map((_, i) => i).filter((i) => {
      const t = PALETTES[i].temp;
      if (wantWarm) return t === "warm" || t === "neutral";
      if (wantCool) return t === "cool" || t === "neutral";
      return true;
    });
    if (cands.length === 0) cands = PALETTES.map((_, i) => i);
    this.paletteRot++;
    let next = cands[Math.floor(((this.paletteRot * 0.61803398875) % 1) * cands.length)];
    if (next === this.paletteIdx && cands.length > 1) next = cands[(cands.indexOf(next) + 1) % cands.length];
    this.paletteIdx = next;
  }

  /** MINIDROP-LOOKEN, EN VÄG IN (10-16; förr fyra kopior): räknaren, spärren mot nästa (MINI_GAP_MS), kulören, looken (MINI_BANG_MS)
   *  och - utom stopp-minin - energilyftet (MINI_LIFT_MS). setLiftAt: energilyftets refraktärtid räknas från denna. */
  private fireMini(nowWall: number, setLiftAt: boolean, lift: boolean): void {
    if (setLiftAt) this.liftAt = nowWall;
    this.lastMiniWall = nowWall; this.liftCount++;
    if (this.cfg.miniDrop === false) return;   // minidropen av: spärrarna räknas, inget tänds
    this.miniBangUntil = nowWall + MINI_BANG_MS; if (lift) this.miniLiftUntil = nowWall + MINI_LIFT_MS;
  }
  /** SPÄRRAD DROP = MINIDROP (10-12): drop inom SHOW_DROP_GAP_MS från förra -> minidrop-looken + lyftet i stället. */
  private gapMini(nowWall: number): void {
    if (nowWall - this.lastMiniWall < MINI_GAP_MS) return;
    this.fireMini(nowWall, false, true);
    if (isLogOn()) console.log('[dirigent] drop inom spärren -> minidrop');
  }

  /** DIRIGENTEN (kall väg ur render, 10-16 GC-jakten): tier, sektion, manus och lookbytet. Ordagrant flyttat ur render - samma ordning. */
  /** LOOKBYTET (kall väg ur stepDirigent, 10-16 GC-jakten): closures (enabled/req/fits ...) fångade frame/bpm och gav ett kontextobjekt
   *  per ruta i stepDirigent - här skapas de bara vid ett byte. Ordagrant flyttat. */
  /** BASSTARK LOOK EFTER DROPEN (se DROP_BASS_LOOK): full-effekter med passform bas >= 0,6 och punch >= 0,75, bäst (bas + punch) först.
   *  Utan de glesa (DROP_GLES, steg 50): reserven valde dansparet/minnet i 2 av 53 drop. */
  private static bassDropLooks: Mode[] | null = null;
  // + TYDLIG TAKT (ägaren 11-01: 'välj effekter där takten syns tydligt'): passform beat >= DROP_BEAT_MIN - gallop, backbeat, party, kickregn,
  //   motor; drumkit (0,6), fyrverkeri (0,6) och duel (0,4) föll bort.
  /** En lugn effekt är påslagen (annars har middagen inget att byta till och STUND-knippan ska inte öppna). Läses bara när STUND FEL annars hålls. */
  private lugnFinns(): boolean { for (let i = 0; i < TIER.lugn.length; i++) if (this.cfg.rotation?.[TIER.lugn[i]] !== false) return true; return false; }
  private bassStrong(m: Mode): boolean { const f = FIT[m], e = EFFECT_MAP.get(m); return !!f && !!e && e.tier === 'full' && f.bass >= 0.6 && f.punch >= 0.75 && f.beat >= DROP_BEAT_MIN; }
  private bassDropLooks(): Mode[] {
    if (!DmxDirigent.bassDropLooks) DmxDirigent.bassDropLooks = ([...EFFECT_MAP.keys()] as Mode[]).filter((m) => this.bassStrong(m) && !DROP_GLES.includes(m)).sort((a, b) => (FIT[b]!.bass + FIT[b]!.punch) - (FIT[a]!.bass + FIT[a]!.punch));
    return DmxDirigent.bassDropLooks;
  }
  private switchLook(frame: Frame, bpm: number, tierS: Mode[], tierName: string, bassClear: boolean, allaBuild: boolean, buildEntry: boolean, buildExit: boolean, dropSwitch: boolean, liveSec: string, memSection: boolean, secEntry: boolean, tierChanged: boolean): void {
    const now = this.rNowP, nowWall = this.rNowWall, LUGN = TIER.lugn, FART = TIER.fart, FULLFART = TIER.full;
        // (skrapjakten 10-01: enabled/req skapades forr pa varje ruta men anvands bara har, i bytet)
        const md = this.bMiddag;   // MIDDAG (12-07, moment.ts): bara de lugna effekterna, vilken väg valet än tar (manus, sektionspool, basgång, drop)
        const enabled = (list: Mode[]) => list.filter((m) => this.cfg.rotation?.[m] !== false && (!md || EFFECT_MAP.get(m)?.tier === 'lugn'));
        const req = (m: Mode) => meetsRequirements(m, bpm, frame.profile);
        // LÅTMANUS: vilken del av manuset bytet galler. Builden (aven ALLA_LOOKER-builden) -> build; drop och build som slutar ->
        // refrangens look (dropen landar i refrangen); annars sektionen. Utan sektion (ingen analys an) finns inget manus.
        const secKey = this.landForce ? liveSec : allaBuild && !(dropSwitch && liveSec !== 'break') ? 'build' : (dropSwitch || buildExit) && liveSec !== 'break' ? 'high' : liveSec;
        const calm = secKey === 'break';   // breakdown -> lugna poolen (var wantCalm)
        const tierRank = (m: Mode) => { const t = EFFECT_MAP.get(m)?.tier; return t === 'lugn' ? 0 : t === 'full' ? 2 : 1; };
        const tierNow = tierS === LUGN ? 0 : tierS === FART ? 1 : 2;
        let kept = secKey ? this.manus.get(secKey) : undefined;
        // Manusets look galler om den fortfarande ar pa och passar (krav, och inte tva tiers fran energin just nu - en lugn vers-look i en
        // vers som blivit full far en ny look, som blir manusets nya).
        const fits = (m: Mode) => this.cfg.rotation?.[m] !== false && (calm || secKey === 'build' || Math.abs(tierRank(m) - tierNow) <= 1) && (!md || tierRank(m) === 0);
        let varv = 0;   // HIGH-VARV: vilken gång sektionstypen kommer i låten (räknas när nyckeln byts)
        if (secKey && this.carryKey && secKey !== this.carryKey) { this.manus.delete(this.carryKey); this.carryKey = ''; }   // burna looken släpps (softenRange)
        if (secKey && secKey !== this.visitKey) { varv = (this.secVisits.get(secKey) ?? 0) + 1; this.secVisits.set(secKey, varv); this.visitKey = secKey; }
        const nextLook = HIGH_VARV > 0 && secKey === 'high' && varv >= HIGH_VARV && !dropSwitch && !!kept;
        let keep = !nextLook && !!kept && fits(kept) && !(dropSwitch && (kept === this.smartMode || !this.bassStrong(kept) || DROP_GLES.includes(kept))) && !(this.landForce && (kept === this.smartMode || tierRank(kept) === 0));   // DROP_BASS_LOOK: refrängslooken bara om den är basstark; landningen byter alltid; droppet också (del J 11-25: droppet ska synas)
        const avoid = nextLook ? kept : undefined;
        if (nextLook) { const h = (this.manusHist.get(secKey) ?? []).filter((m) => m !== kept && m !== this.smartMode && fits(m)); if (h.length) { kept = this.pickLook(h.map((m) => ({ m }))); keep = true; this.manus.set(secKey, kept); console.log(`[dirigent] high-varv ${varv}: nasta look "${kept}"`); } }
        if (!keep && secKey && !(dropSwitch) && !nextLook) { const back = this.manusHist.get(secKey)?.find((m) => m !== kept && fits(m) && !(this.landForce && (m === this.smartMode || tierRank(m) === 0))); if (back) { kept = back; keep = true; this.manus.set(secKey, back); } }
        if (keep && kept === this.smartMode) { this.pendingSecSwitch = false; if (allaBuild) this.buildEntered = true; }   // manuset sager samma look - inget byte
        else {
        this.lastSmartSwitchMs = now; this.pendingSecSwitch = false; if (allaBuild) this.buildEntered = true;
        // DIAGNOSTIK (se switchWhy): starkaste orsaken forst. 'dwell' sist = klockan var det enda skalet.
        this.switchWhy = dropSwitch ? 'drop' : this.landForce ? 'landning'
          : (memSection || secEntry) ? 'sektion'
          : (buildEntry || allaBuild) ? 'build' : buildExit ? 'build-slut' : tierChanged ? 'tier' : 'dwell';
        this.switchCount++;
        this.lastSmartTier = tierName;
        this.lastBassClearForSwitch = bassClear;
        // DWELL 45 s (agaren 2026-09-12 "dirigenten behover inte byta hela tiden, bara vid andringar i laten"): en nodfallback - bytena
        // sker pa sektionsgrans, drop, basgang och halvering. 10-11: env-ratten DMX_DWELL_MS och stamningarnas/UI:ts smartDwellMs bort
        // (env-standarden vann alltid over cfg; rattsvepet: 22,5/67,5 s json-identiskt pa mixarna).
        this.smartDwellUntil = now + 45000;
        // EFFEKT-KRAV: filtrera bort effekter vars krav (tempo/karaktär) inte möts
        // just nu — strobe bara i snabb musik, trum-effekter bara med trummor, osv.
        // (registry.meetsRequirements). Ambient-effekterna kräver inget → utgör
        // fallbacken. Töms poolen ändå släpper vi kraven (hellre en mindre passande
        // effekt än ingen).
        const lastLookBeforeSwitch = this.smartMode;
        if (keep) { this.smartMode = kept!; console.log(`[dirigent] manus ${secKey}: "${kept}" igen`); }
        else {
        let pool = enabled(calm ? LUGN : tierS).filter(req);
        // MIX_V2 (5): i 'high' (refrang/drop) ar energitiern oftast bara 'fart' (full 17-20 % av tiden pa ladans mixar) -> full-fart-
        // effekterna (party, split, gravity, konfetti, fyrverkeri ...) valdes nastan aldrig. I high far poolen vara fart + full.
        if (!calm && secKey === 'high' && tierS === FART) pool = enabled([...FART, ...FULLFART]).filter(req);
        // SEKTIONSPOOL (DMX_SECTION_SWITCH): skar med sektionens looker (registry.SECTION_POOLS). 'build' och 'break' har egna
        // effekter (stegring/andrum) som gar fore tiern; for high/low/intro ar snittet med tier-poolen forsta valet.
        if (secKey) {
          const secList = sectionPool(secKey);
          const own = (secKey === 'build' || secKey === 'break') ? enabled(secList).filter(req) : [];
          const cut = pool.filter((m) => secList.includes(m));
          if (own.length) pool = own; else if (cut.length) pool = cut;
        }
        if (pool.length === 0) pool = enabled(calm ? LUGN : tierS);              // krav tömde → släpp dem
        if (pool.length === 0) pool = enabled([...FART, ...LUGN, ...FULLFART]);      // valfri aktiv
        if (pool.length === 0) pool = ["breathe"];                                   // sista fallback
        // HALVERAT: de delade lookerna (och hjärtat) ska finnas i poolen oavsett tier.
        // (innerouter borttagen 2026-09-23: rPerm 1,00 mot varannan - samma effekt upp till lampordning.)
        { const show = pool.filter((m) => !(CALM_ONLY.includes(m) && !(bpm > 0 && bpm < CALM_BPM))); if (show.length) pool = show; }   // UNIFORM tillbaka 10-11 (energi pa utvalda lampor)
        if (secKey === 'build') { const b = pool.filter((m) => BUILD_LOOKS.includes(m)), b2 = b.length ? b : enabled(BUILD_LOOKS); if (b2.length) pool = b2; }   // BUILD SOM HÅLLER   // KONSERTLÄGET: ingen enhetlig look
        if (secKey === 'high') {                                   // LAMPTRAPPA: refrängen -> hela riggen
          const full = pool.filter((m) => !SPARSAM.includes(m) && !((dropSwitch || tierName === 'full') && DROP_GLES.includes(m))); if (full.length) pool = full;   // full hel (11-28): i full ingen gles look heller
        }
        this.smartCount++;
        // DIRIGENTEN VÄLJER: poängsätt poolen mot musikens KARAKTÄR (frame.profile)
        // istället för att slumpa. Tydliga basslag → drumkit/gravity/duel; luftig
        // brygga → airglow/wave; tight fyra-på-golvet → snap/rave/gallop.
        // Vi tar inte alltid #1 utan varierar bland de tre bäst passande (gyllene
        // snittet) → matchar musiken men blir aldrig förutsägbar. Nuvarande effekt
        // utesluts så det alltid blir ett verkligt byte.
        // ÅTERSEENDE FÖRE NYHET. Har den här sektionstypen redan haft en look i
        // den här låten, ta tillbaka den — det är hela poängen med att veta att
        // det ÄR en refräng och inte bara "en ny sektion". Passar den inte längre
        // i poolen (energin har flyttat sig) väljs en ny, och den blir sektionens
        // nya look. `wantCalm` går före: ett breakdown ska vara lugnt även om
        // etiketten säger refräng.
        // ATERSEENDET VAGER TYNGRE AN TIERN. Forr kravdes att den ihagkomna
        // looken lag i NUVARANDE tier-pool — men tiern ror sig med energin, sa
        // samma refrang hamnade i "fart" ena gangen och "full" nasta, och looken
        // kastades bort. MATT: "chorus: aterser stege" tva ganger, sedan tre nya
        // looker i rad sa fort tiern gick till full. Kravet ar nu bara att
        // effekten alls ar pasagen av agaren.
        // (Frasvaxlingens A/B-par och 'ny lat' pa intro borttagna 10-12: LÅTMANUS - aterseendet ar manuset, nyckel = sektionstypen.)
        const unitPen = (m: Mode) => secKey && this.prevSongLook.get(secKey) === m ? 0.5 : 0;   // inte forra latens look for samma sektionstyp
        // LÅTMANUS: SLAKT med latens forsta look (vers/refrang/intro) - samma gruppering (toggle) och nara passform; refrangen garna en
        // tier upp ('forhojd'). Breaken ar sin egen.
        const anchor = calm ? undefined : (['low', 'high', 'intro'] as const).map((k) => k === secKey ? undefined : this.manus.get(k)).find((m) => !!m);
        const togOf = (m: Mode) => !!EFFECT_MAP.get(m)?.toggle;
        const rel = (m: Mode) => !anchor ? 0 : MANUS_REL * ((togOf(m) === togOf(anchor) ? 0.5 : 0) + 0.5 * Math.max(0, 1 - fitDistance(m, anchor) / 0.8))
          + (secKey === 'high' && tierRank(m) > tierRank(anchor) ? 0.1 : 0);
        // TYDLIG BASGANG -> toggle-poolen (se CLEAR_BASS). Snitt med aktuell pool forst (sektion/tier/krav), annars alla
        // aktiva toggle-effekter som moter kraven. Bast passande forst, gyllene-snitt-variation bland topp 3, aldrig samma.
        // LAST OCH TYDLIG TAKT (ladan 10-10, agaren: 'ar bpm last och tydlig takt sa vill jag att dirigenten foredrar dom'): som tydlig
        // basgang - varannat look-byte tas ur toggle-poolen (parvisa/gruppvisa effekter i takt) nar takten ar last och tilliten >= 0,85.
        // LÅTMANUS: med manus avgors det per LAT i stallet for vartannat byte - varannan lat med last takt/tydlig basgang blir en
        // toggle-lat (hela laten samma gruppering); annars hade samma sektionstyp alltid hamnat pa samma paritet.
        const takt = !allaBuild && this.val.takt && this.beatTrust >= 0.85, bas = !allaBuild && bassClear && (frame.profile.bassline ?? 0) >= CLEAR_BASS_HARD;
        // EN KLOCKA (entempo m1, 11-09): klockans tillit står på 1,00 vid nästan varje val -> 'låst takt' ensam gjorde VARJE låt till en
        // toggle-låt (lang1815: 6/6 manusval toggles, bas 5/9 med tillit 0,90-1,00). Toggle-låten kräver nu tydlig basgång (bassClear,
        // >= CLEAR_BASS med hysteres) utöver låst takt; hård basgång (bas) räcker ensam som förr.
        if (secKey && this.manusTog === null) this.manusTog = bas || (takt && bassClear);   // ALLA låtar med låst takt/tydlig basgång = stegande/gruppvisa effekter (ägaren 10-13: 'tydlig basgång effekter med stegande lampor'); var varannan låt
        const beatClear = secKey ? !!this.manusTog && takt : takt && this.smartCount % 2 === 1;
        const bassHard = !(secKey === 'build') && (secKey ? !!this.manusTog && !allaBuild : (beatClear || (bas && this.smartCount % 2 === 1)));   // MIX_V2 (1); konsertlaget: aldrig i build
        const toggles = bassHard ? (() => { const cut = pool.filter((m) => TOGGLE_POOL.includes(m)); const t = cut.length ? cut : secKey === 'break' ? [] : enabled(TOGGLE_POOL).filter(req); const full = secKey === 'high' ? t.filter((m) => !SPARSAM.includes(m)) : t; return full.length ? full : t; })() : [];   // refrängen: inga glesa looker via basgången heller (10-12); break: toggles bara ur breakets egna (LUGNT BREAK, standard 10-26)
        const clearBass = toggles.length > 0;
        if (clearBass) {
          const ranked = toggles.map((m) => ({ m, s: fitScore(m, frame.profile) - (this.recentLooks.includes(m) ? MIX_RECENT_PENALTY : 0) + (!this.seenLooks.has(m) ? MIX_UNSEEN_BONUS : 0) - unitPen(m) + rel(m) })).sort((a, b) => b.s - a.s);
          const cands = ranked.filter((x) => x.m !== this.smartMode && x.m !== avoid);
          const top = (cands.length ? cands : ranked).slice(0, Math.min((cands.length ? cands : ranked).length, (anchor && MANUS_TOP > 0 ? MANUS_TOP : Math.max(3, Math.round((cands.length ? cands : ranked).length * MIX_TOP_FRAC)))));
          this.smartMode = this.pickLook(top);
          console.log(`[dirigent] ${secKey ? 'manus ' + secKey + ': ' : ''}${beatClear && !bas ? `last takt (tillit ${this.beatTrust.toFixed(2)}` : `tydlig basgang (${(frame.profile.bassline ?? 0).toFixed(2)}`}, ${toggles.length} toggles) -> "${this.smartMode}"`);
        } else {
          // DUBBELTAKT → VARANNAN: på snabbt/dubbeltakt-låst tempo (bpm ≥ 140) boostas
          // `varannan` (spatial dubbeltakt) hårt så dirigenten väljer den i stället för
          // att hela riggen blinkar dubbelt uniformt (ägaren i ladan 2026-09-03).
          const fastBoost = (m: Mode) => (m === "varannan" && bpm >= 140 ? 0.30 : 0)
            + (bassClear && TOGGLE_POOL.includes(m) ? CLEAR_BASS_BOOST : 0)                    // MIX_V2 (1): boost, inte pool-byte
            - (this.recentLooks.includes(m) ? MIX_RECENT_PENALTY : 0)                          // MIX_V2 (3): nyhetsstraff
            + (!this.seenLooks.has(m) ? MIX_UNSEEN_BONUS : 0)                                 // MIX_V2 (6): osedd-bonus
            - unitPen(m)                                                                                  // forra latens look
            + rel(m)                                                                                      // LÅTMANUS: slakt med latens look
            + (m === "hjarta" && (calm || tierS === LUGN) ? 0.20 : 0);
          const ranked = pool
            .map((m) => ({ m, s: fitScore(m, frame.profile) + fastBoost(m) }))
            .sort((a, b) => b.s - a.s);
          const cands = ranked.filter((x) => x.m !== this.smartMode && x.m !== avoid);
          // MIX_V2 (4): valfonstret var alltid topp-3 av passformen -> samma 3-5 looker per tier for evigt; nu topp-MIX_TOP_FRAC av poolen (minst 3)
          const top = (cands.length ? cands : ranked).slice(0, Math.min((cands.length ? cands : ranked).length, (anchor && MANUS_TOP > 0 && secKey !== 'build' ? MANUS_TOP : Math.max(3, Math.round((cands.length ? cands : ranked).length * MIX_TOP_FRAC)))));
          this.smartMode = this.pickLook(top);
          // LOGGEN AR OVILLKORLIG (2026-09-23): utan DMX_SECTION_SWITCH finns inget `part` och dirigentens val syntes inte alls i
          // journalen (ladan 09-22: "vi korde pa hoga effekter" gick inte att belagga). Nu: del, sektion (data), basgang, tier, pool.
          console.log(`[dirigent] ${secKey ? 'manus ' + secKey : 'smart'}: ny look "${this.smartMode}" (tier ${tierS === LUGN ? "lugn" : tierS === FART ? "fart" : "full"}, pool ${pool.length}, sektion ${frame.section ?? '-'}, basgang ${(frame.profile.bassline ?? 0).toFixed(2)}${calm ? ', lugn' : ''}${anchor ? ', slakt med ' + anchor : ''})`);
        }
        // ENFORMIG LOOK -> KORTARE DWELL. Agaren 2026-09-12: "ar det en enformig effekt far den garna byta
        // snabbare". De statiska svepen (ingen takt-signal, ingen kick-drift) far DMX_DWELL_FLAT_MS (30 s),
        // taktdrivna looker behaller 45 s. Satts EFTER valet, eftersom dwellen ovan sattes fore.
        if (dropSwitch && !this.bassStrong(this.smartMode)) {   // BASSTARK LOOK EFTER DROPEN
          const c = enabled(this.bassDropLooks()).filter((m) => m !== lastLookBeforeSwitch && req(m));
          const c2 = c.length ? c : enabled(this.bassDropLooks()).filter((m) => m !== lastLookBeforeSwitch);
          if (c2.length) { this.smartMode = this.pickLook(c2.slice(0, 3).map((m) => ({ m }))); console.log(`[dirigent] drop: basstark look "${this.smartMode}"`); }
        }
        if (EFFECT_MAP.get(this.smartMode)?.flat) this.smartDwellUntil = now + 30000;
        // EKO FÖRST VID TYDLIG BASGÅNG (ägaren i ladan 10-11: basslaget som glider genom lamporna som en våg -> 'ja' till förstaval):
        // bassline >= 0,6 (där eko själv följer basnoterna) -> eko, utom i build, efter drop, eller om eko just gick.
        if ((frame.profile.bassline ?? 0) >= EKO_BASS && this.smartMode !== 'eko' && lastLookBeforeSwitch !== 'eko' && !BUILD_LOOKS.includes(this.smartMode)
            && this.switchWhy !== 'drop' && this.cfg.rotation?.eko !== false && frame.section !== 'high' && secKey !== 'high' && !md && !calm && req('eko')) { this.smartMode = 'eko'; console.log('[dirigent] tydlig basgang: "eko" i stallet'); }
        if (secKey) this.manus.set(secKey, this.smartMode);   // LÅTMANUS: sektionstypens look resten av laten
        if (secKey === this.carryKey) this.carryKey = '';   // nya låten har valt sin egen look (dropen mitt i refrängen): den burna är ersatt, inget att släppa
        if (secKey) { const h = this.manusHist.get(secKey) ?? []; if (!h.includes(this.smartMode)) h.push(this.smartMode); this.manusHist.set(secKey, h); }
        }
        this.buildLookAt = BUILD_LOOKS.includes(this.smartMode) ? nowWall : 0;   // BUILD SOM HÅLLER: när build-looken började
        this.recentLooks.push(this.smartMode); if (this.recentLooks.length > MIX_RECENT_N) this.recentLooks.shift(); this.seenLooks.add(this.smartMode);
        }
  }

  private stepDirigent(info: DmxInfo, frame: Frame, dropHit: boolean, hasBeat: boolean): Mode {
    const now = this.rNowP, nowWall = this.rNowWall, _dtT = this.rDtT;
      // Energi styr läget → lokal intensitet väljer pool; annars fast medel.
      // Energi RELATIVT låtens eget snitt: en komprimerad signal ligger jämnt
      // högt, så absolut nivå säger inget. Jämför istället mot en långsam
      // baslinje (~30s) → mitten (snittet) = Fart, tydligt över snittet (drop/
      // topp) = Full Fart, tydligt under (breakdown) = Lugn. ±0.15 ger full sving.
      // Sektionsenergin KOMMER FRÅN ANALYSATORN (frame.intensity). Orkestratorn
      // analyserar inte själv — den regisserar bara: väljer tier och effekt.
      // IHALLANDE energi, inte ogonblicksvarde. Tiern lases av i BYTESOGONBLICKET
      // och effekten spelar sedan hela sin dwell (15s+), sa en enda sekunds topp
      // rackte for att lasa in en fullfart-effekt i ett helt mellanparti.
      //   MATT: FULL-effekter spelade 39% av tiden trots att intensiteten lag
      //   over FULL-troskeln (0.78) bara ~7%.
      // En 5s-EMA aker inte med pa spikar men foljer en verklig sektionsandring
      // inom nagra sekunder. Uppat gar den LANGSAMT (maste fortjanas) och nedat
      // snabbt (musiken slapper -> showen ska folja med direkt) - samma
      // dramaturgi som breakdown-regeln.
      // SEKTIONENS EGEN ENERGI SLAR REALTIDENS MEDELVARDE.
      // `tierEma` ar en 5 s-EMA over intensiteten — den kan per definition bara
      // beratta vad som REDAN hant, och en sektion ar oftast igang i flera
      // sekunder innan medelvardet hunnit ikapp. Minnet vet i stallet vad hela
      // sektionen vager redan nar den BORJAR, for tvatten har matt den fardigt
      // pa hela laten. Det ar precis den skillnaden som gor att showen kan MOTA
      // en refrang i stallet for att komma efter den.
      // Realtidsvagen ar orord for okanda latar och som fallback.
      // (Utjämningen, drop-snappet och sektionssnappet ligger i analysatorn sedan ritningen steg 11a: frame.intensityHold.)
      const intensity = this.cfg.energyDrivesMode ? frame.intensityHold : 0.5;
        // Three tiers by intensity + tempo; user checkboxes (cfg.rotation) pick
        // which modes are in play. Full Fart kräver BÅDE hög energi och högt BPM.
        const LUGN = TIER.lugn;
        const FART = TIER.fart;
        const FULLFART = TIER.full;
        const bpm = frame.bpm;   // takten ur ramen (ritningen steg 4; förr cfg.beat?.bpm ?? 0, samma värde)
        // Fasta trösklar på (relativ) energi. Ingen bpm-sänkning längre — den
        // pushade mellanenergi till Full Fart och byggde på ett opålitligt
        // bpm-oktavvärde. Full Fart kräver en TYDLIG topp långt över snittet
        // (0.78) → reserverad för riktiga drops, inte varje energiskt parti.
        // ENV-STALLBARA (2026-09-22, ladan). Trosklarna ar satta mot en intensitet som spanner 0..1, men pa ladans
        // komprimerade PA ligger frame.intensity pa 0,00-0,49 (matt i [lagniva]-loggen) - FULLFART (0,78) var alltsa
        // OATKOMLIG, och dirigenten plockade kvall efter kvall ur samma lugn/fart-pooler ("kor nastan bara samma
        // effekter"). Aven drop-snappen stannar pa 0,75, dvs under troskeln. Defaulten ar oforandrad; ladan sanker
        // via DMX_TIER_HI. Ratt langsiktig fix ar ett nivamatt som spanner skalan (lotus dB-fonster), inte en lagre
        // troskel - den har raden gor bara poolen atkomlig under tiden.
        const loThr = TIER_LO, hiThr = TIER_HI;   // env lases en gang (modulniva), inte per ruta
        // TIER-HYSTERES: utan den flaxar tiern så fort intensiteten pendlar kring en
        // gräns → tierChanged blir sann om och om → effektbyte varje minsta-hålltid
        // (mätt: byte var 8.0s spikrakt). Kräv att man går TYDLIGT förbi gränsen för
        // att LÄMNA nuvarande tier (in vid gränsen, ut först HYST därbortom).
        const HYST = 0.08;
        let lo = loThr, hi = hiThr;
        if (this.lastSmartTier === "lugn") lo = loThr + HYST;                       // svårare att lämna lugn
        else if (this.lastSmartTier === "fart") { lo = loThr - HYST; hi = hiThr + HYST; }  // brett fart-band
        else if (this.lastSmartTier === "full") hi = hiThr - HYST;                  // svårare att lämna full
        let tier: Mode[] = intensity < lo ? LUGN : intensity < hi ? FART : FULLFART;
        // Låg-BPM-spärr: en tryckare/ballad ska ALDRIG gå Full Fart, även om dess
        // relativa energi toppar. (bpm 0 = ej låst → ingen spärr.)
        // RÄKNAD MOT 80..160-INTERVALLET (exakt en oktav): en ballad på 85 bor kvar
        // som 85 och fångas av spärren, medan hardstyle 150 ligger tryggt över. Att
        // spärra högre än 100 hade dödat hardstyle helt, så bandet stannar där.
        if (bpm > 0 && bpm < 100 && tier === FULLFART) tier = FART;
        if (info.stund === 1 && tier === FULLFART) tier = FART;   // FÖRFEST (12-02, moment.ts): festens show, men aldrig full fart
        if (info.stund === 3) tier = LUGN;                        // MIDDAG (12-07, ägaren: "middag ska följa musiken mjukt som lotus"): bara de lugna effekterna
        const tierName = tier === LUGN ? "lugn" : tier === FART ? "fart" : "full";
        // EFFEKT-ORKESTRERING. En effekt ska hinna LÄSAS av publiken innan nästa
        // kommer — därför byter vi bara på MENINGSFULLA händelser, och alltid med
        // en minsta hålltid:
        //   (a) TIER-BYTE — musiken byter karaktär (breakdown ↔ fart ↔ full fart)
        //   (b) DROP — det dramatiska ögonblicket (rate-limitat, se nedan)
        //   (c) DWELL-timern — showens grundpuls (per stämning)
        // Borttaget: det gamla "bigJump" (|Δintensitet|>0.1). Det var en SJÄLV-
        // ÅTERLADDANDE spärrhake — deltat mättes mot intensiteten VID SENASTE BYTET,
        // som nollställdes vid varje byte, så under en energi-ramp klättrade det
        // förbi tröskeln igen direkt efter varje byte → byte var 2.5:e sekund genom
        // hela uppbyggnaden. Tier-byte + drop täcker de verkligt musikaliska
        // ögonblicken; energi-variation INOM en tier ska effekten själv svara på.
        const tierChanged = this.cfg.energyDrivesMode && tierName !== this.lastSmartTier;
        const held = now - this.lastSmartSwitchMs;
        const MIN_HOLD = 8000;    // en effekt lever ALLTID minst 8s (drop-bytet: samma hålltid, detektorn fyrar tätt på pulsande musik)
        // Drop-byte bara när energin får driva → en LUGN stämning (chill, energyDrivesMode av) byter ENBART på dwell-timern, aldrig på drops.
        // (minidrop byter INTE look sedan 2026-10-10, agaren i ladan: 'minidrop maste ju inte orsaka look-byten' - den lyfter bara ljuset)
        // REALTIDSSEKTION (DMX_SECTION_SWITCH=1, 2026-09-21): analysatorns egen sektion (DMX_SECTION=1: intro/low/build/high/break)
        // ar ett bytesskal precis som latminnets sektionsgrans, och etiketten ger IDENTITET (samma look nar 'high' kommer tillbaka).
        const liveSec = frame.section || '';   // bara raa sektionen (forvarningens/drop-fonstrets 'high' raknas inte, se SECTION_UNIT_MIN_MS)
        const liveSecChanged = liveSec !== '' && this.lastLiveSection !== '' && liveSec !== this.lastLiveSection;
        if (liveSec !== '' && liveSec !== this.lastLiveSection) { if (this.lastLiveSection !== '') console.log(`[dirigent] sektion ${this.lastLiveSection} -> ${liveSec} (nr ${frame.sectionIndex ?? 0}, tier ${frame.sectionTier ?? '-'})`); this.lastLiveSection = liveSec; }   // (intro glommer inte lookerna langre - LÅTMANUS glomms bara pa en verklig latgrans)
        // CARRY_SLAPP (ägaren 11-29): låtgränsens burna look släpps när sektionen LÄMNAR den burna typen, även utan lookbyte. Förr släpptes
        // den bara i switchLook: gick nya låten high -> intro -> build utan byte bar refrängen förra låtens look tyst (200719 'tryckvag' 164 s).
        if (liveSecChanged && this.carryKey && liveSec !== this.carryKey) { this.manus.delete(this.carryKey); this.carryKey = ''; }
        if (liveSecChanged) this.pendingSecSwitch = nowWall >= this.landAbsorbUntil;   // LANDNINGEN: detektorns sena byte efter landningen är redan gjort
        const memSection = liveSecChanged && nowWall >= this.landAbsorbUntil;   // (latminnets sektionsgrans mem* borttagen 11-09 - sattes aldrig)
        const phraseMs = frame.bpm > 0 ? 16 * 60000 / frame.bpm : 0;
        const secBars = frame.sectionBars ?? 0;
        // BASGANG: tydlig basgang styr VALET av look (toggle-poolen), men byter inte look (LÅTMANUS).
        const bassClear = (frame.profile.bassline ?? 0) >= (this.lastBassClearForSwitch ? CLEAR_BASS - 0.2 : CLEAR_BASS);
        // I LUCKAN (11-16): spärren följer analysatorns uppbyggnadssignal (25 av ägarens 29, den gamla riser/build-regeln 0 av 29) och släpper på drop/minidrop
        const landHit = frame.miniDropCount !== this.lastMiniSeen && !dropHit;   // LANDNINGEN (a7): basen tillbaka efter luckan = ny del, på ettan
        if (frame.dropBuildCount !== this.lastBuildStart) { this.lastBuildStart = frame.dropBuildCount; this.gapUntil = nowWall + GAP_HOLD_MS; }
        if (dropHit || frame.miniDropCount !== this.lastMiniSeen) this.gapUntil = -1;
        this.lastMiniSeen = frame.miniDropCount;
        const inBuild = frame.section === 'build';   // bara build-poolens inträde (allaBuild)
        if (!inBuild) { this.buildSince = -1; this.buildEntered = false; }
        else if (this.buildSince < 0) this.buildSince = now;
        // (preDrop - kroppen borta 1,5 s -> build-looken - borttagen 10-11 kväll, V123: valde build-looker mitt i verserna; build-look 32 % av tiden mot sektion build 12 %)
        // ETIKETTEN STYR INTE NIVÅN (mätt 2026-08-08: refrängerna 0,31-0,83 i samma låt): etiketten styr IDENTITET (samma look återkommer)
        // och NÄR bytet sker (sektionsgränsen), men inte hur starkt det lyser.
        const tierS = tier;
        // DIRIGENTENS NYCKLAR (steg 42, ägarens nyckelmodell): en rad per nyckel = villkoret och hålltiden. Ett lookbyte sker när ALLA
        // nycklar i en knippa hålls (KNIPPOR, en knippa per bytesskäl, ordningen = företräde). Loggen säger knippan och dess nycklar.
        const k = this.dk;
        k[DK.TRAFF] = dropHit;                                                    // analysatorns drop, denna ruta
        k[DK.ENERGI] = !!this.cfg.energyDrivesMode;                               // energin får driva (inte chill)
        k[DK.HALLEN] = held > MIN_HOLD;                                           // looken hållen 8 s
        k[DK.EJ_BASSTARK] = !this.bassStrong(this.smartMode) || DROP_GLES.includes(this.smartMode);   // looken är ingen droplook: inte basstark (build-lookerna är det aldrig) eller gles (steg 51)
        k[DK.NY_DEL] = liveSecChanged;                                            // sektionen bytte, denna ruta
        k[DK.REFRANG] = liveSec === 'high';
        k[DK.DROP_NYSS] = nowWall - this.anaDropAt < 2000;                        // analysatorns drop som blev minidrop, hålls 2 s (ladan 11-01 17:48)
        k[DK.EJ_LANDAT] = nowWall >= this.landAbsorbUntil;                        // inte i landningens skugga (LAND_ABSORB_MS 24 s)
        k[DK.GRANS] = this.pendingSecSwitch;                                      // sektionsgräns passerad, hålls tills bytet (eller manuset höll looken)
        k[DK.DEL] = liveSec !== '' && liveSec !== 'build';
        k[DK.BUILD] = inBuild;
        k[DK.HALLEN_2S] = held > 2000;
        k[DK.FRAS] = !hasBeat ||   // EN TAKTGRIND (steg 13a): förr också tillit < 0,5
           (liveSec !== '' && secBars > 0) || this.frasRaknare % 16 === 0 || held > MIN_HOLD + phraseMs;   // LÅTMANUS: sektionens raster (slaget tar tajmningen), annars frasen; utan säker takt öppen
        k[DK.EJ_LUCKA] = nowWall >= this.gapUntil;                                // I LUCKAN: uppbyggnadens spärr (GAP_HOLD_MS 4 s, släpps av drop/minidrop)
        k[DK.EJ_BUILDLAS] = !(this.buildLookAt > 0 && BUILD_LOOKS.includes(this.smartMode) && nowWall - this.buildLookAt < 30000);   // BUILD SOM HÅLLER: build-looken får 30 s
        k[DK.BUILD_NY] = this.buildSince >= 0 && !this.buildEntered && now - this.buildSince >= 500;   // ALLA_LOOKER (a): uppbyggnaden hållit 0,5 s, ett byte per uppbyggnad
        k[DK.BUILDLOOK] = BUILD_LOOKS.includes(this.smartMode);
        k[DK.BUILDLOOK_2S] = this.buildLookAt > 0 && nowWall - this.buildLookAt > 2000;
        k[DK.TOPP] = (frame.intensity ?? 0) >= 0.95;                              // ladan 17:09 'miss': upptakt låg kvar 10 s i int 0,9-1,0
        k[DK.INGEN_DEL] = liveSec === '';                                         // ingen analys än: tier/dwell som förut
        k[DK.TIER] = !!tierChanged;
        k[DK.DWELL] = now > this.smartDwellUntil;
        k[DK.LANDNING] = landHit;
        k[DK.HALLEN_LAND] = held > LAND_HOLD_MS;
        k[DK.BASDEL] = liveSec === 'high' || liveSec === 'intro';
        k[DK.NASTAN] = this.nearBigAt === nowWall && !dropHit;                    // STOR NÄSTAN-DROP (NEAR_LAND_DB), denna ruta
        k[DK.HALLEN_NARA] = held > NEAR_LAND_HOLD_MS;
        k[DK.EJ_BUILD_BREAK] = liveSec !== 'build' && liveSec !== 'break';
        k[DK.EJ_BUILD_BREAK_HIGH] = liveSec !== 'build' && liveSec !== 'break' && liveSec !== 'high';
        k[DK.EFTER_DL] = this.switchWhy === 'drop' || this.switchWhy === 'landning';
        k[DK.EJ_EFTER_DL] = !k[DK.EFTER_DL];
        k[DK.UPPBYGGNAD] = (frame.buildUp ?? 0) >= 0.25;                         // analysatorns uppbyggnad (knippan LUCKA+AKTIV+DISKANT, steg 40), ~0,9 s in
        k[DK.EJ_NYSS] = held > SAMMA_MS;                                         // inget byte de senaste 0,3 s (samma händelse: ett byte, inte två)
        k[DK.EJ_INTRO] = liveSec !== 'intro';                                     // delen är inte analysatorns intro (lugnt parti mitt i låten)
        k[DK.STUND_FEL] = info.stund === 3 && EFFECT_MAP.get(this.smartMode)?.tier !== 'lugn' && this.lugnFinns();   // middag (moment.ts) och looken som spelas är inte lugn (festens look vid knapptrycket, eller startlooken)
        // SLAG (BYTE PÅ SLAGET, SWITCH_ON): sista nyckeln, väntnyckeln i den delade dirigenten. Väntan börjar när resten av en slagknippa hålls; öppen på ettan, utan säker takt, eller efter SWITCH_ON x 1,25 slag.
        this.slagV = !(hasBeat && bpm > 0) ||   // EN TAKTGRIND (steg 13a): förr också tillit >= 0,5
           (this.slagNu && this.slagIdx % SWITCH_ON === 0);
        this.slagMaxMs = SWITCH_ON * 1.25 * 60000 / bpm;
        // Fakta till steg två (byt), läses bara inne i dir.valj.
        this.bMiddag = info.stund === 3; this.bFrame = frame; this.bBpm = bpm; this.bTier = tier; this.bTierName = tierName; this.bBassClear = bassClear;
        this.bLiveSec = liveSec; this.bMemSection = memSection; this.bTierChanged = tierChanged;
        return this.dir.valj(info).effekt as Mode;
  }

  /** STEG TVÅ (den delade dirigentens valjEffekt): knippan som öppnade (door = plats i KNIPPOR; BEHÅLL = ingen) -> switchLook väljer
   *  looken. Ordagrant ur stepDirigent (ritningen steg 8). Lämnar looken som spelas. */
  private byt(door: number): Mode {
        if (door >= KNIPPOR.length) return this.smartMode;
        const k = this.dk, frame = this.bFrame!, bpm = this.bBpm, tier = this.bTier, tierS = tier, tierName = this.bTierName, bassClear = this.bBassClear;
        const liveSec = this.bLiveSec, memSection = this.bMemSection, tierChanged = this.bTierChanged, nowWall = this.rNowWall;
        const FART = TIER.fart, LUGN = TIER.lugn;
        // Fakta till valet (samma för alla knippor): vilken del, build in/ut, drop.
        const kn = KNIPPOR[door], n0 = this.switchCount; this.switchKnippa = kn.namn;
        const utTopp = kn.namn === 'BUILD UT TOPP';
        if (utTopp) this.buildEntered = true;   // builden har haft sitt byte (BUILD IN kan ha öppnat innan BUILD NY höll): ut ur den, inte in igen
        const allaBuild = !utTopp && k[DK.BUILD] && k[DK.BUILD_NY] && k[DK.HALLEN_2S];
        const buildEntry = k[DK.BUILD] && k[DK.GRANS];   // MIX_V2 (2): ett byte IN i build-poolen tillats (hålls tills ettan)
        const secEntry = this.pendingSecSwitch && liveSec !== 'build';   // SECTION_UNIT: sektionen sager att risern ar over -> inBuild far inte halla kvar build-looken i refrangen
        const buildExit = k[DK.BUILDLOOK] && (k[DK.REFRANG] || (k[DK.BUILDLOOK_2S] && k[DK.TOPP]));
        if (kn.typ !== 'land') this.switchLook(frame, bpm, tierS, tierName, bassClear, allaBuild, buildEntry, buildExit, kn.typ === 'drop', liveSec, memSection, secEntry, tierChanged);
        else {
          this.landForce = true;   // basen är tillbaka: aldrig lugna poolen (tierEma bär fortfarande luckan)
          const upp = tier === LUGN && !this.bMiddag;   // middag (moment.ts) stannar i de lugna effekterna även när basen kommer tillbaka
          this.switchLook(frame, bpm, upp ? FART : tier, upp ? 'fart' : tierName, bassClear, false, false, false, false, liveSec, false, false, tierChanged);
          this.landForce = false; this.landAbsorbUntil = nowWall + LAND_ABSORB_MS;
        }
        if (this.switchCount !== n0) console.log(`[dirigent] knippa ${kn.namn}: ${kn.n.map((i) => DK_NAMN[i]).join(' ')}`);
      return this.smartMode;
  }

  /** NÄSTAN-DROP, SEKTIONSLYFT, STOPP-MINI, ENERGILYFT (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning). */
  private stepLifts(frame: Frame, dropActive: boolean): void {
    const nowWall = this.rNowWall;
    {   // NASTAN-DROP: analysatorns frame.nearDropDb (VAD + styrka, a3 11-09); här reaktionens refraktärtid och dropgrind
      const nd = frame.nearDropDb;
      if (nd > 0 && nowWall - this.nearAt > NEAR_REFRACT_MS && !dropActive) {
        this.nearAt = nowWall; this.nearCount++; if (nd >= NEAR_LAND_DB) this.nearBigAt = nowWall;
        console.log(`[dirigent] nastan-drop: sprang ${nd.toFixed(1)} dB efter dipp ${frame.nearDipDb.toFixed(1)} dB`);
      }
    }
    // SEKTIONSLYFT (ägaren i ladan 10-11 'nu': build -> high, intensitet 0,74 -> 0,88, men varken drop, nästan-drop eller energilyft
    // fyrade - basen spelade redan i builden): analysatorns övergång till 'high' från lugnt/build är också ett energilyft.
    {
      const sec = frame.section ?? '';
      if (sec === 'high' && this.prevRawSec !== '' && this.prevRawSec !== 'high' && nowWall - this.lastHighWall > 8000 && nowWall - this.lastMiniWall >= MINI_GAP_MS && !dropActive) {
        this.fireMini(nowWall, true, true);
        if (isLogOn()) console.log(`[dirigent] sektionslyft: ${this.prevRawSec} -> high`);
      }
      if (sec === 'high') this.lastHighWall = nowWall;
      if (sec !== '') this.prevRawSec = sec;
    }
    if (frame.stopCount !== this.lastStopCount) {   // STOPP-MINI: analysatorns basstopp (frame.stopCount/stopS); refrängen + spärrarna här
      this.lastStopCount = frame.stopCount;
      if (frame.section === 'high' && nowWall - this.lastMiniWall >= MINI_GAP_MS && !dropActive) {
        this.fireMini(nowWall, false, false);   // utan MINI_LIFT: basen är redan tillbaka på normalnivån (lyftet tog r_bas_hp i refrängen 0,42 -> 0,38)
        if (isLogOn()) console.log(`[dirigent] stopp-mini: basen borta ${frame.stopS.toFixed(2)} s`);
      }
    }
    {   // ENERGILYFT: analysatorns frame.liftDb (VAD + styrka); refraktär, minidrop-spärr, drop och build här
      const ld = frame.liftDb;
      if (ld > 0 && nowWall - this.liftAt > LIFT_REFRACT_MS && nowWall - this.lastMiniWall >= MINI_GAP_MS && !dropActive && !BUILD_LOOKS.includes(this.smartMode)) {   // inte under en build (stegringen hör till builden)
        this.fireMini(nowWall, true, true);
        if (isLogOn()) console.log(`[dirigent] energilyft: kropp ${ld.toFixed(1)} dB over lugnet`);
      }
    }
  }

  /** DROPEN: flanken, spärrarna, efterkontrollen, drop-fönstret och svärtan (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning). */
  private stepDrop(frame: Frame): boolean {
    const nowWall = this.rNowWall;
    const dropHit = frame.dropCount !== this.lastDropCount && this.cfg.drop !== false;   // dropen av: den spärrar inte heller minidropen (förfest)
    this.lastDropCount = frame.dropCount;
    // EN DROPDETEKTOR (a3, 11-09): analysatorn klassar - full drop på flanken (dropCount), slam utan flank (dropDemoted) och flank inom
    // spärren (dropSpaced) är minidrops. Här bara reaktionen: minidrop-looken + lyftet (gapMini).
    if (frame.dropDemoted !== this.lastDemoted) { this.lastDemoted = frame.dropDemoted; this.gapMini(nowWall); this.anaDropAt = nowWall; }
    if (frame.dropSpaced !== this.lastSpaced) { this.lastSpaced = frame.dropSpaced; this.dropCalmDenied++; this.gapMini(nowWall); }
    // INGEN DROP I LATENS INLEDNING (ladan 2026-09-24 23:35, tredje gangen 'fortfarande drop i inledning'): intro-grindarna ovan tittar pa
    // sektionen, men den slar om intro -> build strax FORE smallen (kicken som borjar ar sjalva byggstenen). Med DMX_DROP_SONG_HOLD_S > 0
    // fyrar ingen drop/minidrop forsta N s av en lat (klockan startar vid motorstart och vid latgrans = softenRange; INTE pa sektionen - tystnaden fore en drop gor den till intro, 23:31: dropen efter pausen nekades).
    // DROP-KEDJOR (ladan 2026-09-29 19:03 'falsk drop'): analysatorns eskaleringsregel slapper en starkare drop redan 4 s efter
    // den forra - loggen: tre drops pa 10 s (rise 17 -> 20 -> 30). Showen tar hogst en drop per DMX_DROP_MIN_GAP_S. 0 = av.
    // EN SPÄRR FÖR ALLA DROPS (ladan 10-12 12:45 'fel drop': lyft+språng-dropen 12:45:41, sedan analysatorns drop 14 s senare - analysatorns
    // 20 s-spärr (DROP_LONG_MS) räknar bara sina egna). Konsertläget: ingen drop inom SHOW_DROP_GAP_MS från förra, oavsett källa.
    // (spärren ligger i analysatorn sedan 11-09: frame.dropSpaced ovan)   // spärrad drop -> minidrop (ägaren 10-12: 'tidsspärren skall gälla riktiga bara, så kör den annars som minidrop')
    if (dropHit) this.dropLiftUntil = nowWall + DROP_LIFT_MS;   // DROPEN BÄR IN I REFRÄNGEN
    if (nowWall <= this.dropLiftUntil && frame.section === 'high' && this.dropLiftUntil < nowWall + 1000) this.dropLiftUntil = nowWall + 1000;   // LYFTET HÅLLER I REFRÄNGEN
    // (EFTERKONTROLLEN - 600 ms efter dropen dömdes den falsk om volymen inte stigit 15 % - borttagen 11-22, ägaren: analysatorn avgör, effekten ritar;
    //  den underkände 3 av ägarens 17 riktiga drop, .arena/dropdod/RAPPORT.md)
    if (dropHit) { this.liftAt = nowWall; this.nearAt = nowWall; }   // liftAt/nearAt: dropens eget energihopp blir inte en minidrop eller nästan-drop 0,7 s senare (granskningen 11-01: minilyftet låste energin på 1 och tog bort DROP_LIFT_FLOOR i 3 av 4 drops)
    // (drop-snapp till takten forkastad 09-12: taktlaset resettas vid drops, slog aldrig till / gjorde drops sena.)
    // (analysatorns minidrop-räknare frame.miniDropCount läses inte: V123 10-11 kväll - 17/min, ingen minidrop i konsertläget; bara
    //  energilyftet, sektionslyftet, stopp-minin och spärrad drop ger looken, alla via fireMini)
    // DROPEN AR EN SMALL, INTE EN PLATA. Hallet var 2s och uttoningen 1s, alltsa
    // ~3s full blast per drop — och eftersom dropEnv KRINGGAR VU-taket (se
    // ceilMul nedan) ar det de enda ogonblick riggen gar till max.
    //   MATT: VU-taket sjalvt nadde aldrig over 0.85 (0% av tiden), men
    //   dropEnv lag over 0.5 i 14% av tiden i ett aktivt parti. Var sjunde
    //   sekund i max, vilket lasare som "for mycket drops".
    // 800ms hall + 1s utton ger fortfarande en tydlig gest men halverar tiden i
    // max. Sjalva anslaget (30ms attack) ar orort, sa smallen kanns lika hard.
    // 2000ms kandes som for mycket max-ljus, 800ms som for kort - 1300ms ar
    // mitten. Har ar anvandarens oga ratt matinstrument: hur lange en drop ska
    // halla ar en upplevelseparameter, inte en troskel att mata fram.
    if (dropHit) this.dropBangUntil = nowWall + 700;   // 1300 -> 700 (ladan 10-11 22:0x, ägaren: 'huvuddrop, vi kan nog minska tiden den är på'); uttoningen 1 s orörd
    return dropHit;
  }

  /** PALETTEN: låtens kulörfamilj / frasbyte (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning). */
  private stepPalette(frame: Frame, beatTick: boolean): void {
    if (this.cfg.mode === "smart") {
      const secKey = frame.section ?? '';
      if (secKey !== '') {
        // LÅTMANUS: EN kulorfamilj per lat - valjs (efter klangen) vid latens forsta sektion och galler tills en verklig latgrans
        // (softenRange). Kuloren inom familjen foljer partiet (12-16, se nedan). (Sektionspaletten - en palett per sektionstyp - ersatt 10-12.)
        if (this.songPal < 0) { this.pickPalette(frame.profile.bright); this.songPal = this.paletteIdx; }
        this.paletteIdx = this.songPal;
      } else if (frame.bpm === 0) this.phraseBeat = 0;            // tyst/ej låst → nollställ frasen
      // Räkna bara takter när BPM är PÅLITLIGT (confidence) → palettbytena
      // hamnar på riktiga fraser, inte på ett hoppigt/osäkert tempo.
      else if (beatTick && this.val.takt && ++this.phraseBeat >= this.phraseBeats) {   // EN TAKTGRIND (steg 13a): förr konfidens > 0,35
        this.phraseBeat = 0;
        this.pickPalette(frame.profile.bright);
      }
      this.val.palett = PALETTES[this.paletteIdx].sectors;   // effekten sätter paletten (setPalette) före effekterna
    } else {
      this.val.palett = ALL_SECTORS;             // manuella lägen: obegränsad färg
    }
    // KULÖREN FÖLJER PARTIET (12-16, ägaren valde "Kulören följer partiet"; förr stegade effekternas kulörklocka var 16:e slag oavsett
    // parti). Partiet = manusets nyckel (visitKey, sätts i lookbytet; manuella lägen har inget manus och följer analysatorns sektion).
    // Första gången i låten får partiet den minst använda kulören som varken förra partiet har eller motparten i paret vers/refräng,
    // sedan samma varje gång. Låtgränsen nollar (softenRange).
    const parti = this.cfg.mode === "smart" ? this.visitKey : frame.section ?? '';
    if (parti !== '' && parti !== this.kulorKey) {
      let k = this.partiKulor.get(parti);
      if (k === undefined) {
        const forra = this.kulorKey === '' ? -1 : this.val.kulor, mot = this.partiKulor.get(parti === 'high' ? 'low' : parti === 'low' ? 'high' : '') ?? -1;
        let bast = Infinity; k = 0;
        for (let i = 0; i < 3; i++) {
          if (i === forra || i === mot) continue;
          let n = 0; for (const x of this.partiKulor.values()) if (x === i) n++;
          if (n < bast) { bast = n; k = i; }
        }
        this.partiKulor.set(parti, k);
      }
      this.kulorKey = parti; this.val.kulor = k;
    }
    this.val.fart = this.kulorKey === 'low' || this.kulorKey === 'intro' ? 0.5 : 1;   // FART PER PARTI: vers och intro i halv fart
  }
}
