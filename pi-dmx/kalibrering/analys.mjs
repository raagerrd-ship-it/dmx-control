// KALIBRERING AV LJUDET (2026-12-10, ägarens idé): rummets kurva ur ett inspelat svep.
// Eget program bredvid ljuskedjan - läser ingenting ur motorn och motorn läser ingenting härifrån.
// Rena funktioner, inga beroenden. Svepet är känt, inspelningen kommer från en telefon i rummet:
// kvoten mellan dem, band för band, är högtalarnas och rummets kurva.

export const RATE = 48000;
/** Flow 8:s nio band på huvudutgången (MIDI-kanal 8, CC 11-19). */
export const BAND = [62, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];

// Svepet: tystnad, en ton som glider 40 Hz -> 20 kHz med lika lång tid per oktav, tystnad (plats för efterklangen).
const F0 = 40, F1 = 20000, SVEP_S = 8, FORE_S = 0.3, EFTER_S = 0.5, AMP = 0.25;   // AMP 0,25 = -12 dBFS

/** Svepet i takten rate. Det räknas ur en formel, så det blir exakt i vilken takt som helst. */
export function svep(rate = RATE) {
  const nFore = Math.round(FORE_S * rate), n = Math.round(SVEP_S * rate), x = new Float64Array(nFore + n + Math.round(EFTER_S * rate));
  const k = Math.log(F1 / F0), ton = Math.round(0.02 * rate);
  for (let i = 0; i < n; i++) {
    let a = AMP;
    if (i < ton) a *= i / ton; else if (i > n - ton) a *= (n - i) / ton;   // mjuk start och slut, annars knäpper det
    x[nFore + i] = a * Math.sin(2 * Math.PI * F0 * SVEP_S / k * (Math.exp(i / rate / SVEP_S * k) - 1));
  }
  return x;
}
export const svepSek = () => FORE_S + SVEP_S + EFTER_S;

/** 16 bitar, samma signal i båda kanalerna. */
export function wav(x, kanaler = 2) {
  const b = Buffer.alloc(44 + x.length * 2 * kanaler);
  b.write("RIFF", 0); b.writeUInt32LE(b.length - 8, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(kanaler, 22); b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 2 * kanaler, 28);
  b.writeUInt16LE(2 * kanaler, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(x.length * 2 * kanaler, 40);
  for (let i = 0, o = 44; i < x.length; i++) {
    const v = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767)));
    for (let c = 0; c < kanaler; c++, o += 2) b.writeInt16LE(v, o);
  }
  return b;
}

/** Radix 2 på plats. inv = true ger den omvända, delad med n. */
export function fft(re, im, inv = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const v = (inv ? 2 : -2) * Math.PI / len, wr = Math.cos(v), wi = Math.sin(v), h = len >> 1;
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let j = i; j < i + h; j++) {
        const ur = re[j], ui = im[j], tr = re[j + h] * cr - im[j + h] * ci, ti = re[j + h] * ci + im[j + h] * cr;
        re[j] = ur + tr; im[j] = ui + ti; re[j + h] = ur - tr; im[j + h] = ui - ti;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
  if (inv) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}

function glesa(x, d) {   // medel av d sampel i taget: grovt lågpass, gott nog för att HITTA svepet
  const ut = new Float64Array(Math.floor(x.length / d));
  for (let i = 0; i < ut.length; i++) { let s = 0; for (let j = 0; j < d; j++) s += x[i * d + j]; ut[i] = s / d; }
  return ut;
}
function effekt(x, fran, till, m) {   // effektspektrum av x[fran..till), nollfyllt till m
  const re = new Float64Array(m), im = new Float64Array(m);
  for (let i = Math.max(0, fran), e = Math.min(till, x.length); i < e; i++) re[i - fran] = x[i];
  fft(re, im);
  const p = new Float64Array(m / 2);
  for (let i = 0; i < p.length; i++) p[i] = re[i] * re[i] + im[i] * im[i];
  return p;
}
function summa(p, hzPerSteg, lo, hi) {
  let s = 0;
  for (let i = Math.max(1, Math.ceil(lo / hzPerSteg)), e = Math.min(p.length - 1, Math.floor(hi / hzPerSteg)); i <= e; i++) s += p[i];
  return s;
}
const db = (v) => 10 * Math.log10(Math.max(v, 1e-30));

/**
 * y: inspelningen (mono, -1..1), rate: dess samplingstakt. Allt räknas i inspelningens egen takt
 * (en omräkning till 48 kHz med rak interpolation tappade 2 dB i översta bandet, provat 12-10).
 * Svar: nio band i dB (medel av 250 Hz-4 kHz = 0), en finare kurva i tersband, och hur säkert varje band är.
 */
