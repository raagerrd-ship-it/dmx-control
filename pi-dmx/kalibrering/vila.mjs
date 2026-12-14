// VILOTIDEN (2026-12-14, ägaren: "den bara är aktiv när den används, alltså medans man kalibrerar"): kalibreringen startas från
// boxens /setup och avslutar sig själv när ingen har besökt den på en stund. En enda timer som skjuts fram vid varje besök.
export const VILA_MS = 10 * 60 * 1000;
/** Svar: funktionen som anropas vid varje besök. `slut` körs när det gått `ms` utan besök. */
export function vila(slut, ms = VILA_MS) { const t = setTimeout(slut, ms); return () => { t.refresh(); }; }
