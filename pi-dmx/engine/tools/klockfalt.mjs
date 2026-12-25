// KLOCKANS FÄLT FÖR BÄNKEN (12-25): klockan är delad i ring, tempo, phase, bar och trust. Här nås ett fält på namnet, vilken del det än ligger i.
// Samma verktyg går då också på bygg från före delningen.   const F = klockfalt(feed); F.tgClear; F.onsetStep = ...
const DELAR = ["ring", "tempo", "phase", "bar", "trust"];
export function klockfalt(feed) {
  const ager = (k) => { if (k in feed) return feed; for (const d of DELAR) if (feed[d] && k in feed[d]) return feed[d]; return feed; };
  return new Proxy(feed, { get: (_, k) => ager(k)[k], set: (_, k, v) => { ager(k)[k] = v; return true; } });
}
export const arKlocka = (x) => !!x && typeof x.update === "function" && typeof x.updateInner === "function";
