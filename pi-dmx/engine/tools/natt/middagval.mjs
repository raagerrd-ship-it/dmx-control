// MIDDAGENS LOOKVAL (natt 12-09): varför bärs Middag / Tal av två looker, och varför väljs sju lugna aldrig? Preload-krok för
// stundkvall.mjs (ändrar inget i motorn, bara läser): vid varje anrop av dirigentens switchLook sparas tid, del, tempo, profil,
// lookbytet och dirigentens egna loggrader (de säger vilken väg valet tog: "igen" = manuset, "toggles" = basgången/låst takt,
// "ny look ... pool N" = rankningen). Vid slutet räknas per väg och per del: vilka lugna effekter som var taggade för delen, klarade
// kraven, och vilken som valdes.
//   MIDDAGVAL_UT=ut.json node --import ./tools/natt/middagval.mjs tools/natt/stundkvall.mjs <dist> <tools> <wav> middag
import { writeFileSync } from "node:fs";
const DIST = process.env.MIDDAGVAL_DIST || new URL("../../dist/", import.meta.url).href;   // MIDDAGVAL_DIST=file:///.../dist/ för ett provbygge
const { DmxDirigent } = await import(DIST + "kedjan/dmxDirigent.js");
const { TIER, sectionPool, meetsRequirements, TOGGLE_POOL } = await import(DIST + "effects/registry.js");
const orig = DmxDirigent.prototype.switchLook; const rows = [];
DmxDirigent.prototype.switchLook = function (frame, bpm, tierS, tierName, bassClear, allaBuild, ...rest) {
  const before = this.smartMode, logs = [], old = console.log; console.log = (...a) => { logs.push(a.join(" ")); };
  let r; try { r = orig.call(this, frame, bpm, tierS, tierName, bassClear, allaBuild, ...rest); } finally { console.log = old; }
  const p = frame.profile ?? {}, liveSec = rest[3];
  const m = logs.join("|").match(/manus (\w+)/); const sec = m ? m[1] : (allaBuild ? "build" : liveSec);
  const lugn = TIER.lugn.filter((k) => this.cfg.rotation?.[k] !== false);
  const krav = lugn.filter((k) => meetsRequirements(k, bpm, p)), sp = sectionPool(sec);
  rows.push({ t: +(this.rNowWall / 1000 % 100000).toFixed(1), sec, liveSec, bpm: Math.round(bpm), from: before, to: this.smartMode, middag: this.bMiddag,
    vag: logs.some((l) => l.includes("\" igen")) ? "manus-igen" : logs.some((l) => l.includes("toggles")) ? "toggle" : logs.some((l) => l.includes("ny look")) ? "rank" : logs.some((l) => l.includes("high-varv")) ? "varv" : "samma",
    manusTog: this.manusTog, kravFaller: lugn.filter((k) => !krav.includes(k)), snitt: krav.filter((k) => sp.includes(k)), togSnitt: krav.filter((k) => sp.includes(k) && TOGGLE_POOL.includes(k)),
    p: { punch: +(p.punch ?? 0).toFixed(2), bass: +(p.bass ?? 0).toFixed(2), bright: +(p.bright ?? 0).toFixed(2), beat: +(p.beat ?? 0).toFixed(2) }, logs });
  return r;
};
process.on("exit", () => writeFileSync(process.env.MIDDAGVAL_UT || "middagval.json", JSON.stringify(rows)));
