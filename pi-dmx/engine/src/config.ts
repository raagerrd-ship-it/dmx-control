import type { Moment } from "./moment.js";

/**
 * Runtime config. Kept as a single object so the mobile UI can mutate it
 * over WebSocket and we can persist to /var/lib/audio-dmx-engine/config.json.
 */

export type Mode = "smart" | "linjalen" | "ljudvag" | "mote" | "grannar" | "stegring" | "andrum" | "sug" | "vagbrytare" | "nedrakning" | "upptakt" | "fyllning" | "pingpong" | "virvel" | "fyr" | "rullandning" | "fyrverkeri" | "drops" | "party" | "chase" | "wave" | "breathe" | "snap" | "bounce" | "mono" | "aurora" | "pulse" | "eq" | "gallop" | "twin" | "ripple" | "gravity" | "drumkit" | "split" | "duel" | "airglow" | "tide" | "drift" | "pendel" | "viska" | "backbeat" | "tick" | "stege" | "eko" | "hjarta" | "konfetti" | "sopa" | "varannan" | "forvarning" | "basgang" | "tyngdlyft" | "frasraknare" | "vidga" | "svall" | "gryning" | "ankomst" | "glimt" | "rulle" | "kickregn" | "efterskalv" | "motor" | "flod" | "famn" | "spaning" | "startskott" | "siren" | "skuggor" | "stjarnor" | "mullra" | "kaskad" | "droppar" | "uppvarmning" | "dunk" | "glesna" | "dyning" | "blixtnedslag" | "mellanslag" | "pump" | "hiss" | "tratt" | "morkerslag" | "urladdning" | "slagga" | "tryckvag" | "sangare" | "dansparet" | "minnet" | "sokljus" | "blackout";

/** Hyresgäst-stämning: ETT val ställer in hela riggens känsla (se moods.ts). */

/**
 * A fixture is placed at `address` and occupies channels in a defined role
 * order. Preset "rgb"/"rgbw"/"dimmer" expand to standard layouts; "custom"
 * takes an explicit `roles` array (e.g. ["dim","r","g","b","strobe"]) so
 * odd fixtures can be mapped without code changes.
 */
export type ChannelRole = "r" | "g" | "b" | "w" | "dim" | "strobe" | "hazer" | "uv" | "blinder" | "laser" | "co2" | "unused";
export type FixturePreset = "rgb" | "rgb7" | "rgbw" | "dimmer" | "custom";

export interface FixtureConfig {
  /** Human name shown in the mobile UI */
  name: string;
  /** DMX start address 1..512 */
  address: number;
  /** Preset or "custom" (in which case `roles` is used) */
  preset: FixturePreset;
  /** Only used when preset === "custom" */
  roles?: ChannelRole[];
  /** Spectrum bands driving this lamp in auto/party/mono (strongest wins).
   *  Empty/unset = auto by list order. */
  bands?: ("bass" | "mid" | "treble" | "kick" | "low")[];
  /** Per-lampa ljus-kalibrering (DMX 0..255) på de ljusbärande kanalerna.
   *  on  = TÄNDTRÖSKEL: minsta tända värde lyfts till on (LED:ns tändpunkt) →
   *        dim-toningar syns jämnt, ingen kanal i dödzonen. off (svartpunkt) legacy.
   *  onR/onG/onB/onW = valfria PER-FÄRG-trösklar (R/G/B tänder vid olika DMX). En
   *        kanal använder sin egen tröskel om satt, annars gemensamma `on`.
   *  full = FULLPUNKT för DIM (2026-10-08, ägaren: "inte dim utan mappning, lika som vi sätter släckpunkt"): DIM-värdet där
   *        lampan inte blir ljusare (stegtest 10-01: ~85). Utgångens mappning går golv+1..MAP_TOP × full. Utan = 255.
   *  gamma = lampans ljuskurva (1..3, standard 1,6 = output.ts GAMMA); top = lampans tak (0,5..1, standard 0,95 = MAP_TOP; full drop öppnar
   *        resten) - 2026-11-08, kalibrering per lampa: en ny lampa = kalibrera i UI:t, inget annat. Saknas = som förr. */
  cal?: { off: number; on: number; onR?: number; onG?: number; onB?: number; onW?: number; full?: number; gamma?: number; top?: number };
  /** LAMPKARTAN (12-19, ägaren: "två ställningar, i varje ställning sitter lamporna med fasta mått"): vilken ställning lampan sitter i
   *  och vilken plats i ställningen (1 = längst till vänster). Saknas = listans ordning: första halvan i A, andra i B. Måtten mellan
   *  lamporna och mellan ställningarna: PLATS_CM, STALLNING_LUCKA_CM och lampLagen nedan. Input räknar kartan (lampOrdning) en gång; resten läser den ur informationen. */
  plats?: { stallning: "A" | "B"; plats: number };
  /** LÄGET I RUMMET (12-24, ägaren: "förbered dom för placering i kartan också"), i cm: x = åt höger sett från dansgolvet, y = upp från
   *  golvet, z = från högtalarna mot dansgolvet. Noll = på golvet mitt emellan högtalarna. Saknas = inte placerad. Sparas för alla
   *  enheter i listan; ljuset läser det inte (lampornas ordning kommer ur plats). */
  lage?: { x: number; y: number; z: number };
}
/** Sakerna i rummet som inte är lampor: högtalarna, rökmaskinen och boxen. */
export const RUM_SAKER = ["HV", "HH", "R", "BOX"] as const;

