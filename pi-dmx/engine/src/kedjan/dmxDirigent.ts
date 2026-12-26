/** DIRIGENTEN i ladan: läser analysatorns information om låten och väljer effekten (looken), låtens palett och när drop och minidrop
 *  tänds. Den rör inget ljus: valet (DmxVal) går vidare till effekten.
 *    dirigent.ts     NYCKLARNA    när looken får bytas (samma fil som lotus)
 *    dmxLookVal.ts   LOOKVALET    vilken look som tar vid, och låtens manus
 *    dmxDropRegi.ts  DROPEN       dropens och minidropens fönster
 *  Den här filen räknar takten, fyller i nycklarna, väljer paletten och kör delarna i ordning.
 *  Anteckningar: docs/dirigent/dmxDirigent.md */
import type { EngineConfig, Mode } from "../config.js";
import type { Frame } from "../analyser.js";
import { beatIndex, GRID_EARLY_MS, hasBeat as beatLocked } from "../beatClock.js";
import { doubleFields } from "../doubleFields.js";
import { ALL_SECTORS, PALETTES } from "../effects/palette.js";
import { EFFECT_MAP, TIER } from "../effects/registry.js";
import { SHOW_LEAD_DEFAULT } from "../effects/takt.js";
import { Dirigent, type DirigentVal, type EffektVal } from "./dirigent.js";
import { DropRegi } from "./dmxDropRegi.js";
import { isBuildLook, isDropLook, LookFraga, LookVal } from "./dmxLookVal.js";
import type { DmxInfo } from "./input.js";
import type { DirigentBlock } from "./motor.js";
import { testlage } from "./testlagen.js";

/** Säker takt: låset har hållit så här länge (ms) med tempot inom andelen. Släpper direkt. */
export const TAKT_SAKER = { ms: 2000, andel: 0.05 };
const SWITCH_BEATS = 4;   // byten landar på ettan
const SWITCH_WAIT = 1.25;   // och väntar högst så många takter på den
const PHRASE_BEATS = 16;
const PALETTE_BEATS = 32;   // utan analys: ny palett efter så många slag
const TIER_LO = 0.22;   // energins gränser: under = lugn, över = full
const TIER_HI = 0.55;
const TIER_HYST = 0.08;   // så långt förbi gränsen för att lämna den nivå som spelar
const FULL_MIN_BPM = 100;   // långsammare låtar går aldrig i full fart
const CLEAR_BASS = 0.78;   // tydlig basgång
const CLEAR_BASS_HYST = 0.2;
const MIN_HOLD_MS = 8000;   // en look lever minst så länge
const SAME_EVENT_MS = 300;   // två skäl så tätt är samma händelse
const DROP_RECENT_MS = 2000;
const GAP_HOLD_MS = 4000;   // luckan före ett drop: inga byten, högst så länge
const LAND_HOLD_MS = 6000;   // landningen: kortare hålltid
const LAND_ABSORB_MS = 24000;   // och partibyten så länge efter den är redan gjorda
const NEAR_HOLD_MS = 2000;
const BUILD_LOCK_MS = 30000;   // en uppbyggnadslook får så länge på sig
const BUILD_SETTLE_MS = 500;
const TOP_INTENSITY = 0.95;
const BUILD_UP_MIN = 0.8;   // så långt in är det en uppbyggnad och inte luckan före ett drop: basen borta i ungefär 3 s
const BUILD_RELEASE_MS = 1000;   // uppbyggnaden gäller så länge efter att basen kom tillbaka: dropet får byta look, inte partiet strax före

