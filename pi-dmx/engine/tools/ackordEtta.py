# -*- coding: utf-8 -*-
"""ACKORDBYTEN SOM VITTNE FÖR ETTAN, STEG 1 (2026-12-19): bara mätning, ingen motorkod. "Ackordbyte som röst för ettan" står i
Förkastat (arenorna etta2 och etta3 föll på kontrollen); det nya skälet är tonupplösningen (2,9 Hz per steg mot 23 Hz då).

DELNINGEN, NEDSKRIVEN FÖRE FÖRSTA KÖRNINGEN: ÖVNING = inspelningarna 11-13 (15:16, 16:03, 17:18, 17:24), KONTROLL = 11-14 (19:30,
19:38, 20:07). Alla trösklar väljs på övningen (--valj). Kontrollen körs en gång, sist. Känt i förväg (harmoniMelodi.py, hela
låten på en gång, alla 38 låtar): 52 % av ackordbytena låg på facits etta.

VITTNET (kausalt, bara ljud som redan spelats): tonklasser (65-2000 Hz, 12 kHz, FFT 4096) per slag i KLOCKANS slag
(.arena/facit/klocka-*.json). Nyhet = 1 - likhet mellan två slag i följd. En slagräknare c (klockans slag i följd, luckor
fylls) ger taktens fyra lägen utan klockans egen etta. Summan av nyheten per läge sedan låtgränsen; rösten = läget med mest,
säkerhet = (störst - näst störst) / medel. Vittnet har en mening när säkerheten >= S.
SANNINGEN, tre var för sig: (a) Beat This-facit (ettorna osäkra), (b) ägarens dropmärken (marks-fin, sure): ett drop landar på
en etta, (c) där klockan och Beat This är oense i minst 8 slag: vems sida tar vittnet.
BYT-REGELN (simulerad): klockans etta byts mot vittnets bara när vittnet är säkert (>= S) och har stått stilla i N takter.
  python tools/ackordEtta.py ovning --valj | ovning | kontroll  [--S x --N n]"""