export interface EngineConfig {
  audio: {
    device: string;       // "hw:CARD=Zero,DEV=0" — Codec Zero (line-in via 3.5mm AUX). Kortets NAMN, inte numret: med mixern i USB finns två kort och ordningen är slumpad (12-13)
    rate: number;         // 48000
    channels: 1 | 2;      // 2 for stereo line-in (summed to mono internally)
  };
  fft: {
    size: 512;            // ~5 ms latency @ 48k, decent bass resolution
    hop: number;          // sliding-window hop; 480 = 100 Hz analys @ 48k
  };
  detection: {
    autoGainTarget: number;   // 0..1, aim for this level (loud)
    tauUp: number;            // seconds to raise gain (quieter)
    tauDown: number;          // seconds to lower gain (louder)
    noiseFloor: number;       // below this = silence, no gain drift
  };
  fixtures: FixtureConfig[];
  /** RUMMET (12-24, 3D-bilden på sidan): var högtalarna, rökmaskinen och boxen står på golvet, i cm som lage. Ljuset läser det inte. */
  rum?: Partial<Record<(typeof RUM_SAKER)[number], { x: number; z: number }>>;
  /** Lampornas vinkel per ställning i 3D-bilden, grader från rakt ner (12-25). Ljuset läser det inte. */
  vinkel?: { A?: number; B?: number };
  mode: Mode;
  /** Vredets/sliderns läge 0..1 = ljustaket (moods.ts applyIntensity; stämningarna borttagna 2026-10-11). */
  activeIntensity?: number;
  /** Senaste uppstartens boot_id (moods.ts maxOnColdBoot): ny boot_id = kallstart -> reglaget till max. */
  lastBootId?: string;
  /** Fysiskt vred (KY-040) för stämnings-intensitet. Null = inget vred anslutet. */
  intensityKnob?: { chip: string; clk: number; dt: number; sw?: number } | null;
  /** WS2812B LED-ring runt vredet (Electrokit 12-LED, 40 mm). Kopplas på SPI0 MOSI
   *  (GPIO10, pin 19) — GPIO18 kan inte användas eftersom Codec Zero äger I²S där.
   *  Null = ingen ring monterad.
   *  maxBright   0.05..1.0  — tak på ringens ljusstyrka (5V-drift, 0.40 default håller strömmen låg).
   *  pulseBoost  0..0.5     — extra ljusstyrka på beat-frame, ebbar ut ~150 ms.
   *  blackoutFadeMs 0..3000 — mjuk fade när blackout slås på (0 = snap). */
  intensityRing?: { bus: number; device: number; maxBright: number; pulseBoost: number; blackoutFadeMs: number } | null;
  /** Which codec input feeds the show: line on the P1 AUX header or the mic path. */
  /**
   * VILKEN INGÅNGSKANAL BÄR SIGNALEN?
   *   "mix"   — medelvärde av L och R (rätt för en riktig stereokälla)
   *   "left" / "right" — bara den kanalen, på full skala
   *   "auto"  — STANDARD: motorn upptäcker själv om bara en kanal bär signal
   * Kopplar man en monokälla till BARA en kanal blir medelvärdet hälften, alltså
   * exakt 6 dB för lågt — och AGC:n är låst på 1x på aux, så inget kompenserar.
   * Det stänger drop-detektionen, eftersom `inZone` har ett ABSOLUT golv på 0.65
   * (samma golv som tystade droparna när mobilvolymen var nedskruvad).
   * MÄTT: en 8000-amplituds ton på bara vänster gav topp 0.122 mot 0.244 med båda.
   */
  audioChannel?: "mix" | "left" | "right" | "auto";
  audioInput: "aux" | "mic";
  /** LÅST INGÅNGSNIVÅ (inputMeter.ts, /setup "Ingångsnivå"): nivån ägaren fann bra med en låt med fart, och mixerns inställning i ägarens
   *  egna ord. Bara en anteckning + referens för mätaren - ändrar ingen förstärkning. */
  inputCal?: { peakDb: number; rmsDb: number; crestDb: number; mixer: string; at: string } | null;
  sensitivity: number;    // 0..1 user knob
  /** 0..1 kontrast: 0 = jämnt ljus, 1 = dovt i tystnad + smäll i beats. */
  dynamics: number;
  /** Energi (lokal) väljer läge i smart-läget. */
  energyDrivesMode: boolean;
  master: number;         // 0..1 master brightness
  /** LÄGSTA NIVÅ (2026-09-27, ägaren: "justera lägsta tröskel på input för att sätta lägsta tröskel på
   *  lamporna"): hur många dB UNDER låtens tak ljuset når golvet — LIVE_LEVEL-fönstret i effects.ts.
   *  Högre värde = tystare musik ger fortfarande ljus. 4..20 dB, standard 10 (ladans live-värde).
   *  PRIORITET: env LIVE_WIN_DB vinner om den är satt (drop-in), annars detta fält, annars 10. */
  /** SLÄCKGRÄNS: under denna frame.level (0..1) räknas det som tystnad och riggen tonas ut
   *  (tiden styrs av DMX_SILENCE_MS / DMX_SILENCE_RELEASE_S). 0,01..0,20, standard 0,05.
   *  Enda källan (env-ratten DMX_SILENCE_LEVEL borttagen 2026-10-11); saknas fältet gäller 0,05. */
  silenceLevel?: number;
  /** "Lägsta nivå" (2026-10-10, ägaren i ladan: "så den lyser på lite tystare partier"): energins golv 0..0,5 - energin dämpar
   *  aldrig under denna andel av effektens ljus (i DMX-procent). 0 = som förr (kurvan ensam). */
  energyFloor?: number;
  /** GOLV OCH TAK I OUTPUT (ägaren 12-02: "grundkalibreringen sätter ju 1 - 100%, sen skall detta reglage ligga efter för att
   *  justera golv och tak, för att minska dynamiken. viktigt är då att den verkligen mappas om"): 0..1 av lampans kalibrerade
   *  område (tändpunkten+1 .. lampans tak). En tänd lampa mappas om till golvet..taket, en släckt förblir släckt. 0 och 1 = hela
   *  området, som förut. Samma ratt som lotus utGolv/utTak. */
  utGolv?: number; utTak?: number;
  /** LAMPKARTAN: ställningen som står till vänster (sett från dansgolvet). Det enda som anges på plats. Standard A. */
  stallningVanster?: "A" | "B";
  /** "Tak i vers" (10-12): ljustaket i vers/intro/break 0,3..1 (refrängen alltid fullt, builden stiger mot 0,85). */
  verseCeil?: number;
  /** "Släcktid" (2026-10-10, ägaren i ladan): sekunder ingången måste ligga under släckgränsen innan riggen släcks (0..5).
   *  Tänds direkt när ljudet är tillbaka. 0 = som förr (direkt). */
  silenceHoldS?: number;
  /** EFFEKTERNAS UTTONING (kedjan/heartbeat.ts; outputs golv mot strobe = 0,25 s, output.ts LampGuard): uttoningens tidskonstant i lampans ljus (s, 0,25..2 - snabbare än 0,25 är
   *  förbjudet), minsta på-tid för lampans nivå (ms, 0..500) och per färgkanal (ms, 0..500). Rattar i /setup. */
  fadeMinS?: number; minOnMs?: number; chMinOnMs?: number;
  /** ÖVERTONING MELLAN EFFEKTER (fade-planen steg 4, 11-12): ms som dirigentens effektbyte tonas över (0..3000). 0 = direkt byte.
   *  Drop/minidrop slår alltid direkt. Ratt i /setup. */
  lookFadeMs?: number;
  /** DROP OCH MINIDROP (12-07, ägaren: "drop borde vara en toggle som vi kan ställa in på olika presets, samt minidrop"): av = dirigenten
   *  tänder inte dropen (det vita, lyftet in i refrängen, lookbytet på dropet) respektive minidropen (stöten och lyftet). Reglage i
   *  /setup; kvällens knappar skriver dem (moment.ts STUND_RATTAR). Saknas = på. */
  drop?: boolean; miniDrop?: boolean;
  /** "chase" sub-pattern: sweep (L→R loop) or ping-pong (bounce). */
  chaseStyle: "sweep" | "pingpong";
  /** Which modes are included in the physical button / WS cycle. */
  rotation: Partial<Record<Mode, boolean>>;
  /** Physical push-button that cycles through modes. Set null to disable. */
  modeButton: { chip: string; line: number } | null;
  /** BRÖLLOPSLÄGET (11-02, se moment.ts): kvällens stund. Saknas = 'fest' (dagens show, orörd). */
  moment?: Moment;
  /** Parets färger för stunderna: 1-3 av de sex rena kulörerna (0 röd, 1 gul, 2 grön, 3 cyan, 4 blå, 5 magenta). Saknas = magenta+röd. */
  themeColors?: number[] | null;
  /** Fysiska knappar för stunderna (gpiomon, samma kodväg som gästsidans knappar). activeHigh = 433 MHz-mottagare (YK04-typ, D0-D3
   *  höga medan knappen hålls): pull-down och stigande flank = tryck. Saknas/null = inga knappar startas. */
  momentButtons?: { chip: string; line: number; moment: Moment; activeHigh?: boolean }[] | null;
  /** Transient identify override — not persisted. index = fixture being lit. */
  identify?: { index: number } | null;
  /** Transient kalibrerings-test — not persisted. Tvingar fixture[index] till ett
   *  rått DMX-värde (0..255) på ljuskanalerna, bypassar show/VU/cal → hitta exakt
   *  tänd/släck-punkt. index<0 = av. channel = vilken färg testet driver ("all"
   *  = alla lika, annars bara r/g/b/w → kalibrera per färg). */
  calTest?: { index: number; value: number; channel?: "all" | "r" | "g" | "b" | "w" | "full" } | null;   // full = vitt, DIM = value
  /** STEGTEST (ladan 10-01, ljuskurvan): DIM per lampa = values[i], fargkanalerna (channel) pa 255 - alla lampor samtidigt. Transient. */
  levelTest?: { values: number[]; channel?: "all" | "r" | "g" | "b" | "w"; colorValues?: number[] } | null;
  /** Transient walk-test — inte persisterad. Tänder EN rå DMX-kanal (255) på
   *  fixture[index]+channel-offset så användaren kan avgöra vad varje kanal gör
   *  (R/G/B/W/Dim/Strobe/Auto/inget). Används av /setup för att gissa preset
   *  (rgb/rgbw/rgb7) — DMX är enkelriktat, användaren är sensorn. */
  walkTest?: { index: number; channel: number } | null;
  /** Transient beat clock (BPM + wall-clock anchor) — not persisted. */
  /** Taktklockan. Fasen (anchorMs) knuffas löpande av PLL:en mot faktiska trumslag;
   *  confidence avgör om takten alls får användas — se beatClock.ts. */
  beat?: { anchorMs: number; bpm: number; confidence?: number } | null;
  /** Transient PLL-fasfel (-0.25..0.25 av en takt), utjämnat — för UI:ts beat-synk-
   *  indikator (ser hur mycket fasen justeras). Ej persisterad. */
  beatErr?: number;
  /** Upper DMX refresh cap (Hz). Actual rate = min(dmxMaxHz, wire-limit). */
  /** HELA SHOWENS FÖRSPRÅNG mot musiken (ms) — en ratt för all fördröjning i kedjan:
   *  DMX-överföring, lampornas svarstid, ljudkortets buffert. Analysatorns eget ankare
   *  rörs aldrig; det är sanningen om var slaget ligger i ljudet. Se effects.ts. */
  showLeadMs?: number;
  dmxMaxHz: number;
  /** Rökmaskin (1 DMX-kanal). Blast på drop, med duty-cycle-skydd. */
  fog?: {
    enabled: boolean;      // maskinen inkopplad/aktiv
    address: number;       // DMX-adress 1..512
    onDrop: boolean;       // auto-blast på drop
    burstMs: number;       // max längd per blast
    cooldownMs: number;    // min tid mellan blast (MUSIKALISK gles­het — inte skyddet)
    level: number;         // DMX-värde (0..255) när den rökar
    /** Uppvärmningstid från kall maskin (ms). LSM1500PRO ≈ 10 min. Motorn kan
     *  inte MÄTA värmen — den räknar från att maskinen slogs på, och visar en
     *  nedräkning. Utan den trycker en gäst på "rök nu", inget händer, och de
     *  tror att maskinen är trasig. Blockerar INTE puffar: efter en motor-
     *  omstart kan maskinen redan vara varm, och då vore 10 min väntan en lögn. */
    warmupMs?: number;
    /** Wall-clock då maskinen slogs PÅ — uppvärmningen räknas härifrån.
     *  PERSISTERAD med flit: annars startar nedräkningen om vid varje motor-
     *  omstart och påstår "10 min kvar" om en maskin som stått varm i en timme. */
    warmStartMs?: number;
    /** Ackumulerad röktid sedan senaste service (ms) — vätskeåtgång + värmearbete. */
    sprayMs?: number;
    /** Antal puffar sedan senaste service. */
    bursts?: number;
    /** Wall-clock då räknarna nollställdes (för "X sedan senaste underhåll"). */
    serviceAtMs?: number;
  };
  /** Transient one-shot: sätt true för en manuell rök-puff — inte persisterad. */
  fogTrigger?: boolean;
  /** REGI: sceniskt djup — mittlamporna hålls som fasta uplights i höga lägen. */
  scenicAnchor: boolean;
}

