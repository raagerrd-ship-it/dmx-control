// INSPELNINGEN (audio.ts) mot en låtsad arecord i låtsad tid: tystnar den, dör den eller kommer den aldrig igång ska trappan gå hela vägen,
// och när ljudet är tillbaka ska allt vara som vanligt.   node tools/kontrakt/inspelning.mjs <bygge>
import cp from "node:child_process";
import { EventEmitter } from "node:events";
import { syncBuiltinESMExports } from "node:module";
import { mock } from "node:test";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
let roda = 0,
  antal = 0;
const skriv = (s) => process.stdout.write(s + "\n"),
  prov = (namn, ok, sa) => {
    antal++;
    if (!ok) {
      roda++;
      skriv(`FEL   ${namn}: ${sa}`);
    }
  };
mock.timers.enable({ apis: ["setTimeout", "setInterval", "Date"], now: 1000 });
performance.now = () => Date.now();
let nu = null, starter = 0, dodade = 0, lever = true;
cp.spawn = (k) => {
  const p = Object.assign(new EventEmitter(), { stdout: new EventEmitter(), stderr: new EventEmitter() });
  if (k !== "arecord") return p;
  starter++;
  nu = p;
  p.kill = () => {
    if (nu === p) nu = null;
    dodade++;
    setTimeout(() => p.emit("exit", null), 1);
    return true;
  };
  return p;
};
syncBuiltinESMExports();
const { AudioCapture } = await import(pathToFileURL(join(resolve(process.argv[2]), "audio.js")).href);
const c = new AudioCapture({ device: "x", rate: 48000, channels: 2, hopSamples: 128 }),
  sagt = [];
let bitar = 0;
for (const h of ["rebind", "safe", "recovered"]) c.on(h, () => sagt.push(h));
c.on("chunk", () => bitar++);
const PERIOD = Buffer.alloc(512, 1),
  ga = (ms) => {
    for (let i = 0; i < ms; i += 10) {
      mock.timers.tick(10);
      if (lever && nu) for (let k = 0; k < 4; k++) nu.stdout.emit("data", PERIOD);
    }
  };
c.start();
ga(10000);
prov("friskt ljud", starter === 1 && dodade === 0 && bitar > 3000, `${starter} starter, ${dodade} dödade, ${bitar} bitar`);
lever = false;
ga(500);
lever = true;
ga(6000);
prov("tystnar en gång", starter === 2 && sagt.length === 0, `${starter} starter, ${sagt}`);
lever = false;
ga(30000);
prov("tyst efter varje omstart: hela trappan", sagt.join() === "rebind,rebind,safe" && c.inSafeMode, `${starter} starter, ${sagt}`);
const s = starter;
ga(30000);
prov("säkert läge försöker vidare", starter - s >= 4 && starter - s <= 11, `${starter - s} försök på 30 s`);
lever = true;
ga(12000);
prov("ljudet tillbaka", sagt.at(-1) === "recovered" && !c.inSafeMode, `${sagt}`);
{
  const n = starter;
  ga(20000);
  prov("sedan stilla", starter === n, `${starter - n} starter`);
}
lever = false;
ga(300);
c.recover();
lever = true;
const n = starter;
ga(2000);
prov("vakthundens försök", starter === n + 1 && nu !== null, `${starter - n} starter`);
c.stop();
{
  const n = starter;
  ga(10000);
  prov("stoppad", starter === n, "startade igen");
}
skriv(`${roda ? "RÖTT " : "GRÖNT"}  inspelningen: ${antal} prov, ${roda} fel`);
process.exit(roda ? 1 : 0);
