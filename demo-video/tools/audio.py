# 原创配乐与音效合成（NumPy + SciPy），时间点取自与画面共用的 cues.json。用法：audio.py sample out.wav
import json,sys,numpy as np,subprocess,re,os
from scipy.signal import butter,sosfilt,resample_poly,fftconvolve
from scipy.io import wavfile
H=os.path.dirname(os.path.abspath(__file__));name,out=sys.argv[1:3];Q=json.load(open(H+'/../app/src/cues.json',encoding='utf8'))[name]
SR=48000;D=Q['dur'];N=int(SR*D);B=60/Q['bpm'];rng=np.random.default_rng(7)
dry=np.zeros((N+SR*4,2));wet=np.zeros_like(dry)
f=lambda m:440*2**((m-69)/12)
def put(x,t,g=1,pan=0,send=.2):
    i=int(round(t*SR))
    if i<0:x=x[-i:];i=0
    x=x[:len(dry)-i];s=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*g;dry[i:i+len(x)]+=s;wet[i:i+len(x)]+=s*send
def flt(x,lo=None,hi=None,o=2):
    if lo:x=sosfilt(butter(o,lo,'high',fs=SR,output='sos'),x)
    if hi:x=sosfilt(butter(o,hi,'low',fs=SR,output='sos'),x)
    return x
T=lambda d:np.arange(int(d*SR))/SR
def env(t,a,d,r=.02):return np.minimum(t/a,1)*np.exp(-np.maximum(t-a,0)/d)*np.minimum((t[-1]-t)/r+1e-9,1)
def kick():t=T(.42);return np.sin(2*np.pi*(46*t+ (118-46)*.035*(1-np.exp(-t/.035))))*env(t,.002,.13)+flt(rng.standard_normal(len(t)),1500,6000)*np.exp(-t/.004)*.12
def hat(d=.03):t=T(.12);return flt(rng.standard_normal(len(t)),7500)*env(t,.001,d)
def clap():t=T(.25);n=flt(rng.standard_normal(len(t)),900,5200);return n*(np.exp(-t/.07)+.6*np.exp(-np.abs(t-.012)/.004))*np.minimum(t/.001,1)
def pluck(m,d=.5):
    t=T(d+.3);w=f(m);return sum(np.sin(2*np.pi*w*k*t+.3*k)/k**1.5*np.exp(-t*k*1.1/d*2) for k in range(1,7))*env(t,.003,d)
def bass(m,d):t=T(d);w=f(m);return np.tanh(1.6*(np.sin(2*np.pi*w*t)+.35*np.sin(4*np.pi*w*t)))*np.minimum(t/.008,1)*np.minimum((d-t)/.04,1)*np.exp(-t/1.2)
def pad(ms,d):
    t=T(d);x=0
    for m in ms:
        for c in(-6,0,7):
            w=f(m)*2**(c/1200);p=rng.random();x=x+2*((w*t+p)%1)-1
    x=flt(x,120,900+0*t[0],2)/len(ms);return x*np.minimum(t/.5,1)*np.minimum((d-t)/.6,1)
def whoosh(d,up=True):
    t=T(d);n=rng.standard_normal(len(t));x=t/d;a=flt(n,250,900);b=flt(n,1200,4500);k=x if up else 1-x;return (a*(1-k)+b*k)*np.sin(np.pi*x)**2*.7