export const defaultConfig: EngineConfig = {
  audio: { device: "hw:CARD=Zero,DEV=0", rate: 48000, channels: 2 },
  fft: { size: 512, hop: 128 },
  detection: {
    autoGainTarget: 0.5,
    tauUp: 90,
    tauDown: 30,
    noiseFloor: 0.003,
  },
  fixtures: [
    // 7-kanals RGB-parkanor: R,G,B,DIM,STROBE,MACRO,MACRO-SPEED.
    // rgb7-presetet skickar DIM=255 (master), STROBE=0/live, MACRO+SPEED=0
    // så lampornas inbyggda auto-program hålls av och vår motor äger showen.
    { name: "Par 1", address: 1,  preset: "rgb7" },
    { name: "Par 2", address: 8,  preset: "rgb7" },
    { name: "Par 3", address: 15, preset: "rgb7" },
    { name: "Par 4", address: 22, preset: "rgb7" },
    // Par 5-8 (beställda 11-08, samma modell) läggs INTE här: bänken och arenan kör på dessa
    // standardlampor, och 8 skulle flytta alla mått. Pi:ns sparade config får dem via tools/atta_lampor.py.
  ],
  mode: "smart",
  audioInput: "aux",
  sensitivity: 0.6,
  dynamics: 0.6,
  energyDrivesMode: true,
  master: 1.0,
  verseCeil: 0.65,     // "Tak i vers" i /setup (10-12)
  utGolv: 0, utTak: 1,  // golv och tak i output (rattar i /setup: "Golv" och "Tak"): 0 och 1 = lampans hela område
  energyFloor: 0,       // energins golv (ratt i /setup: "Lägsta nivå"); 0 sedan 10-12 (ägaren: "sätt till 0 %" - basenergin, slagdjup refräng 52 -> 58 %); var 0,2
  drop: true, miniDrop: true,   // dropen och minidropen på (reglage i /setup, kvällens knappar skriver dem)
  lookFadeMs: 0,        // övertoning mellan effekter (ratt i /setup); 0 = direkt byte tills den trimmats in i ladan
  fadeMinS: 0.25, minOnMs: 150, chMinOnMs: 100,   // effekternas uttoning och minsta på-tid (kedjan/heartbeat.ts; rattar i /setup)
  silenceHoldS: 3,      // släcktid (ratt i /setup: "Släcktid"); 3 s = ägarens val i ladan 10-10
  silenceLevel: 0.05,     // släckgräns på frame.level (ratt i /setup: "Släckgräns")
  chaseStyle: "pingpong",
  rotation: { breathe: true, mono: false, aurora: true, wave: true, chase: true, drops: true, pulse: true, party: true, snap: true, bounce: true },
  modeButton: { chip: "gpiochip0", line: 27 },   // GPIO27 = Codec Zero onboard button (SW1)
  intensityRing: null,   // avstängd tillsvidare 2026-10-18 (förr { bus: 0, device: 0, maxBright: 0.40, pulseBoost: 0.18, blackoutFadeMs: 400 })  // WS2812 12-LED på SPI0 MOSI (GPIO10, pin 19)
  showLeadMs: 50,
  dmxMaxHz: 100, // 100 Hz för tightare bas/drop-synk; helper cappar till wire-limit
  // Rok-defaults satta for Ibiza LSM1500PRO + Cameo XTRA HEAVY: maskinen ger
  // 250 m3/min och vatskan ar den tataste sorten (extremt lang svavtid, gjord
  // for UTOMHUS). I ett slutet rum fyller en 2.5s-puff for mycket och den langa
  // svavtiden gor att man inte kan angra sig. Maskinen orkar dessutom bara
  // 40-50s i strack innan varmeblocket maste hamta igen, sa 1s/60s ar ~1.6%
  // arbetscykel - den hinner alltid vara varm. Oka vid behov, inte tvartom.
  // Adress 57 = första lediga kanal efter Par 8 (50-56). Förr 13, som låg mitt i Par 2 (8-14).
  fog: { enabled: false, address: 57, onDrop: true, burstMs: 1000, cooldownMs: 120000, level: 255, warmupMs: 600000, sprayMs: 0, bursts: 0 },
  scenicAnchor: false,    // ägar-val: antar lampor i rad vänster→höger
};

