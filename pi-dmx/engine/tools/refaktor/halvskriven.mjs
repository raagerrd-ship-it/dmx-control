// HALVSKRIVET SVAR (12-24, rapporten 1.4): den långsamma sidan dör mitt i en skrivning (udda seqlock, blocket fyllt med GIFT), en ny byggs
// och ligger efter några hopp innan den kör. Huvudtrådens ram får aldrig visa giftet, och efteråt ska svaren komma igen.
//   node tools/refaktor/halvskriven.mjs <dist> <wav>        Exit 1 om giftet syns eller svaren uteblir.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const [D, W] = process.argv.slice(2), SR = 48000, HOP = 128, EPOCH = 1.7e12, GIFT = -987654;
const i = (f) => import(pathToFileURL(resolve(D, f)).href);
const { Analyser } = await i('analyser.js'), M = await i('split.js'), { BeatFeed } = await i('analyserClock.js'), { defaultConfig } = await i('config.js');
const kopia = () => BeatFeed.analyserCfg(JSON.parse(JSON.stringify(defaultConfig)));
const log = console.log; console.log = () => {};
const d = readFileSync(W), y = new Float32Array(Math.min((d.length - 44) >> 1, 60 * SR)); for (let k = 0; k < y.length; k++) y[k] = d.readInt16LE(44 + k * 2) / 32768;
let fel = 0;
for (const del of ['klockan', 'formdelen']) {
  const b = M.createSplitBuffers(), ctrl = new Int32Array(b.ctrl), delar = M.svarDelar(b);
  const fast = new Analyser(kopia(), { role: 'fast', split: b }); fast.setGainLock(true, 1);
  const kopplad = () => { const lane = new M.HopLaneSlow(b, new BeatFeed()), slow = new Analyser(kopia(), { role: 'slow', split: b, resumeSeq: fast.fastReadSeq() }); return { lane, slow }; };
  const satt = (p) => { fast.hopLane.peer = p?.lane ?? null; fast.setInlinePeer(p?.slow ?? null); };
  fast.hopLane = new M.HopLaneFast(b, false); satt(kopplad());
  const buf = new Float32Array(HOP); let hop = 0, syns = 0, mitt = 0, efter = 0, ny = null;
  const DOD = Math.round(40 * SR / HOP), BYGGD = DOD + 100, KOR = BYGGD + 60;
  const gift = (o) => { for (const v of Object.values(o)) if (v === GIFT || (v && typeof v === 'object' && gift(v))) return true; return false; };
  for (let off = 0; off + HOP <= y.length; off += HOP, hop++) {
    const ms = EPOCH + off / SR * 1000; Date.now = () => ms; performance.now = () => ms - EPOCH;
    if (hop === DOD) {   // dör mitt i skrivningen
      satt(null); if (del === 'klockan') delar.klocka[M.FS_HOP_SEQ]++;   // numret skrivs först
      const word = del === 'klockan' ? M.C_FEED_SEQ : M.C_FORM_SEQ; Atomics.add(ctrl, word, 1);
      const fyll = del === 'klockan' ? [[delar.klocka, [M.FS_BPM, M.FS_BCONF, M.FS_ANCHOR]]] : [[delar.stor, [M.BS.spectrum.bodyDb, M.BS.riser.buildUp]], [delar.sektion, [M.S.section.sectionTier, M.S.section.repeatSim]]];
      for (const [s, P] of fyll) for (const p of P) { if (!(p >= 0)) throw new Error('plats saknas'); s[p] = GIFT; }
    }
    if (hop === BYGGD) ny = kopplad();
    if (hop === KOR) { satt(ny); const rd = new M.StateReader(), s = new Float64Array(M.BIG_STATE_LEN), z = new Float64Array(M.STATE_LEN), rz = new M.StateReader();
      ny.slow.bigYield = () => { if (rd.read(ctrl, delar.stor, s) && s.includes(GIFT)) mitt++; if (rz.read(ctrl, delar.sektion, z) && z.includes(GIFT)) mitt++; }; }
    if (hop === KOR + 1) ny.slow.bigYield = null;
    buf.set(y.subarray(off, off + HOP)); const f = fast.process(buf); if (gift(f)) syns++;
    if (hop > KOR + 5000 && f.bpm > 0 && f.bodyDb !== 0) efter++;
  }
  const ok = syns === 0 && mitt === 0 && efter > 0; if (!ok) fel++;
  log(`${del}: giftet i ramen ${syns} hopp, synligt mitt i ikapptagningen ${mitt} gånger, levande svar efteråt ${efter} hopp -> ${ok ? 'OK' : 'FEL'}`);
}
process.exit(fel ? 1 : 0);
