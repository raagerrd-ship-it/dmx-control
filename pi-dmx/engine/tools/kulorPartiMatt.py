# -*- coding: utf-8 -*-
"""KULÖR MOT PARTI, MÅTTEN OCH BILDEN (2026-12-16): läser två utfiler från kulorParti.mjs (före, efter; samma inspelning).
  python tools/kulorPartiMatt.py <fore.json> <efter.json> [<nu.json>] [--bild ut.png --fran mm:ss --till mm:ss --titel text --rader 'rubrik|rubrik|rubrik']
Mått per bygge:
  1. Kulörbyten och hur många som ligger inom ett slag från ett parti- eller lookbyte, vid en låtgräns (familjen byts), eller mitt i
     ett parti. GRUND = effekternas grundkulör (beslutet). RIGG = det lamporna visar: ljuset per kulörsektor i fönster om 2 s, ett byte
     = mer än hälften av det färgade ljuset ligger i andra sektorer än i fönstret före (tvåfärgade effekter som växlar räknas då inte).
  2. Hur ofta ett parti som kommer tillbaka i samma låt har samma kulör som första gången (GRUND: den vanligaste under besöket;
     RIGG: minst 60 % av det färgade ljuset i samma sektorer som första besöket).
  3. Vers och refräng olika kulör (låtar där båda finns; RIGG: under 60 % gemensamt).
"""
import io, json, sys
from collections import Counter
NAMN = ['röd', 'gul', 'grön', 'cyan', 'blå', 'magenta']; FARG = ['#e02020', '#e8c800', '#20b040', '#10b8c8', '#2848e0', '#c828c8']
PF = {'intro': '#9aa0a6', 'low': '#4f8fd0', 'build': '#e0a030', 'high': '#d04848', 'break': '#7a5fb0', '': '#e8e8e8'}
PN = {'intro': 'intro', 'low': 'vers', 'build': 'uppbyggnad', 'high': 'refräng', 'break': 'break', '': '(inget)'}
T, PARTI, LOOK, GRUND, RIGG, ANDEL, LJUS, DROP, BPM, SEK, KULOR, VEK = range(12)
def mmss(t): return '%02d:%02d' % (t // 60, t % 60)

def lage(xs):
    c = Counter(x for x in xs if x >= 0); return c.most_common(1)[0][0] if c else -1

def andelar(rows, i, j):   # ljuset per kulörsektor över raderna i..j som andelar (None = inget färgat ljus)
    v = [0.0] * 6
    for x in rows[max(0, i):j]:
        for s in range(6): v[s] += x[VEK][s]
    t = sum(v); return [y / t for y in v] if t > 0.05 * max(1, j - max(0, i)) * 0.05 else None
def gemensamt(a, b): return sum(min(x, y) for x, y in zip(a, b))

def rigg_byten(rows, n=8):   # index där mer än hälften av det färgade ljuset bytt sektor mellan 2 s före och 2 s efter (toppen i varje byte)
    d = [0.0] * len(rows)
    for i in range(n, len(rows) - n):
        A, B = andelar(rows, i - n, i), andelar(rows, i, i + n)
        if A and B: d[i] = 1 - gemensamt(A, B)
    return [i for i in range(len(rows)) if d[i] > 0.5 and d[i] == max(d[max(0, i - n):i + n + 1]) and (i == 0 or d[i - 1] < d[i])]

def matt(d):
    rows, gr = d['rows'], d['granser']; ts = [x[T] for x in rows]
    hand = [x[T] for i, x in enumerate(rows) if i and (x[PARTI] != rows[i - 1][PARTI] or x[LOOK] != rows[i - 1][LOOK])]
    pb = [x[T] for i, x in enumerate(rows) if i and x[PARTI] != rows[i - 1][PARTI] and x[PARTI] != '']
    lb = [x[T] for i, x in enumerate(rows) if i and x[LOOK] != rows[i - 1][LOOK]]
    ut = dict(minuter=d['sek'] / 60, partibyten=len(pb), lookbyten=len(lb), latgranser=len(gr), lampLjus=d['lampLjus'])
    grund = [x[GRUND] for x in rows]
    kant = [0] + [next((i for i, t in enumerate(ts) if t >= g), len(ts)) for g in gr] + [len(ts)]
    for namn, b, extra in (('grund', [i for i in range(1, len(rows)) if grund[i] != grund[i - 1]], 0.25), ('rigg', rigg_byten(rows), 0.5)):
        nara = gran = mitt = 0; mittT = []
        for i in b:
            t = ts[i]; slag = 60.0 / rows[i][BPM] if rows[i][BPM] > 40 else 0.5; tol = slag + extra   # ett slag + mätfönstret (rigg: + toningen 0,4 s)
            if any(abs(t - h) <= tol for h in hand): nara += 1
            elif any(-1 <= t - g <= 2 for g in gr): gran += 1
            else: mitt += 1; mittT.append(t)
        ut[namn] = dict(byten=len(b), perMin=len(b) / ut['minuter'], nara=nara, gran=gran, mitt=mitt, mittT=mittT, idx=b)
        # 2. partiets kulör tillbaka; 3. vers mot refräng
        ater = lika = vr = vrOlika = 0
        for a, e in zip(kant, kant[1:]):
            besok = []; i = a
            while i < e:
                j = i
                while j < e and rows[j][PARTI] == rows[i][PARTI]: j += 1
                if rows[i][PARTI] and j - i >= 8: besok.append((rows[i][PARTI], lage(grund[i + 2:j]) if namn == 'grund' else andelar(rows, i + 2, j)))   # minst 2 s, första halvsekunden (toningen) räknas inte
                i = j
            samma = (lambda x, y: x == y) if namn == 'grund' else (lambda x, y: gemensamt(x, y) >= 0.6)
            forst = {}
            for p, k in besok:
                if k is None or k == -1: continue
                if p in forst: ater += 1; lika += samma(k, forst[p])
                else: forst[p] = k
            if 'low' in forst and 'high' in forst: vr += 1; vrOlika += not samma(forst['low'], forst['high'])
        ut[namn].update(ater=ater, lika=lika, vr=vr, vrOlika=vrOlika)
    return ut

def skriv(n, m):
    print(f"\n== {n}: {m['minuter']:.1f} min, {m['partibyten']} partibyten, {m['lookbyten']} lookbyten, {m['latgranser']} låtgränser; ljus per lampa {' '.join('%.4f' % x for x in m['lampLjus'])} (medel {sum(m['lampLjus']) / len(m['lampLjus']):.4f})")
    for k in ('grund', 'rigg'):
        x = m[k]; b = max(1, x['byten'])
        print(f"  {k:5s}: {x['byten']} kulörbyten ({x['perMin']:.1f}/min) | inom ett slag från parti-/lookbyte {x['nara']} ({100 * x['nara'] / b:.0f} %) | vid låtgräns {x['gran']} | mitt i parti {x['mitt']} ({x['mitt'] / m['minuter']:.1f}/min)")
        print(f"         parti tillbaka i samma låt: {x['lika']} av {x['ater']} samma kulör ({100 * x['lika'] / max(1, x['ater']):.0f} %) | vers och refräng olika kulör: {x['vrOlika']} av {x['vr']} låtar")

if __name__ == '__main__':
    a = sys.argv[1:]; fs = [x for x in a if x.endswith('.json')]
    D = [json.load(io.open(f, encoding='utf-8')) for f in fs]; M = [matt(d) for d in D]
    for n, m in zip(('FÖRE', 'EFTER', 'NU'), M): skriv(n, m)
    if '--bild' in a:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        from matplotlib.patches import Patch
        sek = lambda s: int(s.split(':')[0]) * 60 + float(s.split(':')[1])
        t0, t1 = sek(a[a.index('--fran') + 1]), sek(a[a.index('--till') + 1])
        RUB = a[a.index('--rader') + 1].split('|') if '--rader' in a else (u'FÖRE (kulören stegar var 16:e slag)', u'EFTER (kulören följer partiet)')
        fig, ax = plt.subplots(len(D), 1, figsize=(15, 3.8 * len(D)), sharex=True)
        for axx, d, m, rub in zip(ax, D, M, RUB):
            rows = [x for x in d['rows'] if t0 <= x[T] < t1]; i0 = next(i for i, x in enumerate(d['rows']) if x[T] >= t0)
            def band(y, h, vals, farg, text=None):
                i = 0
                while i < len(rows):
                    j = i
                    while j < len(rows) and vals[j] == vals[i]: j += 1
                    x0, x1 = rows[i][T], rows[j - 1][T] + 0.25
                    c = farg(vals[i])
                    if c: axx.barh(y, x1 - x0, left=x0, height=h, color=c, edgecolor='none')
                    if text and x1 - x0 > (t1 - t0) / 40: axx.text((x0 + x1) / 2, y, text(vals[i]), ha='center', va='center', fontsize=7.5, color='white' if c not in ('#e8e8e8', '#e8c800') else 'black')
                    i = j
            band(3, 0.8, [x[PARTI] for x in rows], lambda p: PF.get(p, '#bbbbbb'), lambda p: PN.get(p, p))
            band(2, 0.8, [x[LOOK] for x in rows], lambda l: ['#555555', '#888888'][hash(l) % 2 if False else sum(map(ord, l)) % 2], lambda l: l)
            band(1, 0.8, [x[GRUND] for x in rows], lambda k: FARG[k])
            for i in range(0, len(rows), 4):   # riggens kulör: ljuset per kulörsektor, staplat per sekund (höjd = andel); dropens sekunder vita
                A = andelar(rows, i, i + 4); x0 = rows[i][T]
                if any(x[DROP] for x in rows[i:i + 4]): axx.text(x0 + 0.5, -1.05, '▲', fontsize=5, ha='center', va='top', color='#444444')
                if not A: axx.barh(-0.2, 1.0, left=x0, height=1.6, color='#111111', edgecolor='none'); continue
                y = -1.0
                for sk in range(6):
                    if A[sk] > 0: axx.bar(x0, 1.6 * A[sk], width=1.0, bottom=y, align='edge', color=FARG[sk], edgecolor='none'); y += 1.6 * A[sk]
            for i in m['rigg']['idx']:
                t = d['rows'][i][T]
                if t0 <= t < t1: axx.plot([t], [0.72], marker='v', color='black', ms=4)
            for g in d['granser']:
                if t0 <= g < t1: axx.axvline(g, color='black', lw=1.2, ls='--')
            axx.set_yticks([3, 2, 1, -0.2]); axx.set_yticklabels(['parti', 'look', 'effekternas grundkulör', 'lampornas kulörer\n(andel av ljuset)']); axx.set_ylim(-1.3, 3.55)
            axx.set_title(rub, loc='left', fontsize=10); axx.set_xlim(t0, t1)
            for s in ('top', 'right', 'left'): axx.spines[s].set_visible(False)
        steg = 15 if t1 - t0 <= 300 else 30
        ax[-1].set_xticks([t for t in range(int(t0 // steg * steg), int(t1) + 1, steg) if t >= t0]); ax[-1].set_xticklabels([mmss(t) for t in ax[-1].get_xticks()])
        ax[-1].set_xlabel('tid i inspelningen (mm:ss); streckad linje = låtgräns, svart pil = kulörbyte på lamporna, liten triangel under = drop eller minidrop (räknas inte som kulör)')
        fig.legend(handles=[Patch(color=PF[k], label=PN[k]) for k in ('intro', 'low', 'build', 'high', 'break')], loc='upper right', ncol=5, fontsize=8, frameon=False)
        fig.suptitle(a[a.index('--titel') + 1] if '--titel' in a else '', x=0.01, ha='left', fontsize=11)
        fig.tight_layout(rect=(0, 0, 1, 0.96)); fig.savefig(a[a.index('--bild') + 1], dpi=130); print('bild:', a[a.index('--bild') + 1])