/** NYCKLARNA. Villkoret står en rad per nyckel i nycklarna(). */
const DK = { TRAFF: 0, ENERGI: 1, HALLEN: 2, EJ_BASSTARK: 3, NY_DEL: 4, REFRANG: 5, DROP_NYSS: 6, EJ_LANDAT: 7, GRANS: 8, DEL: 9, BUILD: 10, HALLEN_2S: 11, FRAS: 12, SLAG: 13, EJ_LUCKA: 14, EJ_BUILDLAS: 15,
  BUILD_NY: 16, BUILDLOOK: 17, BUILDLOOK_2S: 18, TOPP: 19, INGEN_DEL: 20, TIER: 21, DWELL: 22, LANDNING: 23, HALLEN_LAND: 24, BASDEL: 25, NASTAN: 26, HALLEN_NARA: 27, EJ_BUILD_BREAK: 28, EJ_BUILD_BREAK_HIGH: 29,
  EFTER_DL: 30, EJ_EFTER_DL: 31, EJ_INTRO: 32, UPPBYGGNAD: 33, EJ_NYSS: 34, STUND_FEL: 35 } as const;
const DK_NAMN = Object.keys(DK).map((s) => s.replace(/_/g, ' '));
type Knippa = { namn: string; typ: 'drop' | 'byte' | 'land'; n: readonly number[] };
const knippa = (namn: string, typ: Knippa['typ'], ...n: number[]): Knippa => ({ namn, typ, n });
/** KNIPPORNA: ett skäl att byta look per rad, bytet sker när alla radens nycklar hålls. Ordningen är företrädet. */
const KNIPPOR: readonly Knippa[] = [
  knippa('DROP', 'drop', DK.TRAFF, DK.ENERGI, DK.HALLEN),
  knippa('DROP FEL LOOK', 'drop', DK.TRAFF, DK.ENERGI, DK.EJ_BASSTARK, DK.EJ_NYSS),   // looken duger inte till ett drop: byt fast den är ny
  knippa('DROP IN', 'byte', DK.NY_DEL, DK.REFRANG, DK.DROP_NYSS, DK.EJ_LANDAT),   // refrängen direkt efter ett drop som blev minidrop
  knippa('STUND', 'byte', DK.STUND_FEL, DK.SLAG),   // knappen Middag / Tal mitt i festen
  knippa('SEKTION', 'byte', DK.DEL, DK.GRANS, DK.HALLEN, DK.FRAS, DK.SLAG, DK.EJ_LUCKA, DK.EJ_INTRO),
  knippa('BUILD IN', 'byte', DK.BUILD, DK.GRANS, DK.HALLEN_2S, DK.SLAG, DK.EJ_BUILDLAS, DK.UPPBYGGNAD),
  knippa('BUILD', 'byte', DK.BUILD, DK.BUILD_NY, DK.HALLEN_2S, DK.SLAG, DK.EJ_BUILDLAS, DK.UPPBYGGNAD),
  knippa('BUILD UT', 'byte', DK.BUILDLOOK, DK.REFRANG, DK.SLAG, DK.EJ_LUCKA),   // refrängen kom utan drop
  knippa('BUILD UT TOPP', 'byte', DK.BUILDLOOK, DK.BUILDLOOK_2S, DK.TOPP, DK.SLAG, DK.EJ_LUCKA),
  knippa('TIER', 'byte', DK.INGEN_DEL, DK.TIER, DK.HALLEN, DK.FRAS, DK.SLAG, DK.EJ_LUCKA),
  knippa('DWELL', 'byte', DK.INGEN_DEL, DK.DWELL, DK.HALLEN, DK.FRAS, DK.SLAG, DK.EJ_LUCKA),
  knippa('LANDNING', 'land', DK.LANDNING, DK.HALLEN_LAND, DK.BASDEL),   // basen är tillbaka efter luckan
  knippa('NASTAN', 'land', DK.NASTAN, DK.EJ_BUILD_BREAK, DK.EJ_EFTER_DL, DK.HALLEN_NARA),
  knippa('NASTAN EFTER', 'land', DK.NASTAN, DK.EJ_BUILD_BREAK_HIGH, DK.EFTER_DL, DK.HALLEN_LAND),
];

