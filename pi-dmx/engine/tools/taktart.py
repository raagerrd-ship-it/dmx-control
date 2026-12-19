# -*- coding: utf-8 -*-
"""TAKTARTEN, UNDERSÖKNING (2026-12-19): finns det musik i materialet som inte är rak 4/4 med backbeat? Bara mätning, ingen motorkod.
Per låt (låtgränserna ur motorn, .arena/facit/klocka-*.json) eller per klipp (lotus 80, bara läst):
  a slag per takt: antal facitslag mellan facits ettor (Beat This; ettorna är osäkra), vanligaste värdet och dess andel
  b underdelningen: anslagens styrka (spektralt flöde över 200 Hz) vikt över slaget i 24 fack. halv = toppen vid 1/2 av slaget,
    triol = den svagaste av topparna vid 1/3 och 2/3, 2/3 = toppen vid 2/3; allt i förhållande till slagets egen topp.
    rak: halv >= 2/3-toppen. triol: båda tredjedelarna över halv. shuffle/swing: 2/3 över halv men 1/3 inte.
  c virveln: flödet 1,5-6 kHz på slagen (virvel, klapp) och flödet 40-150 Hz (kick), per plats i takten i facits takter med fyra slag.
    Facits etta sitter ofta på trean, så plats 1 och 3 går inte att skilja; paren (1+3 mot 2+4) står sig. par = starkaste paret mot
    det andra i 1,5-6 kHz; ensam = starkaste platsen mot näst starkaste; kickpar = samma för basen.
    backbeat: par >= 1,25 och ensam < 1,5. halvtakt: ensam >= 1,5. varje slag: par < 1,25 (ingen plats sticker ut i 1,5-6 kHz).
  python tools/taktart.py ladan | lotus  [--ut fil.json]"""
