/** TALFÄLTEN SOM DECIMALTAL FRÅN START: ett fält som startar som heltal och senare får ett decimaltal byter objektets form, och då kastar
 *  V8 all optimerad kod som läser det. Varje tal skrivs en gång som decimaltal; värdet är orört. */
export function doubleFields(o: object): void {
  const r = o as Record<string, unknown>;
  for (const k of Object.keys(r)) { const v = r[k]; if (typeof v === 'number') { r[k] = 0.5; r[k] = v; } }
}
