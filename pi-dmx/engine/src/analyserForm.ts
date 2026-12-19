/** LÅTENS FORM (2026-12-19): känner igen att en del av låten kommer tillbaka, ur ljudets likhet. Anteckningar: docs/analysator/analyserForm.md */
import { stabilise, type Ser, type FormOut } from "./analyserFack.js";

const DIM = 20, MAX_PARTI = 128;   // 8 band + 12 tonklasser per takt
const LIK = 0.7, AVVIK = 0.15, FOLJD = 4;   // partiet liknar ett tidigare, takten avviker från partiets egna, takter innan partiet jämförs
const BAND_DB = 6;   // så många dB skillnad i bandens form (rms över banden) = ingen likhet
const TAKT_MIN = 0.6, TAKT_MAX = 1.5;   // en hel takt, i takter

/** DET FORMEN LÄSER (workern). Inget annat går att nå. */
export interface FormReads {
  hop:      Ser<'L', 'hop', 'nowWall'>;
  clock:    Ser<'L', 'clock', 'bpm' | 'barPos'>;
  spectrum: Ser<'L', 'spectrum', 'bandDbRaw' | 'chroma'>;
}

/** Likheten 0..1 mellan två avtryck (summor över na och nb takter): hälften bandens form (rms-skillnad i dB), hälften tonklasserna (vinkel). */
function lik(a: ArrayLike<number>, oa: number, na: number, b: ArrayLike<number>, ob: number, nb: number): number {
  let e = 0; for (let k = 0; k < 8; k++) { const x = a[oa + k] / na - b[ob + k] / nb; e += x * x; }
  const band = 1 - Math.sqrt(e / 8) / BAND_DB;
  let d = 0, qa = 1e-12, qb = 1e-12; for (let k = 8; k < DIM; k++) { const x = a[oa + k], y = b[ob + k]; d += x * y; qa += x * x; qb += y * y; }
  const ton = d / Math.sqrt(qa * qb);
  return 0.5 * (band > 0 ? band : 0) + 0.5 * (ton > 0 ? ton : 0);
}

export class FormTracker {
  private readonly h: FormReads['hop']; private readonly ck: FormReads['clock']; private readonly sp: FormReads['spectrum'];
  constructor(r: FormReads, private readonly o: FormOut) {   // läser: r, lämnar ut: o
    this.h = r.hop; this.ck = r.clock; this.sp = r.spectrum;
    stabilise(this);
  }
  private readonly acc = new Float64Array(DIM); private accN = 0;   // taktens summa
  private readonly v = new Float64Array(DIM); private readonly vPrev = new Float64Array(DIM);   // taktens avtryck, förra taktens
  private readonly pV = new Float32Array(MAX_PARTI * DIM);   // de stängda partiernas medelavtryck: bandens form i dB, tonklasserna med längd 1
  private readonly pLen = new Int16Array(MAX_PARTI); private readonly pDel = new Int16Array(MAX_PARTI);
  private readonly pSum = new Float64Array(DIM); private pN = 0; private hemSum = 0; private hemN = 0;   // det öppna partiet: summa, takter, takternas likhet mot summan
  private cur = 0; private nDel = 0; private frammande = 0; private ref = -1;   // öppet parti, delar hittills, avvikande takter i rad, partiet det öppna liknar
  private barAt = 0; private phPrev = 0;

  /** Låtgränsen: allt nollas. */
  reset(): void {
    this.cur = 0; this.nDel = 0; this.frammande = 0; this.ref = -1; this.barAt = 0; this.pN = 0; this.hemSum = 0; this.hemN = 0; this.accN = 0;
    this.acc.fill(0); this.pSum.fill(0); this.pLen.fill(0); this.pDel.fill(0);
    const o = this.o; o.del = 0; o.sakerhet = 0; o.taktIDel = 0; o.langdForra = 0; o.kvar = 0; o.takter = 0;
  }

