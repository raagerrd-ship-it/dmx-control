// KONTRAKTET FÖR dmx-helper (../dmx-helper/main.c): dör motorn, hänger den sig eller stoppas hjälparen ska alla 512 kanaler bli noll.
//   node tools/kontrakt/hjalpare.mjs <dist> [main.c]
// Datorn har ingen Linux och ingen pty. Den riktiga main.c byggs därför med MSVC, och Linux-anropen ersätts av linux-pa-windows/shim.h:
// sockeln blir TCP på localhost och UART:en en logg över vad som skrivs. Motorn är en egen process med motorns riktiga sändare
// (dist/dmx.js).
// Provas inte här: den riktiga UART:en, realtidsprioriteten och ARM. Det gjordes i ladan 12-25 med rökmaskinen.
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { pathToFileURL, fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
const S = (ms) => new Promise((r) => setTimeout(r, ms)), HAR = dirname(fileURLToPath(import.meta.url));

// MOTORN: lampan 200 och röken 255, hundra gånger i sekunden, tills den dödas, hänger sig eller får veta något annat
if (process.env.MOTOR_PORT) {
  const { DmxSender } = await import(pathToFileURL(resolve(process.argv[2], "dmx.js")).href),
    d = new DmxSender(+process.env.MOTOR_PORT),
    u = new Uint8Array(512);
  let slots = 64;
  u[0] = 200;
  u[63] = 255;
  const tick = setInterval(() => d.send(u, slots), 10);
  process.on("message", (m) => {
    // hela processen står still med sockeln öppen, som vid SIGSTOP
    if (m === "häng") Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
    if (m === "glapp") Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 600);
    if (m === "kort") { u[63] = 0; slots = 28; }   // röken stängs av: ramen blir kortare än rökens kanal
    if (m === "stopp") { clearInterval(tick); d.close(); }
  });
} else {
  const dist = process.argv[2],
    kalla = resolve(process.argv[3] ?? join(HAR, "../../../dmx-helper/main.c")),
    ut = resolve(HAR, "../../.arena/kontrakt/hjalpare-" + process.pid),
    t0 = performance.now();
  mkdirSync(ut, { recursive: true });
  writeFileSync(join(ut, "bygg.bat"), `@echo off\r\ncall "C:\\Program Files (x86)\\Microsoft Visual Studio\\2019\\BuildTools\\VC\\Auxiliary\\Build\\vcvars64.bat" >nul\r\ncd /d %~dp0\r\ncl /nologo /std:c11 /W0 /I"${join(HAR, "linux-pa-windows")}" /FIshim.h "${kalla}" /Fehjalpare.exe ws2_32.lib\r\n`);
  const b = spawnSync("cmd", ["/c", join(ut, "bygg.bat")], { cwd: ut, encoding: "utf8" });
  if (b.status !== 0) {
    console.log("FEL   main.c gick inte att bygga: " + (b.stdout + b.stderr).trim().slice(-400) + "\nRÖTT  dmx-helper: 0 prov");
    process.exit(1);
  }
  const ledig = () => new Promise((r) => {
    const s = createServer().listen(0, "127.0.0.1", () => {
      const p = s.address().port;
      s.close(() => r(p));
    });
  });
  let roda = 0, antal = 0;
  const NOLL = /slots=512 .*tanda=0/, SLACKT = /rok=0 lampa=0/;
  const fall = async (namn, f) => {
    const port = await ledig(), h = spawn(join(ut, "hjalpare.exe"), { env: { ...process.env, PORT: String(port) } }), R = [];
    let m = null;
    h.stdout.on("data", (d) => { for (const l of d.toString().split(/\r?\n/)) if (l) R.push([performance.now(), l]); });
    const motor = async () => {
      m = spawn(process.execPath, [fileURLToPath(import.meta.url), dist], { env: { ...process.env, MOTOR_PORT: String(port) }, stdio: ["ignore", "ignore", "ignore", "ipc"] });
      for (let i = 0; i < 300 && !R.some(([, l]) => /rok=255 lampa=200/.test(l)); i++) await S(20);
      await S(300);
    };
    /** ms från t till första raden som passar, null = kom inte inom sek */
    const forst = async (t, re, sek) => {
      for (;;) {
        const x = R.find(([q, l]) => q >= t && re.test(l));
        if (x) return Math.round(x[0] - t);
        if (performance.now() - t > sek * 1000) return null;
        await S(5);
      }
    };
    const fel = await f({ h, R, motor, m: () => m, forst, sist: () => R.at(-1)?.[1].replace(/^\d+ /, "") ?? "inget", lyste: () => R.some(([, l]) => /rok=255 lampa=200/.test(l)) });
    m?.kill("SIGKILL");
    h.kill();
    antal++;
    if (fel) roda++;
    console.log(`${fel ? "FEL " : "OK  "}  ${namn}${fel ? ": " + fel : ""}`);
  };
  /** Släckt inom [fran, till] ms, och 512 nollor kvar ett tag efteråt. */
  const slackt = async (k, t, fran, till) => {
    if (!k.lyste()) return "motorn nådde aldrig hjälparen";
    const ms = await k.forst(t, NOLL, 4);
    if (ms === null) return `inga 512 nollor inom 4 s, sänder ${k.sist()}`;
    await S(500);
    return ms < fran || ms > till ? `nollorna kom efter ${ms} ms, väntat ${fran}-${till} ms` : NOLL.test(k.sist()) ? "" : `sedan sändes ${k.sist()}`;
  };
  await Promise.all([
    fall("motorn dödas (SIGKILL): 512 nollor direkt", async (k) => {
      await k.motor();
      const t = performance.now();
      k.m().kill("SIGKILL");
      return slackt(k, t, 0, 500);
    }),
    fall("motorn hänger sig (som SIGSTOP): 512 nollor efter 1 s", async (k) => {
      await k.motor();
      const t = performance.now();
      k.m().send("häng");
      return slackt(k, t, 800, 1500);
    }),
    fall("motorn står still 0,6 s: ingen släckning", async (k) => {
      await k.motor();
      const t = performance.now();
      k.m().send("glapp");
      await S(1500);
      return !k.lyste() ? "motorn nådde aldrig hjälparen" : k.R.some(([q, l]) => q >= t && SLACKT.test(l)) ? "riggen slocknade" : "";
    }),
    fall("hjälparen stoppas (SIGTERM): 512 nollor sist, och den avslutas", async (k) => {
      await k.motor();
      const slut = new Promise((r) => k.h.on("exit", () => r(true)));
      k.h.stdin.write("T");
      const klar = await Promise.race([slut, S(3000)]);
      await S(100);
      return !k.lyste() ? "motorn nådde aldrig hjälparen" : !klar ? "hjälparen avslutades inte" : NOLL.test(k.sist()) ? "" : `sista ramen: ${k.sist()}`;
    }),
    fall("motorn stoppas ordnat: 512 nollor", async (k) => {
      await k.motor();
      const t = performance.now();
      k.m().send("stopp");
      return slackt(k, t, 0, 500);
    }),
    fall("hjälparen startar utan motor: 512 nollor", async (k) => (await k.forst(performance.now(), /slots/, 3)) === null ? "ingen ram sänds" : NOLL.test(k.sist()) ? "" : `sänder ${k.sist()}`),
    fall("röken stängs av mitt i en puff: rökkanalen får nollor innan ramen kortas", async (k) => {
      await k.motor();
      const t = performance.now();
      k.m().send("kort");
      const ms = await k.forst(t, /slots=64 rok=0/, 3);
      return !k.lyste() ? "motorn nådde aldrig hjälparen" : ms === null || ms > 300 ? `rökkanalen fick ingen nolla (sänder ${k.sist()})` : "";
    }),
  ]);
  console.log(`${roda ? "RÖTT" : "GRÖNT"}  dmx-helper: ${antal} prov, ${roda} fel, ${((performance.now() - t0) / 1000).toFixed(0)} s`);
  await S(200);
  try { rmSync(ut, { recursive: true, force: true }); } catch { /* filen kan vara låst en stund, den ligger i .arena */ }
  process.exit(roda ? 1 : 0);
}
