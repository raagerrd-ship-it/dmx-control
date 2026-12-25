// node prov_motor.mjs <bygge> <wav, 48 kHz mono> <mapp ut> : kör HELA motorn på datorn, en gång utan och en gång med mätraderna, samtidigt.
// arecord och dmx-hjälparen är låtsade (ljudfilen matas i realtid, sockeln är ett namngivet rör). Visar att stämplarna sitter rätt,
// att ljuset går ut som förut och vad mätningen kostar. Tiderna är datorns, INTE boxens.
import { spawn } from "node:child_process"; import { cpSync, mkdirSync, readFileSync, writeFileSync, openSync, readSync, rmSync } from "node:fs"; import { createServer } from "node:net"; import { dirname, join, resolve } from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const HAR = fileURLToPath(import.meta.url), S = (ms) => new Promise((r) => setTimeout(r, ms));
if (process.env.LJUD) {              // arecord: rätt antal sampel vid rätt tid, period 128, två kanaler
  const f = openSync(process.env.LJUD, "r"), m = Buffer.alloc(256), s = Buffer.alloc(512); let n = 0; const t0 = performance.now();
  const steg = () => { while ((n + 1) * 128 / 48 <= performance.now() - t0) { readSync(f, m, 0, 256, 44 + 48000 * 2 * 60 + n * 256); for (let i = 0; i < 128; i++) { m.copy(s, i * 4, i * 2, i * 2 + 2); m.copy(s, i * 4 + 2, i * 2, i * 2 + 2); } process.stdout.write(Buffer.from(s)); n++; } setTimeout(steg, 1); };
  steg();
} else if (process.env.ROR) {        // inne i motorn, före index.js: byt arecord och sockelns väg
  const cp = (await import("node:child_process")).default, { syncBuiltinESMExports } = await import("node:module"), net = (await import("node:net")).default, sp = cp.spawn;
  cp.spawn = (k, a, o) => sp(process.execPath, k === "arecord" ? [HAR] : ["-e", ""], { ...o, env: k === "arecord" ? { ...process.env, ROR: "", NODE_OPTIONS: "", LJUD: process.env.WAV } : {} });
  const c = net.Socket.prototype.connect; net.Socket.prototype.connect = function (p, ...r) { return c.call(this, p === "/run/dmx.sock" ? process.env.ROR : p, ...r); };
  syncBuiltinESMExports();
} else {
  const [bygge, wav, ut] = process.argv.slice(2).map((x) => resolve(x)), VANTA = 6, LANGD = 25; mkdirSync(ut, { recursive: true });
  const matt = join(dirname(bygge), "latens-matt"); rmSync(matt, { recursive: true, force: true }); cpSync(bygge, matt, { recursive: true });
  await new Promise((r) => spawn(process.execPath, [join(dirname(HAR), "lappa.mjs"), bygge, matt], { stdio: "inherit" }).on("exit", r));
  const lampor = JSON.parse(readFileSync(join(dirname(HAR), "../ladanCfg.json"), "utf8")).fixtures;
  const kor = async (namn, dist, port) => {
    const ror = `\\\\.\\pipe\\latens-${process.pid}-${namn}`, cfg = join(ut, `config-${namn}.json`); writeFileSync(cfg, JSON.stringify({ fixtures: lampor, dmxMaxHz: 100, mode: "smart", audioInput: "aux" }));
    let ramar = 0, tanda = 0, langd = 0; const srv = createServer((s) => s.on("data", (d) => { for (let i = 0; i + 2 <= d.length;) { const n = d.readUInt16LE(i); if (i + 2 + n > d.length) break; ramar++; langd = n; if (d.subarray(i + 2, i + 2 + n).some((x, k) => k % 7 && x > 20)) tanda++; i += 2 + n; } })).listen(ror);
    const p = spawn(process.execPath, ["--max-old-space-size=96", "--min-semi-space-size=4", "--max-semi-space-size=4", "--import", pathToFileURL(HAR).href, join(dist, "index.js")], { cwd: dirname(dist), env: { ...process.env, ROR: ror, WAV: wav, PORT: String(port), CONFIG_PATH: cfg, DMX_RECORDER_DIR: join(ut, "snippets"), LATENS_VANTA: VANTA, LATENS_LANGD: LANGD, LATENS_UT: join(ut, "latens.bin") }, stdio: ["ignore", "pipe", "pipe"] });
    let logg = ""; p.stdout.on("data", (d) => logg += d); p.stderr.on("data", (d) => logg += d); let dod = null; p.on("exit", (c) => dod = c);
    await S((VANTA + 2) * 1000); const r0 = ramar; const t0 = performance.now(); await S(LANGD * 1000); const perS = (ramar - r0) / (performance.now() - t0) * 1000;
    for (let i = 0; i < 100 && namn === "med" && !logg.includes("[latens] klar"); i++) await S(100);
    const perf = await fetch(`http://127.0.0.1:${port}/api/perf`).then((r) => r.json()).catch((e) => ({ fel: String(e) })); p.kill(); srv.close(); writeFileSync(join(ut, `logg-${namn}.txt`), logg);
    return { namn, dod, ramarPerS: +perS.toFixed(1), kanaler: langd, tandaRamar: `${tanda} av ${ramar}`, ruta_ms: perf.total?.render.meanMs, gc: perf.total && Object.values(perf.total.gc).reduce((a, g) => a + g.n, 0), latens: logg.split("\n").filter((l) => l.includes("[latens]")).join(" | "), fel: perf.fel };
  };
  console.log(await Promise.all([kor("utan", bygge, 18081), kor("med", matt, 18082)])); process.exit(0);
}
