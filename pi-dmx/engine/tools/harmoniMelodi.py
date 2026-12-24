# -*- coding: utf-8 -*-
"""HARMONI OCH MELODI, UNDERSÖKNING (2026-12-19): finns informationen i musiken, mätt med BRA tonupplösning offline? Ingen motorkod.
Ljudet räknas ner till 12 kHz. Per låt i de sju rena inspelningarna (låtgränserna ur motorn, slag och ettor ur Beat This-facit):
  A tonartshöjning: tonklasser (65-2000 Hz, FFT 4096 = 2,9 Hz per steg) per slag. För varje taktgräns i låtens andra halva jämförs
    medlet av 32 slag före med 32 slag efter, förskjutet k halvtoner. marginal = bästa likhet för k = 1..11 minus likheten för k = 0.
    Höjning = k 1 eller 2, likhet >= 0,7 och marginal >= 0,25. Annat k med samma krav redovisas som "annat byte" (kan vara en missad låtgräns).
  B ackordbyten: nyhet = 1 - likhet mellan tonklasserna i två slag i följd. Byte = lokal topp över median + 1,5 MAD. Avståndet mellan
    byten i slag (1, 2, 4, 8, 16, annat) och bytets plats i facits takt (1..4; facits etta sitter ofta på trean).
  C melodin: övertonssumma (5 övertoner) för grundtoner 196-1047 Hz i kvartstonssteg, gånger grundtonens egen styrka, FFT 2048 = 5,9 Hz per steg, 21 ms per ruta.
    Tydlig ledande ton = starkaste tonen minst KLAR gånger den näst starkaste (grannar och oktaver borträknade) och sammanhängande
    (högst 2 halvtoner per ruta) i minst 5 rutor. Andel av tiden, och hur långt tonen rör sig (halvtoner mellan 10:e och 90:e percentilen).
  python tools/harmoniMelodi.py synt | ladan [--ut fil.json]"""
