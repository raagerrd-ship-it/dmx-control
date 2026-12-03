"""KICKTRÄFF PER LOOK (nattagenten 2026-12-03): var syns takten? Läser showTight --trace (T/LIT/LOOK/KICK/EV) och räknar, som showTight,
andel kickar med synlig uppgång i riggens ljus (>= 15 % inom fönstret), per look. python kicklook.py <prefix> [look]"""
import json,sys,os
from collections import defaultdict
K=os.path.dirname(os.path.abspath(__file__)); pre=sys.argv[1]; only=sys.argv[2] if len(sys.argv)>2 else None
acc=defaultdict(lambda:[0,0,0.0,0.0,0]); tot=[0,0]
for i_ in "151659 160345 171840 193040 193818 200719".split():
    d=json.load(open(f'{K}/{pre}-{i_}.json',encoding='utf-8'))
    T,LIT,LOOK,KICK,STEP=d['T'],d['LIT'],d['LOOK'],d['KICK'],d['STEP_MS']
    BPM=sorted(b for b in d['BPM'] if b); bpm=BPM[len(BPM)//2] if BPM else 120
    W=max(4,round(min(200,0.45*60000/bpm)/STEP))
    seen=defaultdict(int)
    for l in LOOK: seen[l]+=1
    for l,n in seen.items(): acc[l][4]+=n*STEP/1000
    for i in KICK:
        if i<1 or i+W>=len(LIT) or T[i]<15: continue
        if LIT[i]>LIT[i-1]*1.05: continue
        a=acc[LOOK[i]]; a[0]+=1; tot[0]+=1
        mx=max(LIT[i+1:i+W+1])
        if mx<=LIT[i]*1.15: continue
        a[1]+=1; tot[1]+=1; a[2]+=mx-LIT[i]; a[3]+=LIT[i]
print(f'alla {tot[1]}/{tot[0]} = {tot[1]/tot[0]:.3f}')
for l,(n,h,up,lv,s) in sorted(acc.items(), key=lambda x:-x[1][4]):
    if n>=30 and (not only or l==only): print(f'{str(l):14s} {s:5.0f} s  kickar {n:5d}  traff {h/n:.2f}  lyft {up/max(1,h):.2f}')
