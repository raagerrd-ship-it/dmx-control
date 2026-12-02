# VISA: LJUDET MOT LJUSET SOM BILD (2026-12-02, ägaren: "kan du visuellt visa hur den presterar. En sinusvåg med ljudet och sen
# linje med lampans output styrka" + "så vill jag ju gärna se det i framtiden när vi gör mätningar").
# Överst ljudets basvåg (WAV under 150 Hz). Under den riggens ljus (medel av lamporna, DMX 0..255), en rad per version.
# De lodräta strecken är basens anslag, hittade i vågen själv (inte av analysatorn). Till höger om varje rad: när ljuset tänder
# mot närmaste anslag (median i utsnittet; en tändning = riggen stiger minst 12 DMX på 25 ms) och hur högt den lyfter.
# Ljuset ritas som bänken ger det. Bänken saknar ladans latens (ljudkortet, trådlös DMX, lamporna), så i ladan kommer ljuset
# senare än i bilden; mönstren ligger därför showLead = 70 ms före analysatorns slag. --skift N ritar ljuset N ms senare.
# Spåren kommer från .arena/energilagret/energiDump.mjs (24 kolumner: 0 tid i s, 16..23 lampa 0..7 i 0..1).
#   python tools/visa.py <wav> <start s> <längd s> <ut.png> <spår.f32>=<namn> [<spår.f32>=<namn> ...] [--skift 70] [--titel text]
import sys, wave
import numpy as np
from scipy.signal import butter, sosfiltfilt
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

a = sys.argv[1:]
def flagga(k, d):
    if k in a: i = a.index(k); v = a[i + 1]; del a[i:i + 2]; return v
    return d
SKIFT = float(flagga('--skift', 0)) / 1000.0; TITEL = flagga('--titel', None)
wav, t0, L, ut = a[0], float(a[1]), float(a[2]), a[3]; V = [x.rsplit('=', 1) for x in a[4:]]
INK, INK2, GRID, YTA, BLA, BLA_LJUS, STRECK = '#0b0b0b', '#52514e', '#e4e3df', '#fcfcfb', '#2a78d6', '#cde2fb', '#c3c2b7'

w = wave.open(wav, 'rb'); sr, nch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
s0 = max(0.0, t0 - 1); w.setpos(int(s0 * sr)); raw = w.readframes(int((L + 2) * sr)); w.close()
x = np.frombuffer(raw, dtype={2: np.int16, 4: np.int32}[sw]).astype(np.float64).reshape(-1, nch).mean(axis=1) / float(2 ** (8 * sw - 1))
bas = sosfiltfilt(butter(4, 150, 'low', fs=sr, output='sos'), x); tx = s0 + np.arange(len(bas)) / sr
# basens anslag ur vågen: hüllkurvan (25 Hz) går upp över 35 % av utsnittets topp, minst 200 ms sedan förra
env = np.sqrt(sosfiltfilt(butter(2, 25, 'low', fs=sr, output='sos'), bas * bas).clip(0))
m = (tx >= t0) & (tx <= t0 + L); tr = 0.35 * env[m].max()
upp = np.flatnonzero((env[1:] >= tr) & (env[:-1] < tr) & m[1:]) + 1; ansl = []
for i in upp:
    if not ansl or tx[i] - ansl[-1] > 0.2: ansl.append(tx[i])

fig, ax = plt.subplots(len(V) + 1, 1, figsize=(11, 2.1 + 1.8 * len(V)), sharex=True, facecolor=YTA,
                       gridspec_kw={'height_ratios': [1.1] + [1] * len(V), 'hspace': 0.45})
for p in ax:
    p.set_facecolor(YTA)
    for s in ('top', 'right', 'left'): p.spines[s].set_visible(False)
    p.spines['bottom'].set_color(GRID); p.tick_params(colors=INK2, length=0, labelsize=9)
    for t in ansl: p.axvline(t, color=STRECK, lw=0.9, zorder=1)
ax[0].fill_between(tx[m], bas[m], 0, color=INK2, lw=0, alpha=0.25, zorder=2); ax[0].plot(tx[m], bas[m], color=INK2, lw=0.9, zorder=3)
ax[0].set_yticks([]); ax[0].set_title('Ljudet: basens våg (under 150 Hz)', loc='left', fontsize=10.5, color=INK, pad=5)
for p, (sp, namn) in zip(ax[1:], V):
    d = np.fromfile(sp, dtype=np.float32).reshape(-1, 24); t = d[:, 0] + SKIFT; r = d[:, 16:24].mean(axis=1) * 255
    mm = (t >= t0) & (t <= t0 + L)
    p.fill_between(t[mm], r[mm], 0, color=BLA_LJUS, lw=0, alpha=0.6, zorder=2); p.plot(t[mm], r[mm], color=BLA, lw=2, solid_joinstyle='round', zorder=3)
    p.set_ylim(0, 255); p.set_yticks([0, 128, 255]); p.yaxis.grid(True, color=GRID, lw=0.6); p.set_axisbelow(True)
    p.set_title(namn, loc='left', fontsize=10.5, color=INK, pad=5)
    # tändningar: riggen stiger minst 12 DMX på 25 ms (5 rutor); tiden = första rutan i stigningen, minst 150 ms sedan förra
    ti = t[mm]; ri = r[mm]; lag = []; lyft = []; sist = -9.0; A = np.array(ansl)
    for i in range(5, len(ri) - 30):
        if ri[i] - ri[i - 5] >= 12 and ti[i] - sist > 0.15:
            j = i - 5 + int(np.argmax(np.diff(ri[i - 5:i + 1]) > 2)); sist = ti[i]
            if len(A):
                d0 = ti[j] - A[np.argmin(np.abs(A - ti[j]))]
                if abs(d0) < 0.2: lag.append(1000 * d0)
            lyft.append(ri[j:j + 30].max() - ri[max(0, j - 1)])
    if lag:
        md = float(np.median(lag)); var = 'på' if abs(md) < 2.5 else f'{abs(md):.0f} ms {"efter" if md > 0 else "före"}'
        p.set_title(f'tänder {var} basens anslag (median av {len(lag)})  ·  lyft {np.median(lyft):.0f} DMX', loc='right', fontsize=9, color=INK2, pad=5)
ax[-1].set_xlim(t0, t0 + L); ax[-1].set_xlabel('Tid i inspelningen (s)', color=INK2, fontsize=9)
ax[1].set_ylabel('Riggens ljus\n(DMX 0–255)', color=INK2, fontsize=9)
fig.subplots_adjust(top=0.91, bottom=0.085); fig.suptitle(TITEL or 'Ljudet mot ljuset', x=0.012, ha='left', fontsize=13.5, color=INK, y=0.995)
not_ = 'Lodräta streck = basens anslag i ljudet. Ljuset = medel av lamporna'
not_ += f', ritat {SKIFT * 1000:.0f} ms senare än bänken ger det (ladans latens enligt inställt försprång).' if SKIFT else ', som bänken ger det (utan ladans latens).'
fig.text(0.012, 0.012, not_, fontsize=8, color=INK2)
fig.savefig(ut, dpi=150, bbox_inches='tight', facecolor=YTA); print('skrev', ut, '- anslag i utsnittet:', len(ansl))
