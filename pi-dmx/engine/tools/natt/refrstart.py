# natt 12-05: hur länge spelar en refräng (sektion -> high) vidare på en look som valdes för en annan del?
import re, sys, glob, os
tags = {}
for f in glob.glob('src/effects/*.ts'):
    s = open(f, encoding='utf-8').read()
    for m in re.finditer(r'key:\s*"(\w+)"[^\n]*', s):
        t = re.search(r'section:\s*\[([^\]]*)\]', m.group(0))
        tags[m.group(1)] = re.findall(r'"(\w+)"', t.group(1)) if t else []
tot = 0
for f in sorted(glob.glob(sys.argv[1] if len(sys.argv) > 1 else '.arena/natt1205/dir-*.txt')):
    look, lookAt, lookSec, sec = None, 0, '', ''
    pend = None
    rows = []
    for ln in open(f, encoding='utf-8', errors='replace'):
        m = re.match(r'\s*([\d.]+) \[dirigent\] (.*)', ln)
        if not m: continue
        t, x = float(m.group(1)), m.group(2)
        s = re.match(r'sektion (\w+) -> (\w+)', x)
        if s:
            if pend and s.group(1) == 'high': rows.append((*pend, t, 'sektion slut')); pend = None
            sec = s.group(2)
            if sec == 'high' and look and 'high' not in tags.get(look, []): pend = (t, look, lookSec, lookAt)
            continue
        c = re.search(r'manus (\w+)[^"]*"(\w+)"', x) or re.search(r'(smart)[^"]*"(\w+)"', x) or re.search(r'(drop): basstark look "(\w+)"', x)
        if c:
            if pend: rows.append((*pend, t, 'byte ' + c.group(2))); pend = None
            look, lookAt, lookSec = c.group(2), t, c.group(1)
    print(os.path.basename(f))
    for (t, lk, ls, la, te, why) in rows:
        tot += te - t
        print(f'  {t:7.1f} high börjar på "{lk}" (vald {la:.1f} för {ls}, taggar {tags.get(lk)}) -> {te - t:5.1f} s till {why}')
print('summa s', round(tot))
