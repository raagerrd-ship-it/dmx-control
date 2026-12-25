// KONTRAKTET FÖR RÖK OCH BLACKOUT: hela kedjan (DmxDirigent, EffectEngine, DmxHeartbeat, DmxOutput) och reservticken i index.js, med en påhittad låt.
//   node tools/kontrakt/rok.mjs <dist>       TAL=1 skriver ljuset efter varje släpp
import { bygge, klocka, stallKlockan, EPOCH, tomRam, lampor } from "./gemensamt.mjs";
import { readFileSync } from "node:fs"; import { resolve } from "node:path";
const dist = process.argv[2], imp = bygge(dist), skriv = (s) => process.stdout.write(s + "\n"), start = process.hrtime.bigint(); console.log = console.warn = () => {};
stallKlockan(); klocka.nu = 1e6;
const { defaultConfig } = await imp("config.js"), { EffectEngine } = await imp("effects.js"), { DmxInput } = await imp("kedjan/input.js");
const { byggMotor } = await imp("kedjan/skal.js"), { DmxOutput } = await imp("kedjan/output.js"), { pressMoment } = await imp("moment.js"), bas = await tomRam(imp, structuredClone(defaultConfig));
const DT = 20, LAMPOR = 8, ROK = 64, PUFF = 1000, BPM = 120, MS = 60000 / BPM;
/** KÄNT FEL som väntar på ägarens ord: skrivs ut men stoppar inte. Ta bort raden när det är rättat. */
const KANDA = new Map(["blackout", "identifiera", "kalibrering", "stegtest", "walk-test"].map((l) => [`refräng i ${l}, sedan släpp`, "rok.ts ser inte partiet i mörkret, så refrängen räknas som ny vid släppet"]));
let roda = 0, antal = 0;
const prov = (namn, fel) => { antal++; const k = KANDA.get(namn); if (fel && !k) roda++; if (fel) skriv(`${k ? "KÄNT" : "FEL "}  ${namn}: ${fel}${k ? " – " + k : ""}`); else if (k) skriv(`OBS   ${namn}: det kända felet syns inte längre, ta bort raden i KANDA`); };

/** En rigg med åtta lampor och rökmaskin. steg(antal rutor, varje) kör låten vidare; h() ändrar ramen eller inställningarna. */
function rigg(cfgExtra = {}) {
  const cfg = structuredClone(defaultConfig); Object.assign(cfg, { mode: "pulse", master: 1, fixtures: lampor(LAMPOR) }, cfgExtra);
  cfg.fog = { ...cfg.fog, enabled: true, address: ROK, onDrop: true, level: 255, burstMs: PUFF, cooldownMs: 3000 };
  const f = structuredClone(bas), inp = new DmxInput(() => f), eng = new EffectEngine(cfg), t0 = klocka.nu; let uni = null, sl = -1;
  const motor = byggMotor(inp, eng, new DmxOutput(cfg, { send: (u) => { uni = u; } }, () => 512, () => {}));
  const r = { cfg, f, niva: 1, tyst: false, inp,
    ruta() {
      klocka.nu += DT; const b = (klocka.nu - t0) / MS, bi = Math.floor(b), e = (tau) => Math.exp(-(b % 1) * MS / tau), n = r.niva;
      Object.assign(f, { bpm: BPM, bpmConfidence: 0.8, beatPhaseMs: EPOCH + t0, silent: r.tyst, level: 0.35 * n, levelVU: 0.35 * n, levelLong: 0.2, bassLevel: 1, bassEnergy: n * (0.3 + 0.5 * e(200)), bassEnergyShort: n * (0.3 + 0.5 * e(200)), intensity: 0.5 * n });
      f.sectionAgeMs += DT; f.sectionBars = f.sectionAgeMs / MS / 4; f.drum = { kick: n * e(120), snare: 0, hat: 0, bass: n * e(200) }; f.kick = bi !== sl; sl = bi; if (f.kick) { f.kickAtMs = EPOCH + klocka.nu; inp.kick(1); }
      motor.tick(); return uni;
    },
    kor(sek, varje) { for (let i = 0; i < sek * 1000 / DT; i++) { const u = r.ruta(); varje?.(u, i); } },
    parti(s) { f.prevSection = f.section; f.section = s; f.sectionAgeMs = 0; } };
  r.parti("low"); r.kor(4); return r;
}
const rok = (u) => u[ROK - 1], lampan = (u, i) => Math.max(u[7 * i], u[7 * i + 1], u[7 * i + 2]) * u[7 * i + 3] / 255;
const ljus = (u) => { let s = 0; for (let i = 0; i < LAMPOR; i++) s += lampan(u, i); return s / LAMPOR; };
const hogst = (r, sek, f = rok) => { let m = 0; r.kor(sek, (u) => { m = Math.max(m, f(u)); }); return m; };

