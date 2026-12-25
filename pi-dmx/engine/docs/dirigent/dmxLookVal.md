# dmxLookVal.ts - LOOKVALET, anteckningar

Kommentarerna som stod i `kedjan/dmxDirigent.ts` till 12-25, då filen delades i tre och koden fick korta kommentarer. Ordagrant och i gammal ordning, utom de kortaste radkommentarerna. Raden före varje anteckning är koden den stod vid, med de gamla namnen. En del beskriver sådant som är borttaget. Nya anteckningar skrivs överst.

## Namnen före 12-25

| förr | nu |
|---|---|
| switchLook | LookVal.valj + urManuset + nyLook + poolen |
| `secKey` | `parti (partiAv)` |
| softenRange (manuset) | latgrans |
| `pickLook` | `minstSpelad` |
| `unitPen` | `prevSong` |
| `rel` | `slakt` |
| `fastBoost` | `extra` |
| `CLEAR_BASS_HARD` | `TOGGLE_BASS` |
| `CLEAR_BASS_BOOST` | `BASS_BOOST` |
| `MIX_RECENT_N / MIX_RECENT_PENALTY` | `RECENT_N / RECENT_PENALTY` |
| `MIX_UNSEEN_BONUS` | `UNSEEN_BONUS` |
| `MIX_TOP_FRAC` | `TOP_FRAC` |
| `lastSmartSwitchMs` | `lastSwitchAt` |
| `smartDwellUntil` | `dwellUntil` |
| `lastSmartTier` | `lastTierName` |
| `lastBassClearForSwitch` | `lastBassClear` |
| `pendingSecSwitch` | `pendingSection` |
| `secVisits` | `visits` |

## Äldre anteckningar

`const BUILD_LOOKS: Mode[] = ['upptakt', 'nedrakning', 'fyllning', 'pingpong', 'virvel', 'gryning', 'rulle', 'f`

BUILD SOM HÅLLER OCH LANDAR (ägaren i ladan 10-11: "uppbyggnad och drop missa den precis, den va jättetydlig"): (1) build-poolen
 är bara BUILD_LOOKS, och när en build-look väl börjat bryts den bara av drop/nästan-drop (långinspelningen: upptakt -> eq -> basgang
 på 4 s, avbrutet av basgång/fras/sektion); (2) en NÄSTAN-DROP 2..20 s efter att build-looken började räknas som en RIKTIG drop i
 showen (drop-look, rök, drop-look-byte) - analysatorns 4 s-break-krav missar dropen efter en trumvirvel-build.

+ build-trion (taggrättningen, standard 10-26)   // + gryning (lugn) och rulle (full), situationsrutnätet 10-12   // 10-11: tre nya build-effekter (ägaren: fler per gren)

`const CALM_ONLY: Mode[] = ['aurora'];`

