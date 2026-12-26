// LJUDKORTET VID START: inspelningen ska börja först när ingången är inställd (server.ts applyInputRouting), men en hängd inställning får
// inte stoppa den.
//   node tools/kontrakt/ljudstart.mjs <bygge>
// Startar HELA motorn på datorn med låtsad arecord och låtsad inställning (sh). Fallen: vanlig (400 ms), hänger sig, felkod, sh saknas.
// Körs för hand:
// byggen före 2026-12-26 är röda. Om kodeken mår bättre av det syns bara på boxen.
import { spawn } from "node:child_process";
import { writeFileSync, mkdtempSync } from "node:fs";
import { createServer } from "node:net";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
const HAR = fileURLToPath(import.meta.url);
if (process.env.LS_FALL) {   // inne i motorn, före index.js
  const cp = (await import("node:child_process")).default,
  { syncBuiltinESMExports } = await import("node:module"),
  net = (await import("node:net")).default,
  sp = cp.spawn,
  F = process.env.LS_FALL,
  t0 = Date.now(),
  skriv = (s) => process.stderr.write(`LS ${Date.now() - t0} ${s}\n`);
  const node = (kod, o) => sp(process.execPath, ["-e", kod], { ...o, env: { ...process.env, LS_FALL: "" } });
  cp.spawn = (k, a, o) => {
    if (k === "arecord") {
      skriv("arecord");
      return node("setInterval(()=>process.stdout.write(Buffer.alloc(5120)),27)", o);
    }
    if (k !== "sh") return node("", o);
    skriv("sh");
    if (F === "saknas") return sp("finns-inte-" + k, a, o);
    const p = node({ vanlig: "setTimeout(()=>{},400)", hanger: "setInterval(()=>{},1000);setTimeout(()=>process.exit(),15000)", felkod: "setTimeout(()=>process.exit(1),400)" }[F], o);
    p.on("exit", () => skriv("sh klar"));
    return p;
  };
  const c = net.Socket.prototype.connect;
  net.Socket.prototype.connect = function (p, ...r) { return c.call(this, p === "/run/dmx.sock" ? process.env.LS_ROR : p, ...r); };
  syncBuiltinESMExports();
} else {
  const bygge = resolve(process.argv[2]), mapp = mkdtempSync(join(tmpdir(), "ljudstart-"));
  let port = 18200, roda = 0;
  await Promise.all(["vanlig", "hanger", "felkod", "saknas"].map(async (f) => {
    const ror = `\\\\.\\pipe\\ls-${process.pid}-${f}`,
      srv = createServer((s) => s.on("data", () => {}).on("error", () => {})).listen(ror),
      cfg = join(mapp, f + ".json");
    writeFileSync(cfg, "{}");
    const p = spawn(process.execPath, ["--import", pathToFileURL(HAR).href, join(bygge, "index.js")], { cwd: dirname(bygge), env: { ...process.env, LS_FALL: f, LS_ROR: ror, PORT: String(port++), CONFIG_PATH: cfg } });
    let l = "",
      kod = "lever";
    p.stderr.on("data", (d) => { l += d; });
    p.stdout.on("data", (d) => { l += d; });
    p.on("exit", (k) => { kod = `dog ${k}`; });
    await new Promise((r) => setTimeout(r, 9000));
    const lever = kod;
    p.kill();
    srv.close();
    const tid = (s) => [...l.matchAll(new RegExp(`LS (\\d+) ${s}\\r?\\n`, "g"))].map((m) => +m[1]),
      sh = tid("sh")[0],
      kl = tid("sh klar")[0],
      ar = tid("arecord");
    const ok = lever === "lever" && ar.length === 1 && (f === "vanlig" || f === "felkod" ? ar[0] >= kl - 5 : f === "hanger" ? ar[0] - sh > 1900 && ar[0] - sh < 2600 : ar[0] - sh < 500);
    if (!ok) roda++;
    console.log(`${ok ? "GRÖNT" : "RÖTT "} ${f.padEnd(7)} motorn ${lever}; inställningen klar efter ${kl === undefined ? "aldrig" : kl - sh + " ms"}; arecord startas efter ${ar.map((x) => x - sh).join(", ") || "aldrig"} ms; ${(l.match(/\[audioInput\].*/) ?? [""])[0]}`);
    if (!ar.length) console.log(l.slice(0, 1500));
  }));
  process.exit(roda ? 1 : 0);
}