export function analysera(y, rate) {
  const x = svep(rate), nFore = Math.round(FORE_S * rate);
  if (y.length < x.length) return { ok: false, fel: "inspelningen är kortare än svepet" };
  if (y.length > 20 * rate) return { ok: false, fel: "inspelningen är längre än 20 s" };

  // 1. Var i inspelningen ligger svepet? Korskorrelation på glesade signaler (cirka 6 kHz).
  const D = Math.max(1, Math.round(rate / 6000)), yd = glesa(y, D), xd = glesa(x, D);
  let M = 1 << 16; while (M < yd.length + xd.length) M <<= 1;
  const yr = new Float64Array(M), yi = new Float64Array(M), xr = new Float64Array(M), xi = new Float64Array(M);
  yr.set(yd); xr.set(xd); fft(yr, yi); fft(xr, xi);
  for (let i = 0; i < M; i++) { const a = yr[i] * xr[i] + yi[i] * xi[i], b = yi[i] * xr[i] - yr[i] * xi[i]; yr[i] = a; yi[i] = b; }
  fft(yr, yi, true);
  let lag = 0, topp = 0, kv = 0;
  for (let i = 0; i < yd.length; i++) { const a = Math.abs(yr[i]); kv += a * a; if (a > topp) { topp = a; lag = i; } }
  if (topp < 8 * Math.sqrt(kv / yd.length)) return { ok: false, fel: "hittar inget svep i inspelningen" };
  const start = lag * D;
  if (start + x.length - Math.round(0.4 * rate) > y.length) return { ok: false, fel: "inspelningen tog slut före svepet" };

  // 2. Effekt per band: inspelningen över svepets tid mot svepet självt.
  let MS = 1 << 16; while (MS < x.length) MS <<= 1;
  const steg = rate / MS, py = effekt(y, start, start + x.length, MS), px = effekt(x, 0, x.length, MS);
  // 3. Rummets brus: den TYSTASTE kvartssekunden före tonen, räknad om till svepets längd.
  // (12-12, ägarens fem mätningar: hela sekunden före tonen innehöll knapptrycket och handen på telefonen,
  // -50 dBFS mot rummets -72. Det gav falska "för svagt" och drog bort bas som fanns: ett tersband hamnade på -18 dB.)
  const brusN = Math.round(0.25 * rate), brusSlut = start + nFore - Math.round(0.05 * rate), hopp = Math.round(0.05 * rate);
  let brusFran = -1, tystast = Infinity;
  for (let a = 0; a + brusN <= brusSlut; a += hopp) {
    let s = 0; for (let i = a; i < a + brusN; i++) s += y[i] * y[i];
    if (s < tystast) { tystast = s; brusFran = a; }
  }
  const pb = brusFran >= 0 ? effekt(y, brusFran, brusFran + brusN, MS) : null;

  const rad = (hz, bredd) => {
    const lo = hz / bredd, hi = Math.min(hz * bredd, F1, 0.45 * rate), sy = summa(py, steg, lo, hi);
    const brus = pb ? summa(pb, steg, lo, hi) * x.length / brusN : 0;   // brusets del av bandet dras ifrån, annars lyfter det svaga band
    return { hz, db: db(Math.max(sy - brus, 0.05 * sy) / summa(px, steg, lo, hi)), snr: pb ? db(sy / brus) : null };
  };
  const band = BAND.map((hz) => rad(hz, Math.SQRT2));
  const ters = []; for (let k = -13; k <= 12; k++) ters.push(rad(1000 * 2 ** (k / 3), 2 ** (1 / 6)));
  const noll = band.filter((b) => b.hz >= 250 && b.hz <= 4000).reduce((s, b) => s + b.db, 0) / 5;
  const rund = (v) => (v === null ? null : Math.round(v * 10) / 10);
  for (const r of band.concat(ters)) { r.hz = Math.round(r.hz); r.db = rund(r.db - noll); r.snr = rund(r.snr); r.osaker = r.snr !== null && r.snr < 10; }

  let max = 0, klipp = 0;
  for (let i = start; i < Math.min(y.length, start + x.length); i++) { const a = Math.abs(y[i]); if (a > max) max = a; if (a >= 0.985) klipp++; }
  return { ok: true, startS: Math.round((start + nFore) / rate * 100) / 100, toppDbfs: rund(2 * db(max)), klipper: klipp > 5, band, ters };
}
