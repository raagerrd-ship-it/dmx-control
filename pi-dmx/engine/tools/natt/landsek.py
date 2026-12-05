# natt 12-05: landningsknippornas val - vilken del valdes looken för, och vart gick sektionen sedan?
import re, glob, os
for f in sorted(glob.glob('.arena/natt1205/dir-*.txt')):
    L = [(float(m.group(1)), m.group(2)) for m in (re.match(r'\s*([\d.]+) \[dirigent\] (.*)', ln) for ln in open(f, encoding='utf-8', errors='replace')) if m]
    for i, (t, x) in enumerate(L):
        k = re.match(r'knippa (LANDNING|NASTAN EFTER|NASTAN):', x)
        if not k: continue
        val = next((y for (u, y) in reversed(L[:i]) if u == t and '"' in y), '?')
        sec = re.search(r'manus (\w+)', val); look = re.findall(r'"(\w+)"', val)
        nxt = next(((u, y) for (u, y) in L[i+1:] if y.startswith('sektion ')), None)
        byt = next(((u, y) for (u, y) in L[i+1:] if y.startswith('manus ') or y.startswith('smart')), None)
        print(f"{os.path.basename(f)[4:10]} {t:7.1f} {k.group(1):12s} för {sec.group(1) if sec else '?':5s} -> {look[-1] if look else '?':12s} | nästa sektion {nxt[1][8:24] if nxt else '-':16s} +{(nxt[0]-t) if nxt else 0:5.1f} s | nästa val +{(byt[0]-t) if byt else 0:5.1f} s")
