"""python analys.py <mapp> [kanaler]: latens.bin + sampla.jsonl + spar.txt -> tabell, rapport.txt, latens.png och siffror.json i samma mapp.
Varje ljudbit (hopp, 128 sampel) följs från att dess sista sampel fångades till den FÖRSTA skickade ram som räknades med biten framme."""
import json, os, re, sys
import numpy as np
try: sys.stdout.reconfigure(encoding='utf-8')
except AttributeError: pass
HOP, FS, BYTE_MS, HUVUD_MS = 128, 48000, 0.044, 0.112     # 8N2 vid 250 kbit/s; break 100 us + MAB 12 us (dmx-helper/main.c)
STEG = ['Ljudkort och arecord', 'Kö i bunten', 'Analysen', 'Väntar på ljusrutan', 'Väntar på 100 Hz-taket', 'Ljuset räknas', 'Väntar i dmx-hjälparen', 'Sändningen på sladden']
q = lambda x: [float(v) for v in (*np.percentile(x, [50, 95, 99]), np.max(x), np.min(x))] if len(x) else [float('nan')] * 5      # p50, p95, p99, max, min
klocka = lambda ms: f'{int(ms // 60000):02d}:{ms % 60000 / 1000:05.2f}'

def las_motor(p):
    raw = open(p, 'rb').read(); h = json.loads(raw[:512]); d = np.frombuffer(raw[512:], '<f8'); i = 0; ut = {}
    for k, n in (('B', 3), ('H', 3), ('R', 7), ('G', 3)): ut[k] = d[i:i + h[k]].reshape(-1, n).copy(); i += h[k]
    for k, kol in (('B', [0]), ('H', [0, 1]), ('G', [0])): ut[k][:, kol] += h['off0']
    R = ut['R']; R[:, 0] += h['off0']
    for k in (5, 6): R[R[:, k] > 0, k] += h['off0']
    ut['klockfel'] = h['off1'] - h['off0']; return ut

def las_spar(p):
    """ftrace: när läste hjälparen en ram, när började den sändas (break), när var sladden tom."""
    ram, brk, tom, n, senast = [], [], [], 57, {}
    if not os.path.exists(p): return None
    for l in open(p, encoding='utf-8', errors='replace'):
        m = re.search(r'-(\d+)\s+\[\d+\]\s+\S*\s*([\d.]+): (\w+)(\(| -> )(.*)', l)
        if not m: continue
        tr, t, namn, typ, rest = m[1], float(m[2]) * 1000, m[3], m[4], m[5]
        if 'read' in namn and typ != '(':
            v = int(rest.strip().rstrip(')'), 16)
            if 24 <= v <= 512: ram.append(t); n = v
        elif 'ioctl' in namn and typ == '(':
            c = re.search(r'cmd: (?:0x)?([0-9a-f]+)', rest); senast[tr] = c[1].lstrip('0') if c else ''
            if senast[tr] == '5427': brk.append(t)
        elif 'ioctl' in namn and senast.get(tr) == '5409': tom.append(t)
    return dict(ram=np.array(ram), brk=np.array(brk), tom=np.array(tom), n=n) if len(brk) > 20 and len(ram) > 20 else None