export const PRESET_ROLES: Record<Exclude<FixturePreset, "custom">, ChannelRole[]> = {
  rgb:    ["r", "g", "b"],
  // 7-ch standard-layout: R,G,B,DIM(master),STROBE,MACRO,MACRO-SPEED.
  // DIM styrs via role "dim" (writeFixture skriver master*255 när R/G/B finns);
  // STROBE via role "strobe"; sista två som "unused" → 0 varje frame (fill(0)
  // före writeFixture) så inbyggda auto-program aldrig triggas.
  rgb7:   ["r", "g", "b", "dim", "strobe", "unused", "unused"],
  rgbw:   ["r", "g", "b", "w"],
  dimmer: ["dim"],
};

export function fixtureRoles(fx: FixtureConfig): ChannelRole[] {
  if (fx.preset === "custom") return fx.roles ?? [];
  return PRESET_ROLES[fx.preset];
}

/** LAMPA ELLER SPECIALENHET: en lampa har en färgkanal eller dim. En enhet med bara specialkanaler (uv, blinder, hazer, laser, co2, strobe)
 *  är ingen lampa: den ingår inte i effektens rad och får bara specialvärdena (kedjan/output.ts). */
export function arLampa(fx: FixtureConfig): boolean {
  const ro = fixtureRoles(fx);
  for (let i = 0; i < ro.length; i++) { const r = ro[i]; if (r === "r" || r === "g" || r === "b" || r === "w" || r === "dim") return true; }
  return false;
}
/** Listans ordning i motorn: lamporna först, specialenheterna sist (persist.ts och server.ts lägger dem så). Då är lampa i = plats i. */
export const lamporForst = (fixtures: FixtureConfig[]): FixtureConfig[] => [...fixtures.filter(arLampa), ...fixtures.filter((fx) => !arLampa(fx))];
/** Antalet lampor i en lista med lamporna först. */
export function antalLampor(fixtures: FixtureConfig[]): number { let n = 0; while (n < fixtures.length && arLampa(fixtures[n])) n++; return n; }

