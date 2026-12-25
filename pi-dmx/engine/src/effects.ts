/**
 * Effect engine: consume Frames from the analyser, leave the light (DmxLjus) to the motor. Since ritningen steg 6 (2026-11-30)
 * output (kedjan/output.ts: golvet mot strobe, writeFixture, kalibreringen, rökmaskinen, testlägena, sändningen) makes the
 * 512-byte DMX universe.
 *
 * Each fixture in cfg.fixtures gets rendered based on its index. Fixture
 * channel-layout is honored (RGB / RGBW / dimmer).
 *
 * LAMPKONTRAKTET (ägaren 2026-11-07): dirigenten (lookvalet, fit.ts), effekterna och motorns steg 1-2 (effektens nivå, kulörtoning,
 * energi, uttoning) bestämmer fritt hur ljuset ser ut i 0..1 per kanal och lampa. Ingen lampfysik här: kurva/gamma, tak, tändpunkt,
 * minsta tända nivå, ljusmatchning mellan kulörer och diodgrind finns bara i kedjan/output.ts (efter cfg.fixtures[i].cal). Där motorn menar
 * ljus (energins DMX-procent, uttoningens tidskonstant) frågar den output per lampa: lampLevel, lampFadeK, keepLit, sameLight.
 */

import { isLogOn } from "./quiet.js";
import type { ChannelRole, EngineConfig, Mode } from "./config.js";
import { antalLampor } from "./config.js";
import { lampLevel, lampShare, lampTakDmx, lampOnDmx, sameLight, testlage, type SpecialtyValues } from "./kedjan/output.js";   // lampans kalibrering (output) + testlägena
import { Rok } from "./rok.js";   // rökbeslutet (knipporna); maskinens gränser i output
import { beatPhase, beatMs as beatPeriod, beatIndex, hasBeat as beatLocked, GRID_EARLY_MS } from "./beatClock.js";
import { Slagstart } from "./kedjan/slagstart.js";   // när pulsens slag startar: klockan eller kicken, glidningen emellan (delad med lotus)
import { SILENCE_LEVEL, BASS_SPAN_DB, type Frame } from "./analyser.js";
import { Energi, B_SPAN_DB } from "./kedjan/energi.js";
import { EFFECT_MAP, modulateOf } from "./effects/registry.js";
import { setPalette, currentPalette, mixedSector, familySector } from "./effects/palette.js";
import type { DmxInfo } from "./kedjan/input.js";       // rutans information (INPUT): frame, klockan, kicken
import type { DmxVal } from "./kedjan/dmxDirigent.js";    // dirigentens val (ritningen steg 8): looken, paletten, drop- och minidropfönstren
/** KONSERTLÄGET (DMX_CONCERT=1, ägaren i ladan 2026-10-11: "konsert-mode skall ju vara show, inte lite lätt pulserande i samma färg på alla
 *  lampor" + "får vi till det så är det det enda mode vi skall ha"): EN brytare = hela konsertpaketet (sektionspalett, frasbyten, lamptrappa,
 *  kulör per fras, full öppnar 0,6) + dirigenten väljer ALDRIG en enhetlig effekt (UNIFORM: alla fyra lamporna lika, mätt med
 *  tools/effectDyn.mjs - spridning < 0,1 i båda mixarna). Build-effekterna (stegring, sug, forvarning) är enhetliga med avsikt och får vara kvar. */
/** MINIDROPS SOM SHOW (agaren 10-11: 'mindre drops ... sa att alla lampor da lyser lika'): hogst en per MINI_GAP_MS (bänken: 11-58/min
 *  = brus), och minidropen lyfter de TÄNDA lamporna till fullt i sin egen kulör (liftK i effektNiva; släckta förblir släckta - ägaren
 *  11-01: 'hoppar till och sen tillbaka' när alla fyra gjordes lika, miniColEnv-looken borttagen). */
/* (LYFT + SPRÅNG = DROP, 10-11 kväll -> 10-12: BORTTAGEN. Ägaren i ladan 10-12 13:13/13:14: 'drop, kunde vart mini', 'fel drop skulle
   vara mini' - båda var lyft+språng-drops (32 dB); 'hellre öka gränsen till riktig drop, bara minidrops kör vidare'. Lyften är minidrops.) */
const MINI_LIFT_FALL_MS = 1500;   // fallet tillbaka efter minidropens lyft (lyftets längd MINI_LIFT_MS och kommentaren ligger i dirigenten, kedjan/dirigent.ts)
// (EFFEKTEN LEDER/CONCERT_E_FLOOR, VARJE SLAG/CONCERT_BEAT, BASSLAGEN/CONCERT_KICK och BASSLAGEN I ENERGILAGRET/KICK_E borttagna 10-12:
//  ersatta av BASENERGIN, se B_CURVE.)
/** LYFTETS GOLV (ägaren i ladan 11-01: 'precis efter en drop ... nästan monoton'): lyftet låste energifaktorn på 1 i 8+ s efter dropen, så
 *  effekter som lever på basen (pulse av, energy på) slutade pulsa. Nu ett golv på 70 %: energin hålls uppe, bastrycket pulsar ovanför. */
// (DROP_LIFT_FLOOR - lyftet som golv efter en drop - 0 sedan STANDARD 2026-11-08 (drop-trion, förr 0,7), raden borttagen 11-09 som död kod.)
const DROP_LIFT_FALL_MS = 3000;   // energin glider tillbaka efter dropens lyft (lyftets längd DROP_LIFT_MS och kommentaren ligger i dirigenten, kedjan/dirigent.ts)
/** KULÖREN FÖLJER PARTIET (12-16, ägaren valde "Kulören följer partiet"; backup/fore-kulor-parti-20261216): dirigenten ger varje sorts
 *  parti en kulör ur låtens familj (DmxVal.kulor, stepPalette) och mixedSector utgår från den. Kulörklockan ctx.hueIdx står därför på 0
 *  (förr KULÖR PER FRAS 10-11: den stegade var 16:e slag oavsett parti). Rörelse och puls följer fortfarande beatIdx. */
// (FULL OPPNAR RIGGEN / DMX_TIER_OPEN borttagen 10-12: ett golv på energin - sektionstaket och basenergin tar det, se B_CURVE.)
/** REFRÄNGEN LYSER STARKAST OCH SLÅR HÅRDAST (ägaren 10-12: "i refräng vill man ha takten så den känns så mycket som möjligt" +
 *  "lampor skall lysa olika och inte alla vara tända - justera hur vi beräknar ljusstyrkan i sektionerna"). Måttet är den LJUSASTE
 *  lampan (inte medel över riggen - det belönade att tända fler lampor). Före: toppen ~0,78 i alla sektioner. Nu: tak per sektion
 *  på den ljusaste lampan (SEC_CEIL vers/intro/break, builden stiger mot SEC_CEIL_BUILD, refräng/drop fullt), djupare taktdipp i
 *  refrängen (KICK_E_HIGH 0,6) och energigolv 0,8 där (dippen och golvet ersatta av BASENERGIN 10-12, taket kvar). Replay 22 ladan-filer: topp refräng 0,76 / build 0,66 / vers 0,62,
 *  slagdjup refräng 68 % (djupast), tända lampor oförändrade (2,4). Grundton på mörka lampor och kickblixt på alla förkastade. */
const SEC_CEIL = 0.65, SEC_CEIL_BUILD = 0.85;
import { hsvToRgb, hsv as hsvFx } from "./effects/color.js";
import { slotSize } from "./effects/rig.js";
import { MomentLayer } from "./moment.js";
import { RaData } from "./effects/radata.js";   // rå data i effektdelen (ritningen steg 9): audio, basgolvet, punch, banden, gravitationen, glittret
const ZERO3: [number, number, number] = [0, 0, 0];
/** TALFÄLTEN SOM DECIMALTAL FRÅN START (10-16, GC-jakten): ett fält som startar som heltal (`= 0`) och senare får ett decimaltal byter
 *  objektets form (V8 'map') - då kastas all optimerad kod som läser objektet ('wrong map'-deopt) och det hände fält för fält, minut för
 *  minut (render optimerades om 32 ggr på 10 min). Varje talfält skrivs här en gång som decimaltal och tillbaka: formen är rätt från
 *  början, värdet orört. */
export function doubleFields(o: object): void {   // (används också av dirigenten, kedjan/dirigent.ts)
  const r = o as Record<string, unknown>;
  for (const k of Object.keys(r)) { const v = r[k]; if (typeof v === 'number') { r[k] = 0.5; r[k] = v; } }
}   // ingen effekt: svart (kopieras, muteras aldrig)
import type { EffectDef } from "./effects/types.js";
import { EffektRam } from "./kedjan/effektram.js";   // ÖVERGÅNGEN MELLAN EFFEKTER: effektramen, samma fil som lotus (ritningen steg 14)
import type { EffectContext } from "./effects/types.js";

/** LJUSET SOM EFFEKTEN LÄMNAR (ritningen steg 6, 2026-11-30): motorn för det vidare till heartbeat och output (kedjan/output.ts).
 *  Samma objekt varje ruta (inget skräp per ruta); talfälten är decimaltal från start (doubleFields). */
export class DmxLjus {
  /** 0 = lamporna (showen), 1 = mörkt (läget blackout), 2 = testläge (output kör det: identifiera, kalibrering, stegtest, walk-test). */
  lage = 0;
  /** Antal lampor (config.ts antalLampor). */
  n = 0;
  /** Färgen per lampa, 0..1 (effektmotorns egen array per lampa, lampRgb). */
  rgb: [number, number, number][] = [];
  /** Uttryckligt svart per lampa: 1 = lampan släcks nu (heartbeat, uttoningen och golvet börjar om), 0 = vanligt ljus. */
  svart = new Uint8Array(64);
  /** Effekten bygger på korta blixtar (types.ts fastLight): heartbeat hoppar över hålltiderna. */
  snabb = false;
  /** HEARTBEAT = ENERGIN (ritningen steg 7b, ägaren 11-30: "effekten skall köra fullt, sen heartbeat på output, så vi får med när låten
   *  går upp och ner i energi"). e per lampa: 1 = energin läggs på (effektens modulate.energy / want.energy), 0 = Nej-vägen. */
  e = new Uint8Array(64);
  /** Effekten äger ljuset (types.ts own): andelen av lampans ljus blir lampans nivå, inget annat läggs på. */
  own = false;
  /** Effektens starkaste kanal per lampa, före energin (keepLit och own). */
  m0 = new Float64Array(64);
  /** Basspridningen (BASGANG) dämpar lampan: 1 = inte basnotens ledare. */
  sprid = new Uint8Array(64);
  /** Energins tal för rutan (räknade i effects.ts stepEnergy): md = andel av lampans ljus, bp = basens kropp i kvadrat, grind = ingången
   *  (0 = avstängd), drive = släckgränsen (tystnad = 0). */
  md = 0.5; bp = 0.5; grind = 0.5; drive = 0.5;
  /** Stunden (bröllopsläget, moment.ts): vikt och ljus per lampa (blandas in efter energin, följer inte släckgränsen). */
  mw = 0.5; stund = new Float64Array(192);
  /** Specialkanalerna (hazer/uv/blinder/strobe/laser/co2). */
  specialty: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  /** Rutans klocka: nu = performance.now(), vagg = Date.now(), dt = rutans längd (s), dtT = show-tidens steg (s, 0 första rutan). */
  nu = 0.5; vagg = 0.5; dt = 0.5; dtT = 0.5;
  /** Kalibreringens tal från effekten: drop = full drop öppnar lampans sista topp. (Sektionens tak och rampen lägger effekten själv
   *  på färgen sedan ritningen steg 10: LJUSFORMEN.) */
  drop = 0.5;
  /** Rökbeslutet (rok.ts): knippor som vill röka, och knippor vars anledning finns (bit i = KNIPPOR[i]). */
  rokVill = 0; rokNara = 0;
}

// HJÄRTSLAGETS FORM, SKALAD MED TEMPOT.
// En fast utklingning ger olika känsla i olika tempon: 130 ms är ett tätt dunk vid
// 159 BPM men en gles blink vid 90. Skalas båda mot taktperioden upptar pulsen samma
// ANDEL av takten oavsett tempo (~45 %), och resten är vila — då känns det som att
// ljuset följer musiken i stället för att gå i sin egen takt.
// Attacken har ett golv och ett tak: under ~30 ms läses den som ett steg (blixt),
// över ~70 ms tappar den anslaget.
/** TYSTNAD (a7): EN tröskel i analysatorn (frame.silent = level <= cfg.silenceLevel). INPUT_OFF_LEVEL 0,02 borttagen: ingången räknas
 *  som avstängd när ramen varit tyst så länge - */
/** ...men först när den legat där så länge — ett break i låten ska inte släcka showen. */
const INPUT_OFF_MS = 2000;
/** HARD INGANGSGRANS (agaren i ladan 2026-10-07: "lagsta input till analysatorn ... dar gor vi hard grans som vi kan justera. Inga
 *  starttider mm"; STANDARD 2026-10-08): analysatorns niva (frame.level) under Slackgransen (/setup) = svart,
 *  over = tant - direkt. Ingen hålltid, ingen ton in/ut, ingen gain-skalning, och gransens flank startar ingen 'ny lat'
 *  (gamla grinden med SILENCE_MS/SILENCE_RELEASE_S borttagen). Analysatorn hor fortfarande allt. */

const BEAT_ATTACK_FRAC = 0.12;
const BEAT_ATTACK_MIN_MS = 30;
const BEAT_ATTACK_MAX_MS = 70;
const BEAT_DECAY_FRAC = 0.32;
/** PRE-DIP: en kort nedgang strax FORE anslaget, sa slaget far nagot att sticka
 *  upp ur. Uttryckt i TID (andel av takten, klamd) och inte i ramar — den ska
 *  folja tempot, inte renderns takt. Djupet ar avsiktligt modest: dippen ska
 *  kannas som andning, inte som ett andra blink. */
const BEAT_PREDIP_FRAC = 0.12;
const BEAT_PREDIP_MIN_MS = 25;
const BEAT_PREDIP_MAX_MS = 60;
const BEAT_PREDIP_DEPTH = 0.35;
/** Ettan i varje fyrtakt pulserar så här mycket starkare än övriga slag.
 *  25 % är tydligt men inte ett eget effektläge. */
const BEAT_DOWNBEAT_ACCENT = 0.25;
/** PULSHALVERINGEN ÄR BORTTAGEN (ägaren i ladan 2026-11-12: 'av'): pulsen och effektklockan går på varje slag, alltid. Förr halverades
 *  de i lugna partier (frame.intensity under 0,30 i 8 s) och över 170 BPM (kunde aldrig inträffa: klockan ligger i 80-160). Utredningen
 *  (.arena/pulshalv/RAPPORT.md) visade att regeln hittade lugna partier, inte halvtakt. */
