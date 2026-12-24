# -*- coding: utf-8 -*-
"""KLOCKAN MOT FACIT (2026-12-19): motorns klocka (klockaMotFacit.mjs) mot modellens facit (Beat This: beatthis.jsonl, beatsS och
downbeatsS per inspelning).   python tools/klockaMotFacit.py <beatthis.jsonl> <latbyten.json> <klocka-*.json ...>
Per inspelning: (1) andel av facits slag som har ett klockslag inom +-70 ms, alla slag och bara medan takten ar sakerr, efter att
klockans medianforskjutning mot facit dragits av (den redovisas for sig); (2) ettan: av facits ettor med ett klockslag inom +-70 ms,
andel dar klockan ocksa har etta, andel 1<->3 (klockan star pa trean), ovrigt; (3) tid fran latbyte (latbyten.json) till forsta
klockslaget med saker takt som traffar facit; (4) var klockan och facit ar oense langst (stracka utan traff, mm:ss.cc)."""
import io, json, sys, bisect, statistics as st, os
def mmss(t): return '%02d:%05.2f' % (t // 60, t % 60)
def nar(xs, t):
    i = bisect.bisect_left(xs, t); c = [xs[j] for j in (i - 1, i) if 0 <= j < len(xs)]
    return min(c, key=lambda x: abs(x - t)) if c else None
if __name__ == '__main__':
    F = {os.path.basename(json.loads(l)['path']).replace('-lagad', ''): json.loads(l) for l in io.open(sys.argv[1], encoding='utf-8')}
    LB = json.load(io.open(sys.argv[2], encoding='utf-8')); tot = dict(n=0, hit=0, ns=0, hits=0, e=0, e1=0, e3=0, lock=[])
    for kf in sys.argv[3:]:
        K = json.load(io.open(kf, encoding='utf-8')); namn = os.path.basename(K['wav']).replace('-lagad', ''); f = F[namn]
        B = [b for b in f['beatsS'] if b < K['sek']]; D = [x for x in f['downbeatsS'] if x < K['sek']]
        ct = [s[0] for s in K['slag']]; ci = {s[0]: s for s in K['slag']}
        d0 = [nar(ct, b) - b for b in B if nar(ct, b) is not None and abs(nar(ct, b) - b) < 0.15]; off = st.median(d0) if d0 else 0.0
        hit = [(b, nar(ct, b + off)) for b in B]; ok = [c is not None and abs(c - b - off) <= 0.07 for b, c in hit]
        sak = [c is not None and abs(c - b - off) <= 0.25 and ci[c][2] == 1 for b, c in hit]   # facitslag dar klockan gar med saker takt
        ns = sum(sak); hs = sum(1 for o, s in zip(ok, sak) if o and s)
        e = e1 = e3 = 0
        for x in D:
            c = nar(ct, x + off)
            if c is None or abs(c - x - off) > 0.07: continue
            e += 1; m = ci[c][1] % 4; e1 += m == 0; e3 += m == 2
        # tid till las efter latbyte
        lock = []
        for g in LB.get(namn, []):
            t = next((b for b, c, o in ((b, c, o) for (b, c), o in zip(hit, ok)) if b >= g and o and ci[c][2] == 1), None)
            if t is not None: lock.append(t - g)
        # langsta oenighet: stracka av facitslag utan traff
        best = (0, 0, 0); i = 0
        while i < len(B):
            if ok[i]: i += 1; continue
            j = i
            while j < len(B) and not ok[j]: j += 1
            if B[j - 1] - B[i] > best[0]: best = (B[j - 1] - B[i], B[i], B[j - 1])
            i = j
        print(f"{namn[5:20]}: {len(B)} facitslag, {len(D)} ettor | klockan {off * 1000:+.0f} ms mot facit (median) | slag inom +-70 ms: {100 * sum(ok) / len(B):.1f} % av alla, {100 * hs / max(1, ns):.1f} % med saker takt ({100 * ns / len(B):.0f} % av slagen) | "
              f"ettan ratt {100 * e1 / max(1, e):.1f} %, 1<->3 {100 * e3 / max(1, e):.1f} %, ovrigt {100 * (e - e1 - e3) / max(1, e):.1f} % ({e} ettor) | "
              f"las efter latbyte median {st.median(lock):.1f} s (min {min(lock):.1f}, max {max(lock):.1f}, {len(lock)} byten) | " if lock else '', end='')
        if not lock: print(f"{namn[5:20]}: (inga latbyten) ", end='')
        print(f"langsta oenighet {best[0]:.1f} s, {mmss(best[1])}-{mmss(best[2])}")
        tot['n'] += len(B); tot['hit'] += sum(ok); tot['ns'] += ns; tot['hits'] += hs; tot['e'] += e; tot['e1'] += e1; tot['e3'] += e3; tot['lock'] += lock
    t = tot
    print(f"\nALLA: slag inom +-70 ms {100 * t['hit'] / t['n']:.1f} % av {t['n']}, med saker takt {100 * t['hits'] / max(1, t['ns']):.1f} % av {t['ns']} | ettan ratt {100 * t['e1'] / max(1, t['e']):.1f} %, 1<->3 {100 * t['e3'] / max(1, t['e']):.1f} %, ovrigt {100 * (t['e'] - t['e1'] - t['e3']) / max(1, t['e']):.1f} % av {t['e']} | las efter latbyte median {st.median(t['lock']):.1f} s, p90 {sorted(t['lock'])[int(0.9 * len(t['lock']))]:.1f} s ({len(t['lock'])} byten)")