/** LAMPKARTAN: riggens ordning från vänster till höger. ut[p] = platsen i listan (cfg.fixtures) för lampan som står på plats p:
 *  vänstra ställningens lampor efter plats, sedan den högras. Utan karta och med A till vänster = listans ordning. */
export function lampOrdning(fixtures: FixtureConfig[], vanster: "A" | "B" | undefined): number[] {
  const n = antalLampor(fixtures), per = Math.ceil(n / 2), v = vanster === "B" ? "B" : "A";
  const st = (f: number) => fixtures[f].plats?.stallning ?? (f < per ? "A" : "B"), pl = (f: number) => fixtures[f].plats?.plats ?? (f < per ? f : f - per) + 1;
  return fixtures.slice(0, n).map((_, f) => f).sort((a, b) => (st(a) === v ? 0 : 1) - (st(b) === v ? 0 : 1) || pl(a) - pl(b) || a - b);
}

/** LAMPKARTANS MÅTT (ägaren 12-21: "varje ställning 30 + 50 + 30 mellan lamporna", "50 cm mellan dom just nu"): platsernas läge i
 *  ställningen i cm från dess vänstra lampa (fast), och luckan mellan ställningarna (fast tills vidare, de står på en linje). */
export const PLATS_CM = [0, 30, 80, 110], STALLNING_LUCKA_CM = 50;
/** Lampornas läge i cm längs raden, från vänster: ut[p] = läget för lampan på plats p i lampOrdning.
 *  Är alla lampor placerade i 3D-bilden (lage) gäller x därifrån, annars platsernas mått. Input läser dem (kedjan/input.ts). */