def fangsttid(S, B):
    """[(från ms, till ms, a, b, förskjutning)] per arecord-start: samplets nummer -> tiden det fångades, och kontroller."""
    A = [s['ljud'] for s in S if s['ljud']]; ut, noter = [], []
    for g in dict.fromkeys((a[4], a[5]) for a in A):
        a = np.array([x[:4] for x in A if (x[4], x[5]) == g], float)
        if len(a) < 50: continue
        t, br = (a[:, 0] + a[:, 1]) / 2, a[:, 1] - a[:, 0]; ok = br <= np.percentile(br, 80); hw = a[:, 2]
        grov = np.mean(hw % HOP == 0) > .9
        x0 = hw[0]; f = np.polyfit(hw[ok] - x0, t[ok], 1); r = t - np.polyval(f, hw - x0)
        ok &= np.abs(r - np.median(r[ok])) < 4 * np.std(r[ok]) + 1e-9; f = np.polyfit(hw[ok] - x0, t[ok], 1); r = t - np.polyval(f, hw - x0)
        if grov: f[1] += np.min(r[ok])      # pekaren hoppar periodvis: den tidigaste avläsningen är den rätta
        # Pi:ns klocka ställs av nätet medan vi mäter (sett 12-25: 20 -> 120 ppm på en gång), så linjen får följa med: medianen av resten var tredje sekund
        fack = ((t - t[0]) // 3000).astype(int); kx, ky = zip(*[(np.median(hw[ok & (fack == k)]), np.median(r[ok & (fack == k)])) for k in np.unique(fack[ok])])
        if grov: ky = np.zeros(len(kx))
        r = r - np.interp(hw, kx, ky)
        i = np.searchsorted(B[:, 0], a[:, 0], 'right') - 1; inne = (i >= 0) & (i < len(B) - 1)
        if inne.sum() < 30: continue
        forsk = float(np.min(a[inne, 3] - B[i[inne], 1])); ko = (a[:, 2] - a[:, 3]) / FS * 1000
        ut.append((t[0] - 1000, t[-1] + 1000, f, x0, forsk, np.array(kx), np.array(ky)))
        noter.append(dict(drift_ppm=(f[0] * FS / 1000 - 1) * 1e6, spridning_ms=float(np.percentile(np.abs(r[ok]), 95)), forskjutning=forsk, grov=bool(grov), alsa_ko=q(ko), pipe_ko=q((a[inne, 3] - B[i[inne], 1] - forsk) / FS * 1000), alsa_ko_min=float(np.percentile(ko, 5))))
    return ut, noter

def rakna(mapp, kanaler=57):
    M = las_motor(os.path.join(mapp, 'latens.bin')); sp = os.path.join(mapp, 'sampla.jsonl')
    S = [json.loads(l) for l in open(sp, encoding='utf-8')] if os.path.exists(sp) else []
    H, B, R = M['H'], M['B'], M['R']; kick = H[:, 2] < 0; hid = np.abs(H[:, 2]); seg = hid // 2**32
    omst = len(np.unique(seg)) - 1; val = max(np.unique(seg), key=lambda s: np.sum(seg == s))
    m = seg == val; H, kick, nr = H[m], kick[m], hid[m] % 2**32; B = B[B[:, 2] == val].copy(); B[:, 1] /= 4       # byte -> sampel (S16, 2 kanaler)
    R = R[(R[:, 1] // 2**32) == val]; rn = R[:, 1] % 2**32
    i = np.searchsorted(B[:, 1], nr * HOP); r1 = np.searchsorted(rn, nr); skick = np.where(R[:, 5] > 0)[0]; j = np.searchsorted(rn[skick], nr)
    G, noter = fangsttid(S, B) if S else ([], [])
    c = np.full(len(nr), np.nan)
    for t0, t1, f, x0, k, kx, ky in G: m = (H[:, 0] >= t0) & (H[:, 0] <= t1); x = nr[m] * HOP + k; c[m] = np.polyval(f, x - x0) + np.interp(x, kx, ky)
    metod = 'ljudkortets egen räknare'
    if not G:       # reserv: de tidigaste ankomsterna, raka linjen under dem (kön som alltid finns syns inte)
        metod = 'de tidigaste ankomsterna (kö som alltid finns syns INTE)'; x, y = nr * HOP, B[np.minimum(i, len(B) - 1), 0]; bl = np.arange(len(x)) // 1500; f = np.polyfit(x, y, 1)
        for _ in range(3):
            e = y - np.polyval(f, x); k = [np.where(bl == b)[0][np.argmin(e[bl == b])] for b in np.unique(bl)]; f = np.polyfit(x[k], y[k], 1)
        c = np.polyval(f, x) + np.min(y - np.polyval(f, x))
    ok = (i < len(B)) & (r1 < len(R)) & (j < len(skick)) & np.isfinite(c); H, kick, nr, c, i, r1, j = (v[ok] for v in (H, kick, nr, c, i, r1, j)); s = skick[j]
    D = np.full((len(c), 8), np.nan)
    D[:, 0] = B[i, 0] - c; D[:, 1] = H[:, 0] - B[i, 0]; D[:, 2] = H[:, 1] - H[:, 0]; D[:, 3] = R[r1, 0] - H[:, 1]; D[:, 4] = R[s, 0] - R[r1, 0]; D[:, 5] = R[s, 5] - R[s, 0]
    # KICKRUTAN körs inne i hoppet; hoppKlar stämplas före rutan, så stegen blir aldrig negativa.
    T = las_spar(os.path.join(mapp, 'spar.txt')); hj = {}
    if T:
        kanaler = T['n']; w = R[s, 5]; a = np.searchsorted(T['ram'], w); fin = (w > T['ram'][0] + 5) & (a < len(T['ram']))
        las = np.where(fin, T['ram'][np.minimum(a, len(T['ram']) - 1)], np.nan); fin &= las - w < 50      # läst av hjälparen
        b = np.searchsorted(T['brk'], las); fin &= b < len(T['brk']); D[fin, 6] = T['brk'][np.minimum(b, len(T['brk']) - 1)][fin] - w[fin]
        e = np.searchsorted(T['tom'], T['brk'][:-1]); g = e < len(T['tom']); upp = T['tom'][e[g]] - T['brk'][:-1][g] if g.any() else np.diff(T['brk'])      # utan slutstämpel: ram till ram, hjälparen sänder utan uppehåll
        hj = dict(ram_ms=q(upp), sladd_ms=HUVUD_MS + (1 + kanaler) * BYTE_MS, ramar_per_s=float((len(T['brk']) - 1) / (T['brk'][-1] - T['brk'][0]) * 1000))
        inne = (w > T['ram'][0]) & (w < T['ram'][-1]); hj['egen_paverkan'] = [q((D[m, :6]).sum(1))[:2] for m in (inne, ~inne)]
        per = np.diff(np.searchsorted(T['ram'], T['brk'])); hj['aldrig_ut'] = int(np.sum(np.maximum(per - 1, 0))); hj['lasta'] = len(T['ram'])
    D[:, 7] = HUVUD_MS + (1 + kanaler) * BYTE_MS
    nod = D[:, :6].sum(1); hela = nod + D[:, 6] + D[:, 7]; t0 = H[0, 0]
    sandt = np.diff(R[skick, 5]); kr = R[R[:, 2] > 0]; full = lambda m: [q(D[m, k][np.isfinite(D[m, k])]) for k in range(8)]
    U = dict(metod=metod, fangst=noter, omstarter=omst, minuter=float((H[-1, 0] - t0) / 60000), hopp=len(nr), kickar=int(kick.sum()), kanaler=kanaler, klockfel_ms=M['klockfel'],
             steg={n: dict(alla=a, kick=k, medel=float(np.nanmean(D[:, x])) if np.isfinite(D[:, x]).any() else None) for x, (n, a, k) in enumerate(zip(STEG, full(np.ones(len(D), bool)), full(kick)))},
             till_write=dict(alla=q(nod), kick=q(nod[kick])), hela=dict(alla=q(hela[np.isfinite(hela)]), kick=q(hela[kick & np.isfinite(hela)])), hjalparen=hj, snabbast_ms=float(np.percentile(nod, 1)),
             sandning=dict(per_s=float(1000 / np.mean(sandt)), mellan_ms=q(sandt), andel_over_12ms=float(np.mean(sandt > 12))),
             kickrutor=dict(antal=len(kr), direkt=int(np.sum(kr[:, 5] > 0)), taket=int(np.sum((kr[:, 5] == 0) & (kr[:, 3] > 0) & (kr[:, 4] == 0))), sockeln=int(np.sum(kr[:, 4] > 0))),
             sockelko=int(np.sum(R[:, 4] > 0)), rutor=len(R))
    # VAD SAMMANFALLER MED DE VÄRSTA
    GC = M['G']; st = np.array([x['t'] for x in S]) if S else np.zeros(0)
    vant = {k: np.diff([x['vantat'][k] for x in S]) for k in ('motor', 'arecord', 'hjalpare')} if len(S) > 1 else {}
    wifi = np.diff([sum(x['wifi']) for x in S]) / 1024 if len(S) > 1 else np.zeros(0)
    bunt = np.diff(B[:, 1], prepend=B[0, 1]) / FS * 1000
    gcms = np.zeros(len(c)); slut_ = R[s, 5]
    for a, d, _ in GC: gcms[(c < a + d) & (slut_ > a)] += d
    def fonster(t):
        k = int(np.searchsorted(st, t)) - 1; return k if 0 <= k < len(st) - 1 else None
    varst, tagna = [], []
    for k in np.argsort(-nod):
        if len(varst) == 12: break
        if any(abs(H[k, 0] - x) < 200 for x in tagna): continue
        tagna.append(H[k, 0]); f = fonster(R[s[k], 5]); över = D[k, :6] - np.median(D[:, :6], axis=0)
        varst.append(dict(tid=klocka(H[k, 0] - t0), ms=float(nod[k]), steg=STEG[int(np.argmax(över))], gc_ms=float(gcms[k]), bunt_ms=float(bunt[i[k]]),
                          motor_vantat_ms=float(vant['motor'][f]) if f is not None else None, arecord_vantat_ms=float(vant['arecord'][f]) if f is not None else None, wifi_kB=float(wifi[f]) if f is not None else None))
    topp = nod >= np.percentile(nod, 99); fk = np.searchsorted(st, slut_) - 1; g = (fk >= 0) & (fk < len(st) - 1)
    andel = lambda m, v: float(np.mean(v[m])) * 100
    U['varsta_procenten'] = {'skräpsamling pågick (>= 1 ms)': [andel(topp, gcms >= 1), andel(~topp, gcms >= 1)], 'bunt på 2 hopp eller mer': [andel(topp, bunt[i] > 3), andel(~topp, bunt[i] > 3)]}
    if g.any():
        for n, v, gr in (('motorn väntade på kärna (>= 3 ms per 0,1 s)', vant['motor'], 3), ('arecord väntade på kärna (>= 1 ms per 0,1 s)', vant['arecord'], 1), ('wifi (>= 50 kB per 0,1 s)', wifi, 50)):
            x = np.zeros(len(c), bool); x[g] = v[fk[g]] >= gr; U['varsta_procenten'][n] = [andel(topp, x), andel(~topp, x)]
    fr = [k for k in range(len(vant.get('hjalpare', []))) if vant['hjalpare'][k] > 50]
    U['hjalpare_stopp'] = [dict(tid=klocka(st[k + 1] - vant['hjalpare'][k] - t0) if st[k + 1] >= t0 else 'före mätningen', ms=float(vant['hjalpare'][k])) for k in fr]; U['sampla_minuter'] = float((st[-1] - st[0]) / 60000) if len(st) else 0
    U['varst'] = varst; U['bunt_ms'] = q(bunt[1:])
    np.concatenate([[HOP, FS], np.floor(H[:112500, 0])]).astype('<f8').tofile(os.path.join(mapp, 'hoppklocka.f64'))      # klockjittret: samma format som jitter.py läser
    return U, D, nod, hela, kick, (H[:, 0] - t0) / 1000

def text(U):
    r = lambda v: '   '.join('    -' if x != x else f'{x:5.2f}' for x in (v[4], *v[:4])); L = []
    L.append(f"{U['minuter']:.1f} min, {U['hopp']} ljudbitar, {U['kickar']} kickar, {U['kanaler']} kanaler. Fångsttiden ur {U['metod']}."); L.append('')
    kol = '  min    p50     p95     p99     max'; L.append(f"{'ms':26}{'ALLA LJUDBITAR':41}KICKAR"); L.append(f"{'':25}{kol}   {kol}")
    for n, v in U['steg'].items(): L.append(f"{n:24}{r(v['alla'])}   {r(v['kick'])}")
    L.append(f"{'Till sock.write':24}{r(U['till_write']['alla'])}   {r(U['till_write']['kick'])}"); L.append(f"{'HELA VÄGEN UT':24}{r(U['hela']['alla'])}   {r(U['hela']['kick'])}"); L.append('')
    if U['hjalparen']: h = U['hjalparen']; L.append(f"Hjälparen: en ram tar {h['ram_ms'][0]:.1f} ms (p95 {h['ram_ms'][1]:.1f}, värst {h['ram_ms'][3]:.1f}), på sladden {h['sladd_ms']:.2f} ms. {h['ramar_per_s']:.0f} ramar/s.")
    if not U['hjalparen']: L.append('Hjälparens väntan är INTE mätt (inget spår); hela vägen ut saknas därför.')
    elif h['egen_paverkan'][1][0] == h['egen_paverkan'][1][0]: a, b = h['egen_paverkan']; L.append(f"Mätningens egen påverkan, till sock.write p50/p95: {a[0]:.1f}/{a[1]:.1f} ms medan hjälparen spårades, {b[0]:.1f}/{b[1]:.1f} annars.")
    s = U['sandning']; L.append(f"Motorn skickar {s['per_s']:.0f} ramar/s, mellanrum p50 {s['mellan_ms'][0]:.1f} ms, p95 {s['mellan_ms'][1]:.1f}, värst {s['mellan_ms'][3]:.1f}; {100 * s['andel_over_12ms']:.0f} % över 12 ms.")
    k = U['kickrutor']; L.append(f"Kickens egen ruta: {k['antal']} st, {k['direkt']} skickade direkt, {k['taket']} stoppade av 100 Hz-taket, {k['sockeln']} av full sockel. Full sockel totalt: {U['sockelko']} av {U['rutor']} rutor.")
    for f in U['fangst']: L.append(f"Ljudkortet: drift {f['drift_ppm']:+.0f} ppm (borträknad), avläsningen ±{f['spridning_ms']:.2f} ms, kö i bufferten p5 {f['alsa_ko_min']:.1f} p50 {f['alsa_ko'][0]:.1f} p95 {f['alsa_ko'][1]:.1f} värst {f['alsa_ko'][3]:.1f} ms (0-2,7 = ingen kö), förskjutning {f['forskjutning']:.0f} sampel{', grov pekare' if f['grov'] else ''}.")
    L.append(''); L.append('KÖERNA, ms                 min    p50     p95     p99     max')
    for f in U['fangst']: L.append(f"{'Ljudkortets buffert':24}{r(f['alsa_ko'])}   (0-2,7 = ingen kö, en period fylls)"); L.append(f"{'arecord till motorn':24}{r(f['pipe_ko'])}")
    L.append(f"{'Ljud per leverans':24}{r(U['bunt_ms'])}   (2,67 = en bit i taget)"); L.append(f"Sockeln till hjälparen: full vid {U['sockelko']} av {U['rutor']} rutor.")
    if U['hjalparen']: L.append(f"Hjälparen: {U['hjalparen']['aldrig_ut']} av {U['hjalparen']['lasta']} ramar byttes ut av en nyare innan de hann sändas.")
    if U['sampla_minuter']: L.append(f"Hjälparen stod helt still {len(U['hjalpare_stopp'])} gånger på {U['sampla_minuter']:.1f} min: " + (', '.join(f"{x['tid']} ({x['ms']:.0f} ms)" for x in U['hjalpare_stopp']) or 'inga stopp'))
    L.append('Räknat, inte mätt: sändningen på sladden. Ingår inte: kodeken (0,4 ms enligt databladet), I2S-buffertens rest, kickens igenkänning i analysatorn, lamporna.')
    if U['omstarter']: L.append(f"OBS: arecord startade om {U['omstarter']} gånger; bara den längsta biten är räknad.")
    L.append(''); L.append('Vid de värsta 1 % (jämfört med resten):')
    for n, (a, b) in U['varsta_procenten'].items(): L.append(f'  {n}: {a:.0f} % (resten {b:.0f} %)')
    L.append(''); L.append('De värsta, till sock.write:'); x = lambda v: '-' if v is None else f'{v:.1f}'
    for v in U['varst']: L.append(f"  {v['tid']}  {v['ms']:6.1f} ms  mest i: {v['steg']}. skräp {v['gc_ms']:.1f} ms, bunt {v['bunt_ms']:.1f} ms, motorn väntat {x(v['motor_vantat_ms'])}, arecord väntat {x(v['arecord_vantat_ms'])}, wifi {x(v['wifi_kB'])} kB")
    return '\n'.join(L)

def bild(U, nod, tid, ut):
    import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
    BLA, ORANGE, BLACK, GRA, LINJE = '#257de0', '#d9622b', '#191919', '#666666', '#e7e7e7'
    plt.rcParams.update({'font.family': 'sans-serif', 'font.size': 11, 'text.color': BLACK, 'axes.edgecolor': LINJE, 'xtick.color': GRA, 'ytick.color': BLACK, 'axes.labelcolor': GRA})
    fig = plt.figure(figsize=(12, 8.2), facecolor='white'); gs = fig.add_gridspec(2, 2, height_ratios=[2.1, 1], hspace=.38, wspace=.08, left=.2, right=.97, top=.87, bottom=.08)
    mx = max(v[k][2] for v in U['steg'].values() for k in ('alla', 'kick') if v[k][2] == v[k][2]) * 1.35
    for kol, (k, namn) in enumerate((('alla', 'Alla ljudbitar'), ('kick', f"Bara kickar ({U['kickar']} st)"))):
        ax = fig.add_subplot(gs[0, kol]); h = U['hela'][k] if U['hela'][k][0] == U['hela'][k][0] else U['till_write'][k]
        for y, (n, v) in enumerate(U['steg'].items()):
            p = v[k]
            if p[0] != p[0]: ax.text(0, y, ' inte mätt', va='center', color=GRA); continue
            ax.barh(y, p[0], height=.5, color=BLA, zorder=3); ax.plot([p[0], p[1]], [y, y], color=BLA, lw=2, zorder=3); ax.plot(p[1], y, 'o', ms=8, color=BLA, mec='white', mew=2, zorder=4)
            ax.text(p[1] + mx * .025, y, f'{p[0]:.1f}  ({p[1]:.1f})', va='center', fontsize=10)
        ax.set_yticks(range(8), list(U['steg']) if kol == 0 else [''] * 8); ax.invert_yaxis(); ax.set_xlim(0, mx); ax.grid(axis='x', color=LINJE, lw=.8, zorder=0); ax.set_xlabel('ms')
        ax.set_title(f"{namn}: {h[0]:.0f} ms, 95 % under {h[1]:.0f}, värst {h[3]:.0f}", loc='left', fontsize=11.5)
        ax.tick_params(length=0); [ax.spines[z].set_visible(False) for z in ('top', 'right', 'left')]
    ax = fig.add_subplot(gs[1, :]); b = tid.astype(int); sek = np.unique(b); ax.plot(sek / 60, [np.max(nod[b == x]) for x in sek], color=ORANGE, lw=2, label='värsta i varje sekund', zorder=3); ax.plot(sek / 60, [np.median(nod[b == x]) for x in sek], color=BLA, lw=2, label='vanliga', zorder=3)
    ax.set_ylim(0); ax.set_xlim(0, sek[-1] / 60); ax.grid(axis='y', color=LINJE, lw=.8); ax.set_xlabel('minuter in i mätningen'); ax.set_ylabel('ms'); ax.set_title('Till sock.write, över tiden', loc='left', fontsize=11.5); ax.legend(frameon=False, ncol=2, loc='upper right', bbox_to_anchor=(1, 1.2)); ax.tick_params(length=0); [ax.spines[z].set_visible(False) for z in ('top', 'right')]
    fig.text(.02, .955, 'Tiden från line in till DMX, steg för steg', fontsize=16, fontweight='bold'); fig.text(.02, .92, 'Stapel = det vanliga (p50), prick = 95 % ligger under. Talen: p50 (p95).', color=GRA); fig.savefig(ut, dpi=160); plt.close(fig)

if __name__ == '__main__':
    mapp = sys.argv[1]; U, D, nod, hela, kick, tid = rakna(mapp, int(sys.argv[2]) if len(sys.argv) > 2 else 57); t = text(U); print(t)
    open(os.path.join(mapp, 'rapport.txt'), 'w', encoding='utf-8').write(t + '\n'); json.dump(U, open(os.path.join(mapp, 'siffror.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    bild(U, nod, tid, os.path.join(mapp, 'latens.png'))