NÄSTAN ENHETLIGA (ägaren i ladan 10-11: "finns någon effekt där alla lampor har samma effekt och bara energi fadas lite svagt, den
 borde ha bpm-spärr, under kanske 80"): spridning < ~0,16 i båda mixarna (tools/effectDyn.mjs). Analysatorn rapporterar 80..160 BPM
 (DMX-profilen BPM_MIN 80, långsamma låtar vikes upp) - 'under 80' finns inte, så de får bara väljas under CALM_BPM (90).

tide/andrum ut 10-26 (taggrättningen, standard)   // andrum föll på 90-spärren 21/24 (break-effekt, analysatorn ger 80..160)

`const DROP_BEAT_MIN = 0.8;`

BASSTARK LOOK EFTER DROPEN (opt-in DMX_DROP_BASS_LOOK=1, ägaren i ladan 10-17: 'dirigenten borde bli bättre på effekten som väljs direkt
 efter drop, att den kör på med mycket energikänslan (känner basljudet)' -> 'alltid ny look vid drop och välj en basstark full-effekt'):
 (1) en show-drop byter look direkt om looken inte redan är basstark (förr bara om looken hållit DROP_HOLD 8 s: 24 lang 30 av 62 drops
     behöll looken från före dropen); en basstark look som redan kör behålls;
 (2) looken är en basstark full-effekt (passform bas >= 0,6 och punch >= 0,75, bäst först) - låtens refrängslook behålls om den redan är
 basstark och inte är looken från före dropen; annars väljs en ur listan och blir låtens refrängslook (manuset). 0 = av (som före).

DROPEN GÅR FÖRE BUILDEN I MANUSET (natt 10-20; STANDARD ladan 10-21, ägaren 'kör standard', backup-tagg
 backup/fore-kvallens-prov-2026-10-21): när dropen kommer i samma ruta som build-inträdet (allaBuild) valdes looken förr i build-manuset -
 dropens basstarka look sparades som låtens build-look och refrängens manus fick den aldrig (10 av 67 drops, 24 lang). Nu räknas
 dropen till 'high' som andra drops (se secKey i switchLook).

basstark drop-look måste också ha tydlig takt (passform beat, se bassStrong)

`const DROP_LIFT_MS = 8000;`

4000/1500 -> 8000/3000 STANDARD 10-17 (ägaren i ladan: 'energi efter drop dör fort' -> 'känns bra nu')   // 2000 -> 4000 (ladan 22:0x: 'se till så energin efter fortsätter', som minidropens lyft som var 'perfekt')   // 4000/3000 -> 2000/1500 (ägaren: 'bara allt lyser')

`const EKO_BASS = 0.85;`

FRASBUNDNA LOOK-BYTEN (opt-in DMX_PHRASE_SWITCH=1, natt 2026-10-10, KONSERTSHOW idé 1): konsertbanken mätte att bara 9-22 % av
 look-bytena landar på en 4-taktsgräns (slumpen ger 19 %) - gridOk hängde på låtminnets grid som är borttaget. Med takten låst
 (tillit >= 0,5) väntar vanliga byten (inte drop/nästan-drop/uppbyggnad) på frasens första slag (effektklockans beatIdx % 16 = 0),
 högst en fras extra. Av = som förr.

SPARSAMMA LOOKS (förr LAMPTRAPPA, natt 2026-10-10; motorns tvångssläckning av ett lamppar borttagen 11-08 - bara dirigentens val kvar): en ljusdesigner sparar hela riggen till refrängen - här
 var alla fyra lamporna tända 81-88 % av tiden. Dirigenten (inte energin: den släcker aldrig en tänd lampa) väljer i vers/intro bara
 SPARSAMMA looks och i refrängen inga sparsamma. Listan är MÄTT (tools/lampCount.mjs, pop+megamix): snitt <= ~2,9 tända lampor av 4.
 10-11 ("fler sparsamma effekter, så att lamptrappan inte kostar variation"): vers/intro väljer ur HELA poolen igen, men en effekt som
 inte är sparsam tänder bara ETT lamppar (ctx.group, paret byts varje fras) - i steg 1 (effektNiva), aldrig i energin. Drops tänder allt.

EKO SOM FÖRSTAVAL (standard 10-12, ägaren: "analysera vilken gräns för basgång för att få igång mer variation"): basgångsvärdet
 (profile.bassline) är högt i ALLA sektioner på ladans musik (median 0,62 intro .. 0,77 refräng, break 0,69), så gränsen 0,6 gjorde
 eko till förstaval nästan jämt - 30 % av tiden. Nu bara vid tydlig basgång (>= 0,85) och aldrig i refrängen (nattagentens
 DMX_EKO_HIGH=0: eko tände 1,1 lampa och refrängen blev mörkare än builden). Replay 22 ladan-filer: eko 30 -> 10 %, variation
 (effektivt antal looker) 21 -> 34, nya rutnätseffekter 16 %, break-effekterna väljs. Eko finns kvar i poolerna.

`const DROP_GLES: Mode[] = ['dansparet', 'minnet'];`

droppen landar inte här (ägaren 11-22, .arena/dropdod: 1,3 / 2,5 av 8 lampor efter smällen)

`const NEAR_LAND_DB = 20, NEAR_LAND_HOLD_MS = 2000;`

STOR NÄSTAN-DROP = LANDNING (grans g6)

`const CLEAR_BASS = 0.78;`

NASTAN-DROP BYTER LOOK (alltid; av-brytaren DMX_NEAR_DROP_SWITCH borttagen 10-10) (agaren i ladan 10-07: "far aven dirigenten denna info och kan byta direkt"): en nastan-drop
 ar ocksa ett bytesskal - looken byts direkt, med samma regel som minidropen (looken maste ha hallits MIN_HOLD 8 s).

(MINI_DELAY_MS borttagen 2026-10-08, agaren: 'varfor, bara vaxla till full annars?' - minidropen lyfter direkt; kommer en riktig
 drop tar den over. Vantan fran 09-12 gallde nar minidropen blixtrade vitt/dropfargat.)

TYDLIG BASGANG -> TOGGLE-EFFEKTER (agaren 2026-09-12: "tydlig basgang = inner/outer; inte alltid men foredragen";
 ladan 2026-09-21: "kanns inte som den aktiverar den vid basgang - gor det tydligare att den skall valja dom").
 Forr: profile.bass (lag-endens ANDEL, 8 s trog) >= 0,4, bara innerouter, bara med DMX_HALVE_SHOW, tva av tre byten.
 Nu: analysatorns profile.bassline (basNOT-anslag per slag, ~1 s) >= CLEAR_BASS ->
  (1) basgangens ankomst ar EN EGEN BYTESORSAK (efter MIN_HOLD, inte i uppbyggnad), och
  (2) dirigenten valjer da ALLTID ur toggle-poolen (effektfilernas `toggle: true`, snitt med sektionens pool nar det gar).
 Sa lange basgangen ligger kvar sker vanliga byten (sektion/tier/dwell) ocksa inom toggle-poolen. DMX_CLEAR_BASS=tröskel,
 hysteres 0,2 nedat. MATT (tools/basslineProbe.mjs, andel av tiden >= 0,7): basdrivna Stranden 81 %, dansband 78 %,
 pop-facit 27 %, megamix 12 %, real.wav 1 %.

`const CLEAR_BASS_HARD = 0.85;`

EFFEKTMIX v2 (2026-09-23, agaren: "vi korde pa hoga effekter och hade inte sa manga"; tools/effectMix.mjs pa ladans 10-min-mixar:
 20 av 43 effekter, 23 aldrig valda, chase/varannan/eko/bounce = 46 % av tiden). Tre orsaker, tre rattningar (alltid sedan 10-11, brytaren DMX_MIX_V2 borttagen):
 (1) basgangsregeln ersatte HELA poolen sa fort bassline >= 0,7 (nastan all pop) -> nu: pool-ersattning bara >= CLEAR_BASS_HARD (0,85)
     och vartannat byte; daremellan bara en boost (+CLEAR_BASS_BOOST) at toggle-effekterna i rankingen;
 (2) "byt aldrig mitt i en uppbyggnad" blockerade aven bytet IN i build-poolen -> stegring/sug/nedrakning valdes aldrig; nu tillats
     ett byte vid intradet i 'build' (sedan haller uppbyggnaden som forr);
 (3) ingen nyhetsstraff -> samma look kom tillbaka direkt; nu -MIX_RECENT_PENALTY for de MIX_RECENT_N senast valda.

`const MIX_RECENT_N = 8;`

4 -> 8 (ladan 10-01 godkant)

`const MIX_TOP_FRAC = 0.8;`

0,5 -> 0,8 (ladan 10-01 godkant)

`const MIX_UNSEEN_BONUS = 0.10;`

(6) OSEDD-BONUS (2026-09-23, effektoversynen): +DMX_MIX_UNSEEN_BONUS i rankingen for effekter som inte valts sedan start -
 med 46 effekter och ~50 byten per 10 min blev annars samma 20-25 valda och resten aldrig (effectMix: 18-19 aldrig valda).
 Bonusen forsvinner sa fort effekten setts en gang, sa den styr bara FORSTA chansen. 0 = av.

`const MANUS_TOP = 2;`

MANUS-TOPP (natt 2026-10-24, standard 2 sedan 2026-10-26 i ladan): pickLook tar minst spelade i kvällen bland topp-MIX_TOP_FRAC,
 så när poolen är liten ryms alla och släktskapen med låtens manus (rel) väger noll - 10-11-kvällen körd i ETT svep: 'hör ihop' 56 %
 (fil för fil 83 %, där kvällens speltid nollas per fil). Med N: när låten redan har ett manus (anchor) väljs bara bland de N bäst rankade.

`const SWITCH_ON = 4;`

BYTE PÅ SLAGET (natt 2026-10-25, standard 1 = nästa slag sedan 2026-10-26 i ladan): sektionens lookbyte släpptes när sektionen var
 SECTION_UNIT_MIN_MS gammal - phraseOk:s reserv (held > MIN_HOLD + en fras) är nästan alltid sann efter en hållen look, så bytet landade
 var som helst i takten (konsertReplay --slag). Med N väntar bytet (wantSwitch/buildEntry, inte drop/build-händelserna) in nästa
 taktklocka-tick med beatIdx % N = 0 (1 = nästa slag, 4 = ettan), högst N slag x 1,25.

`const HIGH_VARV = 3;`

HIGH-VARV (standard 2026-11-04, ägaren: 'pröva b'; megamix tryckvag 36 % = manusets återseende): när refrängen (high) kommer tillbaka
 för 4:e gången eller fler i samma låt får den NÄSTA look - minst spelad ur sektionens manusHist, annars ny ur poolen - i stället för
 manusets. 1:a-3:e gången oförändrade (refrängen känns igen). Drop-bytet orört. natt --snabb: mega tryckvag 36 -> 21 %, lampspr 83 -> 88,
 dropsprång hög 0,44 -> 0,50, r 0,12 -> 0,17, ljusLag mega 35 -> 15 ms; återseende 78 -> 65 %, hör ihop 84 -> 81. Från 3:e: lampspr 83 -> 74.

4 -> 3 (12-16, ägaren i ladan: 'känns som många lika just nu', ja till tredje gången; live 8 min: 12 effekter på 30 byten, 3-5 per låt)

`const LAND_HOLD_MS = 6000, LAND_ABSORB_MS = 24000;`

BUILD_TOPP (STANDARD 2026-11-08, ladan 11-07 godkänt; förr PROV DMX_BUILD_TOPP): i builden väljs bland topp-MIX_TOP_FRAC av poolen i stället för MANUS_TOP
 (kvällen: 38 av 39 fria build-val hade ankare -> bara topp-2 av 16, pulse/stegring/sug/gryning valdes aldrig).

`const MANUS_REL = 0.5;`

LÅTMANUS (10-12 kväll, ägaren: "olika effekter hoppar hela tiden ... mer som att den är förprogrammerad" + "allt mer känns anpassat
 efter låten och som att de hänger ihop"). ERSÄTTER frasväxlingen (A/B-look var 8:e takt), basgångs-, karaktärs- och tempobytet,
 reservklockan och 'ny låt' på sektionen intro. Låten får ETT manus: första gången en sektionstyp (intro/low/build/high/break) kommer
 väljs dess look ur rutnätet (tier x sektion x basgång/takt, passform mot låtens profil) och sedan ÅTERKOMMER den varje gång typen
 kommer tillbaka i låten. Refrängen/versen väljs som SLÄKT med låtens första look (samma gruppering, nära passform, refrängen gärna en
 tier upp - MANUS_REL). Look byts bara vid sektionsgräns som hållit SECTION_UNIT_MIN_MS, build och drop (dropen landar i refrängens
 look). Inom looken varierar kulören per fras, lampordningen och grupperingen som förut. En kulörfamilj (palett) per låt.
 Manuset glöms bara på en VERKLIG låtgräns (softenRange från gränsdetektorn) - analysatorns sektionsnollning (intro mitt i låten)
 glömmer inget längre. Förra låtens manus straffas (prevSongLook) så nästa låt får andra looker.

`private pickLook(top: { m: Mode }[]): Mode {`

Valet bland topp-kandidaterna: den som spelats minst sedan start (ALLA LOOKER b; gyllene snittets turordning borttagen 10-10).

`let best = top[0].m, bt = Infinity; for (const x of top) { const t = (this.lookPlayMs.get(x.m)?.[0] ?? 0) * (t`

RIGGENS FORM (12-25, info.delad): står ställningarna isär räknas en look som spelar halvorna mot varandra bara halva tiden, så den tas oftare.

`private static bassDropLooks: Mode[] | null = null;`

DIRIGENTEN (kall väg ur render, 10-16 GC-jakten): tier, sektion, manus och lookbytet. Ordagrant flyttat ur render - samma ordning.

LOOKBYTET (kall väg ur stepDirigent, 10-16 GC-jakten): closures (enabled/req/fits ...) fångade frame/bpm och gav ett kontextobjekt
 per ruta i stepDirigent - här skapas de bara vid ett byte. Ordagrant flyttat.

BASSTARK LOOK EFTER DROPEN (se DROP_BASS_LOOK): full-effekter med passform bas >= 0,6 och punch >= 0,75, bäst (bas + punch) först.
 Utan de glesa (DROP_GLES, steg 50): reserven valde dansparet/minnet i 2 av 53 drop.

`private lugnFinns(): boolean { for (let i = 0; i < TIER.lugn.length; i++) if (this.cfg.rotation?.[TIER.lugn[i]`

+ TYDLIG TAKT (ägaren 11-01: 'välj effekter där takten syns tydligt'): passform beat >= DROP_BEAT_MIN - gallop, backbeat, party, kickregn,
  motor; drumkit (0,6), fyrverkeri (0,6) och duel (0,4) föll bort.

En lugn effekt är påslagen (annars har middagen inget att byta till och STUND-knippan ska inte öppna). Läses bara när STUND FEL annars hålls.

`const md = this.bMiddag;`

(skrapjakten 10-01: enabled/req skapades forr pa varje ruta men anvands bara har, i bytet)

MIDDAG (12-07, moment.ts): bara de lugna effekterna, vilken väg valet än tar (manus, sektionspool, basgång, drop)

`const secKey = this.landForce ? liveSec : allaBuild && !(dropSwitch && liveSec !== 'break') ? 'build' : (dropS`

LÅTMANUS: vilken del av manuset bytet galler. Builden (aven ALLA_LOOKER-builden) -> build; drop och build som slutar ->
refrangens look (dropen landar i refrangen); annars sektionen. Utan sektion (ingen analys an) finns inget manus.

`const calm = secKey === 'break';`

breakdown -> lugna poolen (var wantCalm)

`const fits = (m: Mode) => this.cfg.rotation?.[m] !== false && (calm || secKey === 'build' || Math.abs(tierRank`

Manusets look galler om den fortfarande ar pa och passar (krav, och inte tva tiers fran energin just nu - en lugn vers-look i en
vers som blivit full far en ny look, som blir manusets nya).

`let varv = 0;`

HIGH-VARV: vilken gång sektionstypen kommer i låten (räknas när nyckeln byts)

`if (secKey && this.carryKey && secKey !== this.carryKey) { this.manus.delete(this.carryKey); this.carryKey = '`

burna looken släpps (softenRange)

`let keep = !nextLook && !!kept && fits(kept) && !(dropSwitch && (kept === this.smartMode || !this.bassStrong(k`

DROP_BASS_LOOK: refrängslooken bara om den är basstark; landningen byter alltid; droppet också (del J 11-25: droppet ska synas)

`if (keep && kept === this.smartMode) { this.pendingSecSwitch = false; if (allaBuild) this.buildEntered = true;`

manuset sager samma look - inget byte

`this.switchWhy = dropSwitch ? 'drop' : this.landForce ? 'landning'`

DIAGNOSTIK (se switchWhy): starkaste orsaken forst. 'dwell' sist = klockan var det enda skalet.

`this.smartDwellUntil = now + 45000;`

DWELL 45 s (agaren 2026-09-12 "dirigenten behover inte byta hela tiden, bara vid andringar i laten"): en nodfallback - bytena
sker pa sektionsgrans, drop, basgang och halvering. 10-11: env-ratten DMX_DWELL_MS och stamningarnas/UI:ts smartDwellMs bort
(env-standarden vann alltid over cfg; rattsvepet: 22,5/67,5 s json-identiskt pa mixarna).

`const lastLookBeforeSwitch = this.smartMode;`

EFFEKT-KRAV: filtrera bort effekter vars krav (tempo/karaktär) inte möts
just nu — strobe bara i snabb musik, trum-effekter bara med trummor, osv.
(registry.meetsRequirements). Ambient-effekterna kräver inget → utgör
fallbacken. Töms poolen ändå släpper vi kraven (hellre en mindre passande
effekt än ingen).

`if (!calm && secKey === 'high' && tierS === FART) pool = enabled([...FART, ...FULLFART]).filter(req);`

MIX_V2 (5): i 'high' (refrang/drop) ar energitiern oftast bara 'fart' (full 17-20 % av tiden pa ladans mixar) -> full-fart-
effekterna (party, split, gravity, konfetti, fyrverkeri ...) valdes nastan aldrig. I high far poolen vara fart + full.

`if (secKey) {`

SEKTIONSPOOL (DMX_SECTION_SWITCH): skar med sektionens looker (registry.SECTION_POOLS). 'build' och 'break' har egna
effekter (stegring/andrum) som gar fore tiern; for high/low/intro ar snittet med tier-poolen forsta valet.

`{ const show = pool.filter((m) => !(CALM_ONLY.includes(m) && !(bpm > 0 && bpm < CALM_BPM))); if (show.length) `

HALVERAT: de delade lookerna (och hjärtat) ska finnas i poolen oavsett tier.
(innerouter borttagen 2026-09-23: rPerm 1,00 mot varannan - samma effekt upp till lampordning.)

UNIFORM tillbaka 10-11 (energi pa utvalda lampor)

`if (secKey === 'build') { const b = pool.filter((m) => BUILD_LOOKS.includes(m)), b2 = b.length ? b : enabled(B`

BUILD SOM HÅLLER   // KONSERTLÄGET: ingen enhetlig look

`if (secKey === 'high') {`

LAMPTRAPPA: refrängen -> hela riggen

`const full = pool.filter((m) => !SPARSAM.includes(m) && !((dropSwitch || tierName === 'full') && DROP_GLES.inc`

full hel (11-28): i full ingen gles look heller

`const unitPen = (m: Mode) => secKey && this.prevSongLook.get(secKey) === m ? 0.5 : 0;`

DIRIGENTEN VÄLJER: poängsätt poolen mot musikens KARAKTÄR (frame.profile)
istället för att slumpa. Tydliga basslag → drumkit/gravity/duel; luftig
brygga → airglow/wave; tight fyra-på-golvet → snap/rave/gallop.
Vi tar inte alltid #1 utan varierar bland de tre bäst passande (gyllene
snittet) → matchar musiken men blir aldrig förutsägbar. Nuvarande effekt
utesluts så det alltid blir ett verkligt byte.
ÅTERSEENDE FÖRE NYHET. Har den här sektionstypen redan haft en look i
den här låten, ta tillbaka den — det är hela poängen med att veta att
det ÄR en refräng och inte bara "en ny sektion". Passar den inte längre
i poolen (energin har flyttat sig) väljs en ny, och den blir sektionens
nya look. `wantCalm` går före: ett breakdown ska vara lugnt även om
etiketten säger refräng.
ATERSEENDET VAGER TYNGRE AN TIERN. Forr kravdes att den ihagkomna
looken lag i NUVARANDE tier-pool — men tiern ror sig med energin, sa
samma refrang hamnade i "fart" ena gangen och "full" nasta, och looken
kastades bort. MATT: "chorus: aterser stege" tva ganger, sedan tre nya
looker i rad sa fort tiern gick till full. Kravet ar nu bara att
effekten alls ar pasagen av agaren.
(Frasvaxlingens A/B-par och 'ny lat' pa intro borttagna 10-12: LÅTMANUS - aterseendet ar manuset, nyckel = sektionstypen.)

inte forra latens look for samma sektionstyp

`const anchor = calm ? undefined : (['low', 'high', 'intro'] as const).map((k) => k === secKey ? undefined : th`

LÅTMANUS: SLAKT med latens forsta look (vers/refrang/intro) - samma gruppering (toggle) och nara passform; refrangen garna en
tier upp ('forhojd'). Breaken ar sin egen.

`const takt = !allaBuild && this.val.takt && this.beatTrust >= 0.85, bas = !allaBuild && bassClear && (frame.pr`

TYDLIG BASGANG -> toggle-poolen (se CLEAR_BASS). Snitt med aktuell pool forst (sektion/tier/krav), annars alla
aktiva toggle-effekter som moter kraven. Bast passande forst, gyllene-snitt-variation bland topp 3, aldrig samma.
LAST OCH TYDLIG TAKT (ladan 10-10, agaren: 'ar bpm last och tydlig takt sa vill jag att dirigenten foredrar dom'): som tydlig
basgang - varannat look-byte tas ur toggle-poolen (parvisa/gruppvisa effekter i takt) nar takten ar last och tilliten >= 0,85.
LÅTMANUS: med manus avgors det per LAT i stallet for vartannat byte - varannan lat med last takt/tydlig basgang blir en
toggle-lat (hela laten samma gruppering); annars hade samma sektionstyp alltid hamnat pa samma paritet.

`if (secKey && this.manusTog === null) this.manusTog = bas || (takt && bassClear);`

EN KLOCKA (entempo m1, 11-09): klockans tillit står på 1,00 vid nästan varje val -> 'låst takt' ensam gjorde VARJE låt till en
toggle-låt (lang1815: 6/6 manusval toggles, bas 5/9 med tillit 0,90-1,00). Toggle-låten kräver nu tydlig basgång (bassClear,
>= CLEAR_BASS med hysteres) utöver låst takt; hård basgång (bas) räcker ensam som förr.

ALLA låtar med låst takt/tydlig basgång = stegande/gruppvisa effekter (ägaren 10-13: 'tydlig basgång effekter med stegande lampor'); var varannan låt

`const bassHard = !(secKey === 'build') && (secKey ? !!this.manusTog && !allaBuild : (beatClear || (bas && this`

MIX_V2 (1); konsertlaget: aldrig i build

`const toggles = bassHard ? (() => { const cut = pool.filter((m) => TOGGLE_POOL.includes(m)); const t = cut.len`

refrängen: inga glesa looker via basgången heller (10-12); break: toggles bara ur breakets egna (LUGNT BREAK, standard 10-26)

`const fastBoost = (m: Mode) => (m === "varannan" && bpm >= 140 ? 0.30 : 0)`

DUBBELTAKT → VARANNAN: på snabbt/dubbeltakt-låst tempo (bpm ≥ 140) boostas
`varannan` (spatial dubbeltakt) hårt så dirigenten väljer den i stället för
att hela riggen blinkar dubbelt uniformt (ägaren i ladan 2026-09-03).

`+ (bassClear && TOGGLE_POOL.includes(m) ? CLEAR_BASS_BOOST : 0)`

MIX_V2 (1): boost, inte pool-byte

`+ rel(m)`

LÅTMANUS: slakt med latens look

`const top = (cands.length ? cands : ranked).slice(0, Math.min((cands.length ? cands : ranked).length, (anchor `

MIX_V2 (4): valfonstret var alltid topp-3 av passformen -> samma 3-5 looker per tier for evigt; nu topp-MIX_TOP_FRAC av poolen (minst 3)

`console.log(´[dirigent] ${secKey ? 'manus ' + secKey : 'smart'}: ny look "${this.smartMode}" (tier ${tierS ===`

LOGGEN AR OVILLKORLIG (2026-09-23): utan DMX_SECTION_SWITCH finns inget `part` och dirigentens val syntes inte alls i
journalen (ladan 09-22: "vi korde pa hoga effekter" gick inte att belagga). Nu: del, sektion (data), basgang, tier, pool.

`if (dropSwitch && !this.bassStrong(this.smartMode)) {`

ENFORMIG LOOK -> KORTARE DWELL. Agaren 2026-09-12: "ar det en enformig effekt far den garna byta
snabbare". De statiska svepen (ingen takt-signal, ingen kick-drift) far DMX_DWELL_FLAT_MS (30 s),
taktdrivna looker behaller 45 s. Satts EFTER valet, eftersom dwellen ovan sattes fore.

BASSTARK LOOK EFTER DROPEN

`if ((frame.profile.bassline ?? 0) >= EKO_BASS && this.smartMode !== 'eko' && lastLookBeforeSwitch !== 'eko' &&`

EKO FÖRST VID TYDLIG BASGÅNG (ägaren i ladan 10-11: basslaget som glider genom lamporna som en våg -> 'ja' till förstaval):
bassline >= 0,6 (där eko själv följer basnoterna) -> eko, utom i build, efter drop, eller om eko just gick.

`if (secKey) this.manus.set(secKey, this.smartMode);`

LÅTMANUS: sektionstypens look resten av laten

`if (secKey === this.carryKey) this.carryKey = '';`

nya låten har valt sin egen look (dropen mitt i refrängen): den burna är ersatt, inget att släppa

`this.buildLookAt = BUILD_LOOKS.includes(this.smartMode) ? nowWall : 0;`

BUILD SOM HÅLLER: när build-looken började
