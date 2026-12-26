import type { EffectDef } from "./types.js";
import { hsv, SLACKT } from "./color.js";
import { dansparet } from "./dansparet.js";

// SÅNGAREN (showen/labbet, ägaren i ladan 2026-11-07: 'den effekten är klockren och vi behåller den' + 'perfekt om takten blev okänd pga
// inte mycket bas och takt' + 'avbryt sångaren så fort hög bas aktiveras'): EN lampa sjunger - ljusstyrkan = rösten ur
// analysatorn (frame.voice); ny FRAS (frame.voicePhraseIdx) = ny lampa (aldrig samma två gånger i rad)
// och ny kulör (bara när lampan byts). Kommer kicken tillbaka tar DANSPARET över direkt (samma ruta) tills dirigenten byter look.
const st = { at: 0, phrase: -1, lone: -1, hop: 0, sect: 5, kickAt: -1e9 };
export const sangare: EffectDef = {
  key: "sangare", label: "Sångaren", tier: "lugn", modulate: { energy: true, pulse: false }, section: ["break", "intro", "low"],
  desc: "En lampa sjunger med rösten; varje ny fras på en ny lampa - kommer basen tar dansparet över.",
  render(c) {
    const n = Math.max(1, c.count);
    if (c.now !== st.at) {   // en gång per ruta
      st.at = c.now;
      if (c.drum.kick > 0.55) st.kickAt = c.now;
      if (c.frame.voicePhraseIdx !== st.phrase) {
        st.phrase = c.frame.voicePhraseIdx;
        let k = st.lone + (st.hop++ % 2 ? 1 : 2);
        if (n > 1) {
          k = ((k % n) + n) % n;
          if (k === st.lone) k = (k + 1) % n;
        } else k = 0;
        st.lone = k;
        st.sect = c.mixedSector(st.hop);
      }
    }
    if (st.lone >= n) st.lone %= n;   // färre lampor mitt i en fras: rösten flyttar till en som finns
    // basen tillbaka: dansparet direkt
    if (c.hasBeat && c.now - st.kickAt < 1200) { c.want.toggle = true; return dansparet.render(c); }
    if (c.lamp !== st.lone) return SLACKT;
    return hsv((((st.sect % 6) + 6) % 6) / 6, 1, c.frame.voice);
  },
};