// SKÄLEN att röka, och lägena där röken ska vara av
const SKAL = {
  "Rök nu": (r) => { r.cfg.fogTrigger = true; }, drop: (r) => { r.f.dropCount++; },
  minidrop: (r) => { r.f.dropDemoted++; }, refräng: (r) => { r.parti("high"); },
};
const MORKT = {
  blackout: [(c) => { c.mode = "blackout"; }, (c) => { c.mode = "pulse"; }],
  identifiera: [(c) => { c.identify = { index: 1 }; }, (c) => { c.identify = null; }],
  kalibrering: [(c) => { c.calTest = { index: 1, value: 200 }; }, (c) => { c.calTest = null; }],
  stegtest: [(c) => { c.levelTest = { values: [100] }; }, (c) => { c.levelTest = null; }],
  "walk-test": [(c) => { c.walkTest = { index: 1, channel: 0 }; }, (c) => { c.walkTest = null; }],
};

// 1. PUFFEN: varje skäl ger en puff i festen (annars bevisar resten inget), och den är aldrig längre än inställd längd
for (const [skal, gor] of Object.entries(SKAL)) {
  const r = rigg(); r.kor(301); gor(r); let ms = 0; r.kor(5, (u) => { if (rok(u)) ms += DT; });   // 301 s: minidrop och refräng får röka först efter 5 min
  prov(`${skal} ger rök i festen`, ms === 0 ? "ingen rök kom" : ms > PUFF + 2 * DT ? `puffen blev ${ms} ms, inställt ${PUFF} ms` : "");
}
// 2. BLACKOUT OCH TESTLÄGEN: rök 0 från första rutan, inget nytt startar där, och puffen kommer inte tillbaka när läget släpps
for (const [lage, [pa, av]] of Object.entries(MORKT)) {
  const r = rigg(); r.cfg.fogTrigger = true; r.kor(0.2); const fore = rok(r.ruta());
  pa(r.cfg); const forsta = rok(r.ruta()); let m = hogst(r, 0.2); prov(`${lage} mitt i en puff`, fore !== 255 ? "provet startade ingen puff" : forsta || m ? `rökkanalen ${Math.max(forsta, m)} i mörkret` : "");
  av(r.cfg); m = hogst(r, 2); prov(`${lage} släppt innan puffen skulle ha tagit slut`, m ? "puffen startar igen" : "");
  for (const [skal, gor] of Object.entries(SKAL)) {   // 302 s: även minidrop och refräng får röka
    r.parti("low"); r.kor(302); pa(r.cfg); r.kor(0.1); gor(r); m = hogst(r, 0.5); prov(`${skal} under ${lage}`, m ? `rökkanalen ${m}` : "");
    av(r.cfg); m = hogst(r, 2); prov(`${skal} i ${lage}, sedan släpp`, m ? "röken startar vid släppet" : "");
  }
}
// 3. STUNDERNA: ingen rök av sig själv. "Rök nu" gäller även där, och Första dansen har en puff vid start (rok.ts, moment.ts)
for (const stund of ["forfest", "middag", "tartan", "show", "forstadans"]) {
  const r = rigg(); r.kor(301); pressMoment(r.cfg, stund); const vidStart = hogst(r, 3);
  prov(`${stund} vid start`, stund === "forstadans" ? (vidStart ? "" : "puffen vid Första dansen uteblev") : vidStart ? `rökkanalen ${vidStart}` : "");
  r.f.section = "low"; r.kor(stund === "tartan" ? 1 : 301);
  for (const skal of ["drop", "minidrop", "refräng"]) { SKAL[skal](r); const m = hogst(r, 0.5); prov(`${skal} under ${stund}`, m ? `rökkanalen ${m}` : ""); }
  r.cfg.fogTrigger = true; prov(`Rök nu under ${stund}`, hogst(r, 0.5) === 255 ? "" : "knappen gav ingen rök");
  r.cfg.mode = "blackout"; const m = hogst(r, 0.5); prov(`blackout under ${stund}, mitt i en puff`, m ? `rökkanalen ${m}` : "");
}
// 4. RÖKEN STÄNGS AV mitt i en puff
{ const r = rigg(); r.cfg.fogTrigger = true; r.kor(0.2); const fore = rok(r.ruta()); r.cfg.fog.enabled = false; const m = hogst(r, 2); r.cfg.fog.enabled = true; const igen = hogst(r, 2); prov("röken avstängd mitt i en puff", fore !== 255 ? "provet startade ingen puff" : m || igen ? "röken fortsätter" : ""); }