import json, sys, io, os, numpy as np
from scipy.signal import resample_poly
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
HERE = os.path.dirname(os.path.abspath(__file__)); ENGINE = os.path.dirname(HERE)
ts = lambda t: '%02d:%05.2f' % (t // 60, t % 60)
SR = 12000; KLAR = 2.0   # satt på det syntetiska provet: utan stämma ska andelen bli låg
def las(p):
    d = open(p, 'rb').read(); i = 12; off, ln = 44, len(d) - 44
    while i + 8 <= len(d):
        cid, sz = d[i:i + 4], int.from_bytes(d[i + 4:i + 8], 'little')
        if cid == b'data': off = i + 8; ln = min(sz, len(d) - off) if sz > 0 else len(d) - off; break
        i += 8 + sz + (sz & 1)
    return np.frombuffer(d, dtype='<i2', count=ln // 2, offset=off).astype(np.float32) / 32768
def stft(x, N, H, rot=False):
    w = np.hanning(N).astype(np.float32); nf = max(0, (len(x) - N) // H)
    for s in range(0, nf, 2048):
        e = min(nf, s + 2048); idx = np.arange(s, e)[:, None] * H + np.arange(N)[None, :]
        m = np.abs(np.fft.rfft(x[idx] * w, axis=1)).astype(np.float32); m = np.sqrt(m) if rot else np.log1p(30 * m)
        k = 31; c = np.cumsum(np.pad(m, ((0, 0), (k // 2 + 1, k // 2)), mode='edge'), axis=1); m = m - (c[:, k:] - c[:, :-k]) / k; m[m < 0] = 0   # topparna över det jämna (trummor, brus)
        yield s, m
def tonklasser(x):
    """-> (12 tonklasser per ruta, sekunder per ruta). FFT 4096 vid 12 kHz, hopp 512."""
    N, H = 4096, 512; f = np.arange(N // 2 + 1) * SR / N; ok = (f >= 65) & (f <= 2000)
    p = 69 + 12 * np.log2(np.maximum(f, 1) / 440); W = np.zeros((12, len(f)), np.float32)
    for k in range(12):
        d = np.abs(((p - k + 6) % 12) - 6); W[k] = np.where(ok & (d < 0.5), np.cos(np.pi * d) ** 2, 0)
    nf = max(0, (len(x) - N) // H); C = np.zeros((nf, 12), np.float32)
    for s, m in stft(x, N, H): C[s:s + len(m)] = m @ W.T
    return C, H / SR, N / 2 / SR
def per_slag(C, dt, t0, beats):
    ut = np.zeros((max(0, len(beats) - 1), 12), np.float32)
    for i in range(len(beats) - 1):
        a, b = int((beats[i] - t0) / dt), int((beats[i + 1] - t0) / dt)
        if b > a and a >= 0 and b <= len(C): ut[i] = C[a:b].mean(0)
    return ut
def kor(a, b):
    a = a - a.mean(); b = b - b.mean(); return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-9))
def hojning(B, beats):
    """-> bästa byte i låtens andra halva: (tid, k halvtoner upp, likhet, marginal) eller None."""
    n = len(B); W = 32; best = None
    for t in range(max(W, n // 2), n - W // 2, 4):
        a = B[t - W:t].mean(0); b = B[t:min(n, t + W)].mean(0); c = [kor(np.roll(a, k), b) for k in range(12)]
        k = int(np.argmax(c[1:])) + 1; m = c[k] - c[0]
        if best is None or m > best[3]: best = (float(beats[t]), k, c[k], m)
    return best
def byten(B, beats, downs):
    n = len(B)
    if n < 16: return None
    nov = np.array([0] + [1 - kor(B[i], B[i - 1]) for i in range(1, n)]); med = np.median(nov); mad = np.median(np.abs(nov - med)) + 1e-9
    pk = [i for i in range(1, n - 1) if nov[i] > med + 1.5 * mad and nov[i] >= nov[i - 1] and nov[i] > nov[i + 1]]
    iv = np.diff(pk); h = {k: 0 for k in (1, 2, 4, 8, 16, 'annat')}
    for v in iv: h[int(v) if int(v) in h else 'annat'] += 1
    pos = [0, 0, 0, 0]; dn = np.array(downs)
    for i in pk:
        j = np.searchsorted(dn, beats[i] + 0.03) - 1
        if j < 0 or j + 1 >= len(dn): continue
        q = [b for b in beats if dn[j] - 0.03 <= b < dn[j + 1] - 0.03]
        if len(q) == 4: pos[int(np.argmin(np.abs(np.array(q) - beats[i])))] += 1
    tot = max(1, len(iv)); ps = max(1, sum(pos))
    return {'byten': len(pk), 'perMin': round(len(pk) / max(1e-9, (beats[-1] - beats[0]) / 60), 1), 'avstand': {str(k): round(v / tot, 2) for k, v in h.items()},
            'plats': [round(p / ps, 2) for p in pos], 'nyhetMedian': round(float(med), 3)}
_W = None
def melodi(x):
    """-> (andel rutor med tydlig ledande ton, rörelse i halvtoner p10-p90, median-ton som MIDI)."""
    global _W
    N, H = 2048, 256; nb = N // 2 + 1; cand = 55 + np.arange(0, 29.01, 0.25)   # MIDI 55 (196 Hz) .. 84 (1047 Hz)
    if _W is None:
        _W = np.zeros((len(cand), nb), np.float32)
        for i, p in enumerate(cand):
            f0 = 440 * 2 ** ((p - 69) / 12)
            for h in range(1, 6):
                b = h * f0 * N / SR; lo = int(b)
                if lo + 1 < nb: _W[i, lo] += 0.8 ** (h - 1) * (1 - (b - lo)); _W[i, lo + 1] += 0.8 ** (h - 1) * (b - lo)
    f0b = np.round(440 * 2 ** ((cand - 69) / 12) * N / SR).astype(int); klar = []; ton = []
    for s, m in stft(x, N, H, True):
        S = (m @ _W.T) * np.maximum(m[:, f0b - 1], np.maximum(m[:, f0b], m[:, f0b + 1])); top = S.argmax(1); r = np.arange(len(S)); st = S[r, top]   # övertonssumman gånger grundtonens egen styrka: undertoner faller
        d = np.abs(cand[None, :] - cand[top][:, None]); mask = (d < 1.5) | (np.abs(d - 12) < 1.5) | (np.abs(d - 24) < 1.5) | (np.abs(d - 7) < 0.75) | (np.abs(d - 19) < 0.75)
        S2 = np.where(mask, 0, S).max(1); klar.append(st >= KLAR * (S2 + 1e-6)); ton.append(cand[top])
    if not klar: return 0.0, 0.0, 0.0
    k = np.concatenate(klar); t = np.concatenate(ton); ok = np.zeros(len(k), bool); i = 0
    while i < len(k):
        if not k[i]: i += 1; continue
        j = i + 1
        while j < len(k) and k[j] and abs(t[j] - t[j - 1]) <= 2: j += 1
        if j - i >= 5: ok[i:j] = True
        i = j
    if ok.sum() < 20: return float(ok.mean()), 0.0, 0.0
    return float(ok.mean()), float(np.percentile(t[ok], 90) - np.percentile(t[ok], 10)), float(np.median(t[ok]))
def lat(x12, t0, beats, downs):
    C, dt, half = tonklasser(x12); B = per_slag(C, dt, t0 + half, beats)
    r = {'slag': len(beats)}; h = hojning(B, beats) if len(B) >= 96 else None
    r['hoj'] = {'t': h[0], 'k': h[1], 'likhet': round(h[2], 2), 'marginal': round(h[3], 2)} if h else None
    r['byt'] = byten(B, beats, downs); a, rr, md = melodi(x12); r['mel'] = {'andel': round(a, 2), 'rorelse': round(rr, 1), 'median': round(md, 1)}
    return r
def ton(f, n, amp=(1, .5, .33, .25)):
    t = np.arange(n) / SR; return sum(a * np.sin(2 * np.pi * f * (h + 1) * t) for h, a in enumerate(amp))
def synt(hoj, melodi_db=None, T=128, bpm=120):
    """Ackordföljd I-V-vi-IV (ett ackord per takt) med kick och brus-hi-hat; hoj halvtoner upp efter 3/4; melodi_db = stämma med vibrato."""
    rng = np.random.default_rng(3); per = 60 / bpm; nb = int(T / per); x = np.zeros(int(T * SR), np.float32); beats = [0.5 + i * per for i in range(nb)]
    ack = [(0, 4, 7), (7, 11, 14), (9, 12, 16), (5, 9, 12)]; n = int(per * SR); env = np.minimum(1, np.arange(n) / 200) * np.exp(-np.arange(n) / (0.6 * SR))
    mel = [12, 14, 16, 14, 19, 16, 14, 12, 9, 12, 14, 16, 17, 16, 14, 11]
    for i, t in enumerate(beats[:-1]):
        j = int(t * SR); tr = hoj if i >= nb * 3 // 4 else 0; a = ack[(i // 4) % 4]
        for s in a: x[j:j + n] += 0.12 * ton(220 * 2 ** ((s - 9 + tr) / 12), n) * env
        x[j:j + n] += 0.2 * ton(55 * 2 ** ((a[0] - 9 + tr) / 12 + (1 if a[0] < 5 else 0)), n, (1, .3)) * env
        k = int(0.04 * SR); x[j:j + k] += 0.5 * np.sin(2 * np.pi * 60 * np.arange(k) / SR) * np.exp(-np.arange(k) / (0.01 * SR))
        for p in (0, 0.5): q = int((t + p * per) * SR); x[q:q + 300] += 0.15 * rng.standard_normal(300) * np.exp(-np.arange(300) / 60)
        if melodi_db is not None:
            f = 440 * 2 ** ((mel[i % 16] - 9 + tr) / 12); tt = np.arange(n) / SR
            x[j:j + n] += 10 ** (melodi_db / 20) * 0.36 * ton(f * (1 + 0.006 * np.sin(2 * np.pi * 5.5 * tt)), n, (1, .6, .4, .2)) * np.minimum(1, np.arange(n) / 300) * np.minimum(1, (n - np.arange(n)) / 300)
    return x, beats, beats[::4]
if sys.argv[1] == 'synt':
    print('| prov | höjning (k, likhet, marginal, tid) | byten per min | avstånd 4 slag | byten på plats 1 | tydlig ton, andel | rörelse |'); print('|---|---|---|---|---|---|---|')
    for namn, hoj, mdb in (('ingen höjning, ingen stämma', 0, None), ('höjd 1 halvton vid 01:36', 1, None), ('höjd 2 halvtoner vid 01:36', 2, None), ('stämma 0 dB', 0, 0), ('stämma -6 dB', 0, -6), ('stämma -12 dB', 0, -12), ('stämma -18 dB', 0, -18)):
        x, b, d = synt(hoj, mdb); r = lat(x, 0, b, d); h = r['hoj']
        print('| %s | k %d, %.2f, %.2f, %s | %.1f | %.0f %% | %.0f %% | %.0f %% | %.1f |' % (namn, h['k'], h['likhet'], h['marginal'], ts(h['t']), r['byt']['perMin'], 100 * r['byt']['avstand']['4'], 100 * r['byt']['plats'][0], 100 * r['mel']['andel'], r['mel']['rorelse']))
    sys.exit()
fac = {os.path.basename(json.loads(l)['path']).replace('-lagad', ''): json.loads(l) for l in open(os.path.join(HERE, 'ladan-2026-11-13', 'beatthis-20261219.jsonl'), encoding='utf-8')}
rader = []
for namn, f in fac.items():
    kort = namn[14:20]; kl = json.load(open(os.path.join(ENGINE, '.arena', 'facit', 'klocka-%s.json' % kort), encoding='utf-8'))
    x = resample_poly(las(f['path']), 1, 4).astype(np.float32); T = len(x) / SR; g = [0.0] + [t for t in kl['granser'] if t < T] + [T]
    for a, b in zip(g, g[1:]):
        if b - a < 30: continue
        bt = [t for t in f['beatsS'] if a <= t < b]; dn = [t for t in f['downbeatsS'] if a <= t < b]
        if len(bt) < 32: continue
        r = lat(x[int(a * SR):int(b * SR)], a, bt, dn); r.update(kalla=namn[5:13] + ' ' + kort[:2] + ':' + kort[2:4], t0=a, t1=b); rader.append(r)
        print(r['kalla'], ts(a), 'klar', file=sys.stderr, flush=True)
print('| källa | från | till | bästa byte i andra halvan: tid, halvtoner, likhet, marginal | dom | byten/min | avstånd 1 / 2 / 4 / 8 / 16 / annat slag | plats 1 / 2 / 3 / 4 | tydlig ton | rörelse (halvtoner) |'); print('|---|---|---|---|---|---|---|---|---|---|')
nh = 0; na = 0; tot = sum(r['t1'] - r['t0'] for r in rader)
for r in rader:
    h = r['hoj']; dom = '-'
    if h and h['likhet'] >= 0.7 and h['marginal'] >= 0.25: dom = 'HÖJNING' if h['k'] in (1, 2) else 'annat byte'
    r['dom'] = dom; nh += dom == 'HÖJNING'; na += dom == 'annat byte'; b = r['byt']; av = b['avstand'] if b else {}
    print('| %s | %s | %s | %s | %s | %s | %s | %s | %.0f %% | %.1f |' % (r['kalla'], ts(r['t0']), ts(r['t1']), '%s, +%d, %.2f, %.2f' % (ts(h['t']), h['k'], h['likhet'], h['marginal']) if h else 'för kort', dom, b['perMin'] if b else '-',
          ' / '.join('%.0f' % (100 * av.get(k, 0)) for k in ('1', '2', '4', '8', '16', 'annat')), ' / '.join('%.0f' % (100 * p) for p in b['plats']) if b else '-', 100 * r['mel']['andel'], r['mel']['rorelse']))
print('\nSUMMA: %d låtar, %.0f min. A: höjning %d, annat byte %d.' % (len(rader), tot / 60, nh, na))
B = [r['byt'] for r in rader if r['byt']]
print('B: vanligaste avstånd mellan byten per låt: ' + ', '.join('%s slag i %d låtar' % (k, sum(1 for b in B if max(b['avstand'], key=b['avstand'].get) == k)) for k in ('1', '2', '4', '8', '16', 'annat')) + '. Medel av andelen på vanligaste avståndet: %.0f %%. Byten på plats 1: medel %.0f %%, på plats 1 eller 3: %.0f %% (slumpen: 25 och 50).' % (100 * np.mean([max(b['avstand'].values()) for b in B]), 100 * np.mean([b['plats'][0] for b in B]), 100 * np.mean([b['plats'][0] + b['plats'][2] for b in B])))
M = [r['mel']['andel'] for r in rader]
print('C: tydlig ledande ton i minst hälften av tiden: %d av %d låtar; median %.0f %% av tiden, högst %.0f %%.' % (sum(1 for m in M if m >= 0.5), len(M), 100 * np.median(M), 100 * max(M)))
if '--ut' in sys.argv: json.dump(rader, open(sys.argv[sys.argv.index('--ut') + 1], 'w', encoding='utf-8'), ensure_ascii=False)
