/** SHOWEN, kvällens stund "show": ett eget ljus som inte använder effekterna. moment.ts blandar in det som de andra stunderna. */
import type { FixtureConfig } from "./config.js";
import { lampLevel } from "./kedjan/output.js";

/** Motorns takt till showen (effects.ts ctx, satt före stunden varje ruta). */
export interface ShowBeat { beatIdx: number; beatFrac: number; hasBeat: boolean; bassBody: number; bassline: number; bassNoteIdx: number; dropEnv: number; section: string;
  drum: { kick: number; snare: number; hat: number; bass: number } | null; frame: { voice: number; voicePhraseIdx: number; spec: { sub: number; kick: number; bass: number; lowMid: number; mid: number; highMid: number } } | null }

/** De sex rena kulörerna: 0 röd, 1 gul, 2 grön, 3 cyan, 4 blå, 5 magenta. */
export const SECT: [number, number, number][] = [[1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1], [1, 0, 1]];
/** Ljusandel -> lampans nivå (output.ts). */
export const toV = (fx: FixtureConfig | undefined, share: number): number => lampLevel(fx, Math.max(0, Math.min(1, share)));
const SHOW_TOP = 0.95;   // lampans tak (output lägger sina 95 % ovanpå)
const VOL_REF = 0.2;   // musikens volym till showen: följd över 5 s, ladans musik har level-median ~0,19

/** SHOWEN (ägaren i ladan 2026-11-07: 'ett specialläge med en show ... ej vanliga effekterna' + 'tänk helt utanför boxen' + 'detta är bara
 *  för att få inspiration'): ljuset följer MUSIKENS DRAMATURGI, inte ett takt-schema och inte effekternas pulser.
 *   MÖRKRET     (lugnt / intro / break): allt svart; EN lampa glöder upp på varje basnot, på tonens plats (låg vänster, hög höger)
 *   SOLUPPGÅNG  (build): pulsfritt sken röd -> orange -> gul som stiger med uppbyggnadens ålder
 *   FRYS        (drop): en stilla bild i fyra kulörer i 0,5 s (ägaren: 4 s låste lamporna), sedan ORKESTERN i 8 s (stop-motion utan strobe:
 *               lampornas strobe är okalibrerad, 127 = ~10 Hz, och uttoningen tar mörkret mellan RGB-blixtar)
 *   ORKESTERN   (refräng, var 8:e takt): varje lampa en musiker - kick (röd), bas (blå), virvel (gul), röst/synth (magenta)
 *   PIANOT      (refräng annars + övrigt): basgången vandrar över lamporna efter tonhöjd (bandkvoten bas/(sub+kick+bas))
 *  Inget vitt, ingen strobe; nedgången tas av motorns uttoning per lampa (aldrig snabbare). */