/** DMX_EFFECT_HEART: skalar effekternas EGNA hjartpuls (c.heart). 1 = som effektfilerna sager, 0 = av (A/B i ladan 09-27). */
// STANDARD 1,4 sedan 2026-10-06 (live-prov i ladan 22:41, agaren: "mycket battre knyck, satt det som standard").
// Bakgrund: nar det additiva hjartslagslyftet togs bort samma kvall foll riggens topp 5-9 % (matt med
// tools/riseProbe.mjs: mono 184 -> 168, drift 155 -> 143) och agaren laste det som "riggen ar 100 ms efter".
// Fordrojningen var MATT OFORANDRAD (170 -> 170 ms); det var styrkan som foll, inte tidpunkten. Lyftet gav bade
// ljus OCH vithet, sa att lagga tillbaka ljus hade tagit tillbaka vitheten. I stallet fordjupas effekternas EGEN
// puls: c.heart ger morkare MELLAN slagen, alltsa mer upplevd knyck utan att addera ljus och utan att rora
// kuloren - och den bor inne i effekterna, dar agarens kontrakt sager att den hor hemma.
const EFFECT_HEART = Math.max(0, Math.min(2, 1.4));
/** BASGÅNGEN I EFFEKTERNA (STANDARD 2026-11-08, ladan 11-07 'perfekt'; förr PROV DMX_BASGANG; vinnaren i dmx-arenan puls1 = a8 + a7, kontrollmängden +14,1 mot
 *  basenv: takt +29 %, koreografi +11,6 (jitter lang 33 ms), ljus -11,8 %; ägaren: 'basgång (det man dansar till) skall kännas i ögonen' +
 *  'inte mer ljus överlag'). Två delar:
 *  (a8) tryckvåg/gallopp/varannan/duell/tvilling tar slagets STYRKA ur basens kropp (ctx.bassBody = eBass), rutnätet bara VEM och NÄR; de
 *  uniforma punch/kickEnv-mattorna (lika ljus på alla lampor) borta - se effektfilerna.
 *  (a7) BASEN SPRIDS i övriga looks: EN lampa leder (förra rutans ljusaste; lika ljusa inom 5 % -> den vars tur det är, en lampa per basnot)
 *  och står kvar; de andra faller tillbaka MELLAN basslagen: k *= 1 - SPREAD_D * (1 - eBass^2) i energisteget - bara dämpning (golv 0,3,
 *  aldrig över 1, kulören orörd), uttoningen orörd. Gäller inte a8:s looks (dubbeldämpning släckte off-beat-gruppen). */
// SPREAD_D (dämpningen) ligger i heartbeat sedan ritningen steg 7b (kedjan/heartbeat.ts).
const SPREAD_SKIP = new Set(['tryckvag', 'ljudvag', 'mote', 'grannar', 'gallop', 'varannan', 'duel', 'twin', 'sangare', 'dansparet', 'minnet', 'sokljus', 'linjalen']);   // + labbets favoriter: egen rumslig figur
/** EFFEKTERNAS PULS UR BASEN (PROV 2026-11-07, ägaren: 'basgång (det man dansar till) skall kännas i ögonen' + 'granskade vi inte lågpassfilter
 *  för effektfiltret'): låst takt ger effekternas puls (c.heart/heartPulse, c.beatPulse, c.kickEnv) ur RUTNÄTET (beatFrac) och punchens per-slag-del
 *  stängs av - basgången själv når aldrig effekterna. (PROV DMX_FX_BASS/_PUNCH/_CURVE - basens kropp in i pulsen -
 *  stod på 0 = av och togs bort 11-09.)
 */
/** TVAGRUPPERINGEN vaxlar jamn/udda <-> inre/yttre per look och var 32:e slag (av-brytaren DMX_GROUP_ALT borttagen 10-10). */
/** MINIDROP-REAKTION (agaren 2026-09-12: "minidrops borde markas — effektbyte eller intensitet"): analysatorns
 *  frame.miniDropCount (monoton) ger look-byte (om looken hallits MIN_HOLD) + en kort stot pa MINI_DROP_ENV av
 *  en full drop-small (dropEnv), ingen rok, ingen blackout. */
const MINI_DROP_ENV = 0.9;   // 0,35 -> 0,9 STANDARD 2026-10-08 (agaren i ladan; lyfter bara ljusstyrkan, se dropColEnv)
/** HELA SHOWENS FÖRSPRÅNG mot musiken — hjärtslag, grid-byten, takträknare.
 *  Analysatorns eget ankare (`frame.beatPhaseMs`, förr `cfg.beat.anchorMs`) är och förblir sanningen om var
 *  slaget ligger i LJUDET; den dömer kickar och drops mot det och får aldrig
 *  förskjutas. Men LJUSET är trögare än ljudet, så allt på showsidan läser klockan
 *  som om den låg `SHOW_LEAD_MS` fram. Då kommer inte bara pulsen tidigare utan
 *  också effektbyten och takträknaren — hela riggen känns tightare, inte bara dunken.
 *  0 = allt exakt på slaget. 50 = hela showen 50 ms före.
 *  Hjärtslaget lägger dessutom till sin egen attacktid, så dess TOPP landar rätt. */
export const SHOW_LEAD_DEFAULT = 50;   // (dirigenten läser takten med samma försprång, kedjan/dirigent.ts)
/** KULÖRTONING (opt-in DMX_HUE_GLIDE_MS > 0, ägaren i ladan 10-14: "fada snyggt mellan färger hela tiden när det inte skall vara skarpt
 *  färgskifte" - "vissa gör det snyggt idag ... oftast inte huvudfärgen"). STEG 1 (effektens färg, före energin): byter en TÄND lampa kulör
 *  glider kulören runt färghjulet (kortaste vägen, aldrig mot vitt) på ~GLIDE_MS; ljusstyrkan är effektens, direkt - attacken och slagen
 *  rörs inte, och glidkulören har alltid effektens totala ljus (kanalsumman) - går det inte blir bytet skarpt. Skarpt som förr: drop- och minidrop-looken, lampa som var släckt (< 8 % av nya ljuset), vitt (mättnad < 0,5, hsvToRgb snäpper
 *  ändå) och fastLight-effekter. DMX_HUE_GLIDE_MS=0 = av (som före 10-14). */
const HUE_GLIDE_MS = 400;   // STANDARD 400 sedan 10-14 (ägaren i ladan: 'känns mer polerat nu', 'gör det till standard direkt')
/** Sentinel: pulsklockan ännu inte initierad (första framen sätter den utan tick). */
const PULSE_IDX_INIT = -2e9;
// Loudness-portens konstanter = Lotus DEFAULT_CAL (piEngine.js:166-239).
// SHAPE-SMOOTHING 25/150 -> 300/350. Ägaren i ladan 2026-09-03: ljuset flimrade på
// RÖSTEN — mid+diskant-drivningen (vikt 1.3) följde enskilda sångstavelser (~100-
// 250 ms). Långsammare smoothing gör loudness till en SEKTIONS-envelope (vers/
// refräng, sekundskala) i stället för en stavelse-följare. En refräng gasar fortf.
// upp (rise ~1-2 s > 300 ms), men syllaberna medelvärdesbildas bort.
// DMX_LIVE_LEVEL (2026-09-21): lotus nivakanal - se blocket i render(). Rattar bara for A/B.
const LEVEL_RAMP = 2, LEVEL_RAMP_FALL_S = 2;   // fullt ljus vid 2 x släckgränsen (3 x dämpade versen 40 %, 2 x 19 %, refrängen 3 %); nivån sjunker mjukt på 2 s (se RAMPEN OVANFÖR SLÄCKGRÄNSEN)
/** FULL DROP PÅ FLANKEN (STANDARD sedan 10-13 efter ägarens öga i ladan: 'droparna känns bra, på smällen'; DMX_FLANK_DROP=0 = gamla vägen. Infördes 10-12 efter ägarens 'bara var 3:e träffar rätt' och 'hellre öka gränsen till riktig drop,
 *  bara minidrops kör vidare'). Mätt (tools/dropTiming.mjs + dropTimingStat.mjs, 23 ladan-inspelningar, 141 min): analysatorns drop kräver
 *  20 dB stigning på 0,5 s och kroppen inom 3 dB från toppen -> den fyrar på DJUPA HACK som återhämtar sig (sidechain-pump, 1 s-avbrott,
 *  ett pumpslag sekunder efter att takten kommit tillbaka: edgeAgo 13 653 ms), sent på flanken (stigningen når 20 dB först vid toppen) och
 *  missar drops efter halvtyst break (12-15 dB lyft). Showens drops: 15/46 rätt (33 %), 11 sena, 17 utan baslyft.
 *  HÄR: motorn själv på frame.bodyDb. Riktig drop = baskroppen (toppen över FLANK_HOLD_S, så pumpande bas räknas som närvarande) har legat
 *  >= FLANK_GONE_DB under taket i >= FLANK_BREAK_S, och fyrar på FLANKEN: när kroppen (60 ms) går upp till taket - FLANK_LAND_DB med
 *  >= FLANK_RISE_DB stigning på 0,5 s. Analysatorns drop utan egen flank (inom 2 s) blir minidrop. Bänk: 55 drops (0,39/min), 96 % på
 *  ihållande baslyft, 43 rätt / 6 sena / 4 tidiga (<= 54 ms) / 2 falska, fördröjning p50 24 ms (var 91). Tidsbaserat (render går 200 Hz live, 40 Hz i bänken). */
// (FLANK_* - flankens trösklar - flyttade till analysatorn 11-09, a3: EN dropdetektor, frame.dropCount; se analyser.ts FLANK_GONE_DB)
/** KORT BREAK MED STOR SMÄLL (opt-in DMX_FLANK_SHORT_S > 0, natt 10-15 ur ägarens 13 markeringar 10-14: 5 av 8 'Drop!' låg på
 *  analysatorns drop efter bara 1,1-2,0 s basbreak (en takt) med 26-46 dB stigning - 4 s-kravet gjorde dem till minidrop). Ett kortare
 *  break räcker när breaket är minst FLANK_SHORT_RISE_DB under taket (taket - lägsta kroppen 0,5 s; inte stigningen vid korsningen, som
 *  beror på renderstegets översläng - live 200 Hz ger mindre än bänkens 40 Hz, mätfälla 46). 0 = av (som före). */
/** LÅTSTART ÄR INGEN DROP (ladan 10-30: 'den gör nästan alltid en drop när ny låt börjar'): har hela ljudet (frame.level) varit nere på
 *  brusgolvet någon gång i breaket är det en låtlucka/paus, inte ett basbreak - ingen drop. Bänken 10-11 (70 flank-drops): golvet 0,003 i 5,
 *  därefter >= 0,007 (riktiga break har kvar resten av musiken). 'Nära släckgränsen' (2 x 0,015) tog bort 43/64 - för grovt. */
// (SHOW_DROP_GAP_MS 12 s i analysatorn sedan 11-09: flank inom spärren = frame.dropSpaced)
/** ENERGIN (agarens modell, STANDARD 2026-10-08 i ladan: "mycket battre nu"): ingangens VOLYM (frame.levelVU, ~200 ms) i dB i ett
 *  FOLJANDE FONSTER - topp: direkt upp, glider ner; botten: direkt ner, glider upp, tidskonstant E_WIN_S, minst E_MIN_DB brett - sa hela
 *  0..1 anvands oavsett lat och mixerniva. Direkt upp, E_RELEASE_MS ner, upphojd till E_CURVE (ogat ar logaritmiskt), och blir EN
 *  dampningsfaktor 0..1 pa effektens RGB - aldrig over 1 (effekten styr max). Drop slapper dampningen. Slackgransen galler for tystnad.
 *  Ersatte 10-08: sektionsenergin (frame.intensity, for trog: "svanger lite och ratt morkt") och en fast fullniva (passade aldrig).
 *  10-12: ljuset drivs av BASENERGIN (se B_CURVE). Volymfonstret (eSm, E_WIN_S 10 s, E_MIN_DB 4, tystnad raknades inte) stod kvar bara
 *  i felsokningsloggen och ar borttaget 11-29 (motorn raknar ingen latinformation; analysatorn ger basen). */
// (värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
/** ENERGIN AGER SPANNET (opt-in DMX_E_NORM_S, ladan 2026-10-09: "mycket mer dynamik i energi-lagret ... jobba mellan 1-95 %"). MATT pa
 *  ladans inspelningar: vid full energi lyste riggen bara ~20 % - effekternas egen niva efter gamman 2,2 (v 0,5 -> 22 %) och monster med
 *  slackta lampor - sa energin (som bara far sanka) hade 5 -> 20 % att jobba med, ~2 steg. Med E_NORM_S > 0 skalas effektens bild sa
 *  dess TOPP (alla lampor, foljd med direkt upp och avklingning E_NORM_S) blir 100 %: slagpulser och skillnad mellan lampor finns kvar,
 *  kuloren bevaras (alla kanaler lika), och energin ger sedan hela spannet golv+1..95 %. Hogst x E_NORM_MAX. 0 = av.
 *  OBS: detta LYFTER effektens niva (agarens regel 1) - darfor bara som prov, agaren avgor i ladan. */
const E_NORM_S = 2;   // 0 -> 2 (ladan 10-09, standard 10-10)
const E_NORM_MAX = 6;
/** ENERGIN I DMX-PROCENT (ladan 2026-10-09, STANDARD 10-10). Energin multiplicerades FORE utgangens gamma (2,2), sa kurvan blev i
 *  praktiken e^(E_CURVE x 2,2) = e^6,6 med kurva 3: energi 0,9 -> ~50 % ljus, 0,7 -> 10 %. Med E_LIN tas gamman ut ur dampningen
 *  (output.ts lampLevel: md^(1/lampans gamma) fore gamman) - e^E_CURVE blir rak andel av DMX-utgangen. */
/** GRUNDNIVA MELLAN SLAGEN (opt-in DMX_FX_FLOOR 0..0,8, ladan 2026-10-09: "hoj grundnivan mellan slagen sa pulsen blir grundare").
 *  En TAND lampa (effektens starkaste kanal > 0) lyfts mot golvet: m' = m + FLOOR x (1 - m) x min(1, m / 0,1) - kulorens forhallanden
 *  bevaras, en slackt lampa forblir slackt (agaren: "dom far garna slackas om effekten vill det"), och lyftet rampar in under 10 % sa
 *  en lampa som tonar ut inte hoppar. Lagt efter E_NORM (effektens topp = 1). 0 = av. */
const FX_FLOOR = 0.6;   // 0 -> 0,6 (ladan 10-09, standard 10-10)
// (DMX_DIM_PULS - dimmern pa fullt - forkastad i ogat 10-09, borttagen 10-10.)
/** ENERGINS TOPP (DMX_E_TOP 0,5..1, ladan 2026-10-09: "dra upp till 95 % sa energi har nagot att dampa"). Fonstrets tak foljer varje
 *  enskild ljudtopp direkt, sa ett vanligt starkt parti lag pa e ~0,9 - med kurva 7 bara ~50 % ljus. e / E_TOP (klampat till 1): starka
 *  partier nar full energi (= effektens 95 %), och kurvan dampar allt under. 1 = som forr. */
// (värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
/** BASENERGIN (ägaren 10-12: "följa basgången mer än diskant. Samma känsla som man får i magen av en sub vill jag ha i ögonen av ljuset.
 *  De får gärna svänga mycket, bara att sänka taket beroende på var i låten man är" + "kör inte energilagret på två ställen - då dämpas
 *  allt bara"). MÄTNINGEN LIGGER I ANALYSATORN sedan arenan basenergi 11-11 (frame.bassEnergy/bassEnergyShort: bastrycket med slaget som tidsenhet;
 *  analyser.ts bassEnergyStep = basens nivå mot frasens/taktens tak över ett fast dB-spann) - här LJUSETS FORM: pulsens dal (B_LO_S,
 *  B_MIN_SPAN: följer FÄLTET direkt ner och är tillbaka på B_LO_S, så varje bastryck svänger från sin egen dal - hur fort ljuset släpper
 *  efter ett slag; fade-down låst: aldrig under 0,25 s), E_TOP, uttoningen och kurvan. Förr ett eget fönster här: topp direkt upp, glider ner på E_WIN_S; dal
 *  direkt ner, glider upp på B_LO_S (1 s) - energin följer bastrycken och basgången över hela skalan i stället för att parkera högt i en
 *  tät refräng. Minst B_MIN_DB brett, E_TOP, upp direkt / ner E_RELEASE_MS (uttoningen som förr), upphöjd till B_CURVE (3; förr E_CURVE
 *  10 = nästan av/på). Golvet = "Lägsta nivå" (cfg.energyFloor). Sektionen sätter bara TAKET (secCeil), effekten mönstret, drops och
 *  minidrops lyfter. ERSATTE (bänk tools/energiMatt.mjs, 23 ladan-filer): konsertgolvet 0,4, refränggolvet 0,8, buildladdningen och
 *  TIER_OPEN (golv som gjorde energin verkningslös), taktdippen KICK_E/KICK_E_HIGH på kickEnv (dubbel kickmodulering ovanpå effektens
 *  egen c.heart), SPOT-regeln och UNIFORM:s ovalda par (förbivägar runt energin). */
