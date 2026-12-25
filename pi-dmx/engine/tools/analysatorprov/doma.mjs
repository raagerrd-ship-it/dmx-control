// Räknar analysatorns svar mot facit. Alla starter av samma inspelning vägs ihop som medel.
const FORE = 0.5, EFTER = 1.0, VARM = 20, NARA_MS = 60, TEMPO = 0.04;   // ett drop ska komma -0,5..+1,0 s från märket; de första 20 s räknas inte; slaget inom 60 ms
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };

/** Drop: ägarens drop som motorn tog, motorns drop där ägaren satt minidrop, och motorns drop där han inte satt något. */
export function drop(svar, facit) {
  const mina = facit.drop.filter((t) => t >= VARM), minis = facit.mini.filter((t) => t >= VARM), kvar = svar.drop.filter((t) => t >= VARM), tid = [];
  const ta = (m) => { let j = -1; kvar.forEach((t, i) => { if (t - m >= -FORE && t - m <= EFTER && (j < 0 || Math.abs(t - m) < Math.abs(kvar[j] - m))) j = i; }); return j < 0 ? null : kvar.splice(j, 1)[0] - m; };
  const missade = mina.filter((m) => { const d = ta(m); if (d !== null) tid.push(d); return d === null; }), somMini = minis.filter((m) => ta(m) !== null);
  // minidropen: ägarens minidrop där motorn gjorde något alls (minidrop eller drop)
  const alla = [...svar.drop, ...svar.mini], miniTagna = minis.filter((m) => alla.some((t) => t - m >= -FORE && t - m <= EFTER)).length;
  return { antal: mina.length, tagna: mina.length - missade.length, missade, paMini: somMini.length, falska: kvar.length, falskaTider: kvar, minis: minis.length, miniTagna, tid };
}

/** Takten: andelen av facits slag där rutnätet låg rätt just då, och där tempot var rätt (halva och dubbla räknas som rätt tempo). */
export function takt(svar, slag) {
  const fel = svar.slag.filter((x) => x[1] !== null && x[0] > VARM), g = median(fel.map((x) => x[1]));
  let n = 0, pa = 0, tempo = 0;
  const bi = new Map(slag.map((t, i) => [t, i]));
  for (const [t, e, bpm] of svar.slag) {
    if (t <= VARM) continue; const i = bi.get(t), a = Math.max(0, i - 8), b = Math.min(slag.length - 1, i + 8), avst = []; for (let k = a + 1; k <= b; k++) avst.push(slag[k] - slag[k - 1]);
    const ref = 60 / median(avst), kvot = bpm / ref; n++;
    if (e !== null && Math.abs(e - g) <= NARA_MS) pa++;
    if ([0.5, 1, 2].some((f) => Math.abs(kvot / f - 1) < TEMPO)) tempo++;
  }
  return { n, pa: pa / n, tempo: tempo / n, lage: g };
}
