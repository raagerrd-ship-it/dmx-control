/**
 * Färg-primitiver som delas av alla effekter och motorn.
 * Rena funktioner — ingen delad state, inga beroenden mot motorn.
 */

/**
 * HSV → RGB för PAR-kannor med stora diskreta R/G/B-lysdioder som inte kan blanda toner: mättnaden snäpps till ren färg eller vitt.
 * All mjukhet ligger i ljusstyrkan (v). Färgtonen kommer redan sektorsnäppt (mixedSector() ger heltalssektorer / 6).
 * ÅTERANVÄNDA FÄRGER: resultatet är en av 32 arrayer i en ring, inte en ny array per anrop (~800/s). KONTRAKT: använd resultatet
 * direkt eller kopiera det, spara det aldrig mellan rutor. Motorn kopierar effektens färg till en egen buffert per lampa direkt
 * efter effect.render.
 */
const RING: [number, number, number][] = Array.from({ length: 32 }, () => [0.5, 0.5, 0.5] as [number, number, number]);
let ringAt = 0;
// hsv-grenarna som tabell (liten bytekod): vilket av v/q/p/t som blir r, g, b för sektor 0..4 och default (5).
const VQPT = new Float64Array(4);   // 0 v, 1 q, 2 p, 3 t
const SEL = new Uint8Array([0, 3, 2, /*1*/ 1, 0, 2, /*2*/ 2, 0, 3, /*3*/ 2, 1, 0, /*4*/ 3, 2, 0, /*default*/ 0, 2, 1]);
/**
 * EFFEKTERNAS FÄRG: samma räkning som hsvToRgb plus mättnadsgolvet DMX_SAT_FLOOR. Effekterna importerar den DIREKT i stället för
 * att anropa c.hsv: V8 på boxen slutade inlina anropet genom ctx och packade då in h/s/v vid varje anrop (~34 kB/s skräp). En
 * modulfunktion är en konstant som kan inlinas. Därför är räkningen en egen kopia. Samma kontrakt som hsvToRgb: använd resultatet
 * direkt eller kopiera det.
 */
export function hsv(h: number, s: number, v: number): [number, number, number] {
  s = s >= 0.5 ? 1 : 0;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  // EN skrivning till ringen: med ett anrop per gren blir funktionen för stor för att inlinas i effekterna.
  const k = i % 6, j = k >= 0 && k <= 4 ? k * 3 : 15;   // 15 = default-grenen (5, negativt, NaN)
  VQPT[0] = v;
  VQPT[1] = q;
  VQPT[2] = p;
  VQPT[3] = t;
  const o = RING[ringAt];
  ringAt = (ringAt + 1) & 31;
  o[0] = VQPT[SEL[j]];
  o[1] = VQPT[SEL[j + 1]];
  o[2] = VQPT[SEL[j + 2]];
  return o;
}
/** MJUK PULS (ägaren i ladan: 'de får gärna köra men med mjuka stigningen och ner igen'): stiger mjukt (smoothstep) på `rise`
 *  slag, klingar ut exponentiellt på `tau`. f = fasen sedan slaget (0..1). Delas av refrängeffekterna. */
export const soft = (f: number, rise: number, tau: number) => {
  if (f < rise) {
    const x = f / rise;
    return x * x * (3 - 2 * x);
  }
  return Math.exp(-(f - rise) / tau);
};

/** MJUK UPPGÅNG FÖR RÅA ENVELOPES: onset/trumenveloper hoppar från 0 till fullt på en ruta (AV/PÅ). En smoother per effekt
 *  håller ett värde per lampa och låter det STIGA med tidskonstanten `riseS`; nedgången följer direkt (motorns uttoning tar fallet).
 *  Anropas en gång per lampa och ruta med effektens lampindex och c.now (ms). nolla: effektens nolla (types.ts). */
export function makeRise(riseS: number) {
  const val: number[] = [], at: number[] = [];
  const steg = (i: number, now: number, x: number): number => {
    const prev = val[i] ?? 0, dt = Math.max(0, Math.min(0.2, (now - (at[i] ?? now)) / 1000));
    const y = x <= prev ? x : prev + (x - prev) * Math.min(1, dt / riseS);
    val[i] = y;
    at[i] = now;
    return y;
  };
  return Object.assign(steg, { nolla: (): void => { val.length = 0; at.length = 0; } });
}

/** SLÄCKT: effekternas 0/0/0, en gång i stället för en ny array per lampa. Läses bara (motorn kopierar effektens färg). */
export const SLACKT: [number, number, number] = [0, 0, 0];

export function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  s = s >= 0.5 ? 1 : 0;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  // EN skrivning till ringen: med ett anrop per gren blir funktionen för stor för att inlinas i effekterna.
  const k = i % 6, j = k >= 0 && k <= 4 ? k * 3 : 15;   // 15 = default-grenen (5, negativt, NaN)
  VQPT[0] = v;
  VQPT[1] = q;
  VQPT[2] = p;
  VQPT[3] = t;
  const o = RING[ringAt];
  ringAt = (ringAt + 1) & 31;
  o[0] = VQPT[SEL[j]];
  o[1] = VQPT[SEL[j + 1]];
  o[2] = VQPT[SEL[j + 2]];
  return o;
}
