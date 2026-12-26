/** LOOKVALET: vilken effekt (look) som tar vid när dirigenten har bestämt att det är dags att byta.
 *  Låten har ett manus: första gången en sorts parti (intro, low, build, high, break) kommer väljs dess look, sedan kommer den tillbaka
 *  varje gång partiet gör det. En ny look väljs ur poolen (energi, parti, krav) efter hur väl den passar låten, släkt med låtens
 *  andra looker, och bland de bästa tas den som spelats minst i kväll. Manuset glöms bara vid en låtgräns.
 *  Körs bara vid lookbyten, så skräp är tillåtet i valj(). Anteckningar: docs/dirigent/dmxLookVal.md */
import type { EngineConfig, Mode } from "../config.js";
import type { Frame } from "../analyser.js";
import { doubleFields } from "../doubleFields.js";
import { FIT, fitDistance, fitScore } from "../effects/fit.js";
import { EFFECT_MAP, TIER, TOGGLE_POOL, meetsRequirements, sectionPool } from "../effects/registry.js";

const BUILD_LOOKS: Mode[] = ['upptakt', 'nedrakning', 'fyllning', 'pingpong', 'virvel', 'gryning', 'rulle', 'flod', 'siren', 'stjarnor', 'mullra', 'hiss', 'tratt', 'pulse', 'stegring', 'sug'];
/** Tänder få lampor: aldrig i refrängen. */
const SPARSAM: Mode[] = ['basgang', 'chase', 'split', 'bounce', 'eko', 'vidga', 'varannan', 'nedrakning', 'eq', 'ripple'];
/** Glesa refränglooker: aldrig efter ett drop eller i full fart. */
const DROP_GLES: Mode[] = ['dansparet', 'minnet'];
/** Nästan enhetliga: bara under CALM_BPM. */
const CALM_ONLY: Mode[] = ['aurora'];
const CALM_BPM = 90;
/** Looker som spelar vänstra halvan mot den högra (effects/rig.ts halva). */
const HALVOR: Mode[] = ["fyllning", "kaskad", "pulse", "snap", "startskott", "svall", "vagbrytare"];

const DROP_BEAT_MIN = 0.8;   // dropens look ska visa takten tydligt
const EKO_BASS = 0.85;   // så tydlig basgång ger eko
const TOGGLE_BASS = 0.85;   // så tydlig basgång gör låten till en låt med gruppvisa effekter
const TOGGLE_TRUST = 0.85;   // eller låst takt med så stor tillit och tydlig basgång
const BASS_BOOST = 0.25;
const RECENT_N = 8;
const RECENT_PENALTY = 0.2;
const UNSEEN_BONUS = 0.10;   // en look som inte visats sedan start får en första chans
const PREV_SONG_PENALTY = 0.5;   // inte förra låtens look för samma parti
const TOP_FRAC = 0.8;   // så stor del av poolen är med i valet
const MANUS_TOP = 2;   // men bara de här bästa när låten redan har en look att vara släkt med
const MANUS_REL = 0.5;   // släktskapens vikt
const HIGH_VARV = 3;   // refrängen byter look från och med den här gången i låten
const DWELL_MS = 45000;   // utan analys: byt efter så lång tid
const DWELL_FLAT_MS = 30000;   // enformiga looker

const tierRank = (m: Mode): number => {
  const tier = EFFECT_MAP.get(m)?.tier;
  return tier === 'lugn' ? 0 : tier === 'full' ? 2 : 1;
};
const poolRank = (tier: Mode[]): number => tier === TIER.lugn ? 0 : tier === TIER.fart ? 1 : 2;
const isToggle = (m: Mode): boolean => !!EFFECT_MAP.get(m)?.toggle;
export const isBuildLook = (m: Mode): boolean => BUILD_LOOKS.includes(m);
/** En basstark full-effekt där takten syns. */
const bassStrong = (m: Mode): boolean => {
  const f = FIT[m];
  const e = EFFECT_MAP.get(m);
  return !!f && !!e && e.tier === 'full' && f.bass >= 0.6 && f.punch >= 0.75 && f.beat >= DROP_BEAT_MIN;
};
/** Duger som look efter ett drop. */
export const isDropLook = (m: Mode): boolean => bassStrong(m) && !DROP_GLES.includes(m);
let dropLooks: Mode[] | null = null;   // bäst (bas + punch) först
const bassDropLooks = (): Mode[] => dropLooks ??= [...EFFECT_MAP.keys()].filter(isDropLook)
  .sort((a, b) => (FIT[b]!.bass + FIT[b]!.punch) - (FIT[a]!.bass + FIT[a]!.punch));

