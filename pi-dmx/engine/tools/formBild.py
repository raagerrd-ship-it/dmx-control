# -*- coding: utf-8 -*-
"""FORMENS BILD (2026-12-19): en låt ur formMatt.mjs:s json. Överst dagens sektionsetiketter, under stenens delar (grå = ny del,
färg = en del som kommit tillbaka, streck = stenens partigränser), nederst "takter kvar" enligt förra gången.
  python tools/formBild.py <json> <låtens nummer i filen, 0 = första> <ut.png>"""
import json, sys
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt; from matplotlib.ticker import FuncFormatter
d = json.load(open(sys.argv[1], encoding='utf-8')); nr = int(sys.argv[2]); L = []; cur = []
for r in d['takter']:
    if r[1] < 0:
        if len(cur) >= 8: L.append(cur)
        cur = []
    else: cur.append(r)
if len(cur) >= 8: L.append(cur)
S = L[nr]; t0, t1 = S[0][0] - 2, S[-1][0]
SEK = {'intro': '#9aa0a6', 'low': '#4c78a8', 'build': '#f2a93b', 'high': '#d6453d', 'break': '#59a14f', '': '#dddddd'}
DEL = ['#cfcfcf', '#7b4fb0', '#1f9e89', '#e07b39', '#3b6fb6', '#c23b6b', '#8a9a27']
fig, ax = plt.subplots(3, 1, figsize=(15, 5.6), sharex=True, gridspec_kw={'height_ratios': [1, 1, 2.2]})
for a, b, e in d['segs']:
    if b > t0 and a < t1: ax[0].axvspan(max(a, t0), min(b, t1), color=SEK.get(e, '#dddddd')); ax[0].text((max(a, t0) + min(b, t1)) / 2, 0.5, e, ha='center', va='center', fontsize=8, color='white', clip_on=True)
ax[0].set_yticks([]); ax[0].set_ylabel('dagens\netikett', rotation=0, ha='right', va='center')
for i, r in enumerate(S):
    a = S[i - 1][0] if i else r[0] - 240 / max(60, r[8])
    ax[1].axvspan(a, r[0], color=DEL[min(r[1], len(DEL) - 1)], lw=0)
    if i and r[6] != S[i - 1][6]: ax[1].axvline(S[i - 2][0] if i > 1 else a, color='black', lw=1)
    if r[1] > 0 and (i == 0 or S[i - 1][1] != r[1] or S[i - 1][6] != r[6]): ax[1].text(a, 0.5, ' ' + 'ABCDEF'[min(r[1], 6) - 1], va='center', fontsize=11, color='white', fontweight='bold')
ax[1].set_yticks([]); ax[1].set_ylabel('stenens\ndelar', rotation=0, ha='right', va='center')
ax[2].step([r[0] for r in S], [r[5] if r[1] > 0 else float('nan') for r in S], where='post', color='#222222', lw=1.6)
ax[2].set_ylabel('takter kvar\n(förra gången)'); ax[2].grid(alpha=0.3); ax[2].set_ylim(bottom=0)
ax[2].xaxis.set_major_formatter(FuncFormatter(lambda x, p: '%d:%02d' % (x // 60, x % 60))); ax[2].set_xlim(t0, t1); ax[2].set_xlabel('tid i inspelningen (mm:ss)')
ax[0].set_title('Stenen "form" på %s, låten från %d:%02d. Grått = ny del, färg och bokstav = en del som kommit tillbaka, svart streck = stenens partigräns' % (d['wav'].replace('\\', '/').split('/')[-1], S[0][0] // 60, S[0][0] % 60), fontsize=10)
plt.tight_layout(); plt.savefig(sys.argv[3], dpi=110)