/** DIRIGENTENS VAL: det motorn för till effekten. Samma objekt varje ruta. */
export class DmxVal {
  /** Effekten som spelas: dirigentens look i läget smart, annars läget som är valt. */
  effekt: Mode = "wave";
  /** Växlar per ny look: effektens gruppering och lampordning. */
  lookNr = 0;
  palett: number[] = ALL_SECTORS;
  /** Partiets grundkulör: platsen i paletten. */
  kulor = 0;
  /** Mönstrets fart: 0,5 i vers och intro, annars 1. */
  fart = 1;
  /** Ett drop, en minidrop eller en nästan-drop i den här rutan. */
  drop = false;
  mini = false;
  /** Showens fönster i väggtid (ms), se dmxDropRegi.ts. */
  dropBangUntil = 0;
  dropLiftUntil = 0;
  miniBangUntil = 0;
  miniLiftUntil = 0;
  miniFore = 0;
  /** Säker takt (TAKT_SAKER). Dirigentens nycklar och effekten läser den här. */
  takt = false;
}

export class DmxDirigent implements DirigentBlock<DmxInfo, DmxVal> {
  readonly val = new DmxVal();
  private readonly look: LookVal;
  private readonly regi: DropRegi;
  private readonly fraga = new LookFraga();
  private readonly dir: Dirigent<DmxInfo>;   // öppnar en knippa eller behåller looken
  private readonly dk: boolean[] = new Array(DK_NAMN.length).fill(false);   // nycklarna i den här rutan
  switchKnippa = '';   // knippan som öppnade senaste bytet

  // takten
  private slagNu = false;   // slaget gick fram i den här rutan
  private slagIdx = -1;
  private taktSedan = NaN;   // när låset började med nuvarande tempo (NaN = olåst)
  private taktBpm = 0;
  private slagOppen = false;   // väntnyckeln SLAG: ettan, eller ingen säker takt
  private slagMaxMs = 0;
  private frasRaknare = 0;   // slagIdx + frasK
  private frasK = 0;   // hela takter, så att räknaren aldrig backar när låset kommer tillbaka
  private frasLast = false;

  // låten
  private lastLiveSec = '';
  private lastBuildCount = 0;
  private lastMiniCount = 0;
  private gapUntil = -1;
  private landAbsorbUntil = -1;
  private buildSince = -1;
  private buildUntil = -1;   // uppbyggnaden gäller till
  private intensityHold = 0.5;

  // paletten
  private paletteIdx = 2;
  private paletteRot = 0;
  private songPal = -1;   // låtens palett (-1 = väljs vid nästa parti)
  private phraseBeat = 0;
  private readonly partiKulor = new Map<string, number>();
  private kulorKey = '';   // partiet som har kulören nu

  constructor(readonly cfg: EngineConfig) {
    this.look = new LookVal(cfg);
    this.regi = new DropRegi(cfg);
    const k = this.dk;
    const nycklar = DK_NAMN.map((namn, i) => i === DK.SLAG
      ? { namn, villkor: (): boolean => this.slagOppen, vantaMs: (): number => this.slagMaxMs }
      : { namn, villkor: (): boolean => k[i] });
    const lista: EffektVal<DmxInfo>[] = KNIPPOR.map((kn) => ({ namn: kn.namn, knippa: kn.n.map((i) => nycklar[i]) }));
    lista.push({ namn: 'BEHALL', knippa: [] });
    this.dir = new Dirigent<DmxInfo>(lista, (i: DmxInfo): number => i.nu, (v: DirigentVal): string => this.byt(v.index));
    doubleFields(this);
    doubleFields(this.val);
  }

  // Det verktygen och motorns logg läser.
  get smartMode(): Mode { return this.look.smartMode; }
  get switchWhy(): string { return this.look.switchWhy; }
  get switchCount(): number { return this.look.switchCount; }
  get lookPlayMs(): Map<Mode, Float64Array> { return this.look.lookPlayMs; }
  get visitKey(): string { return this.look.visitKey; }
  get tierEma(): number { return this.intensityHold; }
  get nearCount(): number { return this.regi.nearCount; }
  get liftCount(): number { return this.regi.liftCount; }
  get dropCalmDenied(): number { return this.regi.dropCalmDenied; }
  get dropBangUntil(): number { return this.regi.dropBangUntil; }
  get dropLiftUntil(): number { return this.regi.dropLiftUntil; }
  get miniBangUntil(): number { return this.regi.miniBangUntil; }
  get miniLiftUntil(): number { return this.regi.miniLiftUntil; }