/** Det dirigenten vet när den ber om en look. Samma objekt varje ruta; frågan om bytet fylls i av knippan som öppnade. */
export class LookFraga {
  now = 0;   // rutans tid och väggtid (ms)
  nowWall = 0;
  frame: Frame | null = null;
  bpm = 0;
  tier: Mode[] = TIER.fart;
  tierName = 'fart';
  tierChanged = false;
  liveSec = '';   // analysatorns sektion ('' = ingen analys)
  memSection = false;   // sektionen bytte i den här rutan
  bassClear = false;   // tydlig basgång
  middag = false;   // bara lugna looker
  delad = false;   // ställningarna står isär
  takt = false;   // säker takt
  beatTrust = 0;
  // frågan
  drop = false;
  landning = false;   // basen är tillbaka: ny look, aldrig lugn
  allaBuild = false;   // uppbyggnaden har hållit och inte fått sin look
  buildEntry = false;
  buildExit = false;
  secEntry = false;
  constructor() { doubleFields(this); }
}

/** Partiet bytet gäller, manusets nyckel. Dropen och slutet på en uppbyggnad landar i refrängens look. */
function partiAv(q: LookFraga): string {
  if (q.landning) return q.liveSec;
  if (q.allaBuild && !(q.drop && q.liveSec !== 'break')) return 'build';
  if ((q.drop || q.buildExit) && q.liveSec !== 'break') return 'high';
  return q.liveSec;
}

function varfor(q: LookFraga): string {
  if (q.drop) return 'drop';
  if (q.landning) return 'landning';
  if (q.memSection || q.secEntry) return 'sektion';
  if (q.buildEntry || q.allaBuild) return 'build';
  if (q.buildExit) return 'build-slut';
  return q.tierChanged ? 'tier' : 'dwell';
}

export class LookVal {
  /** Looken som spelar. */
  smartMode: Mode = "wave";
  smartCount = 0;   // nya looker sedan start: effektens gruppering växlar på den
  /** Senaste bytet: varför, hur många, när, och när looken har legat för länge. */
  switchWhy = '';
  switchCount = 0;
  lastSwitchAt = 0;
  dwellUntil = 0;
  lastTierName = "";
  lastBassClear = false;
  buildLookAt = 0;   // väggtid när uppbyggnadslooken började (0 = ingen)
  /** Dirigentens väntande byte: en sektionsgräns som inte fått sin look, och om uppbyggnaden har fått sin. */
  pendingSection = false;
  buildEntered = false;

  // låtens manus
  visitKey = '';   // partiet som senast fick en look
  private readonly manus = new Map<string, Mode>();
  private readonly manusHist = new Map<string, Mode[]>();   // alla looker partiet haft i låten
  private readonly visits = new Map<string, number>();   // hur många gånger partiet kommit
  private readonly prevSongLook = new Map<string, Mode>();
  private carryKey = '';   // partiet vars look bärs över låtgränsen
  private manusTog: boolean | null = null;   // låt med gruppvisa effekter (null = inte avgjort)
  // kvällen
  private readonly recentLooks: Mode[] = [];
  private readonly seenLooks = new Set<Mode>();
  readonly lookPlayMs = new Map<Mode, Float64Array>();   // speltid i en cell: ett tal i en Map packas in vid varje skrivning

  constructor(private readonly cfg: EngineConfig) { doubleFields(this); }

  /** Låtgräns: nytt manus. Gränsen kommer mitt i ett parti, så dess look bärs tills partiet är slut eller får en ny. */
  latgrans(): void {
    const key = this.visitKey;
    const look = key ? this.manus.get(key) : undefined;
    this.manusTog = null;
    if (this.manus.size) {
      for (const [k, m] of this.manus) this.prevSongLook.set(k, m);
      console.log(`[dirigent] latgrans: nytt manus (forra: ${[...this.manus].map(([k, m]) => k + '=' + m).join(' ')})`);
      this.manus.clear();
      this.manusHist.clear();
    }
    this.visits.clear();
    this.visitKey = '';
    this.carryKey = look ? key : '';
    if (look) this.manus.set(key, look);
  }