import json, sys, io, os, numpy as np
from scipy.signal import resample_poly
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); ENGINE = os.path.dirname(HERE); SR = 12000
MANGD = {'ovning': ['151659', '160345', '171840', '172432'], 'kontroll': ['193040', '193818', '200719']}
ts = lambda t: '%02d:%05.2f' % (t // 60, t % 60)
arg = lambda k, d: float(sys.argv[sys.argv.index(k) + 1]) if k in sys.argv else d
def las(p):
    d = open(p, 'rb').read(); i = 12; off, ln = 44, len(d) - 44
    while i + 8 <= len(d):
        cid, sz = d[i:i + 4], int.from_bytes(d[i + 4:i + 8], 'little')
        if cid == b'data': off = i + 8; ln = min(sz, len(d) - off) if sz > 0 else len(d) - off; break
        i += 8 + sz + (sz & 1)
    return np.frombuffer(d, dtype='<i2', count=ln // 2, offset=off).astype(np.float32) / 32768
def tonklasser(x):
    N, H = 4096, 512; f = np.arange(N // 2 + 1) * SR / N; ok = (f >= 65) & (f <= 2000); w = np.hanning(N).astype(np.float32)
    p = 69 + 12 * np.log2(np.maximum(f, 1) / 440); W = np.zeros((12, len(f)), np.float32)
    for k in range(12):
        d = np.abs(((p - k + 6) % 12) - 6); W[k] = np.where(ok & (d < 0.5), np.cos(np.pi * d) ** 2, 0)
    nf = max(0, (len(x) - N) // H); C = np.zeros((nf, 12), np.float32)
    for s in range(0, nf, 2048):
        e = min(nf, s + 2048); idx = np.arange(s, e)[:, None] * H + np.arange(N)[None, :]
        m = np.log1p(30 * np.abs(np.fft.rfft(x[idx] * w, axis=1))).astype(np.float32)
        k = 31; c = np.cumsum(np.pad(m, ((0, 0), (k // 2 + 1, k // 2)), mode='edge'), axis=1); m = m - (c[:, k:] - c[:, :-k]) / k; m[m < 0] = 0
        C[s:e] = m @ W.T
    return C, H / SR, N / 2 / SR
def kor(a, b):
    a = a - a.mean(); b = b - b.mean(); return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
def ladda(kort):
    """-> rader per klockslag: t, idx, säker, c, nyhet (nan = ingen), bt-läge (0 = facits etta, -1 = okänt), låtnummer."""
    cache = os.path.join(ENGINE, '.arena', 'ackord', kort + '.json')
    if os.path.exists(cache): return json.load(open(cache, encoding='utf-8'))
    dag = 'ladan-2026-11-13' if kort[0] == '1' and kort in MANGD['ovning'] else 'ladan-2026-11-14'
    fac = {os.path.basename(json.loads(l)['path']).replace('-lagad', '')[14:20]: json.loads(l) for l in open(os.path.join(HERE, 'ladan-2026-11-13', 'beatthis-20261219.jsonl'), encoding='utf-8')}[kort]
    kl = json.load(open(os.path.join(ENGINE, '.arena', 'facit', 'klocka-%s.json' % kort), encoding='utf-8'))
    C, dt, half = tonklasser(resample_poly(las(fac['path']), 1, 4).astype(np.float32))
    bt = np.array(fac['beatsS']); dn = np.array(fac['downbeatsS']); pos = np.full(len(bt), -1)
    for j in range(len(dn) - 1):
        q = np.where((bt >= dn[j] - 0.03) & (bt < dn[j + 1] - 0.03))[0]
        if len(q) == 4: pos[q] = np.arange(4)
    S = kl['slag']; g = kl['granser']; ut = []; c = 0; per = 0.5; prevC = None; prevc = None
    for i, (t, idx, sak) in enumerate(S):
        if i:
            d = t - S[i - 1][0]
            if 0.25 < d < 1.2 and d < 1.5 * per: per = 0.7 * per + 0.3 * d; c += 1
            else: c += max(1, int(round(d / per)))
        t1 = S[i + 1][0] if i + 1 < len(S) and S[i + 1][0] - t < 1.5 * per else t + per
        a, b = int((t - half) / dt), int((t1 - half) / dt); v = C[a:b].mean(0) if 0 <= a < b <= len(C) else None
        nov = 1 - kor(v, prevC) if v is not None and prevC is not None and prevc == c - 1 else float('nan')
        prevC, prevc = v, c
        j = int(np.argmin(np.abs(bt - t))); bp = int(pos[j]) if abs(bt[j] - t) <= 0.07 else -1
        ut.append([t, idx, sak, c, nov, bp, int(np.searchsorted(g, t))])
    os.makedirs(os.path.dirname(cache), exist_ok=True); json.dump(ut, open(cache, 'w', encoding='utf-8'))
    return ut
def vittne(R):
    """Kausalt: -> per slag (röst i c-läge, säkerhet, takter i följd med samma röst)."""
    A = np.zeros(4); lat = -1; ut = []; rost = -1; still = 0
    for t, idx, sak, c, nov, bp, ln in R:
        if ln != lat: A[:] = 0; lat = ln; rost = -1; still = 0
        if nov == nov: A[c % 4] += nov
        o = np.argsort(A)[::-1]; s = (A[o[0]] - A[o[1]]) / (A.mean() + 1e-9) if A.sum() > 0 else 0.0
        r = int(o[0]) if A.sum() > 0 else -1
        if r == rost: still += 1
        else: rost = r; still = 0
        ut.append((r, float(s), still / 4))
    return ut
def klass(k, sann): return ('ratt', 'tvaan/fyran', 'trean', 'tvaan/fyran')[(k - sann) % 4]
def mat(korts, S, N, lista=None):
    z = lambda: {'ratt': 0, 'trean': 0, 'tvaan/fyran': 0}
    kl, vi, by = z(), z(), z(); kors = {'kR_vR': 0, 'kR_vF': 0, 'kF_vR': 0, 'kF_vF': 0}; n = 0; nmen = 0; forst = []; byten = 0
    drop = {'n': 0, 'klocka': 0, 'bt': 0, 'vittne': 0, 'vittneN': 0, 'regel': 0}; oense = {'klocka': 0, 'bt': 0, 'ingen': 0, 'tyst': 0}
    for kort in korts:
        R = ladda(kort); V = vittne(R); lat = -1; i0 = 0; run = []; prevregel = None
        for i, ((t, idx, sak, c, nov, bp, ln), (r, s, st)) in enumerate(zip(R, V)):
            if ln != lat: lat = ln; i0 = i; fick = False
            men = r >= 0 and s >= S
            if men and not fick: fick = True; forst.append((i - i0) / 4)
            kk = (c - idx) % 4; regel = r if men and st >= N else kk
            R[i] = R[i] + [kk, r if men else -1, regel]
            if bp < 0: run = flush(run, R, oense, lista, kort); continue
            sann = (c - bp) % 4; n += 1; kl[klass(kk, sann)] += 1; by[klass(regel, sann)] += 1
            if regel != kk: byten += 1
            if men:
                nmen += 1; vi[klass(r, sann)] += 1; kors[('kR' if kk == sann else 'kF') + '_' + ('vR' if r == sann else 'vF')] += 1
            if kk != sann: run.append((i, sann))
            else: run = flush(run, R, oense, lista, kort)
        flush(run, R, oense, lista, kort)
        mp = os.path.join(HERE, 'ladan-2026-11-1' + ('3' if kort in MANGD['ovning'] else '4'), 'lang-2026111%sT%s.marks-fin.json' % ('3' if kort in MANGD['ovning'] else '4', kort))
        if os.path.exists(mp):
            T = np.array([x[0] for x in R])
            for m in json.load(open(mp, encoding='utf-8'))['marks']:
                if m.get('kind') != 'drop' or not m.get('sure') or m.get('skip'): continue
                i = int(np.argmin(np.abs(T - m['fineS'])))
                if abs(T[i] - m['fineS']) > 0.2: continue
                x = R[i]; drop['n'] += 1; drop['klocka'] += x[3] % 4 == x[7]; drop['bt'] += x[5] == 0; drop['regel'] += x[3] % 4 == x[9]
                if x[8] >= 0: drop['vittneN'] += 1; drop['vittne'] += x[3] % 4 == x[8]
    return dict(n=n, klocka=kl, vittne=vi, nmen=nmen, regel=by, kors=kors, forst=forst, drop=drop, oense=oense, byten=byten)
def flush(run, R, oense, lista, kort):
    if len(run) >= 8:
        v = [R[i][8] for i, s in run]; sann = run[0][1]; kk = R[run[0][0]][7]; men = [x for x in v if x >= 0]
        if not men: sida = 'tyst'
        else:
            r = max(set(men), key=men.count); sida = 'bt' if r == sann else 'klocka' if r == kk else 'ingen'
        oense[sida] += 1
        if lista is not None: lista.append((kort, R[run[0][0]][0], R[run[-1][0]][0], sida, klass(kk, sann)))
    return []
pc = lambda a, b: '%.1f %%' % (100 * a / b) if b else '-'
def visa(namn, m, S, N):
    n = m['n']; k, v, b = m['klocka'], m['vittne'], m['regel']; x = m['kors']; d = m['drop']; o = m['oense']
    print('\n### %s (S = %.2f, N = %d takter), %d slag med facit' % (namn, S, N, n))
    print('| | rätt etta | på trean | på tvåan/fyran | rätt eller trean |'); print('|---|---|---|---|---|')
    for nm, q, tot in (('klockan', k, n), ('vittnet ensamt, när det har en mening (%s av slagen)' % pc(m['nmen'], n), v, m['nmen']), ('klockan med byt-regeln (bytt i %s av slagen)' % pc(m['byten'], n), b, n)):
        print('| %s | %s | %s | %s | %s |' % (nm, pc(q['ratt'], tot), pc(q['trean'], tot), pc(q['tvaan/fyran'], tot), pc(q['ratt'] + q['trean'], tot)))
    kf = x['kF_vR'] + x['kF_vF']; kr = x['kR_vR'] + x['kR_vF']
    print('\n- När klockan har fel (mot facit) har vittnet rätt i %s (%d av %d slag). När klockan har rätt har vittnet fel i %s (%d av %d).' % (pc(x['kF_vR'], kf), x['kF_vR'], kf, pc(x['kR_vF'], kr), x['kR_vF'], kr))
    f = m['forst']; print('- Takter in i låten innan vittnet har en mening: median %.0f, 90:e percentilen %.0f (%d låtar).' % (np.median(f) if f else 0, np.percentile(f, 90) if f else 0, len(f)))
    print('- Ägarens dropmärken (%d): klockans etta på droppet %d, facits etta %d, byt-regelns etta %d, vittnets etta %d av %d med mening.' % (d['n'], d['klocka'], d['bt'], d['regel'], d['vittne'], d['vittneN']))
    print('- Sträckor där klockan och facit är oense (minst 8 slag): vittnet tar facits sida %d, klockans %d, ingens %d, har ingen mening %d.' % (o['bt'], o['klocka'], o['ingen'], o['tyst']))
if __name__ == '__main__':
    mangd = sys.argv[1]; korts = MANGD[mangd]
    if '--valj' in sys.argv:
        print('| S | N | rätt | trean | tvåan/fyran | bytt |'); print('|---|---|---|---|---|---|')
        m0 = mat(korts, 99, 0); print('| klockan ensam | | %s | %s | %s | |' % (pc(m0['klocka']['ratt'], m0['n']), pc(m0['klocka']['trean'], m0['n']), pc(m0['klocka']['tvaan/fyran'], m0['n'])))
        for S in (0.1, 0.2, 0.3, 0.5, 0.8, 1.2):
            for N in (2, 4, 8, 16):
                m = mat(korts, S, N); b = m['regel']; print('| %.1f | %d | %s | %s | %s | %s |' % (S, N, pc(b['ratt'], m['n']), pc(b['trean'], m['n']), pc(b['tvaan/fyran'], m['n']), pc(m['byten'], m['n'])))
    else:
        S, N = arg('--S', 0.3), int(arg('--N', 4)); L = []; m = mat(korts, S, N, L); visa(mangd, m, S, N)
        print('\nställen där klockan och facit är oense (%d):' % len(L))
        for kort, a, b, sida, kl in L[::max(1, len(L) // 12)][:12]: print('  %s:%s  %s-%s  klockan står på %s enligt facit; vittnet: %s' % (kort[:2], kort[2:4], ts(a), ts(b), kl, {'bt': 'facits sida', 'klocka': 'klockans sida', 'ingen': 'en tredje plats', 'tyst': 'ingen mening'}[sida]))
