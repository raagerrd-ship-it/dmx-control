"""LJUS PER LOOK OCH SEKTION (nattagenten 2026-12-01): varför blir refrängen (high) inte ljusare än versen (low/intro)?
Läser concertBench --rader (t, sec, song, look, light). Samma ljusmått som versRefrang (medel av lampornas max-kanal / 255; rader-json skrivna före 2026-12-02 ligger x2 - halvera).
Första 15 s hoppas över (uppvärmningen).  python tools/natt/sektionlook.py rader.json [--fran S --till S]
Skriver per sektionsgrupp (vers = low/intro, refräng = high, övrigt) sekunder och medelljus per look, samt versRefrang."""
import json, sys
from collections import defaultdict
a = sys.argv[1:]; fn = a[0]
fr = float(a[a.index('--fran') + 1]) if '--fran' in a else 15.0
ti = float(a[a.index('--till') + 1]) if '--till' in a else 1e9
R = [r for r in json.load(open(fn, encoding='utf-8')) if fr <= r[0] <= ti]
dt = (R[1][0] - R[0][0]) if len(R) > 1 else 0.025
grp = lambda s: 'refräng' if s == 'high' else 'vers' if s in ('low', 'intro') else 'övrigt(' + s + ')'
acc = defaultdict(lambda: defaultdict(lambda: [0.0, 0]))
for t, sec, song, look, light in R:
    a_ = acc[grp(sec)][look]; a_[0] += light; a_[1] += 1
tot = {}
for g in sorted(acc):
    n = sum(v[1] for v in acc[g].values()); s = sum(v[0] for v in acc[g].values()); tot[g] = s / n
    print(f"{g:22s} {n*dt:6.0f} s  ljus {s/n:.3f}")
    for look, (ls, ln) in sorted(acc[g].items(), key=lambda x: -x[1][1]):
        if ln * dt >= 3: print(f"   {look:14s} {ln*dt:6.0f} s  {ls/ln:.3f}")
if 'vers' in tot and 'refräng' in tot: print(f"versRefrang {tot['refräng'] - tot['vers']:+.3f}")
