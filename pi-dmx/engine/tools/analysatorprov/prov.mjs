// ANALYSATORPROVET: är takten och droppen minst lika bra som förut? Slutkod 0 = ja.
//   node tools/analysatorprov/prov.mjs <mapp med analyser.js> [ladan|lotus]          provar mot tools/analysatorprov/grund-<system>.json
//   ... --spara    mäter och skriver ny grund (när analysatorn har blivit bättre, eller facit ändrats)
// Facit: droppen är ägarens egna märken (tools/markera, klar: true), slagen är Beat This. Ljudet blir bara tal, inget spelas upp.
import { spawn } from "node:child_process"; import { createHash } from "node:crypto"; import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os"; import { basename, dirname, join, resolve } from "node:path"; import { fileURLToPath } from "node:url";
import { drop, takt } from "./doma.mjs";
const HAR = dirname(fileURLToPath(import.meta.url)), TOOLS = dirname(HAR), arg = process.argv.slice(2), SPARA = arg.includes("--spara"), [mappArg, system = "ladan"] = arg.filter((a) => !a.startsWith("--"));
const STARTER = [0, 0.1, 0.2], BEAT = join(TOOLS, "ladan-2026-11-13/beatthis-20261219.jsonl"), GRUND = join(HAR, `grund-${system}.json`), GODKAND = join(TOOLS, "../.arena/analysatorprov/godkand.json");
const rott = (s) => { console.log("FEL   " + s); process.exit(1); };
if (!mappArg || !existsSync(join(mappArg, "analyser.js"))) rott(`ingen analyser.js i ${mappArg}`);
const mapp = resolve(mappArg);

// FACIT: inspelningarna och märkena ligger bara på ägarens dator
if (!existsSync(BEAT)) rott(`facit saknas: ${BEAT}`);
const LJUD = readFileSync(BEAT, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)).map((b) => {
  const namn = basename(b.path), id = namn.match(/T(\d{6})/)[1], dir = join(TOOLS, namn.includes("20261113") ? "ladan-2026-11-13" : "ladan-2026-11-14"), hand = join(dir, namn.replace("-lagad", "").replace(".wav", ".marks-hand.json"));
  const h = existsSync(hand) ? JSON.parse(readFileSync(hand, "utf8")) : null, m = h?.klar ? h.marks.filter((x) => !x.skip && !x.forslag) : null, tider = (k) => m.filter((x) => x.kind === k).map((x) => x.fineS).sort((a, b) => a - b);
  return { id, wav: join(dir, namn), slag: b.beatsS, marken: m && { drop: tider("drop"), mini: tider("mini") } };
}).filter((l) => l.marken || l.id === "200719");   // de fyra klara, och en lång inspelning från kväll två för takten
for (const l of LJUD) if (!existsSync(l.wav)) rott(`inspelningen saknas: ${l.wav}`);

