# -*- coding: utf-8 -*-
"""FART MOT PARTI, MÅTTEN OCH BILDEN (2026-12-19): läser utfiler från fartParti.mjs (fore, efter; samma inspelning).
  python tools/fartPartiMatt.py <fore.json> <efter.json> [--bild ut.png --fran mm:ss --till mm:ss --titel text]
STEG = mönstret byter lampor från ett slag till nästa: ljuset per lampa under slaget som andelar, och mer än 25 % av ljuset ligger
på andra lampor än slaget före. Slag med drop eller minidrop, och slag där riggen är släckt, räknas inte. Måtten: steg per slag per
sorts parti och per look, och medelljuset per lampa."""
import io, json, sys
from collections import defaultdict
PF = {'intro': '#9aa0a6', 'low': '#4f8fd0', 'build': '#e0a030', 'high': '#d04848', 'break': '#7a5fb0', '': '#e8e8e8'}
PN = {'intro': 'intro', 'low': 'vers', 'build': 'uppbyggnad', 'high': 'refräng', 'break': 'break', '': '(inget)'}
T, PARTI, LOOK, VEK, DROP, STEG = range(6)
def mmss(t): return '%02d:%02d' % (t // 60, t % 60)
def andel(v):
    s = sum(v); return [x / s for x in v] if s > 0.02 * len(v) else None
def steg(rows):   # per slag: None (raknas inte) eller True/False (monstret bytte lampor)
    ut = [None]
    for a, b in zip(rows, rows[1:]):
        A, B = andel(a[VEK]), andel(b[VEK])
        ok = A and B and not a[DROP] and not b[DROP] and a[LOOK] == b[LOOK] and b[T] - a[T] < 1.5
        ut.append((1 - sum(min(x, y) for x, y in zip(A, B)) > 0.25) if ok else None)
    return ut
def matt(d):
    rows = d['rows']; s = steg(rows); P = defaultdict(lambda: [0, 0]); L = defaultdict(lambda: [0, 0])
    for r, x in zip(rows, s):
        if x is None: continue
        P[r[PARTI]][0] += x; P[r[PARTI]][1] += 1; L[(r[LOOK], r[PARTI])][0] += x; L[(r[LOOK], r[PARTI])][1] += 1
    return dict(P=P, L=L, s=s, lamp=d['lampLjus'])
if __name__ == '__main__':
    a = sys.argv[1:]; fs = [x for x in a if x.endswith('.json')]
    D = [json.load(io.open(f, encoding='utf-8')) for f in fs]; M = [matt(d) for d in D]
    for n, m in zip(('FÖRE', 'EFTER'), M):
        print(f"\n== {n}: ljus per lampa {' '.join('%.4f' % x for x in m['lamp'])} (medel {sum(m['lamp']) / len(m['lamp']):.4f})")
        for p in ('intro', 'low', 'build', 'high', 'break', ''):
            if m['P'][p][1]: print(f"  {PN[p]:11s} {m['P'][p][0] / m['P'][p][1]:.2f} steg per slag ({m['P'][p][1]} slag)")
    if len(M) == 2:
        print('\n  per look och parti (minst 16 slag), steg per slag före -> efter:')
        for k in sorted(M[0]['L'], key=lambda k: -M[0]['L'][k][1]):
            f, e = M[0]['L'][k], M[1]['L'].get(k, [0, 0])
            if f[1] >= 16 and e[1] >= 16: print(f"   {k[0]:13s} {PN[k[1]]:10s} {f[0] / f[1]:.2f} -> {e[0] / e[1]:.2f}   ({f[1]} slag)")
    if '--bild' in a:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        from matplotlib.patches import Patch
        sek = lambda s: int(s.split(':')[0]) * 60 + float(s.split(':')[1])
        t0, t1 = sek(a[a.index('--fran') + 1]), sek(a[a.index('--till') + 1])
        fig, ax = plt.subplots(len(D), 1, figsize=(15, 3.6 * len(D)), sharex=True)
        for axx, d, rub in zip(ax, D, ('FÖRE (mönstret stegar på varje slag i alla partier)', 'EFTER (versen och introt på vartannat slag)')):
            rows = [r for r in d['rows'] if t0 <= r[T] < t1]; n = len(rows[0][VEK])
            for i, r in enumerate(rows):
                x1 = rows[i + 1][T] if i + 1 < len(rows) and rows[i + 1][T] - r[T] < 1.5 else r[T] + 0.5
                axx.barh(n + 0.9, x1 - r[T], left=r[T], height=0.7, color=PF.get(r[PARTI], '#bbb'), edgecolor='none')
                A = andel(r[VEK])
                if not A: continue
                mx = max(A)
                for k in range(n):
                    axx.barh(n - 1 - k, x1 - r[T], left=r[T], height=0.9, color=str(1 - A[k] / mx) if not r[DROP] else '#f0c0c0' if A[k] / mx > 0.5 else 'white', edgecolor='none')
            i = 0
            while i < len(rows):
                j = i
                while j < len(rows) and rows[j][LOOK] == rows[i][LOOK]: j += 1
                axx.text((rows[i][T] + rows[j - 1][T]) / 2, n + 1.5, rows[i][LOOK], ha='center', va='bottom', fontsize=8); i = j
            for g in d['granser']:
                if t0 <= g < t1: axx.axvline(g, color='black', lw=1.2, ls='--')
            axx.set_yticks([n + 0.9] + [n - 1 - k for k in range(n)]); axx.set_yticklabels(['parti'] + ['lampa %d' % (k + 1) for k in range(n)]); axx.set_ylim(-0.6, n + 2.3)
            axx.set_title(rub, loc='left', fontsize=10); axx.set_xlim(t0, t1)
            for sp in ('top', 'right', 'left'): axx.spines[sp].set_visible(False)
        stg = 5 if t1 - t0 <= 90 else 15
        ax[-1].set_xticks([t for t in range(int(t0 // stg * stg), int(t1) + 1, stg) if t >= t0]); ax[-1].set_xticklabels([mmss(t) for t in ax[-1].get_xticks()])
        ax[-1].set_xlabel('tid i inspelningen (mm:ss); en ruta = ett slag, ju mörkare ruta desto starkare lyser lampan i slaget, rosa = drop eller minidrop')
        fig.legend(handles=[Patch(color=PF[k], label=PN[k]) for k in ('intro', 'low', 'build', 'high', 'break')], loc='upper right', ncol=5, fontsize=8, frameon=False)
        fig.suptitle(a[a.index('--titel') + 1] if '--titel' in a else '', x=0.01, ha='left', fontsize=11)
        fig.tight_layout(rect=(0, 0, 1, 0.95)); fig.savefig(a[a.index('--bild') + 1], dpi=130); print('bild:', a[a.index('--bild') + 1])
