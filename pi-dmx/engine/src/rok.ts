/**
 * RÖKBESLUTET SOM NYCKELKNIPPA (2026-11-24; ägarens nyckelmodell 11-22: "det går ju lägga till rökmaskinens nyckel att det är max var 30e
 * sekund osv"). Ritningen steg 6 (2026-11-30): här bor BESLUTET om när det ska röka. Rökmaskinens gränser (längsta puff, paus,
 * hunger-pausen, ledig, värmebudget, uppvärmning, på/av, DMX-adressen) ligger i output (kedjan/output.ts RokMaskin), ägaren 11-30:
 * "samma för röken i output, så är det ju bara kalibrering, tex tidsgränser mm som skall finnas". Effekten (effects.ts) lämnar rutans
 * händelser hit och lägger beslutet i ljuset (rokVill/rokNara); output tar den första önskade knippan som maskinen tillåter.
 *
 * En puff startar när ALLA nycklar i en knippa hålls: beslutets nycklar här, maskinens nycklar (MASKIN) i output. En knippa per
 * anledning: en ny anledning är en ny knippa, inte en ELLER-formel. Loggen (output) säger knippan och dess nycklar, eller vilken
 * nyckel som föll när anledningen fanns men puffen uteblev.
 *
 * Uppvärmningen (fog.warmupMs) är INGEN nyckel: den är en nedräkning i UI:t och spärrar inga puffar (en maskin kan stå varm efter en
 * motoromstart, config.ts). Värmebudgeten och nödstoppet är maskinskyddet; PAUS och HUNGER är maskinens tidsgränser.
 */

// NYCKLARNA: en rad per nyckel = bit. Beslutets villkor står på nyckelns rad i step(), maskinens i output (RokMaskin).
export const RK = { DROP: 0, MINIDROP: 1, REFRANG: 2, KNAPP: 3, EFFEKT: 4, AUTO: 5, HUNGER: 6, EJ_STUND: 7, PAUS: 8, LEDIG: 9, VARMEBUDGET: 10 } as const;
const RK_NAMN = Object.keys(RK).map((s) => s.replace(/_/g, ' '));
const B = (...k: number[]): number => k.reduce((m, i) => m | (1 << i), 0);
/** Nycklarnas namn för loggen. */
export const rokNamn = (m: number): string => RK_NAMN.filter((_, i) => m & (1 << i)).join(' ');
export const SPARR = B(RK.EJ_STUND, RK.PAUS, RK.LEDIG, RK.VARMEBUDGET);   // spärrarna: saknas bara en spärr fanns anledningen, och loggen säger vilken som föll
/** Maskinens nycklar (output håller dem): tidsgränserna och värmeskyddet. Resten är beslutets. */
export const MASKIN = B(RK.HUNGER, RK.PAUS, RK.LEDIG, RK.VARMEBUDGET);
export const KNIPPOR: readonly { namn: string; n: number }[] = [   // ordningen = vilken knippa som vinner (och som loggen nämner) när flera öppnar samma ruta
  { namn: 'DROP', n: B(RK.DROP, RK.AUTO) | SPARR },
  { namn: 'KNAPP', n: B(RK.KNAPP, RK.LEDIG, RK.VARMEBUDGET) },   // Rök nu kringgår PAUS (ladan 09-04: knappen tappades tyst inom 2 min efter en drop-rök) och gäller även under en stund
  { namn: 'EFFEKT', n: B(RK.EFFEKT) | SPARR },
  { namn: 'HUNGER MINIDROP', n: B(RK.MINIDROP, RK.HUNGER, RK.AUTO) | SPARR },
  { namn: 'HUNGER REFRANG', n: B(RK.REFRANG, RK.HUNGER, RK.AUTO) | SPARR },
];

export class Rok {
  /** Knippor (bit i = KNIPPOR[i]) där alla beslutets nycklar hålls den här rutan: de vill röka. */
  vill = 0;
  /** Knippor där beslutets nycklar utom spärrarna hålls: anledningen finns (för loggen i output). */
  nara = 0;
  private sec = '';             // senaste sektion (REFRANG = inträdet i high)

  /** I MÖRKRET (blackout, testläge): partiet följs, annars räknas refrängen som ny när ljuset kommer tillbaka. */
  folj(sec: string): void { if (sec) this.sec = sec; }

  /** EN RUTA. Händelserna gäller rutan de kommer i (ingen hålltid). auto = "rök på drop" (fog.onDrop). */
  step(auto: boolean, drop: boolean, mini: boolean, sec: string, knapp: boolean, effekt: boolean, stund: boolean): void {
    const refrang = sec === 'high' && this.sec !== '' && this.sec !== 'high';
    if (sec) this.sec = sec;
    const held = (drop ? 1 << RK.DROP : 0)                                           // DROP         full drop den här rutan
      | (mini ? 1 << RK.MINIDROP : 0)                                               // MINIDROP     minidrop-looken eller en nästan-drop den här rutan (ladan 11-01: 6 nästan-drop på 2,5 min, ingen minidrop)
      | (refrang ? 1 << RK.REFRANG : 0)                                             // REFRANG      musiken gick in i high den här rutan
      | (knapp ? 1 << RK.KNAPP : 0)                                                 // KNAPP        Rök nu, eller första dansens puff (moment.ts)
      | (effekt ? 1 << RK.EFFEKT : 0)                                               // EFFEKT       en effekt bad om rök (ctx.want.fog)
      | (auto ? 1 << RK.AUTO : 0)                                                   // AUTO         "rök på drop" är på
      | (!stund ? 1 << RK.EJ_STUND : 0);                                            // EJ STUND     ingen bröllopsstund pågår (under en stund: bara knappen)
    let vill = 0, nara = 0;
    for (let i = 0; i < KNIPPOR.length; i++) {
      const miss = KNIPPOR[i].n & ~MASKIN & ~held;
      if (miss === 0) vill |= 1 << i;
      if ((miss & ~SPARR) === 0) nara |= 1 << i;
    }
    this.vill = vill; this.nara = nara;
  }
}