  /** Låtgränsen: manuset och paletten glöms. Partiet som pågår behåller sin look och kulör. Anropas mellan rutorna. */
  softenRange(): void {
    this.look.latgrans();
    this.songPal = -1;
    this.partiKulor.clear();
    if (this.kulorKey) this.partiKulor.set(this.kulorKey, this.val.kulor);
  }

  /** EN RUTA, före effekten. */
  valj(info: DmxInfo): DmxVal {
    const frame = info.frame!;
    const now = info.vagg;
    const v = this.val;
    this.intensityHold = frame.intensityHold;
    this.stegTakt(frame, now);
    if (this.cfg.mode === "blackout" || testlage(this.cfg) !== 0) {   // mörkt eller testljus: följ bara med i låten
      this.regi.folj(frame, now);
      this.fonster(v);
      this.foljRaknare(frame);
      return v;
    }
    const drop = this.regi.steg(frame, now, isBuildLook(this.look.smartMode));
    // klockan ställd bakåt: spärrarna följer med, som i regin
    this.gapUntil += this.regi.bakat;
    this.landAbsorbUntil += this.regi.bakat;
    this.buildUntil += this.regi.bakat;
    if (this.cfg.mode === "smart") {
      v.effekt = this.stegLook(info, frame, drop);
    } else {
      v.effekt = this.cfg.mode;
      this.foljRaknare(frame);
    }
    this.stegPalett(frame);
    this.look.spelat(info.dt * 1000);
    this.stegFras();
    v.drop = drop;
    v.mini = this.regi.mini(now);
    this.fonster(v);
    v.lookNr = this.look.smartCount;
    return v;
  }

  private fonster(v: DmxVal): void {
    v.miniFore = this.regi.miniFore;
    v.dropBangUntil = this.regi.dropBangUntil;
    v.dropLiftUntil = this.regi.dropLiftUntil;
    v.miniBangUntil = this.regi.miniBangUntil;
    v.miniLiftUntil = this.regi.miniLiftUntil;
  }

  private foljRaknare(frame: Frame): void {
    this.lastBuildCount = frame.dropBuildCount;
    this.lastMiniCount = frame.miniDropCount;
  }

  /** TAKTEN: analysatorns rutnät med showens försprång, och om den är säker. */
  private stegTakt(frame: Frame, now: number): void {
    this.slagNu = false;
    const locked = beatLocked(frame);
    if (locked) {
      const idx = beatIndex(frame, now + (this.cfg.showLeadMs ?? SHOW_LEAD_DEFAULT) - GRID_EARLY_MS);
      this.slagNu = idx > this.slagIdx;   // backar ankaret följer räknaren med, utan slag
      this.slagIdx = idx;
      if (Number.isNaN(this.taktSedan) || Math.abs(frame.bpm - this.taktBpm) > TAKT_SAKER.andel * this.taktBpm) {
        this.taktSedan = now;
        this.taktBpm = frame.bpm;
      }
    } else {
      this.taktSedan = NaN;
    }
    this.val.takt = locked && now - this.taktSedan >= TAKT_SAKER.ms;
  }

  /** FRASEN: slagen räknade så att frasen ligger kvar när låset kommer tillbaka. Utan säker takt står den. */
  private stegFras(): void {
    if (!this.val.takt) {
      this.frasLast = false;
      return;
    }
    if (!this.frasLast) this.frasK = this.frasRaknare === 0 ? 0 : 4 * Math.ceil((this.frasRaknare - this.slagIdx) / 4);
    if (!this.frasLast || this.slagIdx + this.frasK > this.frasRaknare) this.frasRaknare = this.slagIdx + this.frasK;
    this.frasLast = true;
  }