// (värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
/** PARTIET DÄMPAR NIVÅN (arenan basenergi 11-11, a4:s del i fusionen; ägaren 10-12: "sänka taket beroende på var i låten man är"):
 *  analysatorn mäter frame.bassLevel = partiets bastak mot refrängens (1 i refrängen, 0,5 = 6 dB under). Ljuset x (1 - B_PART_DIM x
 *  (1 - bassLevel)): en vers med svagare bas lyser svagare med samma relativa slag. 0 = varje parti fyller skalan (som förr). Nivån
 *  byts bara MELLAN pulserna (eBass under B_PART_AT) - ett byte mitt i en puls flyttar ljusets topp. Dropläget dämpar inte. */
// (värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
/** LJUSETS SPANN (arenan basenergi 11-11, fusionen): analysatorn mäter basens nivå över BASS_SPAN_DB (36 dB) under taket; ljuset använder
 *  de översta B_SPAN_DB. 24 = bäst i bänken och på kontrollmängden (+3,4 / +3,3) men riggen mörknar i baslösa partier (megamix släckt
 *  +1,6 pe); 36 = robustare (+1,9 / +1,5). Låst till 24 sedan 12-14 (provratten DMX_B_SPAN_DB är borta; ögonprovet mot 36 kräver en kodändring här). */
const B_SPAN_K = BASS_SPAN_DB / B_SPAN_DB;
// (värdet ligger i kedjan/energi.ts sedan 12-20: räkningen är delad med lotus)
/* (LAMPKONTRAKTET 2026-11-08: motorn räknar i ANDEL AV LAMPANS LJUS och output.ts översätter per lampa - energins DMX-procent
 *  lampLevel(fx, md), golvet mot strobe LampGuard (uttoningen och minsta på-tiden är heartbeat: kedjan/heartbeat.ts), minsta tända nivå keepLit(fx), kulörtoningens ljus
 *  sameLight(fx). Ingen gamma här - se output.ts.) */
// LOGGEN: index.ts tystar console.log vid start. Periodiska diagnosrader byggs da inte alls (skrapjakten 10-01).
// (brytaren under drift: quiet.ts / PUT /api/debug/verbose)
// SKRAPJAKTEN 10-01 (render 200 Hz): hjalpare och konstanter som forr skapades PER RENDER (closures, objektliteraler) ligger
// har en gang. Samma varden, samma ordning - bara utan allokering i render-loopen.
const BAND_IDX = { bass: 0, mid: 1, treble: 2, kick: 3, low: 4 } as const;
const clamp255 = (x: number) => x < 0 ? 0 : x > 255 ? 255 : Math.round(x);
const drivesHas = (drives: readonly ChannelRole[] | undefined, r: ChannelRole) => drives ? drives.includes(r) : false;
const exactHas = (effect: { exact?: readonly ChannelRole[] } | undefined, r: ChannelRole) => !!effect?.exact?.includes(r);

export class EffectEngine {
  /** Ljuset som render lämnar till motorn (samma objekt varje ruta). */
  readonly ljus = new DmxLjus();
  /** Utjamnad tilltro till takten (0..1) — styr beatPulse-djupet. */
  /** Showens försprång i ms — läses ur config varje frame så ratten biter live. */
  /** Försprånget räknas mot rutnätet; effektklockan ligger GRID_EARLY_MS före vikningstoppen (beatClock.ts) -> lika mycket kortare. */
  private get showLead(): number { return (this.cfg.showLeadMs ?? SHOW_LEAD_DEFAULT) - GRID_EARLY_MS; }
  private beatTrust = 0;
  // SKRAPJAKTEN 10-01: objekt/arrayer som render() fyller i stallet for att skapa nya varje ruta (200 Hz). Lases bara synkront.
  /** Effekternas önskemål om specialkanaler den här rutan (0..1), högsta bland lamporna. renderLamps samlar, stepSpecial läser. */
  private lage: DmxInfo["lage"] = new Float64Array(0); private hog = this.lage; private granne = this.lage;   // placeringen (info.lage, hog, granne)
  private lampor: DmxInfo["lampor"] = [];   // rutans lampor i riggens ordning (info.lampor), satt först i render
  private onskat: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  private specBuf: SpecialtyValues = { hazer: 0, uv: 0, blinder: 0, strobe: 0, laser: 0, co2: 0 };
  /** EDGE-SÄKER KICK. frame.kick är en enframs-boolean på analysatorns 375 Hz
   *  medan render kör 100 Hz → en direkt läsning missar ~73 % av kickarna.
   *  Räknaren (info.kicks) matas i INPUT (kedjan/input.ts kick, 375 Hz) och konsumeras som en flank i
   *  render — samma monotona mönster som frame.dropCount. */
  private lastKickSeen = 0;
  private showTime = 0;      // ackumulerad "show-tid" — accelererar under uppbyggnaden (riser)
  private lastKickBoost = 0;
     // lotus-porten (se LOCK_BEATS)
  private showVel = 0;       // extra show-tids-hastighet från bastransienter (akustisk tröghet)
  /** Chase mode: fixture-index of the currently lit head. Advanced on kick and slow-time. */
  private chasePos = 0;
  private chaseDir = 1;
  private lastChaseAdvance = 0;
  /** Beat clock: last whole-beat index seen (för beatTick-flanken). */
  private lastBeatIdx = -1;
  /** Takt-räknare som effekterna ser (beatIdx): stegar på grid-slaget när BPM är
   *  låst, annars på verkliga kicks → grid-effekter fryser aldrig utan BPM-lås. */
  private beatCounter = 0; private gridCounting = false; private gridK = 0;   // EN TAKTRÄKNARE (r0): räknaren följer rutnätets index
  /** Monoton pulsklocka (rotfix mot hjärtslags-fladder): pulsens index och paritet
   *  får bara gå framåt, och tSince hålls icke-avtagande inom en puls, så PLL:ens
   *  fasrättningar inte kan re-attackera eller flippa pariteten mitt i ett slag. */
  private lastPulseIdx = PULSE_IDX_INIT;
  /** PULSENS SLAGSTART (12-19): klockans slag med takt, kickens utan, förskjutningen glider över 5 slag (kedjan/slagstart.ts). */
  private readonly slag = new Slagstart();
  private pulseFloorMs = 0;

  /** Drops mode: per-lamp fire time + hue; advanced on each beat/kick. */
  private dropPos = 0;
  private dropSector = 0;
  private dropCount = 0;
  private lastDropAdvance = 0;
  private dropFired: number[] = [];
  private dropHue: number[] = [];
  /** Wave mode: integrated phase — speed may vary per frame without the
   *  wave jumping (t*speed would re-scale all elapsed time on every change). */
  private wavePhase = 0;
  private stegIdx = 0; private stegK = 0; private stegHalv = false;   // FART PER PARTI: effekternas stegräknare (se render)
  /** STEG 1 forts. - EFFEKTENS NIVA (agaren 2026-10-10: "gor sa effekterna kor ratt"). Delen av effektens ljus som ar gemensam for alla
   *  effekter: (a) DROP-LOOKEN - kolsvart i den dramaturgiska tystnaden fore smallen (blackout), och vid full drop blandas drops-effektens
   *  dropfarg per lampa + vit karna i toppen in med dropColEnv; (b) topp-normering - effektens topp over lamporna (foljd E_NORM_S) blir
   *  100 %; (c) grundniva FX_FLOOR for tanda lampor (slackt forblir slackt); (d) minidrop/nastan-drop lyfter mot fullt med kuloren kvar. */
  /** KULÖRTONING (se HUE_GLIDE_MS): rgb skrivs om på plats; skarp = byt direkt. */
  /** FÄRGBUFFERT PER LAMPA (10-16, GC-jakten): effektens färg kopieras till lampans egen array, så resten av kedjan (effektNiva,
   *  kulörtoningen, energin, uttoningen) muterar en och samma sorts array (inga 'wrong map'-deopt av blandade array-sorter) och
   *  effekternas returvärden (färgringen i color.ts) aldrig muteras eller sparas av motorn. */
  private lampRgb: [number, number, number][] = Array.from({ length: 64 }, () => [0.5, 0.5, 0.5] as [number, number, number]);
  private lampColor(i: number, src: [number, number, number]): [number, number, number] {
    const o = this.lampRgb[i]; o[0] = src[0]; o[1] = src[1]; o[2] = src[2]; return o;
  }
  private hueGlide(i: number, rgb: [number, number, number], skarp: boolean): void {
    const dtSec = this.rDt;
    const r = rgb[0], g = rgb[1], b = rgb[2], v = r > g ? (r > b ? r : b) : (g > b ? g : b), mn = r < g ? (r < b ? r : b) : (g < b ? g : b);
    const prevV = this.glV[i]; this.glV[i] = v;
    if (v <= 0) return;
    if (v - mn < 0.5 * v) { this.glOn[i] = 0; return; }   // vitt/omättat: som förr
    const d = v - mn; let h = r === v ? (g - b) / d : g === v ? 2 + (b - r) / d : 4 + (r - g) / d; h = ((h / 6) % 1 + 1) % 1;
    if (skarp || !this.glOn[i] || prevV < 0.08 * v) { this.glH[i] = h; this.glOn[i] = 1; return; }
    let dh = h - this.glH[i]; if (dh > 0.5) dh -= 1; else if (dh < -0.5) dh += 1;
    if (Math.abs(dh) < 0.002) { this.glH[i] = h; return; }   // framme: effektens egen färg, orörd
    this.glH[i] = ((this.glH[i] + dh * (1 - Math.exp(-dtSec / (HUE_GLIDE_MS / 3000)))) % 1 + 1) % 1;
    // SAMMA LJUS SOM EFFEKTEN (ägaren 10-14: 'i en effekt påverkade den även energin ... fade är bara när det går'): glidkulören skalas
    // till effektens kanalsumma efter gamman (det lamporna faktiskt lyser); skulle någon kanal då gå över effektens starkaste kanal går det inte -> skarpt byte som förr.
    if (!sameLight(this.lampor[i], rgb, hsvToRgb(this.glH[i], 1, v))) this.glH[i] = h;   // samma ljus på lampan (output.ts), annars skarpt
  }

  private effektNiva(rgb: [number, number, number], ctx: EffectContext, toggle = false): [number, number, number] {
    // (LAMPTRAPPAN borttagen 2026-11-08, ägaren i ladan: 'Bara effekten får som den vill och vi inte gör något annat' - motorn tvingade
    //  ett lamppar till 0 i low/intro för icke-sparsamma effekter. Dirigentens val av sparsamma looks finns kvar; släcka gör bara effekten.)
    let m = rgb[0] > rgb[1] ? (rgb[0] > rgb[2] ? rgb[0] : rgb[2]) : (rgb[1] > rgb[2] ? rgb[1] : rgb[2]);
    if (m > this.fxPeakNow) this.fxPeakNow = m;
    if (E_NORM_S > 0) { const n = this.fxNorm; rgb[0] = Math.min(1, rgb[0] * n); rgb[1] = Math.min(1, rgb[1] * n); rgb[2] = Math.min(1, rgb[2] * n); m = Math.min(1, m * n); }
    // TOGGLE-EFFEKTER UTAN GRUNDNIVA (ladan 10-10, agaren: parvisa effekter i takt syns inte): golvet lyfte 'av'-gruppen till ~55 % -
    // parbanken (tools/pairBench.mjs) matte kontrast (max-min)/max 0,03-0,12. Den morka gruppen i en toggle-effekt ska vara mork.
    if (FX_FLOOR > 0 && !toggle && m > 0.001 && m < 1) { const k = (m + FX_FLOOR * (1 - m) * Math.min(1, m / 0.1)) / m; rgb[0] *= k; rgb[1] *= k; rgb[2] *= k; m *= k; }
    const liftK = this.dropEnv - this.dropColEnv;   // minidrop/nastan-drop: ljusstyrka mot fullt, kuloren kvar
    if (liftK > 0.005 && m > 0.002 && m < 1) { const g = 1 + (1 / m - 1) * liftK; rgb[0] *= g; rgb[1] *= g; rgb[2] *= g; }
    // MINIDROPEN TÄNDER BARA DE AKTIVA LAMPORNA TILL FULLT (ägaren i ladan 11-01: 'tänder alla aktiva lampor till fullt istället för att köra
    // de lika - känns inte naturligt när den hoppar till och sen tillbaka'): liftK ovan lyfter de tända lamporna mot fullt i sin egen kulör,
    // släckta förblir släckta och mönstret står kvar. (Förr 10-13: alla lampor kopierade den tända lampans kulör, miniColEnv.)
    if (this.dropColEnv > 0.005) this.dropFarg(rgb, ctx.idx);
    return rgb;
  }
  /** FULL DROP: dropfärg per lampa och vit kärna i toppen (ägaren 10-08), blandas in med dropColEnv. Gäller alla lampor, också de som står still (scenicAnchor). */
  private dropFarg(rgb: [number, number, number], idx: number): void {
    const d = hsvToRgb(familySector(this.dropSector + idx) / 6, 1, 1), vit = Math.max(0, (this.dropColEnv - 0.6) / 0.4), k = this.dropColEnv;
    for (let c = 0; c < 3; c++) rgb[c] += ((d[c] + (1 - d[c]) * vit) - rgb[c]) * k;
  }
  /** RÅ DATA I EFFEKTDELEN (effects/radata.ts, ritningen steg 9): audio, basgolvet och punchen, banden, gravitationen, glittret. */
  private rd = new RaData();
  private rok = new Rok();   // rökbeslutets nyckelknippor (rok.ts); maskinens gränser i output (kedjan/output.ts RokMaskin)
   private tickNow = false; private rNowP = 0; private rNowWall = 0; private rDt = 0; private rDtT = 0; private rBeatMs = 0; private rBeatEnv = 0; private rMd = 0; private rT = 0; private rAnchorHue = 0; private rDrive = 0; private rInputGate = 0;   // RUTANS TAL (se EN KLOCKA PER RUTA): fält i stället för argument - ett decimaltal som skickas till en metod packas in (GC-jakten 10-16)
  private secCeil = 1; private histAt = -1e12; private rampLvl = 0; private levelRamp = 1; buildProg = 0;   // BUILD SOM HÅLLER OCH LANDAR
  private miniColEnv = 0;   // MINIDROPS SOM SHOW: minidropens kulör (minidropens fönster är dirigentens, kedjan/dirigent.ts)
  private dropEnv = 0;           // drop-envelope: full attack → håll → mjuk fade
  private dropColEnv = 0;        // BARA full drop: dropfarg + vit karna (minidrop/nastan-drop lyfter bara ljusstyrkan)
  eSimple = 0; private eBass = 0; private readonly energi = new Energi(B_SPAN_K); private fxPeak = 0; private fxPeakNow = 0; private fxNorm = 1; private spreadM0 = new Float64Array(64);   // ENERGIN (se B_CURVE); spreadM0 = BASGANG
  private belowSince = 0;   // tystnadsgrindens klocka (glitter-enveloperna och punchen ligger i effektdelen, effects/radata.ts)
  private glH = new Float32Array(64); private glV = new Float32Array(64); private glOn = new Uint8Array(64);   // KULÖRTONING per lampa (visad kulör, förra ljuset)
  private readonly ram = new EffektRam<Mode>(undefined, 0.001);   // ÖVERTONING MELLAN EFFEKTER: effektramen (se stegets kommentar vid EFFECT_MAP.get); en utgående look under 0,1 % släpps
  private blackOn = new Uint8Array(64); private blackAt = new Float64Array(64);   // uttryckligt svart per lampa (se SVART = SLÄCKT)
  // TERMISK BUDGET. En fast cooldown vet inte skillnad på en 0.5s-puff och en
  // 3s-puff — den räknar TIDEN MELLAN, inte ARBETET. Ibiza LSM1500PRO orkar
  // 40–50 s sammanhängande rök innan värmeblocket måste hämta igen, så vi för
  // ett värmekonto i millisekunder: det fylls medan den rökar och rinner av i
  // vila. Då kostar en lång puff mer än en kort, precis som i fysiken.
                                                   // → 1 s rök ≈ 6,7 s återhämtning
                                 // (själva starttiden bor i cfg.fog.warmStartMs → överlever omstart)
  // NOVELTY-UPPBYGGNADS-DETEKTOR: spektral novelty leder dropen (mätt validerat).
  // (DRAMATURGI UR LÅTMINNET - mem*-fälten - borttagen 11-09: latminnet togs ur driften 09-23 och fälten sattes aldrig.)
  /**
   * LÅTSTART: tona in, och tig om drops.
   * En låt börjar aldrig i fullt ljus — introt är låtens tystaste parti och
   * publiken ska mötas av något som växer, inte av en vägg. Och en "drop" i de
   * första sekunderna är nästan alltid att LJUDET slogs på, inte att musiken
   * gjorde något: nivån går från noll till full på ett ögonblick, vilket är
   * exakt vad en drop-detektor letar efter.
   * (songStartAt/noteSongStart/START_DROP_MUTE_MS och DMX_DROP_SONG_HOLD_S borttagna 10-16: noteSongStart anropades aldrig, spärren var
   *  standard 0 - ägaren 10-11 'inga timrar på riktig drop'.)
   */