  /** Partiet är nu ett annat: looken som bars över låtgränsen släpps. */
  slappBuren(parti: string): void {
    if (!this.carryKey || parti === this.carryKey) return;
    this.manus.delete(this.carryKey);
    this.carryKey = '';
  }

  spelat(ms: number): void {
    let cell = this.lookPlayMs.get(this.smartMode);
    if (!cell) this.lookPlayMs.set(this.smartMode, cell = new Float64Array(1));
    cell[0] += ms;
  }

  /** Någon lugn look är påslagen (annars har middagen inget att byta till). */
  lugnFinns(): boolean {
    for (let i = 0; i < TIER.lugn.length; i++) {
      if (this.cfg.rotation?.[TIER.lugn[i]] !== false) return true;
    }
    return false;
  }

  /** LOOKBYTET. Säger manuset samma look som spelar blir det inget byte. */
  valj(q: LookFraga): void {
    const parti = partiAv(q);
    if (parti) this.slappBuren(parti);
    let varv = 0;
    if (parti && parti !== this.visitKey) {
      varv = (this.visits.get(parti) ?? 0) + 1;
      this.visits.set(parti, varv);
      this.visitKey = parti;
    }
    const kept = parti ? this.manus.get(parti) : undefined;
    const nyttVarv = parti === 'high' && varv >= HIGH_VARV && !q.drop && !!kept;
    const igen = this.urManuset(q, parti, kept, nyttVarv, varv);
    this.pendingSection = false;
    if (q.allaBuild) this.buildEntered = true;
    if (igen === this.smartMode) return;

    this.lastSwitchAt = q.now;
    this.switchWhy = varfor(q);
    this.switchCount++;
    this.lastTierName = q.tierName;
    this.lastBassClear = q.bassClear;
    this.dwellUntil = q.now + DWELL_MS;
    if (igen) {
      this.smartMode = igen;
      console.log(`[dirigent] manus ${parti}: "${igen}" igen`);
    } else {
      this.nyLook(q, parti, nyttVarv ? kept : undefined);
    }
    this.buildLookAt = isBuildLook(this.smartMode) ? q.nowWall : 0;
    this.recentLooks.push(this.smartMode);
    if (this.recentLooks.length > RECENT_N) this.recentLooks.shift();
    this.seenLooks.add(this.smartMode);
  }

  /** Partiets look ur manuset, om den fortfarande duger. Annars en look partiet haft tidigare i låten. */
  private urManuset(q: LookFraga, parti: string, kept: Mode | undefined, nyttVarv: boolean, varv: number): Mode | undefined {
    const tierNow = poolRank(q.tier);
    const fits = (m: Mode): boolean => this.cfg.rotation?.[m] !== false
      && (parti === 'break' || parti === 'build' || Math.abs(tierRank(m) - tierNow) <= 1)
      && (!q.middag || tierRank(m) === 0);
    // landningen byter alltid, och aldrig till en lugn
    const landar = (m: Mode): boolean => !q.landning || (m !== this.smartMode && tierRank(m) !== 0);
    if (nyttVarv) {   // refrängen kommer igen: den minst spelade av dess andra looker
      const andra = (this.manusHist.get(parti) ?? []).filter((m) => m !== kept && m !== this.smartMode && fits(m));
      if (!andra.length) return undefined;
      const look = this.minstSpelad(andra, q.delad);
      this.manus.set(parti, look);
      console.log(`[dirigent] high-varv ${varv}: nasta look "${look}"`);
      return look;
    }
    if (kept && fits(kept) && !(q.drop && (kept === this.smartMode || !isDropLook(kept))) && landar(kept)) return kept;
    if (!parti || q.drop) return undefined;
    const back = this.manusHist.get(parti)?.find((m) => m !== kept && fits(m) && landar(m));
    if (back) this.manus.set(parti, back);
    return back;
  }