  /** ENERGIN: den hållna sektionsenergin i tre nivåer, med hysteres kring nivån som spelar. */
  private energiniva(frame: Frame, stund: number): Mode[] {
    if (stund === 3) return TIER.lugn;   // middag
    const intensity = this.cfg.energyDrivesMode ? frame.intensityHold : 0.5;
    const spelar = this.look.lastTierName;
    const lo = spelar === "lugn" ? TIER_LO + TIER_HYST : spelar === "fart" ? TIER_LO - TIER_HYST : TIER_LO;
    const hi = spelar === "fart" ? TIER_HI + TIER_HYST : spelar === "full" ? TIER_HI - TIER_HYST : TIER_HI;
    if (intensity < lo) return TIER.lugn;
    if (intensity < hi) return TIER.fart;
    if (stund === 1 || (frame.bpm > 0 && frame.bpm < FULL_MIN_BPM)) return TIER.fart;   // förfest och långsamma låtar
    return TIER.full;
  }

  /** LOOKEN: låtens läge, nycklarna och (om en knippa öppnar) bytet. */
  private stegLook(info: DmxInfo, frame: Frame, drop: boolean): Mode {
    const { look, fraga: q } = this;
    const now = info.vagg;
    q.now = info.nu;
    q.nowWall = now;
    q.frame = frame;
    q.bpm = frame.bpm;
    q.middag = info.stund === 3;
    q.delad = info.delad;
    q.takt = this.val.takt;
    q.beatTrust = frame.beatTrust ?? 0;
    q.tier = this.energiniva(frame, info.stund);
    q.tierName = q.tier === TIER.lugn ? "lugn" : q.tier === TIER.fart ? "fart" : "full";
    q.tierChanged = this.cfg.energyDrivesMode && q.tierName !== look.lastTierName;
    q.bassClear = (frame.profile.bassline ?? 0) >= (look.lastBassClear ? CLEAR_BASS - CLEAR_BASS_HYST : CLEAR_BASS);

    // partiet. Under en säker uppbyggnad är det build, vad sektionen än säger: den hinner ofta till high före dropet
    if ((frame.buildUp ?? 0) >= BUILD_UP_MIN) this.buildUntil = now + BUILD_RELEASE_MS;
    const liveSec = frame.section && now < this.buildUntil ? 'build' : frame.section || '';
    const changed = liveSec !== '' && this.lastLiveSec !== '' && liveSec !== this.lastLiveSec;
    if (changed) {
      console.log(`[dirigent] sektion ${this.lastLiveSec} -> ${liveSec} (nr ${frame.sectionIndex ?? 0}, tier ${frame.sectionTier ?? '-'})`);
      look.slappBuren(liveSec);
      look.pendingSection = now >= this.landAbsorbUntil;   // strax efter en landning är bytet redan gjort
    }
    if (liveSec !== '') this.lastLiveSec = liveSec;
    q.liveSec = liveSec;
    q.memSection = changed && now >= this.landAbsorbUntil;
    if (liveSec !== 'build') {
      this.buildSince = -1;
      look.buildEntered = false;
    } else if (this.buildSince < 0) {
      this.buildSince = q.now;
    }

    // luckan före ett drop, och basen som kommer tillbaka
    const miniNu = frame.miniDropCount !== this.lastMiniCount;
    if (frame.dropBuildCount !== this.lastBuildCount) this.gapUntil = now + GAP_HOLD_MS;
    if (drop || miniNu) this.gapUntil = -1;
    this.foljRaknare(frame);

    this.nycklarna(info, frame, drop, changed, miniNu && !drop);
    return this.dir.valj(info).effekt as Mode;
  }