  // (GRAVITATIONS-VU:n - gravLevel, gravVel, gravPeak - ligger i effektdelen sedan ritningen steg 9, effects/radata.ts.)
  /** Silence gate: fade the whole rig to black when no music plays. */
  private inputLowSince = 0;     // väggklocka: sedan när nivån legat under gränsen
  private inputOff = false;      // ingången bedöms avstängd → riggen mörk
  private moment = new MomentLayer(); private rMw = 0;   // BRÖLLOPSLÄGET (moment.ts): stundens vikt denna ruta, 0 = fest orörd
  private silenceGate = 1;
  /** Hur länge riggen varit mörk av tystnad (ms sedan nivån föll under släckgränsen och grinden stängt), 0 = inte mörk. Läses av
   *  gcDark.ts efter sändningen - påverkar inte ljuset. (10-18) */
  darkForMs(): number { return this.inputOff ? 1e9 : this.silenceGate === 0 && this.belowSince > 0 ? performance.now() - this.belowSince : 0; }
  private lowLogAt = 0;
  /** LEVER MEN HÖR INGENTING. Utan den här signalen ser "aux-kabeln sitter inte
   *  i" exakt likadant ut som "strömmen är av" och "säkringen gick": svart. Den
   *  som slår på lådan 22:00 står ensam bakom disken utan laptop — riggen är den
   *  enda skärm som finns, och den måste kunna säga tre olika saker.
   *  Ej opt-in: ett grundbeteende, inte en inställning man kan råka slå av. */
  private static readonly ANCHOR_MODES = new Set<Mode>(["party", "snap", "bounce", "chase", "wave"]);
                                                   // någon minut. 90 s utan EN enda
                                                   // transient betyder att vi inte
                                                   // hör källan, inte att det är tyst.
  /** Output ballistics: per-channel soft ~25ms attack + exponential decay — the
   *  eye sees a fast rise and a soft fall (~0.1–0.4 s), whatever the modes do. */
  private activeMode: Mode = "smart";

  // Pre-allokerad kontext för noll-allokering i render-loopen
  private ctx: EffectContext = {
    cfg: null as any, frame: null as any, t: 0, idx: 0, lamp: 0, pos: 0.5, ipos: 0.5, hog: 0.5, granne: 0.5, grannar: 1, count: 0, want: {},
    audio: 0, kickEnv: 0, bassBody: 0, trebleEnv: 0, airEnv: 0, punch: 0, dropEnv: 0, band: 0, gravLevel: 0, gravPeak: 0, drum: null as any, expectHighInMs: -1, levelVsHighDb: 0, section: 'intro', sectionAgeMs: 0, sectionIndex: 0, sectionEntry: 0, sectionTier: 1, repeatSim: 0,
    sectionBars: 0, bassline: 0, bassNoteIdx: 0, bassNoteAge: 9,
    beatIdx: 0, hueIdx: 0, beatFrac: 0, beatPulse: 0, beatHit: false, hasBeat: false,
    wavePhase: 0, buildUp: 0, phaseSpread: 0, punchFloor: 0, chasePos: 0,
    dropFired: this.dropFired, dropHue: this.dropHue, now: 0,
    mixedSector,
    group: 0, grouping: 'varannan',
    heartPulse: 0,
    heart: (depth: number) => { const d = depth * EFFECT_HEART; return 1 - d + d * this.ctx.heartPulse; },
    mclk: (beatsPerStep: number, secPerStep: number) =>
      this.ctx.hasBeat ? Math.floor(this.ctx.beatIdx / beatsPerStep) : Math.floor(this.ctx.t / secPerStep),
    shaped: (floor: number, x: number) => {
      const dyn = Math.max(0, Math.min(1, this.ctx.cfg.dynamics ?? 0.6));
      const f = floor * (1 - dyn);
      return Math.min(1, f + (1 - f) * Math.pow(Math.max(0, Math.min(1, x)), 1 + dyn * 1.2));
    },
    // MATTNADSGOLV (2026-10-06, DMX_SAT_FLOOR). Nio effekter uttrycker sin ACCENT genom att dra ner
    // mattnaden - `c.hsv(hue, 1 - traff, v)` = "blixtra till vitt pa traffen". Accenten laser da som VITT i
    // stallet for som farg, och darmed ser effekterna likadana ut pa riggen (agaren 2026-10-06: "den tander
    // nastan alltid alla RGB-dioderna"). MATT utan lyftet: tyngdlyft mattnad 0,03, tick 0,17, backbeat 0,32,
    // viska 0,31, party 0,32, stegring 0,31 - dvs nastan vitt.
    // Golvet satter en undre grans pa mattnaden i EN punkt, sa alla effekter trafas likformigt och ratten kan
    // provas live. 0 = som forr. Varden > 0 later accenten finnas kvar men behalla kuloren; ljusstyrkan rors
    // inte (v gar oforandrat vidare).
    hsv: hsvFx,   // effekternas färg (color.ts hsv, med mättnadsgolvet) - effekterna importerar den direkt (se color.ts)
  };


  /** Den effekt som faktiskt renderas just nu (dirigentens val, DmxVal.effekt). */
  getActiveMode(): Mode { return this.activeMode; }

  // (Rökmaskinens tillstånd för UI:t och servicenollningen ligger i output sedan ritningen steg 6: kedjan/output.ts DmxOutput.getFogStatus/resetFogService.)
  private v!: DmxVal;   // RUTANS VAL (dirigenten, ritningen steg 8): satt först i render, läst av stegen nedan
  // (FULL DROP PÅ FLANKEN - flankStep - flyttad till analysatorn 11-09, a3: EN dropdetektor, frame.dropCount/dropDemoted/dropSpaced.)

  constructor(readonly cfg: EngineConfig) { doubleFields(this); doubleFields(this.ctx); doubleFields(this.onskat); this.ljus.rgb = this.lampRgb; this.ljus.specialty = this.specBuf; doubleFields(this.ljus); }   // cfg läsbar för motorns block (kedjan/skal.ts)

  /** AKUSTISK TRÖGHET: varje bastransient (kick) knuffar show-tiden framåt. Kicken samlas i INPUT (kedjan/input.ts kick, 375 Hz så
   *  inga slag missas) och kommer i rutans information: info.kicks (räknaren) och info.kickPuff (styrkorna sedan förra rutan).
   *  strength ~0.4..1.0 (skalas av basens styrka). Friktionen i render() bromsar. */


  /** TAKTKLOCKAN: hjärtslagets puls, halvering, beatTick (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning). */
  private stepBeatClock(beat: Frame): void {   // takten ur ramen (ritningen steg 4)
    const beatMs = this.rBeatMs, nowWall = this.rNowWall, _dtT = this.rDtT;
    let beatEnv = 0, beatTick = false;
    if (beatLocked(beat)) {   // EN PULSKURVA (r0, a6): samma grind som beatIndex/beatPhase och beatPulse/heartPulse - förr bpm > 40, så vid tillit < 0,20 frös beatEnv på ett golv
      const now2 = nowWall;
      const beatIdx = beatIndex(beat, now2 + this.showLead);   // takträknaren stegar lika tidigt
      const pulseMs = beatMs;
      // HJÄRTSLAG: ATTACK → FADEOUT → VILA.
      // Förr: Math.pow(1 - phase, 2) — ljuset hoppade till fullt på NOLL ms vid varje
      // slag och sjönk sedan hela takten igenom. Ett steg utan attack läses som blixt,
      // och utan vila mellan slagen blir riggen aldrig stilla: MÄTT 2026-08-07 upplevdes
      // det som stroboskop i låtens lugna partier. Nu en kort men verklig attack, en
      // exponentiell utklingning och tystnad tills nästa slag — samma puls, annan form.
      const atk = Math.max(BEAT_ATTACK_MIN_MS, Math.min(BEAT_ATTACK_MAX_MS, pulseMs * BEAT_ATTACK_FRAC));
      // ATTACKEN BÖRJAR FÖRE SLAGET SÅ TOPPEN LANDAR PÅ DET.
      // MÄTT 2026-08-08 på DMX-utgången: ljuset kulminerade vid fas 0,10 av takten,
      // alltså ~48 ms EFTER slaget — attacken startade på slaget och behövde sin
      // uppgångstid. Genom att flytta fram fasen med exakt attackens längd börjar
      // uppgången `atk` ms före slaget och toppen sammanfaller med det. Samma tanke
      // som REPLAY_LEAD_MS för minnet: ljus är trögare än ljud.
      // Försprånget = attackens längd: klockan ger fasen som om vi låg `atk` ms fram.
      // Vid halvering läggs ett helt slag på när vi står på ett ODDA index, så pulsen
      // löper obrutet över de två slagen och startar alltid på ett jämnt index.
      // Pariteten MÅSTE läsas med SAMMA försprång som fasen (atk + showLead), annars
      // wrappar fasen till nästa slag innan takträknaren stegar → varannan puls blev
      // dubbelt lång och varannan kapad precis vid slaggränsen.
      // MONOTON PULSKLOCKA — ROTORSAK till fladdret. PLL:en rättar anchorMs/bpm varje
      // frame, så den råa fasen kan hoppa BAKÅT (beatEnv re-attackerar) och pulseIdx-
      // pariteten kan FLIPPA (tSince hoppar ett helt beatMs) → två toppar tätt = fladder
      // (ägaren 2026-09-02, kvar även med lågpasset borta → koden, inte insignalen).
      // Fix: räkna pulsens index/paritet monotont (bara framåt, som beatTick redan gör
      // för grid-effekterna) och håll tSince icke-avtagande inom en puls. Nollas när en
      // NY puls börjar. pulseIdx och fasen delar försprång (atk+showLead), så de wrappar
      // i samma frame → golvet nollas exakt när fasen är ~0 = frisk attack.
      const pulseIdx = beatIndex(beat, now2 + atk + this.showLead);
      if (this.lastPulseIdx === PULSE_IDX_INIT) this.lastPulseIdx = pulseIdx;
      if (pulseIdx > this.lastPulseIdx) {
        this.lastPulseIdx = pulseIdx;
        this.pulseFloorMs = 0;      // ny puls: frisk attack
      } else if (pulseIdx < this.lastPulseIdx) {
        this.lastPulseIdx = pulseIdx;                                              // följ bakåt tyst, rör inte pulsen
      }
      let tSince = beatPhase(beat, now2, atk + this.showLead) * beatMs;
      if (tSince < this.pulseFloorMs) tSince = this.pulseFloorMs; else this.pulseFloorMs = tSince;
      const dec = pulseMs * BEAT_DECAY_FRAC;
      beatEnv = tSince < atk ? tSince / atk : Math.exp(-(tSince - atk) / dec);
      // PRE-DIP: en inandning strax FÖRE anslaget.
      // Ögat läser kontrast, inte absolut nivå. Att sänka ljuset en aning precis
      // innan slaget gör att samma topp känns hårdare — utan att toppen höjs, och
      // därmed utan att riggen blir ljusare eller tröttare att titta på.
      // Idén är hämtad från Song Studio-poleringen i det andra projektet
      // (PREDIP_FRAMES/PREDIP_DEPTH); här uttryckt i tid i stället för ramar, så
      // den följer tempot i stället för renderns takt.
      // Dippen ligger i slutet av takten — alltså precis före nästa attack, som ju
      // startar `atk` ms innan slaget. Envelopen får gå NEGATIV: den är ett
      // 0..1-mått som skalas mot pulsdjupet, så negativa värden betyder mörkare
      // än pulsens eget golv. Slutmultiplikatorn klamras separat.
      const dipMs = Math.max(BEAT_PREDIP_MIN_MS, Math.min(BEAT_PREDIP_MAX_MS, pulseMs * BEAT_PREDIP_FRAC));
      const dipStart = pulseMs - dipMs;
      if (tSince > dipStart) {
        const w = (tSince - dipStart) / dipMs;         // 0 → 1 fram mot anslaget
        beatEnv -= BEAT_PREDIP_DEPTH * w * w;          // kvadratisk: mjuk in, tydlig ut
      }
      // BARA FRAMÅT. Villkoret var `!==`, som fyrade på VARJE förändring — även
      // bakåt. PLL:en justerar anchorMs och bpm kontinuerligt i båda riktningar,
      // så nära en taktgräns dittrade index 132 → 131 → 132 och gav TRE slag där
      // ett fanns. MÄTT: 150 beatTick/min vid BPM 132 (+14 %). Eftersom beatTick
      // driver beatHit, som driver varje grid-effekt, gick hela riggen ur takt.
      // Backar ankaret följer vi med i tysthet men utan att räkna ett slag.
      if (beatIdx > this.lastBeatIdx) { this.lastBeatIdx = beatIdx; beatTick = true; }
      else if (beatIdx < this.lastBeatIdx) this.lastBeatIdx = beatIdx;
      // DOWNBEAT-ACCENT: förstärk pulsen på ettan i varje fyrtakt. Publiken läser
      // taktarten intuitivt, så en accent där gör att showen känns "säker" även när
      // samma puls loopar länge. Analysatorns barShift har redan lagt detekterade
      // ettor på beatIdx % 4 === 0; innan någon etta hittats är valet godtyckligt
      // men konsekvent (accenten vandrar inte).
      if (beatIdx % 2 === 0) beatEnv *= 1 + BEAT_DOWNBEAT_ACCENT;   // 1an-3an-stilen (11-19): accenten på 1 och 3
    }
    this.tickNow = beatTick; this.rBeatEnv = beatEnv;
  }

