// SVEPSPÄRREN: mätsvepet hörs i högtalarna och ljuset lyssnar inte medan det spelas, så en gäst får inte starta det om och om igen.
// Ingen kod och ingen väntan mellan mätningarna. En omgång är tre platser, så två hela omgångar går i ett svep. Ägaren spärras aldrig
// (server.mjs). ÄNDRA HÄR: SVEP_ANTAL tonläggningar per SVEP_MS, räknat för alla telefoner tillsammans.
export const SVEP_ANTAL = 6, SVEP_MS = 10 * 60 * 1000;

/** kvar() = sekunder tills nästa svep får spelas (0 = nu). spelat() räknar ett svep och svarar med en funktion som tar tillbaka det. */
export function svepsparr(antal = SVEP_ANTAL, ms = SVEP_MS, nu = () => performance.now()) {
  let tider = [];
  return {
    kvar() {
      tider = tider.filter((t) => nu() - t < ms);
      return tider.length < antal ? 0 : Math.ceil((tider[tider.length - antal] + ms - nu()) / 1000);
    },
    spelat() {
      const t = nu();
      tider.push(t);
      return () => { tider = tider.filter((x) => x !== t); };
    },
  };
}

/** Det telefonen visar. */
export const sparrText = (s) => `Ljudet har mätts många gånger på kort tid. Vänta ${s > 90 ? Math.ceil(s / 60) + " minuter" : s + " sekunder"}.`;
