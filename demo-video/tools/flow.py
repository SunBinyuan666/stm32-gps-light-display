"""把每个网络的真实走线排成“离信号源的距离”，供光点沿线流动 -> app/public/flow.json"""
import json,math,heapq
b=json.load(open('app/public/board.json'));pads={}
for n,x,y,net,h in b['pads']:pads.setdefault(net,[]).append((n,x,y))
SRC=['USB1','CN1','R13','CN2','U3','U4','U2']   # 默认信号源优先级
OVR={'GPS_TXD':'R3','+3V3':'U2','GPS_RXD':'U4','GPS_PWR':'U4','GPS_RES':'U4','VBUS':'USB1','VCC':'D1','ADC_GL':'R13','CH340_RXD':'U4','CH340_TXD':'U3','USB_D+':'USB1','USB_D-':'USB1','NRST':'RST1','SW1':'SW1','SW2':'SW2','SW3':'SW3','VBAT':'CN1'}
out={};R=lambda x,y,l:(round(x*20),round(y*20),l)
for net,trs in b['nets'].items():
    if net=='GND':continue   # GND 由铺铜承载，不画流动线
    seg=[]
    for t in trs:
        p=t[2:]
        for i in range(0,len(p)-2,2):
            if math.hypot(p[i+2]-p[i],p[i+3]-p[i+1])>.01:seg.append([t[0],t[1],p[i],p[i+1],p[i+2],p[i+3]])
    ends=[(s[0],s[2],s[3]) for s in seg]+[(s[0],s[4],s[5]) for s in seg]+[(l,h[0],h[1]) for h in b['holes'] if h[5] for l in(0,1)]
    q=[]
    for s in seg:                                   # T 形接点处拆开
        L=math.hypot(s[4]-s[2],s[5]-s[3]);ts={0,1}
        for l,x,y in ends:
            if l!=s[0]:continue
            u=((x-s[2])*(s[4]-s[2])+(y-s[3])*(s[5]-s[3]))/L/L
            if .02<u<.98 and math.hypot(s[2]+u*(s[4]-s[2])-x,s[3]+u*(s[5]-s[3])-y)<.06:ts.add(round(u,4))
        ts=sorted(ts)
        for a,c in zip(ts,ts[1:]):q.append([s[0],s[1]]+[s[2]+a*(s[4]-s[2]),s[3]+a*(s[5]-s[3]),s[2]+c*(s[4]-s[2]),s[3]+c*(s[5]-s[3])])
    if not q:continue
    P=[(l,x,y) for s in q for l,x,y in((s[0],s[2],s[3]),(s[0],s[4],s[5]))];adj=[[] for _ in P]
    for i in range(0,len(P),2):
        L=math.hypot(P[i][1]-P[i+1][1],P[i][2]-P[i+1][2]);adj[i].append((i+1,L));adj[i+1].append((i,L))
    vias=[(h[0],h[1],h[4]) for h in b['holes'] if h[5]]
    for i in range(len(P)):
        for j in range(i+1,len(P)):
            d=math.hypot(P[i][1]-P[j][1],P[i][2]-P[j][2])
            if (P[i][0]==P[j][0] and d<.12) or (d<.5 and any(math.hypot(P[i][1]-v[0],P[i][2]-v[1])<v[2]/2+.15 for v in vias)):adj[i].append((j,d));adj[j].append((i,d))
        for n,x,y in pads.get(net,[]):pass
    for n,x,y in pads.get(net,[]):
        k=[i for i in range(len(P)) if math.hypot(P[i][1]-x,P[i][2]-y)<.8]
        for i in k:
            for j in k:
                if i<j:adj[i].append((j,.3));adj[j].append((i,.3))
    src=OVR.get(net) or next((s for s in SRC if any(p[0].startswith(s+'_') for p in pads.get(net,[]))),None)
    sp=next((p for p in pads.get(net,[]) if src and p[0].startswith(src+'_')),pads.get(net,[('',P[0][1],P[0][2])])[0])
    D=[1e9]*len(P);s0=min(range(len(P)),key=lambda i:math.hypot(P[i][1]-sp[1],P[i][2]-sp[2]));hq=[(0,s0)];D[s0]=0
    while True:
        while hq:
            d,i=heapq.heappop(hq)
            if d>D[i]:continue
            for j,w in adj[i]:
                if d+w<D[j]-1e-9:D[j]=d+w;heapq.heappush(hq,(D[j],j))
        rest=[i for i in range(len(P)) if D[i]>1e8]
        if not rest:break                          # 经铺铜相连的分段：按最近距离接上
        done=[i for i in range(len(P)) if D[i]<1e8];g,i,j=min((math.hypot(P[i][1]-P[j][1],P[i][2]-P[j][2]),i,j) for i in done for j in rest);D[j]=D[i]+g;hq=[(D[j],j)]
    out[net]=dict(src=sp[0],len=round(max(D),2),s=[[s[0],s[1]]+[round(v,3) for v in s[2:]]+[round(D[2*i],3),round(D[2*i+1],3)] for i,s in enumerate(q)])
json.dump(out,open('app/public/flow.json','w'),separators=(',',':'))
print(len(out),{k:(v['src'],v['len'],len(v['s'])) for k,v in list(out.items())})
print('飞针网络数',len({p[3] for p in b['pads'] if p[3]}))
