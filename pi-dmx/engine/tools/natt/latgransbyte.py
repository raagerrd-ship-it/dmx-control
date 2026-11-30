"""Hur ofta går en låtgräns utan lookbyte? (NÄSTA 11-29 c)
Läser tidsstämplade dirigent-rader (node tools/showTight.mjs <wav> --dirigent-alla > dir-<id>.txt)
och räknar för varje 'latgrans' sekunder till första 'knippa'-raden (= ett lookbyte; knippa-raderna summerar till showTights look-byten).
python tools/natt/latgransbyte.py <dir-fil> [<dir-fil> ...] [--fonster 30]
"""
import re, sys
args = sys.argv[1:]
F = 30.0
if '--fonster' in args:
    i = args.index('--fonster'); F = float(args[i + 1]); del args[i:i + 2]
R = re.compile(r'^\s*([\d.]+) \[dirigent\] (.*)$')
tot = utan = 0
for fn in args:
    ev = []
    for line in open(fn, encoding='utf-8', errors='replace'):
        m = R.match(line)
        if m: ev.append((float(m.group(1)), m.group(2)))
    lg = [t for t, s in ev if s.startswith('latgrans')]
    kn = [(t, s) for t, s in ev if s.startswith('knippa')]
    sek = [(t, s) for t, s in ev if s.startswith('sektion')]
    print(f'== {fn}: {len(lg)} låtgränser, {len(kn)} lookbyten')
    for t in lg:
        nx = next(((tk, s) for tk, s in kn if tk >= t), None)
        d = nx[0] - t if nx else None
        s1 = [s.split('(')[0].replace('sektion ', '') for ts, s in sek if t <= ts <= t + F]
        ok = d is not None and d <= F
        tot += 1; utan += 0 if ok else 1
        print(f'  {t:7.1f}  första byte {"-" if d is None else f"{d:5.1f} s"}  {"" if ok else "UTAN BYTE " + str(int(F)) + " s"}'
              f'  {(nx[1][:40] if nx else "")}   sektioner: {" | ".join(x.strip() for x in s1) or "-"}')
print(f'\nTOTALT {utan} av {tot} låtgränser utan lookbyte inom {F:.0f} s')
