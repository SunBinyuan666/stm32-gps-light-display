# 随机抽查：画面所用数据（board.json / flow.json）对照原始坐标文件与 Gerber。固定种子，可复现。
import csv,io,glob,json,random,re
R=random.Random(20261228);b=json.load(open('app/public/board.json',encoding='utf8'));F=json.load(open('app/public/flow.json'))
raw=open(glob.glob('source_copy/PickAndPlace*.csv')[0],'rb').read().decode('utf-16')
C={r['Designator']:r for r in csv.DictReader(io.StringIO(raw),delimiter='\t')}
mil=lambda s:float(s.replace('mil',''))*.0254 if 'mil' in s else float(re.sub('[a-z]','',s))
parts={p['ref']:p for p in b['parts']};ok=0
for r in R.sample([k for k in parts if not k.startswith('SCREW')],8)+['U4','CN2']:
    p,c=parts[r],C[r];d=max(min(abs(p['x']-mil(c[k+' X'])) for k in('Mid','Ref')),min(abs(p['y']-mil(c[k+' Y'])) for k in('Mid','Ref')));dr=abs((p['rot']-float(c['Rotation'])+180)%360-180)
    good=d<.02 and dr<.1;ok+=good;print(('一致' if good else '不一致'),r,f"画面({p['x']:.2f},{p['y']:.2f},{p['rot']:.0f}°) 坐标文件({mil(c['Mid X']):.2f},{mil(c['Mid Y']):.2f},{float(c['Rotation']):.0f}°) 型号 {c['Device']}")
def segs(fn):
    S=[];cur=(0,0);ap=None;aps={};reg=False
    for l in open('source_copy/gerber/'+fn,encoding='utf8',errors='replace'):
        l=l.strip();m=re.match(r'%ADD(\d+)C,([\d.]+)\*',l)
        if m:aps[int(m[1])]=float(m[2])
        m=re.match(r'(?:G54)?D(\d\d+)\*',l)
        if m:ap=int(m[1])
        if l.startswith('G36'):reg=True
        if l.startswith('G37'):reg=False
        m=re.match(r'(G0[123])?(?:X(-?\d+))?(?:Y(-?\d+))?(?:I-?\d+)?(?:J-?\d+)?D0([123])\*',l)
        if m:
            p=(int(m[2])/1e5 if m[2] else cur[0],int(m[3])/1e5 if m[3] else cur[1])
            if m[4]=='1' and not reg and m[1] not in('G02','G03'):S.append((cur,p,aps.get(ap)))
            cur=p
    return S
G=[segs('Gerber_TopLayer.GTL'),segs('Gerber_BottomLayer.GBL')]
def hit(s): # 端点都落在同一条同宽 Gerber 线段上（画面数据会在 T 形接点处把一条线分成两段）
    def on(p,a,c):
        L=max(((c[0]-a[0])**2+(c[1]-a[1])**2)**.5,1e-9);u=((p[0]-a[0])*(c[0]-a[0])+(p[1]-a[1])*(c[1]-a[1]))/L;v=abs((p[0]-a[0])*(c[1]-a[1])-(p[1]-a[1])*(c[0]-a[0]))/L
        return v<.03 and -.03<u<L+.03
    return any(w and abs(w-s[1])<.01 and on(s[2:4],a,c) and on(s[4:6],a,c) for a,c,w in G[int(s[0])])
for n in ['GPS_TXD','SPI_SDA','+3V3']+R.sample([k for k in F if not k.startswith('$')and k not in('GPS_TXD','SPI_SDA','+3V3')],3):
    S=F[n]['s'];h=sum(hit(s) for s in S);print(('一致' if h==len(S) else '有差异'),n,f'{h}/{len(S)} 段的坐标、线宽、层与 Gerber 相同，线宽 {sorted({s[1] for s in S})} mm，层 {sorted({["顶","底"][int(s[0])] for s in S})}')
T=[(n,s) for n in F for s in F[n]['s']];h=sum(hit(s) for n,s in T);print(f'全部信号与电源走线：{h}/{len(T)} 段一致')
print('器件',len([k for k in parts if not k.startswith('SCREW')]),'螺丝孔',len([k for k in parts if k.startswith('SCREW')]),'孔',len(b['holes']))