// OFÖRÄNDRAD ANALYSATOR som redan är godkänd provas inte om: avtryck av filerna den består av, facit och provet självt
const filer = new Set(); { const ko = [join(mapp, "analyser.js"), join(mapp, "slowWorker.js"), ...(existsSync(join(mapp, "config.js")) ? [join(mapp, "config.js")] : [])]; for (const f of ko) if (!filer.has(f)) { filer.add(f); for (const m of readFileSync(f, "utf8").matchAll(/(?:from|import)\s*\(?["'](\.[^"']+)["']/g)) ko.push(join(dirname(f), m[1])); } }
const md = createHash("md5"); for (const f of [...filer].sort()) md.update(basename(f) + readFileSync(f, "utf8").replace(/\r/g, ""));
for (const f of ["doma.mjs", "spela.mjs", "system.mjs", "prov.mjs", "../ladanCfg.json"]) md.update(readFileSync(join(HAR, f)));
md.update(JSON.stringify(LJUD.map((l) => [l.id, l.slag, l.marken]))); if (existsSync(GRUND)) md.update(readFileSync(GRUND)); const avtryck = md.digest("hex");
const godkanda = existsSync(GODKAND) ? JSON.parse(readFileSync(GODKAND, "utf8")) : [];
if (!SPARA && godkanda.includes(avtryck)) { console.log(`GRÖNT  analysatorn (${system}): oförändrad sedan den senast godkändes`); process.exit(0); }

// MÄTNINGEN: varje inspelning från tre startpunkter, de längsta först
const t0 = performance.now(), tmp = join(tmpdir(), `analysatorprov-${process.pid}`); mkdirSync(tmp, { recursive: true });
const jobb = LJUD.flatMap((l) => STARTER.map((s) => ({ l, s }))).sort((a, b) => b.l.slag.at(-1) - a.l.slag.at(-1));
const spela = ({ l, s }) => new Promise((ok) => { const sf = join(tmp, l.id + ".json"); writeFileSync(sf, JSON.stringify(l.slag)); let ut = "", fel = "";
  const p = spawn(process.execPath, [join(HAR, "spela.mjs"), mapp, system, l.wav, String(s), sf]); p.stdout.on("data", (d) => { ut += d; }); p.stderr.on("data", (d) => { fel += d; });
  p.on("close", (kod) => { if (kod !== 0) rott(`${l.id} kraschade: ${fel.trim().split("\n").slice(-6).join("\n")}`); ok({ l, s, svar: JSON.parse(ut) }); }); });
const res = [], ko = jobb.slice(); await Promise.all(Array.from({ length: Math.max(1, availableParallelism() - 1) }, async () => { for (let j; (j = ko.shift());) res.push(await spela(j)); }));

// TALEN: per start läggs inspelningarna ihop, sedan medel över starterna
const per = STARTER.map((s) => { const r = res.filter((x) => x.s === s), D = r.filter((x) => x.l.marken).map((x) => drop(x.svar, x.l.marken)), T = r.map((x) => takt(x.svar, x.l.slag)), sum = (k) => D.reduce((a, d) => a + d[k], 0), med = (k) => T.reduce((a, t) => a + t[k], 0) / T.length;
  return { "drop tagna": sum("tagna"), "drop falska": sum("falska"), "minidrop som blev drop": sum("paMini"), "minidrop tagna": sum("miniTagna"), "på slaget %": 100 * med("pa"), "rätt tempo %": 100 * med("tempo"), "rutnätets läge ms": med("lage"), "dropens tid s": D.flatMap((d) => d.tid).map(Math.abs).sort((a, b) => a - b)[sum("tagna") >> 1] ?? 9 }; });
const medel = Object.fromEntries(Object.keys(per[0]).map((k) => [k, +(per.reduce((a, p) => a + p[k], 0) / per.length).toFixed(2)])), antal = { drop: LJUD.reduce((a, l) => a + (l.marken?.drop.filter((t) => t >= 20).length ?? 0), 0), minidrop: LJUD.reduce((a, l) => a + (l.marken?.mini.filter((t) => t >= 20).length ?? 0), 0) };
const slaget = Object.fromEntries(LJUD.map((l) => [l.id, +(100 * res.filter((x) => x.l === l).reduce((a, x) => a + takt(x.svar, l.slag).pa, 0) / STARTER.length).toFixed(1)]));
if (process.env.TAL) for (const x of res.sort((a, b) => (a.l.id + a.s).localeCompare(b.l.id + b.s))) { const t = takt(x.svar, x.l.slag), d = x.l.marken && drop(x.svar, x.l.marken); console.log(`${x.l.id} start ${x.s}: på slaget ${(100 * t.pa).toFixed(1)} %, tempo ${(100 * t.tempo).toFixed(1)} %, läge ${t.lage} ms${d ? `, drop ${d.tagna}/${d.antal}, falska ${d.falska}, minidrop ${d.miniTagna}/${d.minis}; missade ${d.missade.map((v) => v.toFixed(1)).join(" ")}; falska ${d.falskaTider.map((v) => v.toFixed(1)).join(" ")}` : ""}`); }
const klar = `${((performance.now() - t0) / 1000).toFixed(0)} s`;
if (SPARA) { writeFileSync(GRUND, JSON.stringify({ antal, medel, slaget }, null, 1) + "\n"); console.log(`SPARAD ${GRUND}`, medel, klar); process.exit(0); }

// GRÄNSERNA: hur mycket sämre än grunden som tål skillnaden mellan två likvärdiga analysatorer (mätt, se README.md). 1 = högre är bättre, -1 = lägre är bättre, 0 = ska ligga still
const GRANS = { "drop tagna": [1, 0.5], "drop falska": [-1, 0.5], "minidrop som blev drop": [-1, 0.5], "minidrop tagna": [1, 2], "på slaget %": [1, 1.5], "rätt tempo %": [1, 1], "rutnätets läge ms": [0, 4], "dropens tid s": [-1, 0.05] };
if (!existsSync(GRUND)) rott(`ingen grund för ${system}: kör med --spara`);
const grund = JSON.parse(readFileSync(GRUND, "utf8")); if (JSON.stringify(grund.antal) !== JSON.stringify(antal)) rott(`facit har ändrats (${JSON.stringify(grund.antal)} → ${JSON.stringify(antal)}): mät om grunden med --spara`);
let roda = 0; for (const [k, [riktning, tal]] of Object.entries(GRANS)) { const d = medel[k] - grund.medel[k], fel = riktning === 0 ? Math.abs(d) > tal : -d * riktning > tal; if (fel) roda++; console.log(`${fel ? "FEL  " : "OK   "} ${k.padEnd(24)} ${String(medel[k]).padStart(7)}  (grund ${grund.medel[k]}, tål ${tal})`); }
for (const id in slaget) if (slaget[id] < grund.slaget[id] - 4) { roda++; console.log(`FEL   på slaget i ${id}: ${slaget[id]} %  (grund ${grund.slaget[id]}, tål 4)`); }
if (!roda) { mkdirSync(dirname(GODKAND), { recursive: true }); writeFileSync(GODKAND, JSON.stringify([...godkanda, avtryck].slice(-50))); }
console.log(`${roda ? "RÖTT " : "GRÖNT"}  analysatorn (${system}): ${antal.drop} drop, ${antal.minidrop} minidrop, ${LJUD.length} inspelningar, ${roda} fel, ${klar}`); process.exit(roda ? 1 : 0);
