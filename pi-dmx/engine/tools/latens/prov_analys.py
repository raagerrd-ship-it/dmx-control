"""python prov_analys.py [mapp]: en påhittad box med KÄNDA fördröjningar (drift, konstant ljudkö, skräpsamling, tak, långsam hjälpare).
Analysen ska hitta dem. Slutkod 1 om något tal är fel. Siffrorna här säger inget om den riktiga boxen."""
import json, os, sys, tempfile
import numpy as np
import analys
mapp = sys.argv[1] if len(sys.argv) > 1 else tempfile.mkdtemp(); os.makedirs(mapp, exist_ok=True); g = np.random.default_rng(1)
KO, PPM, SEK, OFF, ANA, RAKNA = 5.3, 37, 120, 5e6, 0.30, 0.9; per = analys.HOP / 48 * (1 + PPM * 1e-6); N = int(SEK * 1000 / per); T0 = OFF + 1000
fangst = T0 + per * np.arange(1, N + 1); fram = fangst + KO + g.exponential(.15, N); fram = np.maximum.accumulate(fram)      # 5,3 ms konstant kö
gc = [(T0 + x, 28.) for x in np.arange(7000, SEK * 1000 - 3000, 9000)]; kickar = set(range(150, N, 190))
B, H, R = [], [], []; t = 0; i = 0; nasta = T0 + 5; sist = 0; gi = 0
def ruta(t, kick, sist):
    r = [t, i + 2**32, kick, 1, 0, 0, 0]; t += RAKNA
    if t - sist >= 10: r[5] = t; r[6] = t + .02; sist = t
    R.append(r); return t, sist
while i < N:
    t = max(t, min(fram[i], nasta))
    if gi < len(gc) and t >= gc[gi][0]: gc[gi] = (t, 28.); t += 28; gi += 1
    if t >= nasta:
        nasta += 5
        if nasta < t: nasta = t + 5
        t, sist = ruta(t, 0, sist)
    k = np.searchsorted(fram, t, 'right')
    if k > i:
        B.append([t, k * 512, 1])
        while i < k:
            a = t; t += ANA; kk = i in kickar; i += 1; H.append([a, t, (2**32 + i) * (-1 if kk else 1)])
            if kk: t, sist = ruta(t, 1, sist); nasta = t + 5
B, H, R, G = (np.array(x, float) for x in (B, H, R, [[a, d, 1] for a, d in gc[:gi]]))
for A, kol in ((B, [0]), (H, [0, 1]), (R, [0]), (G, [0])): A[:, kol] -= OFF
for k in (5, 6): R[R[:, k] > 0, k] -= OFF
with open(os.path.join(mapp, 'latens.bin'), 'wb') as f:
    f.write(json.dumps(dict(off0=OFF, off1=OFF, B=B.size, H=H.size, R=R.size, G=G.size)).ljust(512).encode()); [f.write(A.astype('<f8').tobytes()) for A in (B, H, R, G)]
with open(os.path.join(mapp, 'sampla.jsonl'), 'w') as f:
    for x in np.arange(T0 + 500, T0 + SEK * 1000 - 500, 100) + g.uniform(0, 40, int((SEK * 1000 - 1000) / 100)):
        hw = (x - T0) / per * 128; appl = 128 * np.searchsorted(fram, x + g.uniform(0, .1), 'right')      # arecord har hämtat det som är framme
        f.write(json.dumps(dict(t=x, ljud=[x - .03, x + .03, int(hw), int(appl), '1.0', 7], vantat=dict(motor=0, arecord=0, hjalpare=0), cpu=[], wifi=[0])) + '\n')
W = R[R[:, 5] > 0, 5] + OFF; W = W[(W > T0 + 40000) & (W < T0 + 70000)]; RAM = 7.5; rad = []; tx = []      # hjälparen: 7,5 ms per ram fast sladden tar 2,66
x = W[0] - 20
while x < W[-1] + 20: tx.append(x); x += RAM
for w in W: rad += [(w + .05, 10, 'sys_read -> 0x2'), (w + .06, 10, 'sys_read -> 0x39')]
for x in tx: rad += [(x, 11, 'sys_ioctl(fd: 3, cmd: 5427, arg: 0)'), (x + .001, 11, 'sys_ioctl -> 0x0'), (x + .2, 11, 'sys_ioctl(fd: 3, cmd: 5409, arg: 1)'), (x + RAM - .01, 11, 'sys_ioctl -> 0x0')]
with open(os.path.join(mapp, 'spar.txt'), 'w') as f: [f.write(f'      dmx-helper-{p}   [003] .....  {t / 1000:.6f}: {s}\n') for t, p, s in sorted(rad)]
U, D, nod, hela, kick, tid = analys.rakna(mapp); print(analys.text(U)); analys.bild(U, nod, tid, os.path.join(mapp, 'latens.png'))
s = U['steg']; fel = 0
def koll(namn, fick, ska, tol):
    global fel; ok = abs(fick - ska) <= tol; fel += not ok; print(f"{'OK ' if ok else 'FEL'} {namn}: {fick:.2f}, ska vara {ska:.2f} (±{tol})")
print(); koll('konstant ljudkö ms', D[:, 0].min(), KO, .12); koll('drift ppm', U['fangst'][0]['drift_ppm'], PPM, 2); koll('analysen ms', s['Analysen']['alla'][0], ANA, .01); koll('ljuset räknas ms', s['Ljuset räknas']['alla'][0], RAKNA, .01)
koll('kickar', U['kickar'], len(kickar), 2); koll('hjälparens ram ms', U['hjalparen']['ram_ms'][0], RAM, .05); koll('väntan i hjälparen ms (medel, halva ramen)', s['Väntar i dmx-hjälparen']['medel'], RAM / 2 + .06, .5); koll('kanaler', U['kanaler'], 57, 0)
koll('skräpsamling hittad vid de tolv värsta', sum(v['gc_ms'] > 27 for v in U['varst']), 12, 0)
direkt = sum(D[:, 3] < -1e-9) + sum(D[:, 4] < -1e-9); koll('negativa steg', direkt, 0, 0)
sys.exit(1 if fel else 0)
