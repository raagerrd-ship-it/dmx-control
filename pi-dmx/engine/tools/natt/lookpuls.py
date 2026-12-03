"""Avsnittsmått där en look spelar (ur showTight --trace): kickträff, pulsdjup per slag ((max-min)/max i riggens ljus kick->nästa kick), medelljus."""
import json,sys,os
K=os.path.dirname(os.path.abspath(__file__)); look=sys.argv[1]
for pre in sys.argv[2:]:
    n=h=0; dj=[]; ls=0.0; ln=0; per=[]
    for i_ in "151659 160345 171840 193040 193818 200719".split():
        d=json.load(open(f'{K}/{pre}-{i_}.json',encoding='utf-8'))
        T,LIT,LOOK,KICK,STEP=d['T'],d['LIT'],d['LOOK'],d['KICK'],d['STEP_MS']
        BPM=sorted(b for b in d['BPM'] if b); bpm=BPM[len(BPM)//2] if BPM else 120
        W=max(2,round(min(300,0.45*60000/bpm)/STEP)); B=round(60000/bpm/STEP)
        s=sum(1 for l in LOOK if l==look)*STEP/1000
        x=[LIT[i] for i in range(len(LIT)) if LOOK[i]==look and T[i]>=15]; ls+=sum(x); ln+=len(x)
        if s>=3: per.append(f'{i_} {s:.0f}s')
        for i in KICK:
            if i<1 or i+B>=len(LIT) or T[i]<15 or LOOK[i]!=look or LOOK[i+B]!=look: continue
            seg=LIT[i:i+B]; mx=max(seg)
            if mx>0.02: dj.append((mx-min(seg))/mx)
            if LIT[i]>LIT[i-1]*1.05: continue
            n+=1
            if max(LIT[i+1:i+W+1])>LIT[i]*1.15: h+=1
    dj.sort()
    print(f'{pre:12s} {look}: kickar {n} traff {h/max(1,n):.2f}  pulsdjup median {dj[len(dj)//2] if dj else 0:.2f}  ljus {ls/max(1,ln):.3f}  ({", ".join(per)})')
