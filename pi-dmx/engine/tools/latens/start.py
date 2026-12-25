"""Kickens början i råljudet, hittad i efterhand och oberoende av analysatorn. Energin i basen (<400 Hz, linjär fas) efter t mot före t: största hoppet = början.
hitta(x) -> [(sampel där ljudet börjar, sampel vid 50 % av stöten, hopp i dB)]"""
import numpy as np
fs=48000
def hitta(x,db=7.0,eft=.008,fore=.016):
    m=241; w=np.hanning(m); t=(np.arange(m)-120)/fs; h=w*np.sinc(2*400*t); h/=h.sum(); y=np.convolve(x,h,'same')
    c=np.concatenate([[0],np.cumsum(y*y)]); n=len(y); a,b=int(eft*fs),int(fore*fs); i=np.arange(b,n-int(.04*fs),12)
    E=(c[i+a]-c[i])/a; P=(c[i]-c[i-b])/b; golv=np.percentile(E,20)*.01+1e-9; r=10*np.log10((E+golv)/(P+golv))
    E30=(c[i+int(.03*fs)]-c[i])/(.03*fs); stark=E30>np.percentile(E30,75)
    ut=[]; k=np.where((r>db)&stark)[0]; j=0
    while j<len(k):
        e=j
        while e+1<len(k) and i[k[e+1]]-i[k[j]]<.12*fs: e+=1
        s=k[j:e+1]; p=s[np.argmax(r[s])]; s0=i[p]; seg=np.maximum.accumulate(np.abs(y[s0:s0+int(.03*fs)])); f50=s0+int(np.argmax(seg>=.5*seg[-1])); ut.append((int(s0),f50,float(r[p]))); j=e+1
    return ut
def las(p):
    import wave
    with wave.open(p) as w: assert w.getnchannels()==1; return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768