export class StundShow {
  /** Sätts av moment.ts varje ruta: musiken, lamporna i riggens ordning, och volymen följd över 5 s. */
  beat?: ShowBeat;
  fixtures: FixtureConfig[] = [];
  vol = 0;
  private readonly tgt: [number, number, number] = [0, 0, 0];
  private sh = new Float32Array(0);
  private shAt = 0;
  private pitchS = 0.5;
  private lastNote = -1;
  private lastDrop = 0;
  private lone = -1;
  private loneHop = 0;
  private phrase = -1;
  private singerSect = 5;
  private balls = [0, 2, 3, -2];
  private ballSect = [5, 0];
  private kPrev = 0;
  private sPrev = 0;
  private freezeUntil = 0;
  private dropOrchUntil = 0;
  private freezeN = 0;
  private buildAt = 0;
  private lastSec = '';
  private glow = new Float32Array(0);
  private glowS = new Int8Array(0);
  /** Lampa i av n. Lampa 0 räknar rutan. */
  lampa(i: number, n: number, nowWall: number): [number, number, number] {
    if (this.sh.length !== n * 3) {
      this.sh = new Float32Array(n * 3);
      this.glow = new Float32Array(n);
      this.glowS = new Int8Array(n);
    }
    if (i === 0) this.showTick(n, nowWall);
    this.tgt[0] = this.sh[i * 3];
    this.tgt[1] = this.sh[i * 3 + 1];
    this.tgt[2] = this.sh[i * 3 + 2];
    return this.tgt;
  }
  private put(i: number, sect: number, share: number, presence: number) {
    const v = toV(this.fixtures[i], SHOW_TOP * Math.max(0, Math.min(1, share)) * presence), s = SECT[sect];
    this.sh[i * 3] = s[0] * v;
    this.sh[i * 3 + 1] = s[1] * v;
    this.sh[i * 3 + 2] = s[2] * v;
  }
  private showTick(n: number, now: number) {
    const dt = this.shAt > 0 ? Math.min(0.2, (now - this.shAt) / 1000) : 0.025;
    this.shAt = now;
    const c = this.beat, fr = c?.frame, sp = fr?.spec, dr = c?.drum;
    const presence = Math.min(1, this.vol / VOL_REF);
    this.sh.fill(0);
    if (!c || !sp || !dr) { for (let i = 0; i < n; i++) this.put(i, 4, 0.15, presence); return; }
    // tonhöjden i basen: andelen övre bas mot sub + kick (0 = djup ton, 1 = hög), glättad 80 ms
    const tot = sp.sub + sp.kick + sp.bass + 1e-6, pitch = Math.max(0, Math.min(1, (0.5 * sp.kick + sp.bass) / tot * 1.4 - 0.2));
    this.pitchS += (pitch - this.pitchS) * Math.min(1, dt / 0.08);
    const note = c.bassNoteIdx !== this.lastNote;
    this.lastNote = c.bassNoteIdx;
    const noteLamp = Math.round(this.pitchS * (n - 1)), noteSect = [0, 5, 4, 3][Math.min(3, Math.floor(this.pitchS * 4))];
    // dropen: kanten -> FRYS
    if (c.dropEnv > 0.6 && this.lastDrop <= 0.6) {
      this.freezeUntil = now + 500;
      this.dropOrchUntil = now + 8000;
      this.freezeN++;
    }
    this.lastDrop = c.dropEnv;
    const sec = c.section ?? '';
    if (sec !== this.lastSec) {
      if (sec === 'build') this.buildAt = now;
      this.lastSec = sec;
    }
    for (let i = 0; i < n; i++) this.glow[i] *= Math.exp(-dt / 0.45);
    if (now < this.freezeUntil) {                                   // FRYS
      const pal = [[5, 1, 3, 0], [0, 3, 1, 4], [4, 1, 5, 2], [2, 5, 0, 3]][this.freezeN % 4];
      for (let i = 0; i < n; i++) this.put(i, pal[i % 4], 1, 1);
      return;
    }
    // + okänd takt (ägaren 11-07: sångaren är perfekt då)
    const quiet = this.vol < VOL_REF * 0.35 || sec === 'break' || sec === 'intro' || !c.hasBeat;
    if (quiet) {                                                    // MÖRKRET: en lampa per basnot
      // SÅNGAREN (ägaren 11-07: 'jag gillade den ensamma, typ som sångaren sjunger själv' + 'följ energin på högre Hz så den följer
      // sången'):
      // EN lampa, ljusstyrkan = röstbandet (lowMid/mid/highMid, ~250 Hz-3,5 kHz) glättat 60 ms; ny FRAS (rösten tillbaka efter >= 350 ms
      // tystnad) = ny plats (aldrig samma lampa två gånger i rad) och ny kulör.
      if (fr.voicePhraseIdx !== this.phrase) {   // ny fras
        this.phrase = fr.voicePhraseIdx;
        let k = this.lone + (this.loneHop++ % 2 ? 1 : 2);
        if (n > 1) {
          k = ((k % n) + n) % n;
          if (k === this.lone) k = (k + 1) % n;
        } else k = 0;
        this.lone = k;
        this.singerSect = [5, 0, 3, 1, 4][this.loneHop % 5];
      }
      if (this.lone >= n) this.lone %= n;   // färre lampor mitt i en fras: rösten flyttar till en som finns
      this.put(this.lone, this.singerSect, fr.voice, 1);
      return;
    }
    if (sec === 'build') {                                          // SOLUPPGÅNG
      const age = (now - this.buildAt) / 1000, rise = Math.min(1, age / 14);
      const sect = rise < 0.4 ? 0 : 1, mixOrange = rise >= 0.4 && rise < 0.75;
      for (let i = 0; i < n; i++) this.put(i, mixOrange && i % 2 === 0 ? 0 : sect, 0.12 + 0.75 * rise * rise, presence);
      return;
    }
    // BOLLARNA (ägaren 11-07: 'när refräng körs och bra bastakt, hitta på något nytt'): FYSIK i stället för takt. Två ljusbollar med massa
    // rullar över raden: kicken knuffar kickbollen (hårdare kick = längre), virveln knuffar virvelbollen åt andra hållet; friktion, studs
    // mot
    // väggarna (ny kulör vid varje studs). Lampan visar den starkaste bollen (ingen blandning -> inget vitt). Basens kropp glöder svagt
    // under.
    if (sec === 'high' && (c.bassline >= 0.55 || c.bassBody > 0.6) && now >= this.dropOrchUntil) {
      const kickHit = dr.kick > 0.6 && this.kPrev <= 0.45,
        snHit = dr.snare > 0.6 && this.sPrev <= 0.45;
      this.kPrev = dr.kick;
      this.sPrev = dr.snare;
      const W = Math.max(1, n - 1), B = this.balls;
      if (kickHit) B[1] += (B[1] >= 0 ? 1 : -1) * (3 + 5 * dr.kick);
      if (snHit) B[3] += (B[3] >= 0 ? 1 : -1) * (2.5 + 4 * dr.snare);
      for (const k of [0, 2]) {
        B[k + 1] *= Math.exp(-dt * 2.2);                                   // friktion
        B[k] += B[k + 1] * dt;
        if (B[k] < 0) {
          B[k] = -B[k];
          B[k + 1] = Math.abs(B[k + 1]) * 0.8;
          this.ballSect[k / 2] = (this.ballSect[k / 2] + 1) % 6;
        }
        if (B[k] > W) {
          B[k] = 2 * W - B[k];
          B[k + 1] = -Math.abs(B[k + 1]) * 0.8;
          this.ballSect[k / 2] = (this.ballSect[k / 2] + 1) % 6;
        }
      }
      for (let i = 0; i < n; i++) {
        const a1 = Math.max(0, 1 - Math.abs(i - B[0]) * 0.9) ** 2 * Math.min(1, 0.35 + Math.abs(B[1]) / 4);
        const a2 = Math.max(0, 1 - Math.abs(i - B[2]) * 0.9) ** 2 * Math.min(1, 0.3 + Math.abs(B[3]) / 4) * 0.85;
        const glow = 0.08 * Math.min(1, c.bassBody);
        if (a1 >= a2) this.put(i, this.ballSect[0], Math.max(a1, glow), presence); else this.put(i, (this.ballSect[1] + 3) % 6, Math.max(a2, glow), presence);
      }
      return;
    }
    // efter frysen: orkestern tar dropen
    const orch = now < this.dropOrchUntil || (sec === 'high' && Math.floor(c.beatIdx / 32) % 2 === 0);
    if (orch) {                                                     // ORKESTERN
      const voice = Math.max(0, Math.min(1, (sp.mid - 0.25) * 1.6));
      const parts: [number, number][] = [[0, dr.kick], [4, Math.pow(sp.bass, 1.5)], [1, dr.snare], [5, voice]];
      for (let i = 0; i < n; i++) { const [sect, lvl] = parts[i % 4]; this.put(i, sect, lvl, presence); }
      return;
    }
    // PIANOT: basnoten tänder lampan på sin tonhöjd, styrkan ur basen
    if (note) {
      this.glow[noteLamp] = Math.max(this.glow[noteLamp], 0.35 + 0.65 * Math.min(1, c.bassBody));
      this.glowS[noteLamp] = noteSect;
    }
    for (let i = 0; i < n; i++) if (this.glow[i] > 0.01) this.put(i, this.glowS[i], this.glow[i], presence);
  }
}
