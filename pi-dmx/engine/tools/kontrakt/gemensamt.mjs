// Gemensamt för kontraktstesterna: virtuell klocka, egna modulgrafer ur samma bygge, och en ram med alla fält.
import { registerHooks } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

/** Egen kopia av bygget per ?k=: effekternas modulvariabler delas då inte mellan kopiorna. */
registerHooks({ resolve(spec, ctx, next) {
  const r = next(spec, ctx), k = ctx.parentURL && new URL(ctx.parentURL).searchParams.get("k");
  if (!k || !r.url.startsWith("file:") || r.url.includes("node_modules")) return r;
  const u = new URL(r.url);
  u.searchParams.set("k", k);
  return { ...r, url: u.href };
} });
export const bygge = (dist) => (fil, k) => import(pathToFileURL(resolve(dist, fil)).href + (k ? "?k=" + k : ""));

/** Klockan testet ställer. EPOCH = väggklockan vid nu = 0. */
export const EPOCH = 1.8e12;
export const klocka = { nu: 0 };
export function stallKlockan() { performance.now = () => klocka.nu; Date.now = () => EPOCH + klocka.nu; }

/** En ram ur analysatorn själv, så att nya fält alltid finns. */
export async function tomRam(imp, cfg) {
  const { createAnalyser } = await imp("analyser.js"), { BeatFeed } = await imp("beatFeed.js"), { Hopp } = await imp("hopp.js");
  const an = createAnalyser(BeatFeed.analyserCfg(cfg), "inline");
  an.setGainLock(true, 1);
  const hopp = new Hopp(an, cfg, { softenRange() {}, registerKick() {}, noteTrack() {} });
  let f = null;
  for (let i = 0; i < 400; i++) { klocka.nu += 128 / 48; f = hopp.analys(new Float32Array(128)); }
  return structuredClone(f);
}
/** n lampor av ladans sort (rgb7), adress 1, 8, 15 ... */
export const lampor = (n) => Array.from({ length: n }, (_, i) => ({ name: "Par " + (i + 1), address: 1 + 7 * i, preset: "rgb7" }));