  /** ENERGIN (steg 2): basenergin i följande fönster, lyft efter drop/minidrop (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning).
   *  RITNINGEN STEG 7b: energin LÄGGS PÅ i heartbeat (kedjan/heartbeat.ts), men RÄKNAS här, före effekterna: tio effekter och stunderna
   *  läser basens kropp (c.bassBody = eBass) och uv-kanalen läser md i samma ruta. Räknad i heartbeat (efter effekten) skulle de få
   *  förra rutans värde = ljuset ändras. Flytten väntar på steg 10/11 (eBass är låtinformation, md är heartbeats form). */
  private stepEnergy(frame: Frame): void {
    const dtSec = this.rDt, nowWall = this.rNowWall, drive = this.rDrive;
    let md: number;
    {   // ENKEL ENERGI (se ENERGY_SIMPLE-dokumentationen). md0/sektionsgas/rang borttagna 10-08.
      // (volymfönstret - eSm, eHi/eLo på frame.levelVU - borttaget 11-29: motorn räknar ingen låtinformation, och det styrde bara felsökningsloggen)
      // BASENERGIN (se B_CURVE): analysatorn MÄTER (frame.bassEnergy mot frasen, frame.bassEnergyShort mot takten) - här bara vilken skala
      // ljuset följer och ljusets form (pulsens dal, topp, uttoning, kurva, lyft). DROPLÄGET (se DROP_LIFT_MS): medan dropens lyft bär följer ljuset
      // TAKTENS skala (varje slag fullt mot sina grannar; ladan 11-07: "energin efter drop dör fort" -> "känns bra nu") och glider
      // tillbaka till frasens på DROP_LIFT_FALL_MS. Förr bytte dropen mätfönstrets längd här (10 s -> 1 s).
      const dropLeft = this.v.dropLiftUntil - nowWall, inDropLift = dropLeft > -DROP_LIFT_FALL_MS;   // PROV DMX_DROP_TOP
      const dropW = !inDropLift ? 0 : dropLeft >= 0 ? 1 : 1 + dropLeft / DROP_LIFT_FALL_MS;   // DROPLÄGET: 1 medan lyftet bär, tonar ut med fallet
      // RÄKNINGEN (spannet, pulsens dal, toppen, uttoningen, partiets dämpning, kurvan) ligger i kedjan/energi.ts, delad med lotus sedan 12-20.
      const eFloor = Math.max(0, Math.min(0.5, this.cfg.energyFloor ?? 0.2));   // "Lägsta nivå" i /setup
      let lift = this.dropEnv;   // DROPS OCH MINIDROPS LYFTER (se DROP_LIFT_MS / MINI_LIFT_MS): energin släpper helt och glider tillbaka
      if (nowWall < this.v.miniLiftUntil + MINI_LIFT_FALL_MS) { const left = this.v.miniLiftUntil - nowWall; lift = Math.max(lift, left >= 0 ? 1 : 1 + left / MINI_LIFT_FALL_MS); }
      md = drive * this.energi.steg(frame.bassEnergy ?? 0, frame.bassEnergyShort ?? 0, frame.bassLevel ?? 1, dtSec, dropW, eFloor, lift);   // bara dampning: aldrig over 1
      this.eBass = this.energi.eBass; this.eSimple = this.eBass;
      // ENERGIN I DMX-PROCENT (se E_LIN): md är andelen av lampans ljus - output.ts lampLevel gör den till nivå per lampa (renderLamps)
    }
    this.rMd = md;
  }

  /** LJUSFORMEN (ritningen steg 10, 2026-12-01): SEKTIONENS TAK (tak) och RAMPEN OVANFÖR SLÄCKGRÄNSEN (ramp) på lampornas färg, i
   *  lampans DMX-steg med lampans kalibrering ur informationen (info.lampor/master; output.ts lampTakDmx, lampOnDmx, lampShare,
   *  lampLevel). Samma räkning som output calibrate gjorde förr: lampans tak med sektionens tak (TC), rampen från starkaste kanalens
   *  tändpunkt+1 (lampTop); varje kanals rå (r - 1) skalas med (lampTop - A) / (T0 - A) (A = kanalens tändpunkt+1, T0 = lampans eget
   *  tak, det output nu mappar mot), så output ger samma DMX-steg. Okalibrerad lampa: rå x ramp, högst TC. Skillnaden mot förr: heartbeat
   *  (energin, uttoningen, keepLit) och golvet mot strobe ligger efter, och rå avrundas inte här. Bara när tak eller ramp < 1. */
  private ljusform(info: DmxInfo, count: number, tak: number, ramp: number, drop: number): void {
    const lampor = info.lampor, master = info.master, rgb = this.lampRgb;
    for (let i = 0; i < count; i++) {
      const fx = lampor[i], c = rgb[i];
      const k = c[0] > c[1] ? (c[0] > c[2] ? 0 : 2) : (c[1] > c[2] ? 1 : 2);   // starkaste kanalen
      if (!(c[k] > 0)) continue;
      const T0 = Math.round(lampTakDmx(fx, master, drop, 1)), TC = Math.round(lampTakDmx(fx, master, drop, tak));
      const mxOn = lampOnDmx(fx, k);
      if (mxOn < 0) {   // okalibrerad lampa: förr min(rå x ramp, TC), output ger nu min(rå, T0)
        const top = lampShare(fx, c[k]), f = Math.min(ramp < 1 ? ramp : 1, TC / 255 / top);   // en faktor för hela lampan: kulören bevaras
        for (let j = 0; j < 3; j++) if (c[j] > 0) c[j] = lampLevel(fx, lampShare(fx, c[j]) * f);
        continue;
      }
      const lampTop = ramp >= 1 || TC <= mxOn + 1 ? TC : mxOn + 1 + Math.round((TC - mxOn - 1) * ramp);
      for (let j = 0; j < 3; j++) {
        if (!(c[j] > 0)) continue;
        const A = lampOnDmx(fx, j) + 1, r = 255 * lampShare(fx, c[j]);
        if (T0 <= A || r < 0.5) continue;   // rå 0 = släckt kanal (noll är noll)
        const q = lampTop > A ? (lampTop - A) / (T0 - A) : 0;
        c[j] = lampLevel(fx, (1 + q * (r - 1)) / 255);
      }
    }
  }

  /** LAMPORNA: effekt -> effektNiva -> kulörtoning -> energi -> uttoning -> utgång, per lampa (utbrutet ur render 10-16, GC-jakten: ordagrant flyttat, samma ordning). */
  private renderLamps(effect: EffectDef | undefined, count: number, ordSel: number, useAnchor: boolean, fxToggle: boolean, fastLight: boolean, modE: boolean): boolean {
    const t = this.rT, anchorHue = this.rAnchorHue, nowWall = this.rNowWall, inputGate = this.rInputGate, md = this.rMd, drive = this.rDrive, renderNow = this.rNowP, dtSec = this.rDt;
    const ctx = this.ctx, bands = this.rd.band, xs = this.ram.poster, xFrom = xs.length > 1, xw = this.ram.nu ? this.ram.nu.w : 1; const lj = this.ljus, svart = lj.svart, st = lj.stund;   // energin + uttoningen = HEARTBEAT (kedjan/heartbeat.ts, steg 7/7b), golvet mot strobe = output (steg 6)
    let wantStrobe = 0, wantBlinder = 0, wantUv = 0, wantLaser = 0, wantHazer = 0, wantCo2 = 0, wantFogFx = false;
    // BASGANG (a7): ledaren = förra rutans ljusaste lampa (före energin); bland lika ljusa (inom 5 %) den vars tur det är (en lampa per basnot)
    const bp = this.eBass * this.eBass, sm = this.spreadM0, spreadOn = !(effect && SPREAD_SKIP.has(effect.key)); let lead = -1, leadM = 0;
    if (spreadOn) for (let j = 0; j < count; j++) { const i = (ctx.bassNoteIdx + j) % count; if (sm[i] > leadM * 1.05) { leadM = sm[i]; lead = i; } }
    const own = !!effect?.own && !xFrom;   // effekten äger ljuset (types.ts own); under en övertoning från en annan effekt gäller vanliga kedjan
    lj.own = own; lj.md = md; lj.bp = bp; lj.grind = inputGate; lj.drive = drive; lj.mw = this.rMw;   // energins tal till heartbeat (steg 7b)
    for (let i = 0; i < count; i++) {
      const fx = this.lampor[i];
      const isAnchor = useAnchor && i > 0 && i < count - 1;   // mittlamporna = ankare
      let rgb: [number, number, number]; let lampWantE: boolean | undefined;
      if (isAnchor) {
        rgb = this.lampColor(i, hsvToRgb(anchorHue, 1, 0.4 + 0.06 * Math.sin(t * 0.5 + i)));   // fast pelare, knappt levande andning
        if (this.dropColEnv > 0.005) this.dropFarg(rgb, i);
      } else {
        ctx.lamp = i; const x = ctx.pos = this.lage[i]; ctx.hog = this.hog[i]; ctx.granne = this.granne[i];
        { const n = count, e = Math.min(i, n - 1 - i), side = i < n - 1 - i ? 0 : 1;   // e = avstånd till närmaste kant
          ctx.idx = ordSel === 0 ? i : ordSel === 1 ? n - 1 - i : ordSel === 2 ? Math.min(n - 1, 2 * e + side) : Math.max(0, n - 1 - (2 * e + side));
          const xe = Math.min(x, n - 1 - x); ctx.ipos = ordSel === 0 ? x : ordSel === 1 ? n - 1 - x : ordSel === 2 ? Math.min(n - 1, 2 * xe + side) : Math.max(0, n - 1 - (2 * xe + side)); }
        { const sg = slotSize(count), sl = Math.floor(i / sg), ns = Math.ceil(count / sg);   // hyrkitet 11-02: kanten = ytterplatserna (8 lampor: 0,1,6,7 mot 2-5; förr 2 mot 6)
          ctx.group = ctx.grouping === 'innerouter' ? ((count < 3 ? i % 2 === 1 : (sl === 0 || sl === ns - 1)) ? 1 : 0) : i % 2; }
        if (fx?.bands?.length) { let mb = -Infinity; for (let k = 0; k < fx.bands.length; k++) mb = Math.max(mb, bands[BAND_IDX[fx.bands[k]]]); ctx.band = mb; }   // = Math.max(...fx.bands.map(...)) utan spread/closure
        else ctx.band = bands[i % bands.length];
        let xo0 = 0, xo1 = 0, xo2 = 0;   // ÖVERTONING: de utgående looksens färg, viktad (deras önskemål nollas nedan)
        if (xFrom) for (let k = 0; k < xs.length; k++) { const q = xs[k], d = q === this.ram.nu ? undefined : EFFECT_MAP.get(q.effekt); if (d) { const xo = d.render(ctx); xo0 += xo[0] * q.w; xo1 += xo[1] * q.w; xo2 += xo[2] * q.w; } }
        ctx.want.strobe = undefined; ctx.want.blinder = undefined;
        ctx.want.uv = undefined; ctx.want.laser = undefined; ctx.want.fog = undefined;
        ctx.want.hazer = undefined; ctx.want.co2 = undefined; ctx.want.energy = undefined;
        rgb = effect ? this.lampColor(i, effect.render(ctx)) : this.lampColor(i, ZERO3);   // (se lampColor)
        if (xFrom) { rgb[0] = rgb[0] * xw + xo0; rgb[1] = rgb[1] * xw + xo1; rgb[2] = rgb[2] * xw + xo2; }
        if (!own) rgb = this.effektNiva(rgb, ctx, fxToggle);   // STEG 1 forts.: effektens niva och drop-looken (se effektNiva)
        // EFFEKTENS ÖNSKEMÅL. Den vet sin egen dramaturgi bäst; motorn avgör om det
        // blir av (fixturen måste ha rollen, och rök går genom hårdvaruskyddet).
        // Högsta önskemål bland lamporna vinner — en effekt som vill stroba på EN
        // lampa menar rimligen hela riggens strobe.
        if (ctx.want.strobe !== undefined) wantStrobe = Math.max(wantStrobe, ctx.want.strobe);
        if (ctx.want.blinder !== undefined) wantBlinder = Math.max(wantBlinder, ctx.want.blinder);
        if (ctx.want.uv !== undefined) wantUv = Math.max(wantUv, ctx.want.uv);
        if (ctx.want.laser !== undefined) wantLaser = Math.max(wantLaser, ctx.want.laser);
        if (ctx.want.hazer !== undefined) wantHazer = Math.max(wantHazer, ctx.want.hazer);
        if (ctx.want.co2 !== undefined) wantCo2 = Math.max(wantCo2, ctx.want.co2);
        if (ctx.want.fog) wantFogFx = true;
        lampWantE = ctx.want.energy;
      }
      if (HUE_GLIDE_MS > 0 && !own) this.hueGlide(i, rgb, fastLight || this.dropColEnv > 0.005 || this.miniColEnv > 0.005 || nowWall < this.v.miniBangUntil);   // KULÖRTONING (steg 1)
      // TRE STEG FOR LJUSET (agaren 2026-10-10: "jag vill bara ha 3 stallen dar ljuset styrs"):
      //   1. EFFEKTEN satter ljusstyrka per lampa och per R/G/B - och om ljuset far andras efter (modulate.energy, standard ja).
      //   2. ENERGIN (om effekten tillater): en faktor 0..1 ur basen (BASENERGIN, se B_CURVE) med justerbar uttoning (DMX_E_RELEASE_MS); ingangsgransen
      //      (tystnad/avstangd ingang) galler alltid.
      //   3. KALIBRERINGEN sist (out.writeFixture: gamma; out.calibrate: tandpunkt+1 .. 95 %, full drop -> 100 %, dimmern konstant).
      //   Inget annat ror ljuset: ingen normering, grundniva, dropfarg/vit karna, minidrop-lyft, riser-strobe, vantelagesglod eller
      //   utgangstoning (backup fore: git-taggen backup/fore-tre-steg-2026-10-10).
      const m0 = rgb[0] > rgb[1] ? (rgb[0] > rgb[2] ? rgb[0] : rgb[2]) : (rgb[1] > rgb[2] ? rgb[1] : rgb[2]);
      // ENERGI PER LAMPA (EffectWants.energy): effekten bestammer; osatt -> modulate.energy.
      const useE = own ? false : lampWantE ?? modE;
      // ENERGIN, STUNDEN OCH MINSTA TÄNDA NIVÅN (keepLit) läggs på i HEARTBEAT (kedjan/heartbeat.ts, ritningen steg 7b) efter effekten:
      // effekten lämnar sitt fulla ljus och per lampa om energin ska på (e), basspridningen (sprid) och sin topp (m0).
      sm[i] = isAnchor ? 0 : m0;   // BASGANG: nästa rutas ledare (se BASEN SPRIDS)
      lj.m0[i] = m0; lj.e[i] = useE ? 1 : 0; lj.sprid[i] = spreadOn && !isAnchor && useE && i !== lead ? 1 : 0;
      if (this.rMw > 0) { const ml = this.moment, o = i * 3; st[o] = ml.r(i); st[o + 1] = ml.g(i); st[o + 2] = ml.b(i); }   // stundens ljus (moment.ts)
      // STEG 2 forts. - UTTONINGEN + MINSTA PA-TID (HEARTBEAT, kedjan/heartbeat.ts, efter effekten): lampans ljusstyrka upp direkt, ner med tidskonstanten
      // cfg.fadeMinS; kuloren foljer effekten direkt. Tiderna ar installningar i /setup. Darefter OUTPUTS GOLV MOT STROBE (output.ts LampGuard).
      // SVART = SLÄCKT (ägaren i ladan 11-13: "Effekten ber ju om en släckt lampa så motorn borde bara göra det?!", "lampan skall du ge
      // 0% R, 0% G, 0% B"). Mätt: uttoningen (0,25 s i lampans LJUS = ~0,6 s i DMX-värde) lät lampan ligga kvar på DMX 20 av 108 två slag
      // efter att labbet bett om svart - tänd för ögat. När en STUND äger ljuset helt och ber om exakt 0/0/0 släcks lampan direkt.
      // Skyddet mot strobe står kvar på annat sätt: samma lampa får klippas högst var 333:e ms (3 ggr/s), annars tonar den som vanligt.
      const ask0 = this.rMw >= 0.999 ? this.moment.r(i) === 0 && this.moment.g(i) === 0 && this.moment.b(i) === 0 : own && this.rMw === 0 && m0 === 0 && !isAnchor;
      if (ask0 && (this.blackOn[i] === 1 || renderNow - this.blackAt[i] > 333)) {
        if (this.blackOn[i] === 0) { this.blackOn[i] = 1; this.blackAt[i] = renderNow; }
        rgb[0] = 0; rgb[1] = 0; rgb[2] = 0; svart[i] = 1;   // svart: heartbeat och golvet börjar om (heartbeat.ts cut, LampGuard.cut)
      } else {
        if (!ask0) this.blackOn[i] = 0;
        svart[i] = 0;
      }
      // HEARTBEAT (ritningen steg 7/7b, kedjan/heartbeat.ts: energin, stunden, keepLit, uttoningen) och OUTPUT (steg 6, kedjan/output.ts:
      // golvet mot strobe, writeFixture) körs av motorn efter effekten, på ljuset (rgb = this.lampRgb[i]).
    }
    const o = this.onskat; o.strobe = wantStrobe; o.blinder = wantBlinder; o.uv = wantUv; o.laser = wantLaser; o.hazer = wantHazer; o.co2 = wantCo2;
    return wantFogFx;
  }