def tick(m):t=T(.18);return (np.sin(2*np.pi*f(m)*t)*np.exp(-t/.03)+.5*np.sin(2*np.pi*f(m)*2.76*t)*np.exp(-t/.012)+flt(rng.standard_normal(len(t)),2500)*np.exp(-t/.003)*.5)*np.minimum(t/.0008,1)
def thud():t=T(.3);return np.sin(2*np.pi*(70*t+40*.02*(1-np.exp(-t/.02))))*env(t,.002,.07)
CH=[([50,57,60,65],38),([46,53,57,62],34),([53,57,60,64],41),([48,55,60,64],36)]
CHB=[([53,60,65,69],41),([48,55,60,64],36),([50,57,62,65],38),([46,53,58,62],34)] # 朋友圈版：另一组和弦与切分节奏
def beep(d=.12):t=T(d);w=2700;return (np.sin(2*np.pi*w*t)+.35*np.sin(6*np.pi*w*t)+.12*np.sin(10*np.pi*w*t))*np.minimum(t/.003,1)*np.minimum((d-t)/.006,1)
def film():
    last=Q['last'];sec=Q['sections'];K=Q.get('key',0);isB=name=='b';ch=CHB if isB else CH
    def lv(t):
        for x,y,l in sec:
            if x-1e-6<=t<y-1e-6:return l
        return 0
    for b in range(int(np.ceil(D/(4*B)))):
        t0=b*4*B;ms,r=ch[b%4];ms=[m+K for m in ms];r+=K-(12 if r+K>43 else 0);ln=min(4*B+.5,D-t0+.6);L0=lv(t0+.01);put(pad(ms,ln),t0,.17 if L0>=0 else .10,0,.5)
        for e in range(16 if isB else 8):
            st=B/4 if isB else B/2;t=t0+e*st;l=lv(t)
            if t>=last-1e-6:break
            if isB:
                pat={0:0,3:2,6:1,8:3,11:2,14:1}
                if e in pat and l>=1:put(pluck(ms[pat[e]]+12+(12 if e in(6,14) else 0),.26),t,.16,(-1)**e*.3+.05,.4)
                if l>=2 and e%4==0:put(kick(),t,.64,0,.03)
                if l>=2 and e%4==2:put(hat(),t,.11,.2,.1)
                if l>=3 and e%2==1:put(hat(.015),t,.045,-.25,.1)
                if l>=3 and e in(4,12):put(clap(),t,.13,0,.25)
                if l>=2 and e in(0,3,6,10):put(bass(r,.3),t,.27,0,.02)
                if l==1 and e==0:put(kick(),t,.45,0,.05)
            else:
                q=[[0,2,1,3,2,0,3,1],[2,0,3,1,0,2,1,3],[0,3,2,1,3,2,0,1]][(b//8)%3][e]
                if l>=0 and not(l==1 and e%2 and b%2):put(pluck(ms[q]+12+(12 if e==6 else 0),.32),t,[.12,.13,.155,.17][l],(-1)**e*.35,.45)
                if l>=2 and e%2==0 or l==1 and e%4==0:put(kick(),t,.6 if l>1 else .5,0,.03)
                if l>=2 and e%2:put(hat(),t,.09,.2,.1)
                if l>=3 and e in(2,6):put(clap(),t,.115,0,.25)
                if l>=1 and e in((0,3,6) if l>1 else (0,)):put(bass(r,.42 if e else .6),t,.26,0,.02)
                if l==0 and e==0:put(kick(),t,.4,0,.05)
    for ev in Q['ev']:
        t,k=ev[:2];v=ev[2] if len(ev)>2 else None;p=.35*np.sin(t*1.7)
        if k=='rise':
            for i in range(6):put(tick(86+[0,3,7,10,12,15][i]),t+.02+i*.25,.05,-.5+i*.2,.6)
        elif k=='whoosh':put(whoosh(v),t,.24,p,.35)
        elif k=='plug':put(thud(),t,.45,-.2,.15);put(tick(76),t,.12,-.2,.4)
        elif k=='on':put(tick(88),t,.14,-.2,.7);put(tick(93),t+.0625,.12,-.1,.7)
        elif k=='tick':put(tick(v),t,.15,p,.5)
        elif k=='land':put(thud(),t,.36,0,.1);[put(tick(79+3*(v%4)+j*5),t+j*.03,.11,-.5+.33*j,.35) for j in range(4)]
        elif k=='run':[put(tick(84+[0,3,7,10,12,15][i]),t+i*B/4,.055,-.5+.2*i,.6) for i in range(6)]
        elif k=='buzz':put(beep(v),t,.2,-.1,.12)
        elif k=='key':put(thud(),t,.2,.1,.05);put(flt(rng.standard_normal(int(.03*SR)),1800,7000)*np.exp(-T(.03)/.006),t,.16,.1,.15)
        elif k=='type':
            r2=np.random.default_rng(int(t*10));u=0.
            while u<v:put(flt(r2.standard_normal(int(.02*SR)),2500,9000)*np.exp(-T(.02)/.004),t+u,.05+.03*r2.random(),-.45+.3*r2.random(),.12);u+=[.0625,.125][int(r2.random()<.3)]
        elif k=='beep':put(beep(),t,.22,-.1,.12);put(beep(),t+.22,.22,-.1,.12)
    for k,m in enumerate([62,69,74,77,81]):put(pluck(m+K,1.3),last+k*.012,.15,-.4+.2*k,.7)
    put(kick(),last,.6,0,.1);put(bass(38+K-(12 if K>5 else 0),.9),last,.25)
if 'sections' in Q:film()
else:
    bars=int(np.ceil(D/(4*B)))
    for b in range(bars):
        t0=b*4*B;ms,r=CH[b%4];ln=min(4*B+.5,D-t0+.6);put(pad(ms,ln),t0,.16,0,.5)
        full=t0+1e-6>=4*B*1.5 or Q['pull']<=0;last=Q['last']
        for e in range(8):
            t=t0+e*B/2
            if t>=last-1e-6:break
            q=[0,2,1,3,2,0,3,1][e];put(pluck(ms[q]+12+(12 if e==6 else 0),.32),t,.13 if t<Q['pull'] else .17,(-1)**e*.35,.45)
            inmid=Q['lift']-.01<=t<Q['drop']-.01
            if t>=Q['pull']-1e-6:
                if e%2==0 and not(inmid and e%4):put(kick(),t,.62,0,.03)
                if e%2 and not inmid:put(hat(),t,.10,.2,.1)
                if e in(2,6) and not inmid and t>=Q['title']:put(clap(),t,.12,0,.25)
                if e in(0,3,6):put(bass(r,.42 if e else .6),t,.26,0,.02)
            elif e in(0,):put(kick(),t,.4,0,.05)
    # 动作音效：与画面同一时间点
    for i in range(6):put(tick(86+[0,3,7,10,12,15][i]),.02+i*.25,.05,-.5+i*.2,.6)
    put(whoosh(1.5),Q['pull']-.1,.28,0,.3)
    if 'plug' in Q:put(thud(),Q['plug'],.45,-.2,.15);put(tick(76),Q['plug'],.12,-.2,.4);put(tick(88),Q['on'],.14,-.2,.7);put(tick(93),Q['on']+.0625,.12,-.1,.7)
    put(whoosh(1.3),Q['lift'],.22,-.2,.4)
    for i,t in enumerate(Q['mods']):put(tick(74+[0,3,5,10][i]),t,.16,-.45+.3*i,.5)
    put(whoosh(1.2,False),Q['drop'],.24,.2,.4)
    for i,t in enumerate(Q['waves']):put(thud(),t,.4,0,.1);[put(tick(79+3*i+k*5),t+k*.03,.13,-.5+.33*k,.35) for k in range(4)]
    put(whoosh(1.2),Q['explode']-.1,.3,0,.4)
    for k,m in enumerate([62,69,74,77,81]):put(pluck(m,1.1),Q['last']+k*.012,.15,-.4+.2*k,.7)
    put(kick(),Q['last'],.6,0,.1);put(bass(38,.9),Q['last'],.25)

t=T(1.7);ir=np.stack([flt(rng.standard_normal(len(t)),250,6500)*np.exp(-t/.38) for _ in(0,1)],1);ir/=np.sqrt((ir**2).sum(0))
w=np.stack([fftconvolve(wet[:,c],ir[:,c])[:len(dry)] for c in(0,1)],1)
x=(dry+.75*w)[:N];x=flt(x.T,28).T if False else x
fade=np.ones(N);k=int(.75*SR);fade[-k:]=np.cos(np.linspace(0,np.pi/2,k))**1.5;x*=fade[:,None]
def loud(p):
    e=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True,encoding='utf8',errors='replace').stderr.split('Summary')[-1]
    return float(re.search(r'I:\s*(-?[\d.]+)',e)[1]),float(re.search(r'Peak:\s*(-?[\d.]+)',e)[1])
def lim(x,c=10**(-2.2/20)): # 4 倍过采样前视限幅
    from scipy.ndimage import minimum_filter1d,uniform_filter1d
    p=np.abs(resample_poly(x,4,1,axis=0)).max(1)[:4*len(x)].reshape(-1,4).max(1);g=np.minimum(1,c/np.maximum(p,1e-9));g=uniform_filter1d(minimum_filter1d(g,481),241);return x*g[:,None]
g=1.
for _ in range(5):
    y=lim(x*g);wavfile.write(out,SR,(np.clip(y,-1,1)*32767).astype(np.int16));I,P=loud(out);g*=10**((-16-I)/20)
    if abs(I+16)<.1:break
print('响度',I,'LUFS 真峰值',P,'dBTP')