export function lampLagen(fixtures: FixtureConfig[], vanster: "A" | "B" | undefined): number[] {
  const ord = lampOrdning(fixtures, vanster);
  if (ord.every((f) => fixtures[f].lage)) return ord.map((f) => fixtures[f].lage!.x);
  const per = Math.ceil(antalLampor(fixtures) / 2), v = vanster === "B" ? "B" : "A", hoger = PLATS_CM[PLATS_CM.length - 1] + STALLNING_LUCKA_CM;
  return ord.map((f) => {
    const x = fixtures[f].plats, i = (x?.plats ?? (f < per ? f : f - per) + 1) - 1;
    return ((x?.stallning ?? (f < per ? "A" : "B")) === v ? 0 : hoger) + (PLATS_CM[i] ?? PLATS_CM[PLATS_CM.length - 1] + 30 * (i - PLATS_CM.length + 1));
  });
}

/**
 * Highest DMX channel used by any fixture, or 0 if there are none.
 * The C sidecar accepts frames from 24 to 512 slots — the fewer we send,
 * the faster each frame gets on the wire (fewer bytes @ 44 µs each).
 */
export function activeSlots(fixtures: FixtureConfig[]): number {
  let max = 0;
  for (const fx of fixtures) {
    const w = fixtureRoles(fx).length;
    const top = fx.address + w - 1;
    if (top > max) max = top;
  }
  // Clamp to spec-min 24, spec-max 512
  if (max < 24) max = 24;
  if (max > 512) max = 512;
  return max;
}