  /** En ny look ur poolen. Den blir partiets look i låtens manus. */
  private nyLook(q: LookFraga, parti: string, undvik: Mode | undefined): void {
    const fore = this.smartMode;
    const profile = q.frame!.profile;
    const bassline = profile.bassline ?? 0;
    const calm = parti === 'break';
    const enabled = (list: Mode[]): Mode[] => list.filter((m) => this.cfg.rotation?.[m] !== false && (!q.middag || EFFECT_MAP.get(m)?.tier === 'lugn'));
    const req = (m: Mode): boolean => meetsRequirements(m, q.bpm, profile);
    const pool = this.poolen(q, parti, enabled, req);
    this.smartCount++;

    // Släkt med låtens första look: samma sorts gruppering, nära passform, och refrängen gärna ett steg upp i energi.
    const anchor = calm ? undefined : (['low', 'high', 'intro'] as const).map((k) => k === parti ? undefined : this.manus.get(k)).find((m) => !!m);
    const slakt = (m: Mode): number => !anchor ? 0
      : MANUS_REL * ((isToggle(m) === isToggle(anchor) ? 0.5 : 0) + 0.5 * Math.max(0, 1 - fitDistance(m, anchor) / 0.8))
        + (parti === 'high' && tierRank(m) > tierRank(anchor) ? 0.1 : 0);
    const recent = (m: Mode): number => this.recentLooks.includes(m) ? RECENT_PENALTY : 0;
    const unseen = (m: Mode): number => !this.seenLooks.has(m) ? UNSEEN_BONUS : 0;
    const prevSong = (m: Mode): number => parti && this.prevSongLook.get(parti) === m ? PREV_SONG_PENALTY : 0;
    /** De bäst passande, bäst först. Aldrig looken som spelar om det finns en annan. */
    const basta = (list: Mode[], score: (m: Mode) => number): Mode[] => {
      const ranked = list.map((m) => ({ m, s: score(m) })).sort((a, b) => b.s - a.s);
      const andra = ranked.filter((x) => x.m !== this.smartMode && x.m !== undvik);
      const kvar = andra.length ? andra : ranked;
      const antal = anchor && parti !== 'build' ? MANUS_TOP : Math.max(3, Math.round(kvar.length * TOP_FRAC));
      return kvar.slice(0, antal).map((x) => x.m);
    };

    // Tydlig basgång eller låst takt gör låten till en låt med gruppvisa effekter. Avgörs en gång per låt.
    const beat = !q.allaBuild && q.takt && q.beatTrust >= TOGGLE_TRUST;
    const bass = !q.allaBuild && q.bassClear && bassline >= TOGGLE_BASS;
    if (parti && this.manusTog === null) this.manusTog = bass || (beat && q.bassClear);
    const everyOther = this.smartCount % 2 === 1;   // utan parti: vartannat byte
    const beatClear = beat && (parti ? !!this.manusTog : everyOther);
    const wantToggles = parti ? parti !== 'build' && !!this.manusTog && !q.allaBuild : beatClear || (bass && everyOther);
    const toggles = wantToggles ? this.togglePoolen(pool, parti, enabled, req) : [];

    if (toggles.length > 0) {
      const top = basta(toggles, (m) => fitScore(m, profile) - recent(m) + unseen(m) - prevSong(m) + slakt(m));
      this.smartMode = this.minstSpelad(top, q.delad);
      console.log(`[dirigent] ${parti ? 'manus ' + parti + ': ' : ''}${beatClear && !bass ? `last takt (tillit ${q.beatTrust.toFixed(2)}` : `tydlig basgang (${bassline.toFixed(2)}`}, ${toggles.length} toggles) -> "${this.smartMode}"`);
    } else {
      const extra = (m: Mode): number => (m === "varannan" && q.bpm >= 140 ? 0.30 : 0)   // dubbeltakt: hellre varannan lampa än hela riggen
        + (q.bassClear && TOGGLE_POOL.includes(m) ? BASS_BOOST : 0)
        - recent(m) + unseen(m) - prevSong(m) + slakt(m)
        + (m === "hjarta" && (calm || q.tier === TIER.lugn) ? 0.20 : 0);
      const top = basta(pool, (m) => fitScore(m, profile) + extra(m));
      this.smartMode = this.minstSpelad(top, q.delad);
      const tierLog = q.tier === TIER.lugn ? "lugn" : q.tier === TIER.fart ? "fart" : "full";
      console.log(`[dirigent] ${parti ? 'manus ' + parti : 'smart'}: ny look "${this.smartMode}" (tier ${tierLog}, pool ${pool.length}, sektion ${q.frame!.section ?? '-'}, basgang ${bassline.toFixed(2)}${calm ? ', lugn' : ''}${anchor ? ', slakt med ' + anchor : ''})`);
    }

    if (q.drop && !isDropLook(this.smartMode)) {   // efter ett drop: alltid en basstark look, aldrig en gles
      const andra = enabled(bassDropLooks()).filter((m) => m !== fore);
      const passar = andra.filter(req);
      const top = passar.length ? passar : andra;
      if (top.length) {
        this.smartMode = this.minstSpelad(top.slice(0, 3), q.delad);
        console.log(`[dirigent] drop: basstark look "${this.smartMode}"`);
      }
    }
    if (EFFECT_MAP.get(this.smartMode)?.flat) this.dwellUntil = q.now + DWELL_FLAT_MS;
    // Riktigt tydlig basgång: eko, där basnoterna går genom lamporna. Inte i uppbyggnad, refräng, break eller efter drop.
    if (bassline >= EKO_BASS && this.smartMode !== 'eko' && fore !== 'eko' && !isBuildLook(this.smartMode) && !q.drop
      && this.cfg.rotation?.eko !== false && q.frame!.section !== 'high' && parti !== 'high' && !calm && !q.middag && req('eko')) {
      this.smartMode = 'eko';
      console.log('[dirigent] tydlig basgang: "eko" i stallet');
    }
    if (parti) this.skrivManus(parti, this.smartMode);
  }

  private skrivManus(parti: string, look: Mode): void {
    this.manus.set(parti, look);
    if (parti === this.carryKey) this.carryKey = '';   // nya låten har valt sin egen look här: den burna är ersatt
    const hist = this.manusHist.get(parti) ?? [];
    if (!hist.includes(look)) hist.push(look);
    this.manusHist.set(parti, hist);
  }

  /** Lookerna att välja bland: energin, partiet och effekternas krav. Ett filter som skulle tömma poolen hoppas över. */
  private poolen(q: LookFraga, parti: string, enabled: (list: Mode[]) => Mode[], req: (m: Mode) => boolean): Mode[] {
    const calm = parti === 'break';
    const tier = calm ? TIER.lugn : q.tier;
    let pool = enabled(tier).filter(req);
    const smalna = (keep: (m: Mode) => boolean): void => {
      const kvar = pool.filter(keep);
      if (kvar.length) pool = kvar;
    };
    // refrängen får låna ur full fart
    if (parti === 'high' && q.tier === TIER.fart) pool = enabled([...TIER.fart, ...TIER.full]).filter(req);
    if (parti) {
      const partiets = sectionPool(parti);
      const egna = parti === 'build' || calm ? enabled(partiets).filter(req) : [];   // uppbyggnad och break har egna looker, före energin
      if (egna.length) pool = egna;
      else smalna((m) => partiets.includes(m));
    }
    if (pool.length === 0) pool = enabled(tier);
    if (pool.length === 0) pool = enabled([...TIER.fart, ...TIER.lugn, ...TIER.full]);
    if (pool.length === 0) pool = ["breathe"];
    smalna((m) => !CALM_ONLY.includes(m) || (q.bpm > 0 && q.bpm < CALM_BPM));
    if (parti === 'build') {
      const build = pool.filter(isBuildLook);
      const kvar = build.length ? build : enabled(BUILD_LOOKS);
      if (kvar.length) pool = kvar;
    }
    if (parti === 'high') smalna((m) => !SPARSAM.includes(m) && !((q.drop || q.tierName === 'full') && DROP_GLES.includes(m)));
    return pool;
  }

  /** De gruppvisa effekterna: helst ur poolen, annars alla som passar. Breaket tar bara ur sina egna, refrängen inga glesa. */
  private togglePoolen(pool: Mode[], parti: string, enabled: (list: Mode[]) => Mode[], req: (m: Mode) => boolean): Mode[] {
    const cut = pool.filter((m) => TOGGLE_POOL.includes(m));
    const alla = cut.length ? cut : parti === 'break' ? [] : enabled(TOGGLE_POOL).filter(req);
    const hela = parti === 'high' ? alla.filter((m) => !SPARSAM.includes(m)) : alla;
    return hela.length ? hela : alla;
  }

  /** Den som spelats minst i kväll. Står ställningarna isär räknas en look i halvor bara halva tiden, så den tas oftare. */
  private minstSpelad(top: Mode[], delad: boolean): Mode {
    let best = top[0];
    let least = Infinity;
    for (const m of top) {
      const ms = (this.lookPlayMs.get(m)?.[0] ?? 0) * (delad && HALVOR.includes(m) ? 0.5 : 1);
      if (ms < least) {
        least = ms;
        best = m;
      }
    }
    return best;
  }
}
