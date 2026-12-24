# -*- coding: utf-8 -*-
"""KLOCKANS FELSLAG I KORGAR (2026-12-25, Richard: "dela upp felslagen i bänken"). Läser klockaLogg.mjs:s filer mot Beat This.
   python tools/klockaKorgar.py <beatthis.jsonl> <latbyten.json> <logg.json ...> [--ut rader.json]
Ett felslag = ett facitslag utan klockslag inom +-70 ms, precis som klockaMotFacit.py (medianförskjutningen avdragen per inspelning).
Säker takt = dirigentens nyckel (dir.val.takt) vid slaget, samma som ljuset läser; klockaMotFacit.py kräver dessutom ett klockslag inom 0,25 s.
Varje felslag hamnar i EN korg, första träffen i den här ordningen:
  facit     facits egna avstånd är ojämna just där (ett grannavstånd > 15 % från medianen av nio)
  otrodd    rutnätet ligger rätt (inom 70 ms) men konfidensen är under grinden 0,20, så ljuset får inget slag
  lasning   från en händelse (inget rutnät än, låtbyte i latbyten.json, analysatorns gräns, tystnad, kickens återstart) tills fyra slag i rad
            sitter, högst 20 s
  oktav     klockans tempo är 1/2 eller 2 gånger facits (+-3 %)
  syskon    2/3, 3/4, 4/5, 5/4, 4/3, 3/2, 1/3 eller 3 gånger facits (+-3 %)
  baktakt   rätt tempo (+-3 %), fasfel minst 0,35 slag
  fas       rätt tempo, fasfel under 0,35 slag men över 70 ms
  glidning  tempot varken rätt eller i en känd kvot
"""
import json, os, sys, bisect, statistics as st, numpy as np
KORG = ['otrodd', 'lasning', 'oktav', 'syskon', 'baktakt', 'fas', 'glidning', 'facit']
def nar(xs, t):
    i = bisect.bisect_left(xs, t); c = [xs[j] for j in (i - 1, i) if 0 <= j < len(xs)]
    return min(c, key=lambda x: abs(x - t)) if c else None
def dela(kf, F, LB):
    K = json.load(open(kf)); namn = os.path.basename(K['wav']).replace('-lagad', ''); f = F[namn]; B = [b for b in f['beatsS'] if b < K['sek']]
    ct = [s[0] for s in K['slag']]
    n0 = [nar(ct, b) for b in B]; off = st.median([c - b for b, c in zip(B, n0) if c is not None and abs(c - b) < .15])
    n1 = [nar(ct, b + off) for b in B]; ok = [c is not None and abs(c - b - off) <= .07 for b, c in zip(B, n1)]
    iv = np.diff(B); med = np.array([np.median(iv[max(0, i - 4):i + 5]) for i in range(len(iv))]); med = np.append(med, med[-1])
    G = np.array(K['klocka']); q = np.clip(np.searchsorted(G[:, 0], np.array(B) + off, side='right') - 1, 0, None); H = {k: i for i, k in enumerate(K['KF'])}; g = lambda k: G[q, H[k]]
    # händelser
    ev = [(0., 'start')] + [(x, 'latbyte') for x in LB.get(namn, [])] + [(h[0], 'grans') for h in K['hand'] if h[1] == 'grans'] + [(h[0], 'aterstart') for h in K['hand'] if h[1] == 'aterstart'] + [(h[0], 'rutnat') for h in K['hand'] if h[1] == 'rutnat']
    qm = G[:, H['quietMs']]; ev += [(G[i, 0], 'tystnad') for i in range(1, len(G)) if qm[i - 1] > 1000 and qm[i] < qm[i - 1]]; ev.sort()
    las = [None] * len(B)
    for t, n in ev:
        i = bisect.bisect_left(B, t); rad = 0
        while i < len(B) and B[i] < t + 20 and rad < 4:
            rad = rad + 1 if ok[i] else 0; las[i] = n if las[i] is None or n in ('latbyte', 'start') else las[i]; i += 1
    R = []; ut = []
    for i, b in enumerate(B):
        bpm = g('bpm')[i]; F0 = 60 / med[i]; r = bpm / F0; e = None
        if bpm > 40:
            e = ((b + off - g('ankareS')[i]) * bpm / 60) % 1; e = -(e - 1 if e >= .5 else e)   # klockan minus facit, delar av klockans slag (+ = sen)
        ojamn = any(abs(iv[j] / med[min(j, len(med) - 1)] - 1) > .15 for j in (i - 1, i) if 0 <= j < len(iv)); nara = lambda x: abs(r / x - 1) < .03
        k = None
        if not ok[i]:
            if ojamn: k = 'facit'
            elif e is not None and abs(e) * 60 / bpm <= .07 and g('konf')[i] < .2: k = 'otrodd'
            elif las[i] or bpm <= 40: k = 'lasning'
            elif nara(.5) or nara(2): k = 'oktav'
            elif any(nara(x) for x in (2/3, 3/4, 4/5, 5/4, 4/3, 3/2, 1/3, 3)): k = 'syskon'
            elif nara(1): k = 'baktakt' if abs(e) >= .35 else 'fas'
            else: k = 'glidning'
        ut.append(dict(off=off, rec=namn[5:20], t=round(b, 2), ok=ok[i], korg=k, sak=int(g('sakerTakt')[i]), tro=float(g('beatTrust')[i]), konf=float(g('konf')[i]), klar=float(g('tgClear')[i]), F=round(F0, 1), bpm=float(bpm), r=round(float(r), 3), e=None if e is None else round(float(e), 3), las=las[i], paus=int(g('tempoPausat')[i]), tyst=int(g('tyst')[i]), phLag=float(g('phLagMs')[i]), coast=int(g('coasting')[i]), sure=int(g('sure')[i])))
    return ut
if __name__ == '__main__':
    a = sys.argv[1:]; utf = None
    if '--ut' in a: j = a.index('--ut'); utf = a[j + 1]; del a[j:j + 2]
    F = {os.path.basename(json.loads(l)['path']).replace('-lagad', ''): json.loads(l) for l in open(a[0], encoding='utf-8')}; LB = json.load(open(a[1], encoding='utf-8'))
    R = [x for k in a[2:] for x in dela(k, F, LB)]; N = len(R); fel = [x for x in R if not x['ok']]
    print(f'{N} facitslag, {len(fel)} fel ({100*len(fel)/N:.1f} %), i säker takt {sum(x["sak"] for x in fel)} av {sum(x["sak"] for x in R)}, tilliten > 0,5 {sum(x["tro"]>.5 for x in fel)} av {sum(x["tro"]>.5 for x in R)}')
    for k in KORG:
        m = [x for x in fel if x['korg'] == k]; print(f'{k:9s} {len(m):5d} {100*len(m)/len(fel):5.1f} % av felen | säker {sum(x["sak"] for x in m):4d} osäker {sum(not x["sak"] for x in m):4d} | tillit>0,5 {sum(x["tro"]>.5 for x in m):4d} | tempot pausat {sum(x["paus"] for x in m):3d} | släckt {sum(x["tyst"] for x in m):3d}')
    if utf: json.dump(R, open(utf, 'w'))