  private nycklarna(info: DmxInfo, frame: Frame, drop: boolean, nyDel: boolean, landar: boolean): void {
    const { look, regi, dk: k } = this;
    const { bpm, liveSec, tierChanged } = this.fraga;
    const now = info.vagg;
    const held = info.nu - look.lastSwitchAt;
    const phraseMs = bpm > 0 ? PHRASE_BEATS * 60000 / bpm : 0;
    k[DK.TRAFF] = drop;
    k[DK.ENERGI] = !!this.cfg.energyDrivesMode;
    k[DK.HALLEN] = held > MIN_HOLD_MS;
    k[DK.HALLEN_2S] = held > 2000;
    k[DK.HALLEN_LAND] = held > LAND_HOLD_MS;
    k[DK.HALLEN_NARA] = held > NEAR_HOLD_MS;
    k[DK.EJ_NYSS] = held > SAME_EVENT_MS;
    k[DK.EJ_BASSTARK] = !isDropLook(look.smartMode);
    k[DK.DROP_NYSS] = now - regi.demotedAt < DROP_RECENT_MS;
    k[DK.NASTAN] = regi.nearBigAt === now && !drop;
    k[DK.LANDNING] = landar;
    k[DK.EJ_LANDAT] = now >= this.landAbsorbUntil;
    k[DK.EFTER_DL] = look.switchWhy === 'drop' || look.switchWhy === 'landning';
    k[DK.EJ_EFTER_DL] = !k[DK.EFTER_DL];
    // partiet
    k[DK.NY_DEL] = nyDel;
    k[DK.GRANS] = look.pendingSection;
    k[DK.INGEN_DEL] = liveSec === '';
    k[DK.DEL] = liveSec !== '' && liveSec !== 'build';
    k[DK.BUILD] = liveSec === 'build';
    k[DK.REFRANG] = liveSec === 'high';
    k[DK.BASDEL] = liveSec === 'high' || liveSec === 'intro';
    k[DK.EJ_INTRO] = liveSec !== 'intro';
    k[DK.EJ_BUILD_BREAK] = liveSec !== 'build' && liveSec !== 'break';
    k[DK.EJ_BUILD_BREAK_HIGH] = k[DK.EJ_BUILD_BREAK] && liveSec !== 'high';
    // uppbyggnaden
    k[DK.EJ_LUCKA] = now >= this.gapUntil;
    k[DK.UPPBYGGNAD] = (frame.buildUp ?? 0) >= BUILD_UP_MIN;
    k[DK.BUILD_NY] = this.buildSince >= 0 && !look.buildEntered && info.nu - this.buildSince >= BUILD_SETTLE_MS;
    k[DK.BUILDLOOK] = isBuildLook(look.smartMode);
    k[DK.BUILDLOOK_2S] = look.buildLookAt > 0 && now - look.buildLookAt > 2000;
    k[DK.EJ_BUILDLAS] = !(look.buildLookAt > 0 && k[DK.BUILDLOOK] && now - look.buildLookAt < BUILD_LOCK_MS);
    k[DK.TOPP] = (frame.intensity ?? 0) >= TOP_INTENSITY;
    // utan parti
    k[DK.TIER] = tierChanged;
    k[DK.DWELL] = info.nu > look.dwellUntil;
    // takten
    k[DK.FRAS] = !this.val.takt || (liveSec !== '' && (frame.sectionBars ?? 0) > 0) || this.frasRaknare % PHRASE_BEATS === 0 || held > MIN_HOLD_MS + phraseMs;
    this.slagOppen = !(this.val.takt && bpm > 0) || (this.slagNu && this.slagIdx % SWITCH_BEATS === 0);
    this.slagMaxMs = SWITCH_BEATS * SWITCH_WAIT * 60000 / bpm;
    // kvällens knapp
    k[DK.STUND_FEL] = info.stund === 3 && EFFECT_MAP.get(look.smartMode)?.tier !== 'lugn' && look.lugnFinns();
  }