import json, sys, io, os, glob, wave, numpy as np
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); ENGINE = os.path.dirname(HERE)
ts = lambda t: '%02d:%05.2f' % (t // 60, t % 60)
N, H = 1024, 256
def las(p):
    d = open(p, 'rb').read(); i = 12; off, ln = 44, len(d) - 44
    while i + 8 <= len(d):
        cid, sz = d[i:i + 4], int.from_bytes(d[i + 4:i + 8], 'little')
        if cid == b'data': off = i + 8; ln = min(sz, len(d) - off) if sz > 0 else len(d) - off; break
        i += 8 + sz + (sz & 1)
    return np.frombuffer(d, dtype='<i2', count=ln // 2, offset=off).astype(np.float32) / 32768
def floden(x, sr=48000):
    """-> (flöde över 200 Hz, flöde 1,5-6 kHz), ett värde per 256 prov."""
    w = np.hanning(N).astype(np.float32); nf = (len(x) - N) // H; hz = sr / N
    a = np.zeros(nf, np.float32); b = np.zeros(nf, np.float32); c = np.zeros(nf, np.float32); prev = None
    for s in range(0, nf, 4096):
        e = min(nf, s + 4096); idx = np.arange(s, e)[:, None] * H + np.arange(N)[None, :]
        m = np.log1p(100 * np.abs(np.fft.rfft(x[idx] * w, axis=1)))
        d = np.diff(np.vstack([prev, m]) if prev is not None else np.vstack([m[:1], m]), axis=0); d[d < 0] = 0
        a[s:e] = d[:, int(200 / hz):].sum(1); b[s:e] = d[:, int(1500 / hz):int(6000 / hz)].sum(1); c[s:e] = d[:, 1:4].sum(1); prev = m[-1:]
    return a, b, c
def mat(fl, beats, downs, t0, t1, sr=48000):
    fa, fb, fc = fl
    dt = H / sr; bt = np.array([t for t in beats if t0 <= t < t1]); dn = np.array([t for t in downs if t0 <= t < t1])
    if len(bt) < 32: return None
    ut = {'t0': t0, 't1': t1, 'slag': len(bt), 'bpm': round(60 / float(np.median(np.diff(bt))), 1)}
    per = [int(np.sum((bt >= dn[i] - 0.03) & (bt < dn[i + 1] - 0.03))) for i in range(len(dn) - 1)]
    if per:
        v, c = np.unique(per, return_counts=True); k = int(np.argmax(c)); ut['slagPerTakt'] = int(v[k]); ut['slagPerTaktAndel'] = round(float(c[k]) / len(per), 2)
        ut['tre'] = round(float(c[v == 3].sum()) / len(per), 2); ut['tva'] = round(float(c[v == 2].sum()) / len(per), 2)
    else: ut['slagPerTakt'] = 0; ut['slagPerTaktAndel'] = 0; ut['tre'] = 0; ut['tva'] = 0
    B = 24; fold = np.zeros(B); cnt = np.zeros(B)
    for i in range(len(bt) - 1):
        L = bt[i + 1] - bt[i]
        if not 0.25 < L < 1.2: continue
        j0, j1 = int(round(bt[i] / dt)), int(round(bt[i + 1] / dt))
        if j1 >= len(fa) or j1 - j0 < B: continue
        seg = fa[j0:j1]; ph = (np.arange(len(seg)) * B // len(seg)); np.add.at(fold, ph, seg); np.add.at(cnt, ph, 1)
    f = fold / np.maximum(1, cnt); f = f - np.percentile(f, 20); f[f < 0] = 0; topp = max(1e-9, max(f[0], f[1], f[B - 1]))
    pk = lambda c: float(max(f[(c - 1) % B], f[c % B], f[(c + 1) % B])) / topp
    ut['halv'] = round(pk(12), 2); ut['t13'] = round(pk(8), 2); ut['t23'] = round(pk(16), 2); ut['fjardedel'] = round(max(pk(6), pk(18)), 2)
    ut['under'] = 'triol' if min(ut['t13'], ut['t23']) > ut['halv'] and ut['t13'] > 0.15 else 'shuffle' if ut['t23'] > ut['halv'] and ut['t23'] > 0.15 else 'rak' if ut['halv'] > 0.1 or ut['fjardedel'] > 0.1 else 'inga mellanslag'
    w = max(1, int(0.04 / dt)); s4 = np.zeros(4); k4 = np.zeros(4)
    for i in range(len(dn) - 1):
        q = bt[(bt >= dn[i] - 0.03) & (bt < dn[i + 1] - 0.03)]
        if len(q) != 4: continue
        for p, t in enumerate(q):
            j = int(round(t / dt))
            if w <= j < len(fb) - w: s4[p] += fb[j - w:j + w + 1].max(); k4[p] += fc[j - w:j + w + 1].max()
    s4 /= max(1e-9, s4.mean()); k4 /= max(1e-9, k4.mean()); par = [s4[0] + s4[2], s4[1] + s4[3]]; so = np.sort(s4)[::-1]; kp = [k4[0] + k4[2], k4[1] + k4[3]]
    ut['kick4'] = [round(float(v), 2) for v in k4]; ut['kickpar'] = round(max(kp) / max(1e-9, min(kp)), 2)
    ut['virvel4'] = [round(float(v), 2) for v in s4]; ut['par'] = round(max(par) / max(1e-9, min(par)), 2); ut['ensam'] = round(float(so[0] / max(1e-9, so[1])), 2)
    ut['virvel'] = 'halvtakt' if ut['ensam'] >= 1.5 else 'backbeat' if ut['par'] >= 1.25 else 'varje slag'
    ut['rak44'] = ut['slagPerTakt'] == 4 and ut['under'] in ('rak', 'inga mellanslag') and ut['virvel'] != 'halvtakt'   # 'varje slag' fäller inte: måttet kan inte skilja en virvel på varje slag från en kick som döljer virveln
    return ut
rader = []
if sys.argv[1] == 'ladan':
    fac = {os.path.basename(json.loads(l)['path']).replace('-lagad', ''): json.loads(l) for l in open(os.path.join(HERE, 'ladan-2026-11-13', 'beatthis-20261219.jsonl'), encoding='utf-8')}
    for namn, f in fac.items():
        kort = namn[14:20]; kl = json.load(open(os.path.join(ENGINE, '.arena', 'facit', 'klocka-%s.json' % kort), encoding='utf-8'))
        x = las(f['path']); fl = floden(x); T = len(x) / 48000; g = [0.0] + [t for t in kl['granser'] if t < T] + [T]
        for a, b in zip(g, g[1:]):
            if b - a < 30: continue
            r = mat(fl, f['beatsS'], f['downbeatsS'], a, b)
            if r: r['kalla'] = namn[5:13] + ' ' + kort[:2] + ':' + kort[2:4]; rader.append(r)
else:
    C = os.path.join(ENGINE, '..', '..', '..', 'lotus-light-link', 'tools', 'tempo-facit-pc', 'corpus')
    for j in sorted(glob.glob(os.path.join(C, '*.json'))):
        res = json.load(open(j, encoding='utf-8'))['result']; wv = j[:-5] + '.wav'
        if not os.path.exists(wv) or not res.get('beatsS'): continue
        x = las(wv); r = mat(floden(x), res['beatsS'], res.get('btDownbeatsS') or [], 0, len(x) / 48000)
        if r: r['kalla'] = (res.get('artist', '') + ' - ' + res.get('title', ''))[:44]; rader.append(r)
print('| källa | från | till | bpm | slag/takt (andel) | 3 slag | halv | 1/3 | 2/3 | underdelning | 1,5–6 kHz per plats | par | ensam | kick per plats | virvel | rak 4/4 |'); print('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
for r in rader:
    print('| %s | %s | %s | %.0f | %d (%.0f %%) | %.0f %% | %.2f | %.2f | %.2f | %s | %s | %.2f | %.2f | %s | %s | %s |' % (r['kalla'], ts(r['t0']), ts(r['t1']), r['bpm'], r['slagPerTakt'], 100 * r['slagPerTaktAndel'], 100 * r['tre'], r['halv'], r['t13'], r['t23'], r['under'], ' '.join('%.2f' % v for v in r['virvel4']), r['par'], r['ensam'], ' '.join('%.2f' % v for v in r['kick4']), r['virvel'], 'ja' if r['rak44'] else 'NEJ'))
tot = sum(r['t1'] - r['t0'] for r in rader); ej = [r for r in rader if not r['rak44']]
print('\nSUMMA: %d låtar/klipp, %.0f min. Inte rak 4/4 (annat slagantal, triol/shuffle eller halvtakt): %d (%.0f %% av tiden).' % (len(rader), tot / 60, len(ej), 100 * sum(r['t1'] - r['t0'] for r in ej) / max(1, tot)))
for k, f in (('slag per takt inte 4', lambda r: r['slagPerTakt'] != 4), ('underdelning triol', lambda r: r['under'] == 'triol'), ('underdelning shuffle', lambda r: r['under'] == 'shuffle'), ('virvel halvtakt', lambda r: r['virvel'] == 'halvtakt'), ('virvel backbeat (tydlig)', lambda r: r['virvel'] == 'backbeat'), ('ingen plats sticker ut i 1,5-6 kHz', lambda r: r['virvel'] == 'varje slag')):
    q = [r for r in rader if f(r)]; print('  %s: %d (%.0f %% av tiden)' % (k, len(q), 100 * sum(r['t1'] - r['t0'] for r in q) / max(1, tot)))
if '--ut' in sys.argv: json.dump(rader, open(sys.argv[sys.argv.index('--ut') + 1], 'w', encoding='utf-8'), ensure_ascii=False)
