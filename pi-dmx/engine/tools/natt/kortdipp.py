# natt 12-06: KORTA DIPPAR I REFRÄNGEN. Sektionen går high -> X -> high och X varar kort (< GRANS s). Byter dirigenten look i dippen
# står dippens look kvar MIN_HOLD 8 s in i refrängen som kom tillbaka. Läser showTight --dirigent-alla (tidsstämplade [dirigent]-rader).
#   python tools/natt/kortdipp.py ".arena/natt1205/dir-*.txt" [grans_s=6]
import re, sys, glob, os
G = float(sys.argv[2]) if len(sys.argv) > 2 else 6.0
tot = dict(dip=0, byte=0, s=0.0, hightid=0.0)
for f in sorted(glob.glob(sys.argv[1] if len(sys.argv) > 1 else '.arena/natt1205/dir-*.txt')):
    ev = []
    for ln in open(f, encoding='utf-8', errors='replace'):
        m = re.match(r'\s*([\d.]+) \[dirigent\] (.*)', ln)
        if m: ev.append((float(m.group(1)), m.group(2)))
    secs = [(t, *re.match(r'sektion (\w+) -> (\w+)', x).groups()) for t, x in ev if x.startswith('sektion ')]
    looks = [(t, (re.search(r'"(\w+)"', x) or [None, '?'])[1]) for t, x in ev if x.startswith('manus ') or x.startswith('drop: basstark') or x.startswith('smart')]
    knip = [(t, x.split(':')[0][7:]) for t, x in ev if x.startswith('knippa ')]
    print(os.path.basename(f))
    for i in range(len(secs) - 1):
        t0, a, b = secs[i]; t1, c, d = secs[i + 1]
        if a == 'high' and d == 'high' and t1 - t0 < G:
            tot['dip'] += 1
            sw = [(t, l) for t, l in looks if t0 <= t <= t1]
            if not sw: print(f'  {t0:7.1f} dipp {b} {t1 - t0:4.1f} s: inget byte'); continue
            kn = [k for t, k in knip if t0 <= t <= t1]
            nxt = next((t for t, l in looks if t > t1), None)
            end = next((t for t, a2, b2 in secs if t > t1), 1e9)
            kvar = (min(nxt, end) if nxt else end) - t1
            tot['byte'] += 1; tot['s'] += kvar
            print(f'  {t0:7.1f} dipp {b} {t1 - t0:4.1f} s: byte till "{sw[-1][1]}" ({"/".join(kn)}) -> står {kvar:4.1f} s in i refrängen')
print(f"summa: {tot['dip']} korta dippar (< {G:g} s), {tot['byte']} med lookbyte i dippen, {tot['s']:.0f} s refräng på dippens look")
