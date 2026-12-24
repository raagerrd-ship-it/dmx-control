// Loader-krok for skrapbanken: spi-device (WS2812-ringen, nativ) -> fakeSpi.mjs.
const FAKE_SPI = new URL('./fakeSpi.mjs', import.meta.url).href;
export async function resolve(specifier, context, next) {
  if (specifier === 'spi-device') return { url: FAKE_SPI, shortCircuit: true };
  return next(specifier, context);
}
let lage = null;
export function initialize(data) { lage = data ?? null; }
// Motorns index.js: analysatorns lage (inline i virtuell tid) och uppvarmningen av i virtuell tid.
export async function load(url, context, next) {
  const r = await next(url, context);
  if (!lage || !/\/dist[^/]*\/index\.js$/.test(url)) return r;
  let s = String(r.source); const byt = (a, b) => { if (!s.includes(a)) throw new Error('skrapbanken: hittar inte ' + a); s = s.replace(a, b); };
  byt('createAnalyser(BeatFeed.analyserCfg(cfg))', `createAnalyser(BeatFeed.analyserCfg(cfg), '${lage.split}')`);
  if (!lage.varm) byt('warmUpInBackground(cfg, wp,', "warmUpInBackground(cfg, 'av',");
  return { ...r, source: s };
}