// 5. RESERVTICKEN (ljudet dör): koden ligger i index.js, som inte går att importera på datorn. Blocket klipps ut och körs som det står.
{
  const js = readFileSync(resolve(dist, "index.js"), "utf8"), a = js.indexOf("const FALLBACK_AFTER_MS"), s = js.indexOf("setInterval(", a), b = js.indexOf("\n}, 20);", s);
  if (a < 0 || s < 0 || b < 0) prov("reservticken", "hittar inte blocket i index.js, provet måste rättas");
  else {
    const cfg = { fog: { enabled: true, address: ROK } }, fran = klocka.nu, sant = []; let tick = null;
    const last = new Uint8Array(512).fill(200); last[ROK - 1] = 255;
    new Function("setInterval", "cfg", "dmx", "probeSample", "curSlots", "lastUniverse", "fadeUniverse", "lastRenderMs", "lastChunkAt", js.slice(a, b + 9))(
      (f) => { tick = f; }, cfg, { send: (u) => { sant.push({ ms: klocka.nu - fran, rok: u[ROK - 1], lampa: u[0] }); } }, () => {}, 512, last, new Uint8Array(512), klocka.nu, Date.now());
    for (let i = 0; i < 100; i++) { klocka.nu += 20; tick(); }
    const r = sant.find((x) => x.rok); prov("reservticken: röken", !sant.length ? "ingen ram skickas" : r ? `rökkanalen ${r.rok} ${r.ms} ms efter sista ljudet` : "");
    prov("reservticken: lamporna", sant.length && sant.at(-1).lampa === 0 ? "" : "lamporna slocknar inte");
    prov("reservticken: uttoningen", sant.some((x, i) => i && x.lampa > sant[i - 1].lampa) ? "ljuset stiger under uttoningen" : "");
  }
}

// 6. INGEN BLIXT VID SLÄPP: samma låt med och utan mörker. Riggen får aldrig vara tydligt ljusare efter släppet än den hade varit utan mörkret.
// Jämförs mot det ljusaste de senaste 200 ms: en lampa som just tänts hålls minst 150 ms (cfg.minOnMs), så fallet kan börja lite senare.
const FORLOPP = {   // vad låten gör: händelsen, och hur stark den är 0,1 s senare (0 = tyst)
  "minidrop, lugnt efteråt": [(r) => { r.f.dropDemoted++; }, 0.25], "minidrop, starkt efteråt": [(r) => { r.f.dropDemoted++; }, 1], "minidrop, tyst efteråt": [(r) => { r.f.dropDemoted++; }, 0],
  "drop, lugnt efteråt": [(r) => { r.f.dropCount++; }, 0.25], "drop, starkt efteråt": [(r) => { r.f.dropCount++; }, 1],
  "minidrop, basen föll tillbaka": [(r) => { r.f.dropDemoted++; }, 0.25, (r) => { r.f.dropMiniBack++; }],
};
const TALA = 12, SLAPP = [0.3, 1, 5, 12], EFTER = 1.5, HALL = 10;   // DMX-steg i medelljus över riggen, mörkrets längder (s), så länge jämförs ljuset (s), 200 ms i rutor
for (const [namn, [h, efter, sen]] of Object.entries(FORLOPP)) for (const [lage, mode] of [["blackout", "pulse"], ["blackout", "party"], ["blackout", "varannan"], ["identifiera", "pulse"]]) for (const tid of [-0.3, 0.1, 0.4]) {
  const t1 = klocka.nu, [pa, av] = MORKT[lage];
  /** Riggens medelljus per ruta från mörkrets början. langd = mörkrets längd, 0 = inget mörker. */
  const spel = (langd, sek) => {
    klocka.nu = t1; const r = rigg({ mode }), ut = [], nMork = Math.round(langd * 1000 / DT), nHan = Math.round((tid < 0 ? -tid : 0) * 1000 / DT), nLag = nHan + 100 / DT, nSen = nLag + 300 / DT;
    const han = () => h(r), lagre = () => { r.niva = efter; if (!efter) r.tyst = true; if (efter < 1) r.parti("low"); };
    r.parti("high"); r.kor(6); if (tid >= 0) { han(); r.kor(0.1); lagre(); r.kor(tid); }
    for (let i = 0; i < sek * 1000 / DT; i++) {
      if (tid < 0) { if (i === nHan) han(); if (i === nLag) lagre(); } if (sen && i === nSen) sen(r);
      if (langd && i === 0) pa(r.cfg); if (langd && i === nMork) { av(r.cfg); r.cfg.mode = mode; }
      ut.push(ljus(r.ruta()));
    }
    return ut;
  };
  const utan = spel(0, SLAPP.at(-1) + EFTER);
  for (const langd of SLAPP) {
    const med = spel(langd, langd + EFTER), n = Math.round(langd * 1000 / DT), over = Math.max(...med.slice(n).map((x, i) => x - Math.max(...utan.slice(Math.max(0, n + i - HALL), n + i + 1))));
    const vad = `${namn}, ${lage} ${tid < 0 ? `${-tid} s före` : `${(tid + 0.1).toFixed(1)} s efter`}, släppt efter ${langd} s, ${mode}`;
    if (process.env.TAL) skriv(`${over.toFixed(1).padStart(6)}  ${vad}`);
    prov(vad, lage === "blackout" && Math.max(...med.slice(0, n)) > 0 ? "lampor lyser i blackout" : over > TALA ? `blixt, ${over.toFixed(0)} DMX-steg ljusare än utan ${lage}` : "");
  }
}
skriv(`${roda ? "RÖTT" : "GRÖNT"}  rök och blackout: ${antal} prov, ${roda} fel, ${(Number(process.hrtime.bigint() - start) / 1e9).toFixed(0)} s`);
process.exit(roda ? 1 : 0);
