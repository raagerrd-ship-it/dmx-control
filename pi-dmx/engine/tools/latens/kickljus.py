"""python kickljus.py <mapp> <lampor.json>: kickens verkliga början i råljudet mot när DMX-ramen är ute på sladden, och mot ljuset lamporna får.
Början hittas i efterhand i ljudet (start.py), oberoende av analysatorn."""
import json,sys,os,numpy as np
H_=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H_); sys.path.insert(0,os.environ.get('STARTFINNARE','.'))
import analys as a; from start import hitta
q=lambda x:[round(float(v),1) for v in (np.min(x),*np.percentile(x,[5,25,50,75,95]),np.max(x))] if len(x) else []
def ladda(d):
    M=a.las_motor(d+'/latens.bin'); h=json.loads(open(d+'/latens.bin','rb').read(512)); S=[json.loads(l) for l in open(d+'/sampla.jsonl',encoding='utf-8')]
    B=M['B'].copy(); B[:,1]/=4; G,_=a.fangsttid(S,B); assert len(G)>=1; t0,t1,f,x0,k,kx,ky=G[-1]
    tid=lambda n: np.polyval(f,np.asarray(n,float)+k-x0)+np.interp(np.asarray(n,float)+k,kx,ky)      # sampelnummer -> ms när samplet är fångat
    x=np.fromfile(d+'/latens.bin.ljud','<i2').astype(float)/32768
    F=open(d+'/latens.bin.ramar','rb').read(); n=h['F']; rad=np.frombuffer(F[:n*8],'<f8').astype(int); U=np.frombuffer(F[n*8:n*8+n*h['RL']],np.uint8).reshape(n,h['RL'])
    T=a.las_spar(d+'/spar.txt'); w=M['R'][rad,5]; i=np.searchsorted(T['ram'],w); ok=i<len(T['ram']); las=T['ram'][np.minimum(i,len(T['ram'])-1)]; j=np.searchsorted(T['brk'],las); ok&=(j<len(T['brk']))&(las-w<50)
    ute=np.where(ok,T['brk'][np.minimum(j,len(T['brk'])-1)]+2.972,np.nan)
    return M,h,tid,x,U,w,ute
if __name__=='__main__':
    d=sys.argv[1]; lam=json.load(open(sys.argv[2],encoding='utf-8')); M,h,tid,x,U,w,ute=ladda(d)
    on=hitta(x); s=np.array([v[0] for v in on]); s50=np.array([v[1] for v in on]); t=tid(s+h['j0']); t50=tid(s50+h['j0'])
    Hh=M['H']; nr=np.abs(Hh[:,2])%2**32; k=Hh[:,2]<0; kn=nr[k]*128; tk=tid(kn)                                # kickflaggans hopp är komplett
    ktR=np.searchsorted(w,Hh[k,1]); g=ktR<len(w); kute=np.where(g,ute[np.minimum(ktR,len(w)-1)],np.nan)
    print(f'{len(x)/48000:.0f} s ljud, {len(s)} kraftiga starter, {k.sum()} kickflaggor, {len(w)} ramar'); R={}
    i=np.searchsorted(tk,t-2); ok=(i>0)&(i<len(tk)); lag=np.full(len(t),np.nan); lag[ok]=tk[i[ok]]-t[ok]; pr=np.full(len(t),np.nan); pr[ok]=t[ok]-tk[i[ok]-1]; tot=np.full(len(t),np.nan); tot[ok]=kute[i[ok]]-t[ok]
    for g_ in (20,30,50): print(f'  flagga inom {g_} ms från början: {np.mean(lag[ok]<g_)*100:.0f} %')
    r=ok&(pr>335); n20=ok&(lag<20); print('  detektorn redo:',r.sum(),'igenkänning ms',q(lag[r]),'till ute',q(tot[r])); print('  alla flaggor inom 20 ms:',n20.sum(),'igenkänning',q(lag[n20]),'till ute',q(tot[n20&np.isfinite(tot)]),'från 50 % av stöten',q((tot-(t50-t))[n20&np.isfinite(tot)]))
    m=np.isfinite(ute); lj=np.zeros(len(U))
    for L in lam: 
        c=[L['address']-1+i for i,r_ in enumerate(L['roles']) if r_ in ('r','g','b','w')]; dim=[L['address']-1+i for i,r_ in enumerate(L['roles']) if r_=='dim']
        v=U[:,c].astype(float).sum(1); lj+=v*(U[:,dim[0]]/255 if dim else 1)
    lj/=len(lam)*2.55; o0=np.nanmin(ute); T=np.arange(o0,np.nanmax(ute),1.0); Y=lj[m][np.clip(np.searchsorted(ute[m],T,'right')-1,0,m.sum()-1)]
    def runt(tt,a0=-200,b0=300): ii=(tt-o0).astype(int); ii=ii[(ii+a0>0)&(ii+b0<len(Y))]; return Y[ii[:,None]+np.arange(a0,b0)],ii
    W,ii=runt(t); rng=np.random.default_rng(2); Wb,_=runt(o0+200+rng.random(4000)*(len(Y)-600)); me,mb=W.mean(0),Wb.mean(0); x_=np.arange(-200,300)
    print('  medelljus: topp vid',int(x_[np.argmax(me)]),'ms; -200..300 var 20 ms:',np.round(me[::20],1)); print('  slumpade tider:',np.round(mb[::50],1))
    # ljusets egna slag: stigning per ram-fönster, närmaste topp till varje start
    from numpy.lib.stride_tricks import sliding_window_view as sw
    st=[];tp=[]
    for wv in W:
        z=wv[80:350]; p=int(np.argmax(z)); lo=int(np.argmin(z[max(0,p-120):p+1]))+max(0,p-120); amp=z[p]-z[lo]
        if amp<15: continue
        tp.append(p-120); st.append(lo+int(np.argmax(z[lo:p+1]>=z[lo]+.5*amp))-120)
    print(f'  starter med tydlig ljuspuls: {len(tp)} av {len(W)}; toppens läge',q(tp),'; halvvägs upp',q(st))
    np.savez(d+'/kickljus.npz',me=me,mb=mb,x=x_,lag=lag,tot=tot,pr=pr,tp=tp,st=st)