  // (TESTLÄGENA - identifiera, kalibrering, stegtest, walk-test - ligger i output sedan ritningen steg 6: kedjan/output.ts DmxOutput.testa.)


  /** SHOW-TIDEN: mönstrens klocka, med kickarnas och uppbyggnadens fart. */
  private stepShowtid(info: DmxInfo, frame: Frame, kickHit: boolean, nowP: number, _dtT: number): void {
    // AKUSTISK TRÖGHET (fluid friction): mönstren flyter i en trög vätska. Varje
    // bastransient ger show-tiden en IMPULS framåt; "vätskefriktionen" bromsar
    // sedan mjukt tillbaka till normaltempo → vågor/eld/aurora RYCKER till och
    // accelererar explosivt med bastrumman, för att sedan glida vidare. Skalas av
    // energin så tysta partier knappt rycker; strukturen (beat-låsta färgbyten)
    // rörs inte — bara rörelsen får fysikalisk tyngd.
    const friction = Math.exp(-_dtT / 0.16);            // tröghet τ≈160 ms
    this.showVel = Math.min(5, this.showVel * friction + info.kickPuff * 2.0);   // kickarna sedan förra rutan (INPUT)
    // upp till 2.5× snabbare vid full uppbyggnad + kick-ryck ovanpå
    this.showTime += _dtT * (beatLocked(frame) ? frame.bpm / 120 : 1) * (1 + this.buildProg * 1.5 + this.showVel);   // ritningen steg 13d (12-01): show-tiden i analysatorns tempo
    if (kickHit) this.lastKickBoost = nowP;
  }

  /** DROPENS OCH MINIDROPENS LYFT I LJUSET (dropEnv, dropColEnv, miniColEnv). */
  private stepDropEnv(v: DmxVal, nowWall: number, dtNow: number): void {
    // `frame.levelInZone`-KRAVET BORTTAGET (ägaren i ladan 2026-09-03: bra fångst). Det var
    // orsaken till att lamp-blixten kom "upp till en takt efter, varierande" medan
    // RÖKEN (samma dropHit, inget inZone-krav) alltid var i tid: på en drop fyrar
    // dropHit direkt men inZone (nivå-ballistiken) släpar en takt → blixten väntade in
    // nivån. Nu fyrar blixten direkt på dropHit-fönstret (dropBangUntil), synkat med
    // röken. Detektionen kräver redan borta→stigit 16 dB, så det är en riktig drop ändå.
    const dropActive = nowWall < v.dropBangUntil;
    // DROP-ENVELOPE: FULL ATTACK (~30ms) på träffen, HÅLL allt på max under
    // dropen, mjuk FADE ner (~1s) när den släpper. Egen effekt — INGEN
    // hårdvaru-strobe (det gav strobe-känslan), bara ljus + färg på max.
    // (MINIDROP EFTER ENERGIN - stöten och lyftet släpps när analysatorns baskropp föll tillbaka - och lyften (stepLifts) är dirigentens.)
    const miniActive = nowWall < v.miniFore;   // minidropens stöt före rutans lyft (som förr: lyften räknades efter målet)
    const dTarget = dropActive ? 1 : miniActive ? MINI_DROP_ENV : 0;
    const dRate = dTarget > this.dropEnv ? dtNow / 0.03 : dtNow / 1.0;
    this.dropEnv += Math.max(-dRate, Math.min(dRate, dTarget - this.dropEnv));
    { const cT = dropActive ? 1 : 0, cR = cT > this.dropColEnv ? dtNow / 0.03 : dtNow / 1.0; this.dropColEnv += Math.max(-cR, Math.min(cR, cT - this.dropColEnv)); }
    { const mT = nowWall < v.miniBangUntil ? 1 : 0, mR = mT > this.miniColEnv ? dtNow / 0.03 : dtNow / 0.6; this.miniColEnv += Math.max(-mR, Math.min(mR, mT - this.miniColEnv)); }   // MINIDROPS SOM SHOW
  }

  /** CHASE-STEGET: ett steg per slag, med ett långsamt skyddsnät. */
  private stepChase(count: number, now: number, beatOk: boolean, beatTick: boolean, kickHit: boolean): void {
    // Chase state machine — kick advances one step, plus a slow auto-advance
    // so it never stalls in silence. Runs regardless of mode so the head
    // stays coherent when the user switches into it.
    // TAKTLÅST NÄR TAKTEN HÖRS. Villkoret var cfg.beat, som är sant så fort en
    // takt NÅGONSIN låsts — inte att den stämmer nu. Och auto-framryckningen låg
    // på 320 ms OAVSETT: vid 134 BPM ligger slaget på 448 ms, så auto-steget hann
    // alltid först. Hela vårt BPM-intervall (80–160 = 750–375 ms/slag) ligger över
    // 320 ms → chase free-rullade på ~187 BPM och stegade ~2× per takt, aldrig i
    // takt. Nu: när takten är trovärdig stegar vi PÅ slaget och auto-steget är
    // bara ett skyddsnät långsammare än det långsammaste slaget (667 ms @90 BPM).
    const autoAdvanceMs = 1200;   // ritningen steg 13c (12-01): skyddsnätet 1,2 s även utan takt (förr 320 ms = ett eget tempo)
    const advance = beatOk ? beatTick : kickHit;
    if (count > 0 && (advance || now - this.lastChaseAdvance > autoAdvanceMs)) {
      this.lastChaseAdvance = now;
      if (this.cfg.chaseStyle === "pingpong" && count > 1) {
        this.chasePos += this.chaseDir;
        if (this.chasePos >= count - 1) { this.chasePos = count - 1; this.chaseDir = -1; }
        else if (this.chasePos <= 0)    { this.chasePos = 0;         this.chaseDir =  1; }
      } else {
        this.chasePos = (this.chasePos + 1) % Math.max(1, count);
      }
    }
  }

