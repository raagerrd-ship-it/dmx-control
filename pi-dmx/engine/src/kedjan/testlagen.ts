/** TESTLÄGENA från /setup: rå DMX förbi showen, så att lamporna kan pekas ut och kalibreras. */
import type { EngineConfig } from "../config.js";
import { fixtureRoles } from "../config.js";
import type { FixtureOutput } from "./output.js";

/** Vilket testläge som är på (0 = inget; 1 identifiera, 2 kalibrering, 3 stegtest, 4 walk-test). Effekten frågar här och går ut
 *  före showen (som förr: render returnerade före lamporna), output kör testet. */
export function testlage(cfg: EngineConfig): number {
  const n = cfg.fixtures.length, id = cfg.identify, ct = cfg.calTest, lt = cfg.levelTest, wt = cfg.walkTest;
  if (id && id.index >= 0 && id.index < n) return 1;
  if (ct && ct.index >= 0 && ct.index < n) return 2;
  if (lt && lt.values.length) return 3;
  if (wt && wt.index >= 0 && wt.index < n && wt.channel >= 0) return 4;
  return 0;
}

/** TESTLÄGEN (identifiera, kalibrering, stegtest, walk-test): förbi show/VU/kalibrering. */
export function testa(universe: Uint8Array, cfg: EngineConfig, fix: FixtureOutput): void {
  const t = testlage(cfg);
  if (t === 1) {
    const id = cfg.identify!;
    fix.build(cfg.fixtures);   // lampan kan vara ny eller ha fått ny adress sedan senaste showrutan
    fix.writeFixture(universe, cfg.fixtures[id.index], [1, 1, 1], 1);
    return;
  }

  // Kalibrerings-test: tvinga MÅL-lampan till ett RÅTT DMX-värde på ljuskanalerna
  // (bypassar show, VU och cal-remap) så exakt tänd/släck-punkt kan hittas för
  // hand. Övriga lampor släckta. Transient — sätts från /setup-slidern.
  if (t === 2) {
    const ct = cfg.calTest!;
    const cf = cfg.fixtures[ct.index];
    const roles = fixtureRoles(cf);
    const cbase = cf.address - 1;
    const val = Math.max(0, Math.min(255, Math.round(ct.value)));
    const chSel = ct.channel ?? "all";   // vilken färg testet driver (kalibrera per färg)
    for (let i = 0; i < roles.length; i++) {
      const role = roles[i];
      if (role !== "r" && role !== "g" && role !== "b" && role !== "w" && role !== "dim") continue;
      const ch = cbase + i;
      if (ch < 0 || ch >= 512) continue;
      // Driv bara vald färg (all = alla lika). dim = enfärgs-dimmer → alltid.
      // full = FULLPUNKT: vitt (färgerna på 255) och DIM = reglaget; lampa utan DIM: färgerna = reglaget.
      if (chSel === "full") universe[ch] = role === "dim" || !roles.includes("dim") ? val : 255;
      else universe[ch] = (chSel === "all" || role === chSel || role === "dim") ? val : 0;
    }
    return;
  }

  // STEGTEST (ladan 10-01): alla lampor samtidigt, DIM = values[i], vald farg pa 255 (lampa utan DIM: fargen = values[i]).
  // Raa DMX-varden forbi show/VU/kalibrering - for att mata lampornas ljuskurva med ogat.
  if (t === 3) {
    const lt = cfg.levelTest!;
    universe.fill(0);
    const chSel = lt.channel ?? "all";
    for (let f = 0; f < cfg.fixtures.length; f++) {
      const fx = cfg.fixtures[f];
      const roles = fixtureRoles(fx);
      const base = fx.address - 1;
      const v = Math.max(0, Math.min(255, Math.round(lt.values[Math.min(f, lt.values.length - 1)])));
      const hasDim = roles.includes("dim");
      for (let i = 0; i < roles.length; i++) {
        const role = roles[i];
        const ch = base + i;
        if (ch < 0 || ch >= 512) continue;
        if (role === "dim") universe[ch] = v;
        else if (role === "r" || role === "g" || role === "b" || role === "w") {
          const cv = lt.colorValues ? lt.colorValues[Math.min(f, lt.colorValues.length - 1)] : 255;
          universe[ch] = (chSel === "all" || role === chSel) ? (hasDim ? cv : v) : 0;
        }
      }
    }
    return;
  }

  // Walk-test: tänd EN rå DMX-kanal på mål-fixturen till 255 (allt annat 0)
  // så användaren kan avgöra vad kanalen gör och gissa 3/4/7-kanals-preset.
  if (t === 4) {
    const wt = cfg.walkTest!;
    const wf = cfg.fixtures[wt.index];
    const ch = (wf.address - 1) + wt.channel;
    if (ch >= 0 && ch < 512) universe[ch] = 255;
  }
}
