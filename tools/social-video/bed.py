import numpy as np, sys, wave
SR=44100
def env(n,a,d,s,r,sus=0.7):
    # Build the four stages, then fit them to n. A note cut short by the end of the
    # buffer keeps its shape instead of overrunning the slice.
    if n <= 0: return np.zeros(0)
    A=int(a*SR); D=int(d*SR); R=int(r*SR)
    if A+D+R > n:                      # no room for the full shape: scale it down
        k=n/float(A+D+R) if (A+D+R) else 0
        A=int(A*k); D=int(D*k); R=n-A-D
    S=max(0,n-A-D-R)
    e=np.concatenate([
        np.linspace(0,1,A) if A else np.zeros(0),
        np.linspace(1,sus,D) if D else np.zeros(0),
        np.full(S,sus),
        np.linspace(sus,0,R) if R else np.zeros(0)])
    if len(e)<n: e=np.concatenate([e,np.zeros(n-len(e))])
    return e[:n]
def pluck(f,n,decay=3.5):
    # Karplus-Strong, corrected fractional delay
    N=SR/f; L=int(N-.5); fr=N-.5-L
    buf=list(np.random.default_rng(int(f*7)%9999).uniform(-1,1,L+1))
    out=np.zeros(n); prev=0.0; g=np.exp(-1/(decay*f/10))
    for i in range(n):
        v=buf[0]
        nxt=(1-fr)*buf[1 if len(buf)>1 else 0]+fr*v
        y=0.5*(v+prev)*0.996; prev=v
        buf.pop(0); buf.append(y)
        out[i]=nxt
    return out*env(n,0.002,0.05,0,0.2,0.6)
def pad(fs,n,detune=0.3):
    t=np.arange(n)/SR; o=np.zeros(n)
    for f in fs:
        for k,amp in ((1,1.0),(2,0.22),(3,0.09)):
            o+=amp*np.sin(2*np.pi*f*k*t+np.random.default_rng(int(f*k)).uniform(0,6))
            o+=amp*0.7*np.sin(2*np.pi*(f*k+detune)*t)
    o/=len(fs)*3
    # slow breathing filter via amplitude
    lfo=0.72+0.28*np.sin(2*np.pi*t/9.0)
    return o*lfo
def lp(x,cut=2600):
    # one-pole lowpass
    a=np.exp(-2*np.pi*cut/SR); y=np.zeros_like(x); p=0.0
    for i in range(len(x)): p=(1-a)*x[i]+a*p; y[i]=p
    return y
def make(seconds,key=0,seed=1):
    n=int(seconds*SR)+SR
    rng=np.random.default_rng(seed)
    base=[55.0,65.41,73.42,82.41,87.31][key%5]  # A1-ish roots
    # chord cycle, open fifths and ninths - no strong tonality
    cyc=[[1,1.5,2.25],[1.1892,1.7818,2.6730],[0.8909,1.3348,2.0],[1.0,1.5,2.0]]
    out=np.zeros(n)
    bar=8.0
    for i in range(int(seconds/bar)+2):
        ch=cyc[i%len(cyc)]
        seg=int(bar*SR)+SR//2
        s=int(i*bar*SR)
        if s>=n: break
        p=pad([base*c for c in ch],min(seg,n-s))
        out[s:s+len(p)]+=p*0.5
        # a single soft pluck high above, every other bar
        if i%2==0:
            f=base*ch[rng.integers(0,3)]*8
            pl=pluck(f,min(int(2.2*SR),n-s))
            out[s:s+len(pl)]+=pl*0.10
    out=lp(out,2400)
    # gentle high shelf removal of mud
    out=out-lp(out,90)*0.8
    out=out[:int(seconds*SR)]
    # fades
    f=min(int(1.5*SR), len(out)//2)   # a short bed still fades, just faster
    if f: out[:f]*=np.linspace(0,1,f); out[-f:]*=np.linspace(1,0,f)
    m=np.max(np.abs(out))+1e-9
    return (out/m*0.25)
if __name__=='__main__':
    secs=float(sys.argv[1]); path=sys.argv[2]; key=int(sys.argv[3]) if len(sys.argv)>3 else 0
    a=make(secs,key,seed=key+1)
    st=np.stack([a,np.roll(a,220)],1)  # slight width
    w=wave.open(path,'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(st,-1,1)*32767).astype('<i2').tobytes()); w.close()
    print('wrote',path,round(secs,2),'s')