  /** TYSTNADEN: avstängd ingång, rampen ovanför släckgränsen och tystnadsgrinden. */
  private stepTystnad(frame: Frame, now: number, nowP: number, dtSec: number): void {
    // Silence gate: below threshold for 250 ms → fade the effect out over ~0.25 s
    // (aggressive so the light sits tight to the audio); music back → fade in fast.
    // The warm ambient glow (below) takes over so a gap lands on amber, not black.
    // Gain-aware threshold: at high AGC gain the amplified noise floor sits well
    // above 0.05 and reads as flicker — real (even weak) music still lands near
    // the AGC target and passes.
    // INGÅNGEN AVSTÄNGD: är ramen stabilt tyst (frame.silent) är det inte ett
    // tyst parti i musiken utan att källan är av (eller kabeln ur). Då ska riggen vara
    // MÖRK — inte vila på den varma glöden. Kravet på uthållighet gör att ett verkligt
    // break i låten (som dippar men kommer tillbaka) aldrig råkar släcka showen.
    if (!frame.silent) this.inputLowSince = 0;
    else if (!this.inputLowSince) this.inputLowSince = now;
    this.inputOff = !!this.inputLowSince && now - this.inputLowSince > INPUT_OFF_MS;

    // TYSTNADSGRIND = HARD INGANGSGRANS (se konstanten ovan). Slackgransen ar ratten i /setup (cfg.silenceLevel) - enda kallan.
    const silenceLevel = this.cfg.silenceLevel ?? SILENCE_LEVEL;
    // SLACKTID (cfg.silenceHoldS, /setup): slack forst nar nivan legat under gransen sa lange; tand direkt. 0 = direkt (som forr).
    // RAMPEN OVANFÖR SLÄCKGRÄNSEN (ägaren 10-12: 'lamporna lyser en hel del även på släckgräns+1'): grinden var av/på, och energin är
    // relativ - knappt hörbar musik gav fullt ljus. Nu: ljuset skalas från 0 vid släckgränsen till fullt vid LEVEL_RAMP x släckgränsen,
    // på en nivå som följer upp direkt och ner mjukt (LEVEL_RAMP_FALL_S) så korta luckor inte dimmar. Ladans musik: level median 0,19.
    // 11-01 RAMPEN SÄNKER TAKET, INTE PIXLARNA: som pixelfaktor (0,02-0,05 strax över gränsen) avrundades effektens pixlar till 0/1 och
    // lamporna studsade släckt <-> tändpunkt+1 = flimmer vid tänkläget. Nu går den till LJUSFORMEN (förr utgången calRamp): lampans tak glider från
    // tändpunkt+1 vid gränsen till fullt vid LEVEL_RAMP x gränsen; lägsta steget och effektens mönster rörs inte.
    // RITNINGEN STEG 11d (2026-12-01): nivån är analysatorns VU-nivå (frame.levelVU, ~200 ms utjämnad), inte den råa frame.level.
    { const lv = frame.levelVU; this.rampLvl = lv > this.rampLvl ? lv : this.rampLvl + (lv - this.rampLvl) * Math.min(1, dtSec / LEVEL_RAMP_FALL_S);
      const x = (this.rampLvl - silenceLevel) / Math.max(1e-4, (LEVEL_RAMP - 1) * silenceLevel); this.levelRamp = x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x); }
    if (!frame.silent) { this.silenceGate = 1; this.belowSince = 0; }   // tystnaden avgörs i analysatorn (frame.silent); gränsen nedan skalar bara rampen
    else {
      const holdMs = Math.max(0, Math.min(5, this.cfg.silenceHoldS ?? 0)) * 1000;
      if (this.belowSince === 0) this.belowSince = nowP;
      if (nowP - this.belowSince >= holdMs) this.silenceGate = 0;
    }
  }

  /** DROPS-EFFEKTEN: nästa lampa och färg per slag. */
  private stepDropsEffekt(effMode: Mode, count: number, now: number, beatOk: boolean, beatTick: boolean, kickHit: boolean): void {
    // Drops: each beat/kick fires the next lamp in a fresh pure color.
    // Samma sak för drops: läste frame.kick i render (100 Hz) → aliasat, OCH
    // fyrade på både kick och grid-slag → upp till 2 tändningar per takt.
    // En tändning per slag när takten hörs, annars på den edge-säkra kicken.
    const dropAdvance = beatOk ? beatTick : kickHit;
    if (effMode === "drops" && count > 0 && dropAdvance && now - this.lastDropAdvance > 140) {
      this.lastDropAdvance = now;
      this.dropCount++;
      // Golden-ratio walk over the lamps too — mixed order, never the same
      // lamp twice in a row, all lamps hit evenly.
      this.dropPos = Math.floor(((this.dropCount * 0.61803398875) % 1) * count);
      this.dropSector = familySector(this.dropCount);
      this.dropFired[this.dropPos] = now;
      this.dropHue[this.dropPos] = this.dropSector / 6;
    }
  }

  /** PULSEN OCH STEGRÄKNAREN: skriver beatFrac, beatPulse, heartPulse och punchFloor i effektkontexten; svarar med taktens räknare. */
  private stepPuls(frame: Frame, v: DmxVal, nowWall: number, beatMs: number, hasBeat: boolean, kickHit: boolean): number {
    const beatFrac = beatPhase(frame, nowWall, this.showLead);
    // TAKT-RÄKNARE med graceful degradation: stegar på GRID-slaget (beatTick) när
    // BPM är låst, annars på VERKLIGA kicks (frame.kick). Så grid-effekterna
    // (snap/rave/party/ripple/…) fortsätter dansa på trummorna även när BPM-låset
    // tappas, i st.f. att frysa på beatIdx=0. Alla effekter använder beatIdx
    // MODULÄRT (färg/grupp/position) → ren drop-in.
    let beatFracFx = beatFrac;
    if (hasBeat) {
      // EN TAKTRÄKNARE (r0 entempo, a7 + monoton spärr): ctx.beatIdx = RUTNÄTETS index (taktmodellens etta når de 17 `beatIdx % 4`-effekterna),
      // vid halvering index >> 1 och pariteten = rutnätets (EN halveringsparitet, samma som pulsens). Monoton: backar ankaret håller
      // räknaren tills rutnätet gått förbi (a7: räknaren som hoppade bakåt med ankaret gav koreografins jitter); vid låsets början tas indexet direkt.
      // a1r: rutnätets index + en HEL-TAKTS-förskjutning (gridK, multipel av 4 = ettan och pariteten orörda). gridK sätts bara när
      // räknaren byter skala (halveringen slås på/av: index >> 1 mot index) eller låset kommer tillbaka - då till minsta värdet som går
      // FRAMÅT. Förr (r0) frös räknaren hela halveringen (index >> 1 < räknaren) och hoppade +44 när den släpptes.
      const want = this.lastBeatIdx;
      if (!this.gridCounting) this.gridK = this.beatCounter === 0 ? 0 : 4 * Math.ceil((this.beatCounter - want) / 4);
      if (!this.gridCounting || want + this.gridK > this.beatCounter) this.beatCounter = want + this.gridK;
      this.gridCounting = true;
    } else this.gridCounting = false;   // ingen takt: räknaren står (steg 13b; förr stegade den på kickarna)
    const beatIdx = this.beatCounter;
    // FART PER PARTI (12-19, dirigentens val DmxVal.fart; backup/fore-fart-parti-20261219): effekternas stegräknare ctx.beatIdx går på
    // vartannat slag i halv fart (vers och intro), så mönstren som stegar per slag rör sig hälften så fort. Pulsen (beatFrac, beatPulse,
    // heartPulse) och energin är orörda. Vid byte av fart flyttas räknaren en multipel av 4 FRAMÅT (som gridK): ettan ligger kvar på
    // jämnt index och räknaren backar aldrig.
    const halv = v.fart < 1, steg = halv ? beatIdx >> 1 : beatIdx;
    if (halv !== this.stegHalv) { this.stegHalv = halv; this.stegK = 4 * Math.ceil((this.stegIdx - steg) / 4); }
    this.stegIdx = steg + this.stegK;
    // beatPulse: grid-puls när låst, annars den VERKLIGA kick-envelopen → pulsar
    // ALLTID på musiken. (Utan detta gav beatFrac=0 → beatPulse=1 konstant = ingen
    // puls när BPM ej låst → party/pulse/bounce lyste bara jämnt högt.)
    // EN PULS, TVÅ STARTER (12-19, ägaren om lotus: "den enda direkta skillnaden skall vara latensen", och "jag ser väl inget problem
    // med att köra den på dmx"; backup/fore-slagstart-20261219). Pulsens fas pf räknas från slagets start: klockans slag med takt
    // (med showens försprång), kickens utan takt. Samma pulskurvor i båda fallen, förr kick-envelopen (direkt upp, 250 ms rakt ner)
    // utan takt. Förskjutningen mellan de två glider över 5 slag åt båda hållen (kedjan/slagstart.ts, delad med lotus). Med takt och
    // glidningen framme är pf = rutnätets fas, som förut. Stegräknaren och kickEnv är orörda.
    // TAKTENS FAS PÅ KICKEN UTAN TAKT (12-19, ägaren: "gör det som du rekomendera"; backup/fore-fas-pa-kicken-20261219): ctx.beatFrac
    // är pf när takten saknas (förr 0 = effekterna stod stilla på slagets topp), så effekternas egna pulser slår på kicken. Med takt
    // är ctx.beatFrac rutnätets fas hela tiden, också medan pulsen glider in: stegräknaren följer rutnätet och ska gå ihop med fasen.
    const klocka = hasBeat && beatLocked(frame);
    const slagT = this.slag.steg(nowWall, klocka, klocka ? frame.beatPhaseMs - this.showLead : 0, beatMs, kickHit, frame.silent);
    const pf = klocka && this.slag.framme ? beatFracFx : slagT === slagT ? Math.max(0, Math.min(1, (nowWall - slagT) / beatMs)) : 1;
    const _bf = 1 - pf;
    const beatPulse = _bf * _bf;
    // EFFEKT-EGEN HJARTPULS (kontraktet i types.ts): hjartats form (hjarta.ts) pa effekt-klockan, ettan och trean lite starkare (1an-3an 11-20).
    let heartPulse: number;
    {
      const f = pf;
      const lub = Math.exp(-f / 0.10), dub = f > 0.22 ? Math.exp(-(f - 0.22) / 0.09) * 0.55 : 0;
      heartPulse = Math.max(lub, dub) * ((beatIdx & 1) === 0 ? 1 : 0.85);
    }
    const tempoDeep = Math.max(0, Math.min(1, (beatMs - 340) / 260));   // 0 snabbt .. 1 långsamt
    const punchFloor = 0.5 - tempoDeep * 0.42;                            // 0.5 (snabbt) .. 0.08 (långsamt)
    const ctx = this.ctx;
    ctx.beatFrac = klocka ? beatFracFx : pf; ctx.beatPulse = beatPulse; ctx.heartPulse = heartPulse; ctx.punchFloor = punchFloor;
    return beatIdx;
  }

  /** EFFEKTKONTEXTEN: allt en effekt får läsa, en gång per ruta (pulsen skrivs i stepPuls). */
  private fyllKontext(frame: Frame, v: DmxVal, t: number, count: number, audio: number, kickEnv: number, hasBeat: boolean, beatHit: boolean, beatIdx: number, now: number, nowP: number): void {
    const rd = this.rd;
    const ctx = this.ctx;
    ctx.cfg = this.cfg; ctx.frame = frame; ctx.t = t; ctx.count = count;
    ctx.section = frame.section || 'intro'; ctx.sectionAgeMs = frame.sectionAgeMs || 0; ctx.sectionIndex = frame.sectionIndex || 0;
    ctx.sectionEntry = Math.max(0, 1 - (frame.sectionAgeMs || 1e9) / 400); ctx.sectionTier = frame.sectionTier ?? 1; ctx.expectHighInMs = frame.expectHighInMs ?? -1; ctx.levelVsHighDb = frame.sectionLevelVsHighDb ?? 0; ctx.repeatSim = frame.repeatSim || 0;
    // RÅ DATA (effektdelen, effects/radata.ts): punchen med avklingning, gravitationen och glitter-enveloperna till effekterna.
    ctx.audio = audio; ctx.kickEnv = kickEnv; ctx.punch = rd.punch;
    ctx.bassBody = this.eBass;   // BASGANG: basgången till effekterna (types.ts bassBody)
    ctx.dropEnv = this.dropEnv; ctx.gravLevel = rd.gravLevel;
    ctx.gravPeak = rd.gravPeak; ctx.drum = frame.drum;
    ctx.trebleEnv = rd.trebleEnv; ctx.airEnv = rd.airEnv;
    ctx.beatIdx = this.stegIdx;
    // TVAGRUPPERING: vaxlar per look (smartCount) och var 32:e slag - "skiftar ibland mellan varannan och inre/yttre".
    ctx.grouping = (((v.lookNr + (beatIdx >> 5)) & 1) === 1) ? 'innerouter' : 'varannan';
    ctx.beatHit = beatHit; ctx.hasBeat = hasBeat;
    // UPPBYGGNADENS FÖRLOPP (ladan 10-11 22:05: "kändes inte som den laddade för en drop"): analysatorns riser (frame.buildUp) är död
    // på ladans material, så build-effekterna trappar upp på frame.sectionBuildProg = slag sedan sektionen blev build / 32 (0..1). Mätningen
    // ligger i analysatorns långsamma väg sedan 11-12; här väljs bara vilken av de två som bär ljuset (den större).
    this.buildProg = frame.sectionBuildProg;
    ctx.wavePhase = this.wavePhase; ctx.buildUp = this.buildProg;
    ctx.phaseSpread = 1 + ctx.buildUp * 2.5;
    ctx.chasePos = this.chasePos; ctx.dropFired = this.dropFired;
    ctx.dropHue = this.dropHue; ctx.now = nowP;
    // BASNOTERNA: analysatorn räknar dem (frame.bassNoteIdx/bassNoteAtMs, 11-29; förr en flank på onset.bass här) - effekterna stegar på dem (chase/eko/stege/basgang).
    ctx.sectionBars = frame.sectionBars ?? 0; ctx.bassline = frame.profile?.bassline ?? 0;
    ctx.bassNoteIdx = frame.bassNoteIdx; ctx.bassNoteAge = Math.min(9, (now - frame.bassNoteAtMs) / 1000);
    ctx.want.strobe = undefined; ctx.want.blinder = undefined;
    ctx.want.uv = undefined; ctx.want.laser = undefined; ctx.want.fog = undefined;
    ctx.want.hazer = undefined; ctx.want.co2 = undefined;
  }

  /** SPECIALKANALERNA: rökens, uv:ns, blinderns, strobens, laserns och co2:ns värden ur effektens drives. */
  private stepSpecial(effect: EffectDef | undefined, audio: number, kickEnv: number, md: number): void {
    // STROBE (2026-10-10): riser-stroben och dess Hz-tak ar borttagna; strobe-effekten borttagen 2026-10-16 (se registry.ts). Lampornas
    // egen strobe-kanal drivs bara av fyrverkeriets want.strobe vid full drop.
    // (Riser-stroben - vit-kollaps + accelererande strobe under risers, cfg.riserStrobe - borttagen 2026-10-10; build-effekterna tar risern.)

    // Effekternas önskemål om specialenheter, samlade över lamporna (renderLamps, samma ruta).
    const { strobe: wantStrobe, blinder: wantBlinder, uv: wantUv, laser: wantLaser, hazer: wantHazer, co2: wantCo2 } = this.onskat;
    // SPECIALKANALER (hazer/uv/blinder/strobe/laser/co2). Effektens `drives`-tagg
    // avgör om motorn tänder dem denna frame. Värdena hämtas från samma signaler
    // som färg-renderingen: audio-nivå, kick, drop, riser-strobe. Roller utan
    // matchande drive-tagg = 0 (svart) → knivskarp av/på, ingen läckage mellan
    // effekter. Kanalerna maskas ur ballistiken längre ner (samma spår som
    // strobe) så pulser inte tonas ut och sätter fixtures i mellanhastigheter.
    const drives = effect?.drives;
    // (skrapjakten 10-01: has/exact/clamp255 var tre closures + ett nytt objekt per ruta; nu modulfunktioner + this.specBuf)
    const specialty = this.specBuf;
    specialty.hazer   = drivesHas(drives, "hazer")   ? clamp255(exactHas(effect, "hazer") ? wantHazer * 255 : Math.max(140 + audio * 60, wantHazer * 255)) : 0;
    specialty.uv      = drivesHas(drives, "uv")      ? clamp255(exactHas(effect, "uv") ? wantUv * 255 : Math.max(180 * lampLevel(undefined, md), wantUv * 255)) : 0;
    specialty.blinder = drivesHas(drives, "blinder") ? clamp255(exactHas(effect, "blinder") ? wantBlinder * 255 : Math.max(kickEnv * 255, this.dropEnv > 0.6 ? 255 : 0, wantBlinder * 255)) : 0;
    specialty.strobe  = drivesHas(drives, "strobe")  ? clamp255(exactHas(effect, "strobe") ? wantStrobe * 255 : wantStrobe * 255) : 0;
    specialty.laser   = drivesHas(drives, "laser")   ? clamp255(wantLaser * 255) : 0;   // LASER OCH CO2 BARA PÅ EFFEKTENS ÖNSKAN (c.want), aldrig ett eget golv (ägaren 12-24: "Fixa båda kodfelen")
    specialty.co2     = drivesHas(drives, "co2")     ? clamp255(wantCo2 * 255) : 0;
  }

  /** MÄTRADEN VID LÅG NIVÅ (bara loggen). */
  private loggaLagniva(frame: Frame, nowWall: number, drive: number, md: number, effMode: Mode): void {
    // MATNING (grindar inget): när nivån är LÅG, vad är det som ändå håller
    // ljuset uppe? Varje steg i kedjan loggas så orsaken kan pekas ut i stället
    // för att gissas. Strypt till var 1,5 s. Gjort utanför apply för att slippa
    // skapa ett objekt i den heta postprocess-loopen.
    if (frame.level < 0.35 && nowWall - this.lowLogAt > 1500) {
      this.lowLogAt = nowWall;
      if (isLogOn()) console.log(   // strangen byggs bara nar loggen ar pa
        `[lagniva] niva ${frame.level.toFixed(3)} ` +
        ` drive ${drive.toFixed(2)} ramp ${this.levelRamp.toFixed(2)} md ${lampLevel(undefined, md).toFixed(2)} bas ${frame.bassEnergy.toFixed(2)} drop ${this.dropEnv.toFixed(2)}/${this.dropColEnv.toFixed(2)}` +
        ` intensitet ${frame.intensity.toFixed(2)} konf ${frame.bpmConfidence.toFixed(2)}` +
        ` tillit ${this.beatTrust.toFixed(2)} effekt ${effMode}`
      );
    }
  }

  /** SEKTIONENS TAK (secCeil). */
  private stepSektionstak(frame: Frame, v: DmxVal, nowWall: number, dtNow: number): void {
    // SEKTIONENS TAK (ägaren 10-12: "lampor skall lysa olika och inte alla vara tända" + refrängen starkast): taket för den LJUSASTE
    // lampan per sektion - versen/introt/breaket toppar lägre, builden stiger mot dropen, refrängen och dropen når fullt.
    {
      const sec = frame.section ?? '';
      const vc = Math.max(0.3, Math.min(1, this.cfg.verseCeil ?? SEC_CEIL)), bc = Math.max(vc, SEC_CEIL_BUILD);   // "Tak i vers" i /setup
      let tgt = sec === 'high' || sec === '' ? 1 : sec === 'build' ? vc + (bc - vc) * this.buildProg : vc;
      if (nowWall < v.dropBangUntil) { tgt = 1; this.secCeil = 1; }                       // dropen direkt till fullt som minidropen (ladan 10-30: 'lyfter först som en minidrop, sen drop' = taket klättrade 0,3 s)
      else if (this.dropColEnv > 0.005 || nowWall < v.dropLiftUntil + DROP_LIFT_FALL_MS) tgt = 1;   // dropen alltid fullt
      else if (nowWall < v.miniBangUntil) { tgt = 1; this.secCeil = 1; }                   // minidrop-looken alltid till 95 % (ägaren 10-12), direkt
      else if (nowWall < v.miniLiftUntil) tgt = Math.min(1, tgt + 0.15);                    // minidropen lyfter taket
      const r = tgt > this.secCeil ? dtNow / 0.3 : dtNow / 2.0;                                  // upp snabbt, ner långsamt
      this.secCeil += Math.max(-r, Math.min(r, tgt - this.secCeil));
    }
  }

  /** RÖKENS BESLUT. */
  private stepRok(info: DmxInfo, v: DmxVal, frame: Frame, dropHitRaw: boolean, wantFogFx: boolean, mw: number): void {
    const fog = this.cfg.fog, lj = this.ljus;
    // RÖK: effekten lämnar rutans händelser, beslutet avgör (nyckelknippor i rok.ts) och lämnar det i ljuset; output (rökmaskinens
    // gränser, kedjan/output.ts RokMaskin) startar puffen och skriver kanalen.
    if (fog) {
      const knapp = !!this.cfg.fogTrigger || this.moment.puff;   // Rök nu + första dansens puff vid start (moment.ts)
      if (this.cfg.fogTrigger) this.cfg.fogTrigger = false;   // engångs-flagga
      const r = this.rok;
      const forfest = info.stund === 1 || info.stund === 3;   // FÖRFEST (12-02) OCH MIDDAG (12-07, moment.ts): ingen rök av sig själv (knappen gäller)
      r.step(!!fog.onDrop && !forfest, dropHitRaw, v.mini, frame.section ?? '', knapp, wantFogFx && !forfest, mw > 0);   // minidrop = dirigentens fireMini eller nästan-drop i denna ruta
      lj.rokVill = r.vill; lj.rokNara = r.nara;
    }
  }

  /** EN RUTA: info = INPUT (frame, klockan, kicken), v = DIRIGENTENS val (ritningen steg 8: looken, paletten, drop- och minidropfönstren). */
  render(info: DmxInfo, v: DmxVal): DmxLjus {
    this.lampor = info.lampor; this.lage = info.lage; this.hog = info.hog; this.granne = info.granne; this.ctx.grannar = info.grannar;
    const frame = info.frame!; this.v = v;
    // Fri-rullande "show-tid": normalt 1× realtid, men accelererar under en
    // uppbyggnad (buildUp från förra framen) så mönstren snabbar upp mot dropen.
    // Ackumulerad → kontinuerlig, inga hopp.
    // Konsumera kick-flanken EN gång per render (se lastKickSeen ovan).
    const kickHit = info.kicks !== this.lastKickSeen;
    this.lastKickSeen = info.kicks;
    // EN KLOCKA PER RUTA (10-16; i INPUT sedan ritningen steg 8, kedjan/input.ts): tidpunkterna och tidssteget läses EN gång per ruta och
    // delas av dirigenten och effekten (förr ~12 klockanrop och tre tidssteg per ruta).
    const nowP = info.nu, nowWall = info.vagg;
    const dtSec = info.dt;   // aldrig negativt (klockhopp), högst 0,1 s
    const _dtT = info.dtT;   // show-tiden startar på 0 första rutan (som förr)
    this.rNowP = nowP; this.rNowWall = nowWall; this.rDt = dtSec; this.rDtT = _dtT;
    this.stepShowtid(info, frame, kickHit, nowP, _dtT);
    const t = this.showTime;

    // BPM-taktklocka → förutsagt slag: pulsa i låtens exakta tempo, fas-låst av
    // beat-PLL:en (index.ts riktar ankaret mot faktiska kicks). Bättre än ren
    // kick-detektion på en komprimerad signal som fyrar glest.
    let beatEnv = 0;
    let beatTick = false;
    // EN VÄG TILL KLOCKAN (ritningen steg 4, 11-30): takten ur ramen (frame.bpm, bpmConfidence, beatPhaseMs), förr cfg.beat - samma värden.
    // COASTA PULSEN genom konfidens-svackor. Förr: `beatLocked(beat)` (konf ≥ 0.20).
    // På det här materialet kraschar konfidensen till 0 ofta (olöst takt-spårnings-
    // problem) → hjärtslaget dog → tråkigt (ägaren i ladan 2026-09-03). Nu räcker att
    // ett TEMPO finns (bpm > 40); tempot lever kvar via PLL:ens 8 s-coast, så pulsen
    // slår vidare på senaste takten genom svackan. Djupet är golvat (BEAT_TRUST_FLOOR)
    // så den syns, och energiskalningen (calm/intensity) dämpar den ändå i tysta partier
    // så den inte strobar i tystnad. En puls på ~rätt takt är långt bättre än ingen.
    const beatMs = beatPeriod(frame);   // EN taktperiod per ruta (förr räknad fyra gånger)
    const hasBeat = this.v.takt;
    this.rBeatMs = beatMs; this.stepBeatClock(frame); beatEnv = this.rBeatEnv; beatTick = this.tickNow;
    // INGEN TICK-VÄG FÖR HJÄRTSLAGET — med flit. Utan pålitlig takt tiger det hellre
    // än pulsar på lösa kicks: en puls som sitter fel är värre än ingen puls. (Grid-
    // EFFEKTERNA faller däremot tillbaka på verkliga kicks, se beatHit längre ner —
    // de byter bild, de slår inte takt.)
    const kickEnv = Math.max(
      Math.max(0, 1 - (nowP - this.lastKickBoost) / 250),
      beatEnv * 0.8,
    );

    const lj = this.ljus;   // LJUSET till motorn (ritningen steg 6): output gör universumet
    this.stepDropEnv(v, nowWall, dtSec);   // FÖRE blackout och testlägena: lyftet tonar ut medan riggen är mörk, annars blixtrar en gammal drop när läget släpps
    if (this.cfg.mode === "blackout") { lj.lage = 1; return lj; }

    // Identify override: light only the target fixture(s) at full white so the
    // user can visually locate each fixture in the room. Bypasses audio/mode. (Testlägena körs i output.)
    if (testlage(this.cfg) !== 0) { lj.lage = 2; return lj; }
    lj.lage = 0;
        // (audio - frame.level mot AGC-målet - räknas i effektdelen sedan ritningen steg 9, effects/radata.ts; stegas efter tystnadsgrinden nedan.)
        // beatPulse: mjuk, kontinuerlig puls på BPM-rutnätet (PLL:en riktar fasen
        // mot faktiska slag). Kontinuerlig — funkar även när kick-detektorn är
        // gles (komprimerad signal fyrar sällan), till skillnad från ren kick-puls.
        //
        // PULSA BARA NÄR TAKTEN FAKTISKT HÖRS. cfg.beat finns alltid så fort en
        // takt någonsin låstes, så den dög inte som villkor — vid oklar musik
        // pulsade riggen vidare på ett gissat rutnät och blinket hamnade bredvid
        // musiken. Nu styr bpmConfidence pulsens DJUP: full puls över 0.60, helt
        // slät under 0.35, mjuk ramp emellan. Djupet smoothas (~0.6s) så att en
        // vacklande konfidens inte hackar pulsen av och på.
        // GRINDEN VAR FÖR HÖG. Djupet nollades under bpmConfidence 0.35, och MÄTT
        // 2026-08-07 låg en låts konfidens med MEDIAN exakt 0.35 — hjärtslaget var
        // alltså avstängt halva tiden och nästan avstängt resten. Låten hade en fullt
        // hörbar takt; konfidensen är låg för att tempot är svårMÄTT, inte för att
        // takten saknas. Ny ramp: noll under 0.18, full över 0.55.
        // `frame.bpmConfidence` ar redan 1 nar takten kommer ur latminnet —
        // index.ts satter den vid kallan, sa alla konsumenter ser samma sanning
        // och ingen behover vaga in realtidens osakerhet pa en tvattad lat.
        // RAMPEN MASTE BORJA DAR KLOCKANS GRIND SLAPPER IGENOM, inte fore.
        // Forut startade den pa 0.18 medan `MIN_BEAT_CONFIDENCE` ar 0.20: mellan
        // dem var tilliten nollskild medan rutnatet var DOTT (hasBeat falskt), sa
        // pulsen var avstangd samtidigt som diagnostiken visade tillit. Ett
        // dodband som bara gick att felsoka genom att lasa bada filerna.
        // TILLITEN ÄR ANALYSATORNS (11-11, frame.beatTrust: rampen över grinden, fasfelet och utjämningen bor i analyserClockTrust.ts, trustStep).
        // Förr räknad här med 0,06 per renderruta = bildfrekvensberoende (81 ms vid 200 Hz, 0,65 s vid 25 Hz).
        this.beatTrust = frame.beatTrust ?? 0;
        // TILLITSGOLV (portat från Lotus beatTrustFloor 2026-08-31). Rampen börjar exakt
        // där klockans grind släpper igenom (MIN_BEAT_CONFIDENCE), så vid conf ≈ 0.20 är
        // rutnätet LEVANDE men tilliten 0 → depth ≈ 0 och hjärtslaget är avstängt fast
        // takten går. Golvet låter pulsen leva på FAKTISKA transienter när tempot är
        // svårmätt men hörbart. Golvet sätts BARA här, inte på this.beatTrust: den läses
        // också av grid-/drop-grindarna (> 0.5) som ska fortsätta kräva riktig tillit.
        // (Taktpulsen till lamporna - beatMulNow, transient-/stigningspuls, djup, peak-hold - borttagen 2026-10-10: TRE STEG FOR LJUSET.
        //  Effekterna har sin egen puls (c.heart, ctx.beatPulse/heartPulse); tilliten ovan laser dirigentens grindar.)
    // (BAS-PUNCHEN - basgolvet bassBaseline, dunk-ratio, per-slag-punchen - räknas i effektdelen sedan ritningen steg 9, effects/radata.ts.)
    const beatOk = hasBeat;   // EN TAKTGRIND (ritningen steg 13a, 12-01): analysatorns lås (beatClock hasBeat), förr tillit > 0,5 - punchen, chase-steget och drops-effekten
    // Effekt-drive (silence-gate + beat-puls). Ljus-taket (cfg.master) läggs SIST
    // i cal-remappen istället — som ett äkta output-tak [onCh..tak], inte en
    // innehålls-skalning som gamma/kalibrering annars komprimerar bort.
    // HJÄRTSLAGET LIGGER NUMERA SIST, efter ballistiken — se nedan. Låg det här
    // smetades det ut av utgångens decay (0,42 s), som är mycket långsammare än
    // pulsens egen (121 ms): ljuset hölls kvar mellan slagen och slaget kändes knappt.
    // Synlig punch: en hård basstöt (eller drop-flash) BLOOMAR färgen till full
    // styrka — inte bara ljusare master (som är osynligt när effekten redan lyser).
    // DROP: analysatorn AVGÖR om det är en drop (frame.dropCount är MONOTON). Vi
    // jämför mot vårt senast hanterade värde → flanken kan ALDRIG missas trots att
    // rendern går långsammare än analysen (en enframs-boolean hade aliaserats bort).
    // Här ligger bara show-REAKTIONEN: accent-fönster, blackout, rök, envelope.
    const dtNow = dtSec;   // (se EN KLOCKA PER RUTA)
    const dropHitRaw = v.drop, dropHit = dropHitRaw;   // DROPEN: dirigentens (stepDrop, kedjan/dirigent.ts)

    // UPPBYGGNAD: analysatorn räknar riser/novelty och ger oss frame.buildUp (0..1).
    // Reaktionerna (riser-strobe, md-swell, phaseSpread, show-tid) ligger kvar här.

    const count = antalLampor(this.cfg.fixtures);   // specialenheterna är inga lampor (config.ts arLampa)

    const now = nowP;
    this.stepChase(count, now, beatOk, beatTick, kickHit);

    // DIRIGENTEN (kedjan/dirigent.ts, ritningen steg 8) har valt effekten: i "smart" looken ur låtens känsla (manus, tier, knippor),
    // annars läget som är valt.
    const effMode: Mode = v.effekt;
    this.activeMode = effMode;

    // REGI-LAGER: låtens kulörfamilj (dirigentens palett, vald efter klangen) sätts här, före effekterna.
    setPalette(v.palett, v.kulor);   // PALETTEN OCH PARTIETS KULÖR: dirigentens val (stepPalette, kedjan/dmxDirigent.ts)

    // Advance the wave phase by dt so speed changes glide instead of jumping. (dtSec: se EN KLOCKA PER RUTA)
    this.stepTystnad(frame, now, nowP, dtSec);
    const drive = this.silenceGate;   // efter tystnadsgrinden, så att rutan får sitt eget värde; rampen ovanför släckgränsen sänker lampans TAK (ljusform, förr i utgången calRamp), inte mönstret - se RAMPEN OVANFÖR SLÄCKGRÄNSEN
    // RÅ DATA I EFFEKTDELEN (ritningen steg 9, effects/radata.ts): audio, punchen, banden, gravitationen, glittret
    // (efter tystnadsgrinden som förr). Samma ordning och samma tal som när de låg här i render.
    const rd = this.rd;
    rd.kickAt = this.lastKickBoost; rd.kickEnv = kickEnv; rd.beatOk = beatOk;
    rd.steg(info, this.cfg);
    const audio = rd.audio;
    if (effMode === "wave") this.wavePhase += dtSec * (1.6 + audio * 4);

    this.stepDropsEffekt(effMode, count, now, beatOk, beatTick, kickHit);

    // Varm ambient-vila: efter ~2.5 s HELT tyst tonar lamporna mot en dämpad
    // varm glöd (bärnsten) istället för svart → mysig lounge-känsla när musiken
    // tystnar/byts. Tonar in långsamt (1.5 s), ut snabbt (0.1 s) när musik åter.
    // (Vantelaget - andning efter 90 s tystnad - och vilogloden borttagna 2026-10-10: tystnad = morkt.)
    // ENERGIN APPLICERAS EN GANG (RGB, se ENERGY_SIMPLE). DIM-taket (vu/range/CEIL_FLOOR/minnestak/intoning) borttaget 10-08.
    // ── LOUDNESS — PORTAD FRÅN LOTUS (piEngine.js:2126-2243, DEFAULT_CAL:166-239) ──
    // Ägarens observation: energidrivningen känns mycket bättre i Lotus. Orsaken är
    // TRE saker Lotus gör som den gamla bredbandiga linjära gasen inte gjorde:
    //  1. Driv från MID+DISKANT (ramfältet midHiDb, borttaget 2026-12-19; vikt 1.3) + lite bas (bodyDb, 0.25).
    //     Bredband är i praktiken en basmätare (~3.9 dB dynamik); mid/diskant bär ~3×
    //     mer, så dynamiken finns där.
    //  2. dB-FÖNSTER: mappa ett FAST 10 dB-fönster till 0..1 med ett långsamt (~60 s)
    //     auto-ankare — inte en linjär AGC-skalär som parkerar nivån nära 0.5.
    //     Ankaret följer källvolymen långsamt → volymoberoende UTAN att döda dynamiken.
    //  3. LOG-RELEASE: fade med konstant KVOT per tick (perceptuellt jämn), med snabb
    //     soft-snap-attack. Det är "smooth-hemligheten".
    // (lookens speltid - minst spelad - räknas i dirigenten, kedjan/dirigent.ts)
    // (Den gamla nivakedjan - intensity/LIVE_LEVEL-fonster mot ankare, shape-smoothing, log-release, lightLoud - borttagen 2026-10-10:
    //  ljuset styrs av energin nedan, och drop-kontrollen laser samma energi.)
    let md: number;
    this.rDrive = drive; this.stepEnergy(frame); md = this.rMd;
    // SCENISKT DJUP (scenic anchor): i "alla-flänger"-lägena hålls mittlamporna
    // som FASTA uplights i en djup, mättad palettfärg (~40%) medan ytterlamporna
    // kör full gas. Ger arkitektoniskt djup — rörelsen poppar mot en stabil bas.
    // Antar lampor i rad V→H (ägar-toggle). Grupp-effekterna (rave/flip/gallop/
    // twin) har redan rumslig struktur → undantagna.
    const useAnchor = this.cfg.scenicAnchor && count >= 3 && EffectEngine.ANCHOR_MODES.has(effMode);
    const anchorPal = currentPalette();
    const anchorHue = (anchorPal[anchorPal.length - 1] ?? 0) / 6;   // palettens djupaste ton


    const beatIdx = this.stepPuls(frame, v, nowWall, beatMs, hasBeat, kickHit);
    // (BANDEN per lampa och GRAVITATIONS-VU:n räknas i effektdelen sedan ritningen steg 9, effects/radata.ts, stegad ovan.)
    let beatHit = beatTick;   // DISKRET flank: rutnätets slag (ritningen steg 13b, 12-01: utan takt inga slag - förr kickarna, ett andra tempo)
    const effect = EFFECT_MAP.get(effMode);
    // ÖVERTONING MELLAN EFFEKTER (dirigenten, fade-planen steg 4, ägaren 11-12: 'Lägg även till den'): när dirigenten byter effekt tonas
    // den gamla ut och den nya in i STEG 1 (effektens färg, före energin) över cfg.lookFadeMs. 0 = direkt byte som förr (standard).
    // EFFEKTRAMEN (kedjan/effektram.ts, samma fil som lotus, ritningen steg 14, 12-01): lotus kurva (exponentiell glidning, lookFadeMs =
    // intoningstiden) i stället för den linjära övertoningen. Drop/minidrop slår direkt: smällen avbryter övertoningen. Uttoningen
    // (heartbeat, kedjan/heartbeat.ts) gäller efteråt. Blandningen (färg per lampa ur looksen) är DMX:s egen, i renderLamps.
    this.ram.steg(effMode, dtSec * 1000, this.cfg.mode === "smart" ? Math.max(0, Math.min(3000, this.cfg.lookFadeMs ?? 0)) : 0,
      dropHit || this.dropColEnv > 0.005 || this.miniColEnv > 0.005 || nowWall < v.miniBangUntil || nowWall < v.dropBangUntil);
    // ── EFFEKT-KONTEXT (framräknat en gång per frame; idx/fx/band muteras per
    // lampa så samma objekt återanvänds → ingen allokering i loopen) ──────────
    this.fyllKontext(frame, v, t, count, audio, kickEnv, hasBeat, beatHit, beatIdx, now, nowP);
    // LAMPORDNINGEN VÄXLAR (ägaren i ladan 10-11 21:5x: "effekten som togglar mellan lampor, vore snyggt om den inte alltid kör samma
    // håll, eller ytter/inner osv"): c.idx = lampans plats i ordningen framåt / bakåt / utifrån-in / inifrån-ut, byts per look och var
    // 32:a slag som grupperingen. Svep, pendlar och ekon går då åt olika håll; c.group (två grupper) är oförändrad.
    const ordSel = (v.lookNr * 3 + (beatIdx >> 5)) & 3;


    // BRÖLLOPSLÄGET (moment.ts): middag/tal/första dansen/tårtan blandas in i steg 1 med vikten mw - ingen strobe/blinder/hazer i en stund.
    const mw = this.moment.step(this.cfg, frame.levelVU, nowWall, dtSec, count, info.lampor, this.ctx) ? this.moment.w : 0; this.rMw = mw;   // middagens volym ur analysatorns VU-nivå (ritningen steg 11d)
    const inputGate = this.inputOff ? 0 : 1;   // ingangen avstangd -> morkt (del av steg 2)
    this.fxPeakNow = 0;
    const fxToggle = !!effect?.toggle;   // toggle-effekt: ingen grundniva (se effektNiva)
    const fastLight = !!effect?.fastLight;   // effekten skippar minsta pa-tid (EffectDef.fastLight)
    const modE = modulateOf(effMode).energy;   // samma för alla lampor - en gång per ruta
    this.rT = t; this.rAnchorHue = anchorHue; this.rInputGate = inputGate; this.rMd = md; this.rDrive = drive;
    const wantFogFx = this.renderLamps(effect, count, ordSel, useAnchor, fxToggle, fastLight, modE);
    // SPECIALKANALERNA EFTER LAMPORNA (12-24): önskemålen (c.want) finns först när effekten har kört. Förr räknades de före, och nådde aldrig utgången.
    this.stepSpecial(effect, audio, kickEnv, md);
    if (mw > 0) { const specialty = this.specBuf; specialty.hazer = 0; specialty.uv = 0; specialty.blinder = 0; specialty.strobe = 0; specialty.laser = 0; specialty.co2 = 0; }

    if (E_NORM_S > 0) { this.fxPeak = Math.max(this.fxPeakNow, this.fxPeak * Math.exp(-dtSec / E_NORM_S)); this.fxNorm = Math.min(E_NORM_MAX, 1 / Math.max(0.05, this.fxPeak)); }   // STEG 1: effektens topp
    this.loggaLagniva(frame, nowWall, drive, md, effMode);

    // STEG 3 - KALIBRERINGEN, sist (se TRE STEG FOR LJUSET).
    this.stepSektionstak(frame, v, nowWall, dtNow);
    // Kalibreringens tal till output (kedjan/output.ts calibrate): bara dropen.
    lj.n = count; lj.snabb = fastLight; lj.nu = nowP; lj.vagg = nowWall; lj.dt = dtSec; lj.dtT = _dtT;
    lj.drop = this.dropColEnv * (1 - mw);
    // LJUSFORMEN (ritningen steg 10, 2026-12-01): sektionens tak och rampen ovanför släckgränsen läggs på här, förr i output calibrate
    // (ägaren 11-30: "I output skall ju lampornas kalibrering ligga (bara mappning mot vad lamporna klarar)"). Se ljusform nedan.
    { const tak = this.secCeil + (1 - this.secCeil) * mw, ramp = this.levelRamp + (1 - this.levelRamp) * mw;
      if (tak < 1 || ramp < 1) this.ljusform(info, count, tak, ramp, lj.drop); }

    // rök beslutas EFTER effekterna (de får önska)
    this.stepRok(info, v, frame, dropHitRaw, wantFogFx, mw);
    return lj;
  }
}


