// KONTRAKTSTESTERNA före en utläggning: effekterna och deras minne, rök och blackout, dmx-helper, sidans server, hela motorn, och
// analysatorns takt och drop. Slutkod 0 = grönt.
//   node tools/kontrakt/alla.mjs            bygger src till .arena/kontrakt/nu och provar den
//   node tools/kontrakt/alla.mjs <dist>     provar ett färdigt bygge, till exempel .arena/ladan32
import { spawn, spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { availableParallelism } from "node:os";
const HAR = dirname(fileURLToPath(import.meta.url)),
  ENGINE = join(HAR, "../.."),
  t0 = performance.now();
let dist = process.argv[2] && resolve(process.argv[2]);
if (!dist) {
  dist = join(ENGINE, ".arena/kontrakt/nu/dist");
  rmSync(dist, { recursive: true, force: true });
  const b = spawnSync(process.execPath, [join(ENGINE, "node_modules/typescript/bin/tsc"), "-p", ENGINE, "--outDir", dist, "--noEmitOnError"], { cwd: ENGINE, encoding: "utf8" });
  if (b.status !== 0) { console.log(b.stdout + "RÖTT  bygget misslyckades"); process.exit(1); }
}
const kor = (fil) => new Promise((ok) => {
  let s = "";
  const p = spawn(process.execPath, [join(HAR, fil), dist]);
  p.stdout.on("data", (d) => { s += d; });
  p.stderr.on("data", (d) => { s += d; });
  p.on("exit", (kod) => {
    console.log(`\n${s.trim()}`);
    ok(kod === 0);
  });
});
console.log(`Provar ${dist} (${availableParallelism()} kärnor)`);
const ok = [await kor("helmotor.mjs")];   // ensam: den går i realtid
ok.push(...await Promise.all(["hjalpare.mjs", "rok.mjs", "minne.mjs", "effekter.mjs", "server.mjs", "inspelning.mjs"].map(kor)));
ok.push(await kor("../analysatorprov/prov.mjs"));   // takt och drop, efteråt: den tar alla kärnor. Oförändrad analysator = 0 s
console.log(`\n${ok.every(Boolean) ? "ALLT GRÖNT" : "RÖTT: lägg inte ut"} (${((performance.now() - t0) / 1000).toFixed(0)} s)`);
process.exit(ok.every(Boolean) ? 0 : 1);