  /** En knippa öppnade (platsen i KNIPPOR, efter den sista = behåll): fråga lookvalet. */
  private byt(door: number): Mode {
    const { look, fraga: q, dk: k } = this;
    if (door >= KNIPPOR.length) return look.smartMode;
    const kn = KNIPPOR[door];
    const before = look.switchCount;
    const { tier } = q;
    this.switchKnippa = kn.namn;
    q.landning = kn.typ === 'land';
    q.drop = kn.typ === 'drop';
    if (q.landning) {
      q.allaBuild = false;
      q.buildEntry = false;
      q.buildExit = false;
      q.secEntry = false;
      q.memSection = false;
      if (tier === TIER.lugn && !q.middag) {   // basen är tillbaka men energin har inte hunnit upp
        q.tier = TIER.fart;
        q.tierName = 'fart';
      }
    } else {
      const utTopp = kn.namn === 'BUILD UT TOPP';
      if (utTopp) look.buildEntered = true;   // uppbyggnaden har haft sitt byte: ut ur den, inte in igen
      q.allaBuild = !utTopp && k[DK.BUILD] && k[DK.BUILD_NY] && k[DK.HALLEN_2S];
      q.buildEntry = k[DK.BUILD] && k[DK.GRANS];
      q.buildExit = k[DK.BUILDLOOK] && (k[DK.REFRANG] || (k[DK.BUILDLOOK_2S] && k[DK.TOPP]));
      q.secEntry = look.pendingSection && q.liveSec !== 'build';
    }
    look.valj(q);
    if (q.landning) this.landAbsorbUntil = q.nowWall + LAND_ABSORB_MS;
    if (look.switchCount !== before) console.log(`[dirigent] knippa ${kn.namn}: ${kn.n.map((i) => DK_NAMN[i]).join(' ')}`);
    return look.smartMode;
  }

  /** PALETTEN: en per låt, vald efter klangen. Kulören i den och mönstrets fart följer partiet. */
  private stegPalett(frame: Frame): void {
    const v = this.val;
    const section = frame.section ?? '';
    const smart = this.cfg.mode === "smart";
    if (smart) {
      if (section !== '') {
        if (this.songPal < 0) {
          this.nyPalett(frame.profile.bright);
          this.songPal = this.paletteIdx;
        }
        this.paletteIdx = this.songPal;
      } else if (frame.bpm === 0) {
        this.phraseBeat = 0;
      } else if (this.slagNu && v.takt && ++this.phraseBeat >= PALETTE_BEATS) {
        this.phraseBeat = 0;
        this.nyPalett(frame.profile.bright);
      }
      v.palett = PALETTES[this.paletteIdx].sectors;
    } else {
      v.palett = ALL_SECTORS;
    }
    const parti = smart ? this.look.visitKey : section;
    if (parti !== '' && parti !== this.kulorKey) {
      v.kulor = this.partietsKulor(parti);
      this.kulorKey = parti;
    }
    v.fart = this.kulorKey === 'low' || this.kulorKey === 'intro' ? 0.5 : 1;
  }

  /** Partiets kulör: samma varje gång i låten. Första gången den minst använda som varken förra partiet eller motparten (vers mot refräng) har. */
  private partietsKulor(parti: string): number {
    const kand = this.partiKulor.get(parti);
    if (kand !== undefined) return kand;
    const forra = this.kulorKey === '' ? -1 : this.val.kulor;
    const mot = this.partiKulor.get(parti === 'high' ? 'low' : parti === 'low' ? 'high' : '') ?? -1;
    let kulor = 0;
    let minst = Infinity;
    for (let i = 0; i < 3; i++) {
      if (i === forra || i === mot) continue;
      let antal = 0;
      for (const x of this.partiKulor.values()) if (x === i) antal++;
      if (antal < minst) {
        minst = antal;
        kulor = i;
      }
    }
    this.partiKulor.set(parti, kulor);
    return kulor;
  }

  private nyPalett(bright: number): void {
    const varm = bright < 0.56;
    const kall = bright > 0.78;
    let cands = PALETTES.map((_, i) => i).filter((i) => {
      const temp = PALETTES[i].temp;
      if (varm) return temp === "warm" || temp === "neutral";
      if (kall) return temp === "cool" || temp === "neutral";
      return true;
    });
    if (cands.length === 0) cands = PALETTES.map((_, i) => i);
    this.paletteRot++;
    let next = cands[Math.floor(((this.paletteRot * 0.61803398875) % 1) * cands.length)];
    if (next === this.paletteIdx && cands.length > 1) next = cands[(cands.indexOf(next) + 1) % cands.length];
    this.paletteIdx = next;
  }
}
