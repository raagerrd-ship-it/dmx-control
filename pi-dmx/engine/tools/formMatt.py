# -*- coding: utf-8 -*-
"""FORMENS MÅTT (2026-12-19): läser formMatt.mjs:s json-filer och räknar
  1 igenkänd tid: andel takter efter låtens första minut där stenen säger en del (del > 0), delar och partier per låt
  2 förvarningen: första gången ett parti får en del säger stenen "N takter kvar". Träff = partiets slut inom +-1 takt mot
    (a) där stenens parti slutar (takterna börjar avvika, eller låtgränsen) och (b) närmaste byte av dagens sektionsetikett.
    Dessutom sekunder från beskedet till partiets slut (median).
  3 falska: partier som stenen kallar samma del som ett tidigare, där dagens vanligaste etikett i de två partierna är olika.
  4 kostnad: µs per anrop, per takt och per hopp (bänken på datorn, inte Pi:n).
  python tools/formMatt.py <json ...> [--exempel N]"""
import json, sys, io, statistics as st
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
ts = lambda t: '%02d:%05.2f' % (t // 60, t % 60)
filer = [a for a in sys.argv[1:] if not a.startswith('--')]; NEX = int(sys.argv[sys.argv.index('--exempel') + 1]) if '--exempel' in sys.argv else 10
def latar(d):
    """-> [[rad, ...]] per låt; raden får partiet rättat (ett nytt parti börjar en takt före raden där numret byter)."""
    ut, cur = [], []
    for r in d['takter']:
        if r[1] < 0:
            if cur: ut.append(cur)
            cur = []
        else: cur.append(list(r))
    if cur: ut.append(cur)
    for L in ut:
        for i in range(len(L) - 1, 0, -1):
            if L[i][6] != L[i - 1][6] and (i < 2 or L[i - 2][6] == L[i - 1][6]): L[i - 1][6] = L[i][6]
    return ut
def partier(L):
    P = []
    for i, r in enumerate(L):
        if not P or P[-1]['p'] != r[6]: P.append({'p': r[6], 'i0': i, 'rader': []})
        P[-1]['rader'].append(r)
    for p in P:
        lab = [r[7] for r in p['rader']]; p['etikett'] = max(set(lab), key=lab.count); p['n'] = len(lab)
        p['t0'] = p['rader'][0][0] - 240 / max(60, p['rader'][0][8]); p['t1'] = p['rader'][-1][0]
        k = [r for r in p['rader'] if r[1] > 0]; p['del'] = k[-1][1] if k else 0; p['forst'] = k[0] if k else None
    return P
tot = dict(takter=0, efter=0, igen=0, latar=0, bes=0, a=0, b=0, falska=0, par=0, granne=0); led = []; delar = []; npart = []; ex = []; kost = []
print('| inspelning | låtar | takter | igenkänd efter 1 min | delar per låt | partier per låt | besked | slut ±1 takt (stenen) | slut ±1 takt (etikett) | besked före slutet, median | annan etikett |'); print('|---|---|---|---|---|---|---|---|---|---|---|')
for f in filer:
    d = json.load(open(f, encoding='utf-8')); namn = f.replace('\\', '/').split('/')[-1][2:-5]; byten = [s[0] for s in d['segs'][1:]]
    x = dict(takter=0, efter=0, igen=0, latar=0, bes=0, a=0, b=0, falska=0, par=0, granne=0); l2 = []; dl = []; pl = []
    for L in latar(d):
        if len(L) < 8: continue
        x['latar'] += 1; x['takter'] += len(L); t0 = L[0][0]; P = partier(L); pl.append(len(P)); dl.append(len(set(p['del'] for p in P if p['del'] > 0)))
        for r in L:
            if r[0] - t0 >= 60: x['efter'] += 1; x['igen'] += r[1] > 0
        for k, p in enumerate(P):
            r = p['forst']
            if not r or p is P[-1] and L is None: continue
            takt = 240 / max(60, r[8]); x['bes'] += 1
            slut_enl = r[0] + r[5] * takt   # stenens besked: så här många takter kvar efter den här
            x['a'] += abs(slut_enl - p['t1']) <= takt * 1.01
            x['b'] += bool(byten) and min(abs(slut_enl - b) for b in byten) <= takt * 1.01
            l2.append(p['t1'] - r[0])
            ref = next((q for q in P[:k] if q['p'] == r[9]), None)   # partiet stenen jämförde med vid beskedet
            if ref:
                x['par'] += 1; x['granne'] += ref is P[k - 1]
                if ref['etikett'] != p['etikett']:
                    x['falska'] += 1; ex.append((namn, p['t0'], p['etikett'], ref['t0'], ref['etikett'], r[2], p['n'], ref['n']))
    pc = lambda a, b: '%.0f %% (%d av %d)' % (100 * a / b, a, b) if b else '-'
    print('| %s | %d | %d | %s | %s | %s | %d | %s | %s | %s | %s |' % (namn, x['latar'], x['takter'], pc(x['igen'], x['efter']), ' '.join(map(str, dl)), ' '.join(map(str, pl)), x['bes'], pc(x['a'], x['bes']), pc(x['b'], x['bes']), '%.1f s' % st.median(l2) if l2 else '-', pc(x['falska'], x['par'])))
    for k in tot: tot[k] += x[k]
    led += l2; delar += dl; npart += pl; kost.append(d['kostnad'])
pc = lambda a, b: '%.0f %% (%d av %d)' % (100 * a / b, a, b) if b else '-'
print('| **alla** | %d | %d | %s | median %s | median %s | %d | %s | %s | %s | %s |' % (tot['latar'], tot['takter'], pc(tot['igen'], tot['efter']), st.median(delar), st.median(npart), tot['bes'], pc(tot['a'], tot['bes']), pc(tot['b'], tot['bes']), '%.1f s' % st.median(led) if led else '-', pc(tot['falska'], tot['par'])))
print('\nbesked där förra gången var partiet precis före: %s' % pc(tot['granne'], tot['par']))
print('kostnad (datorn): steg %.3f µs per anrop, %.1f µs per takt (max %.0f), hela analysatorn %.1f µs per hopp' % (st.mean(k['stegUs'] for k in kost), st.mean(k['taktUs'] for k in kost), max(k['taktMaxUs'] for k in kost), st.mean(k['hoppUs'] for k in kost)))
print('\nexempel, stenen säger samma del men dagens etikett skiljer (%d av %d):' % (min(NEX, len(ex)), len(ex)))
steg = max(1, len(ex) // NEX)
for e in ex[::steg][:NEX]: print('  %s  %s (%s, %d takter) = samma del som %s (%s, %d takter), likhet %.2f' % (e[0], ts(e[1]), e[2], e[6], ts(e[3]), e[4], e[7], e[5]))