  /** Per post: samla taktens avtryck; på ettan stängs takten. */
  step(): void {
    const bpm = this.ck.bpm, pos = this.ck.barPos;
    if (!(bpm > 0) || pos < 0) { this.barAt = 0; return; }
    const bar = 240000 / bpm, now = this.h.nowWall, ph = pos % 1;
    if (this.barAt === 0) { this.barAt = now; this.acc.fill(0); this.accN = 0; }
    else if (ph < this.phPrev - 0.5) {
      const len = (now - this.barAt) / bar;
      if (len > TAKT_MIN && len < TAKT_MAX && this.accN > 0) this.takt();
      this.barAt = now; this.acc.fill(0); this.accN = 0;
    }
    this.phPrev = ph;
    const a = this.acc, db = this.sp.bandDbRaw, c = this.sp.chroma;
    for (let b = 0; b < 8; b++) a[b] += db[b];
    for (let k = 0; k < 12; k++) a[8 + k] += c[k];
    this.accN++;
  }

  /** Det öppna partiet stängs och ett nytt börjar. */
  private nyttParti(): void {
    const o = this.o, ps = this.pSum, pv = this.pV, oc = this.cur * DIM;
    for (let b = 0; b < 8; b++) pv[oc + b] = ps[b] / this.pN;
    let q = 1e-12; for (let k = 8; k < DIM; k++) q += ps[k] * ps[k];
    q = 1 / Math.sqrt(q); for (let k = 8; k < DIM; k++) pv[oc + k] = ps[k] * q;
    this.pLen[this.cur] = this.pN;
    this.cur++; this.pLen[this.cur] = 0; this.pDel[this.cur] = 0;
    this.frammande = 0; this.hemSum = 0; this.hemN = 0; this.ref = -1;
    o.del = 0; o.sakerhet = 0; o.taktIDel = 0; o.langdForra = 0; o.kvar = 0;
  }

  /** En hel takt: avtryck, parti, partiet mot låtens tidigare partier. */
  private takt(): void {
    if (this.cur >= MAX_PARTI - 1) { this.reset(); return; }
    const v = this.v, a = this.acc, o = this.o, ps = this.pSum;
    { let m = 0; for (let b = 0; b < 8; b++) m += a[b]; m /= 8;   // bandens form utan nivå
      for (let b = 0; b < 8; b++) v[b] = (a[b] - m) / this.accN; }
    { let m = 0; for (let k = 8; k < DIM; k++) m += a[k]; m /= 12;   // tonklassernas form
      let s = 1e-12; for (let k = 8; k < DIM; k++) { const x = a[k] - m; s += x * x; }
      const g = 1 / Math.sqrt(s); for (let k = 8; k < DIM; k++) v[k] = (a[k] - m) * g; }
    let hemma = true;
    if (this.pN >= 2) {
      const d = lik(v, 0, 1, ps, 0, this.pN);
      hemma = this.hemN === 0 || d >= this.hemSum / this.hemN - AVVIK;
      if (hemma) { this.hemSum += d; this.hemN++; }
    }
    if (hemma) { this.frammande = 0; for (let k = 0; k < DIM; k++) ps[k] += v[k]; this.pN++; }
    else if (++this.frammande >= 2) {   // två avvikande takter i rad: nytt parti från den första
      this.nyttParti();
      for (let k = 0; k < DIM; k++) ps[k] = this.vPrev[k] + v[k];
      this.pN = 2;
    }
    this.vPrev.set(v);
    o.takter++;
    if (this.pN < FOLJD) return;
    const pv = this.pV; let best = -1, bestSim = LIK;
    for (let p = 0; p < this.cur; p++) {
      if (this.pLen[p] < FOLJD) continue;
      const d = lik(pv, p * DIM, 1, ps, 0, this.pN);
      if (d >= bestSim) { best = p; bestSim = d; }
    }
    this.ref = best;
    if (best >= 0) {
      if (this.pDel[best] === 0) this.pDel[best] = ++this.nDel;
      this.pDel[this.cur] = this.pDel[best];
      const kvar = this.pLen[best] - this.pN;
      o.del = this.pDel[best]; o.sakerhet = bestSim; o.taktIDel = this.pN; o.langdForra = this.pLen[best]; o.kvar = kvar > 0 ? kvar : 0;
    } else { this.pDel[this.cur] = 0; o.del = 0; o.sakerhet = 0; o.taktIDel = 0; o.langdForra = 0; o.kvar = 0; }
  }
}
