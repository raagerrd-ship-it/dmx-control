// STILLA RUTNÄT (12-25): golvet på tempots tydlighet får inte följa med över en låtgräns eller en tystnad, och takten ska släppa när kickarna
// slutar stämma.   node tools/refaktor/stilla.mjs [dist]      Kör BeatFeed ensam med påhittade ramar, läser bara.
import { pathToFileURL } from "node:url"; import { resolve } from "node:path"; import { klockfalt } from "../klockfalt.mjs";
const { BeatFeed } = await import(pathToFileURL(resolve(process.argv[2] ?? "dist", "analyserClock.js")).href);
const HOP = 8 / 3, T0 = 1.7e12; let fel = 0; const prov = (n, ok, v) => { console.log(`${ok ? "OK " : "FEL"} ${n}: ${v}`); if (!ok) fel++; };
function ny() {   // en klocka med ett rutnät på 120, tydligheten 0 och kickar på slaget
  const f = klockfalt(new BeatFeed()), cfg = { beat: { anchorMs: T0, bpm: 120, confidence: 0 }, beatErr: 0 }, an = { trackBoundaries: 0, quietMs: 0 }, fr = { bpm: 0, bpmConfidence: 0, kickAnchorMs: 0, kickAtMs: 0, barShift: 0, onset: {}, specAbs: {} };
  f.onsetStep = () => {}; f.tgStep = () => {}; let t = T0; const s = { f, cfg, an, kick: 0, konf: () => cfg.beat ? cfg.beat.confidence : 0, still: () => f.stillB > 0 ? t - f.stillAt : 0 };
  s.kor = (sek) => { for (const slut = t + sek * 1000; t < slut; t += HOP) { f.tgClear = 0; f.tempoBpm = 120; const k = Math.floor((t - T0) / 500) !== Math.floor((t - HOP - T0) / 500); fr.kickAtMs = k && s.kick !== null ? t + s.kick + (s.kick ? (Math.random() - 0.5) * 240 : 0) : 0; f.update(fr, cfg, an, t); } };
  return s;
}
{ const s = ny(); s.kor(4.8); const a = s.konf(); s.kor(5); prov("före 5 s stilla är tydligheten kvar (golvad av coasten)", a <= 0.2001, a.toFixed(2)); prov("efter 5 s stilla lyfts den", s.konf() > 0.5, s.konf().toFixed(2));
  s.an.trackBoundaries = 1; s.kor(0.01); prov("låtgränsen nollar timern", s.still() < 20, s.still().toFixed(0) + " ms"); s.kor(4.8); prov("och golvet kommer inte tillbaka på 4,8 s", s.konf() <= 0.2001, s.konf().toFixed(2)); }
{ const s = ny(); s.kor(10); s.kick = null; s.an.quietMs = 10001; s.kor(0.01); prov("10 s tystnad släpper rutnätet och timern", !s.cfg.beat && s.f.stillB === 0, `rutnät ${s.cfg.beat ? "kvar" : "borta"}, timer ${s.f.stillB}`);
  s.an.quietMs = 0; s.kick = 0; s.kor(4.8); prov("efter tystnaden börjar den om", s.konf() <= 0.2001 && s.still() < 5000, `${s.konf().toFixed(2)}, ${s.still().toFixed(0)} ms`); }
{ const s = ny(); s.kor(12); const a = s.konf(); s.kick = 250; let n = 0; while (s.konf() >= 0.2 && n < 30) { s.kor(0.5); n += 0.5; } prov("kickar som inte stämmer släpper takten trots stilla rutnät", s.konf() < 0.2, `${a.toFixed(2)} till under 0,20 på ${n} s, stilla i ${(s.still() / 1000).toFixed(0)} s`); }
{ const s = ny(); s.kor(10); s.cfg.beat.anchorMs += 0; s.f.innerAnchor += 100; s.kor(0.01); prov("fashopp på 0,2 slag nollar timern", s.still() < 20, s.still().toFixed(0) + " ms"); s.kor(6); s.f.innerBpm = 124; s.kor(0.01); prov("tempohopp på 3 % nollar timern", s.still() < 20, s.still().toFixed(0) + " ms"); }
console.log(fel ? `STILLA FEL (${fel})` : "STILLA OK"); process.exit(fel ? 1 : 0);
