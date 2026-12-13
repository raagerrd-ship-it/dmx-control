// LUGNARE DISKANT NÄR VOLYMEN ÖKAR (2026-12-13, ägaren: "är det inte ofta diskanten man vill lugna på kvällen
// när musiken ökar?" - "Båda"). Två vägar till samma sänkning, ovanpå rummets inställning:
//   A. en ratt på hyrarens sida: normal, mjukare, mjukast
//   B. av sig själv: ju närmare festnivå musiken spelas, desto mer sänks diskanten, långsamt
// Den starkaste av de två gäller (de läggs inte ihop), så sänkningen blir aldrig mer än 4 dB.
// Rena funktioner. Talen är ett första förslag och ska ställas efter ägarens öra i ladan.
import { BAND } from "./analys.mjs";

/** Banden som sänks: 2, 4 och 8 kHz. Där sitter hårdheten; 16 kHz lämnas. */
export const DISKANTBAND = [5, 6, 7];
/** Rattens tre lägen, i dB. */
export const STEG = [0, -2, -4];

const AUTO_MAX = -4;      // mest som sänks av sig själv
const UNDER = 6, OVER = 6;   // från 6 dB under festnivå (ingen sänkning) till 6 dB över (full sänkning); vid festnivå -2 dB
const TYST = 30;          // så här långt under festnivå räknas som paus: då står sänkningen kvar till nästa låt
const TAKT = 0.5;         // högst så här många dB per steg (ett steg var tionde sekund): ingen ska höra klangen ändras

/** Dit sänkningen ska, i dB (0..-4, halva steg). null = paus i musiken, rör inget. */
export function autoMal(niva, fest) {
  if (niva < fest - TYST) return null;
  const x = Math.max(0, Math.min(1, (niva - (fest - UNDER)) / (UNDER + OVER)));
  return Math.round(AUTO_MAX * x * 2) / 2 + 0;   // + 0: aldrig -0
}
/** Ett steg mot målet. */
export const autoSteg = (nu, mal) => nu + Math.max(-TAKT, Math.min(TAKT, mal - nu));

/** De nio banden som mixern ska få: rummets inställning med diskantsänkningen ovanpå. */
export function total(rum, manuell, auto) {
  const ner = Math.min(manuell, auto);
  return rum.map((v, i) => Math.max(-15, Math.min(15, DISKANTBAND.includes(i) ? v + ner : v)));
}

/**
 * Hur starkt musiken spelas, ur mixerns USB-ljud. Matas med rå 16-bitars ljud (kanaler i tur och ordning),
 * svarar en gång per sekund med nivån i dB av fullt, utjämnad över cirka en halv minut.
 */
export class Nivamatare {
  constructor(kanaler, lyssnaPa, rate = 48000, minneS = 30) {
    this.kan = kanaler; this.pa = lyssnaPa; this.rate = rate; this.k = 1 / minneS;
    this.sum = 0; this.n = 0; this.p = null; this.rest = Buffer.alloc(0);
  }
  /** Svar: en lista med nivåer, en per hel sekund som blev klar. */
  mata(buf) {
    const ram = this.kan * 2, ut = [];
    if (this.rest.length) buf = Buffer.concat([this.rest, buf]);
    const hela = buf.length - (buf.length % ram);
    for (let o = 0; o < hela; o += ram) {
      for (const c of this.pa) { const v = buf.readInt16LE(o + c * 2) / 32768; this.sum += v * v; }
      if (++this.n === this.rate) {
        const nu = this.sum / (this.n * this.pa.length);
        this.p = this.p === null ? nu : this.p + (nu - this.p) * this.k;
        this.sum = 0; this.n = 0;
        ut.push(Math.round(10 * Math.log10(Math.max(this.p, 1e-12)) * 10) / 10);
      }
    }
    this.rest = buf.subarray(hela);
    return ut;
  }
}
export const RAKT = BAND.map(() => 0);
