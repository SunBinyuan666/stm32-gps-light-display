import re,sys,json,collections
sys.path.insert(0,'tools'); import epru
G='source_copy/gerber/'
docs=epru.load(epru.NEW)
pcb=[d for d in docs if d['h']['docType']=='PCB'][0]['r']
OX,OY=155,81.4961; mm=lambda x,y:(round((x-OX)*.0254,2),round((y-OY)*.0254,2))
def gsegs(fn):
    S=set();cur=(0,0);ap=None;aps={};reg=False
    for l in open(G+fn,encoding='utf8',errors='replace'):
        l=l.strip()
        m=re.match(r'%ADD(\d+)C,([\d.]+)\*',l)
        if m: aps[int(m[1])]=float(m[2])
        m=re.match(r'G54D(\d+)\*',l) or re.match(r'D(\d\d+)\*',l)
        if m: ap=int(m[1])
        if l.startswith('G36'):reg=True
        if l.startswith('G37'):reg=False
        m=re.match(r'(G0[123])?(?:X(-?\d+))?(?:Y(-?\d+))?(?:I-?\d+)?(?:J-?\d+)?D0([123])\*',l)
        if m:
            p=(int(m[2])/1e5 if m[2] else cur[0], int(m[3])/1e5 if m[3] else cur[1])
            if m[4]=='1' and not reg and m[1]!='G02' and m[1]!='G03':
                a,b=[(round(q[0],2),round(q[1],2)) for q in (cur,p)]
                S.add((min(a,b),max(a,b)))
            cur=p
    return S
for lay,fn in ((1,'Gerber_TopLayer.GTL'),(2,'Gerber_BottomLayer.GBL')):
    P={}
    for a,b in pcb:
        if a['type']=='LINE' and b['layerId']==lay:
            p,q=mm(b['startX'],b['startY']),mm(b['endX'],b['endY'])
            P[(min(p,q),max(p,q))]=b
    S=gsegs(fn)
    near=lambda s,T:any(all(abs(s[i][j]-t[i][j])<.03 for i in(0,1) for j in (0,1)) for t in T)
    miss=[s for s in P if not near(s,S)]
    extra=[s for s in S if not near(s,P)]
    print(fn,'pcb',len(P),'gerber',len(S),'not in gerber',len(miss),'extra',len(extra)); print(miss[:8],extra[:8])
    print(collections.Counter(b['netName'] for k,b in P.items() if k in miss))
v=[b for a,b in pcb if a['type']=='VIA']; hits=set(re.findall(r'X([\d.]+)Y([\d.]+)',open(G+'Drill_PTH_Through_Via.DRL').read()))
h=[(float(x),float(y)) for x,y in hits]
print('vias',len(v),'drill',len(h),'unmatched',sum(1 for b in v if not any(abs(mm(b['centerX'],b['centerY'])[0]-x)<.03 and abs(mm(b['centerX'],b['centerY'])[1]-y)<.03 for x,y in h)))
w=collections.defaultdict(collections.Counter)
for a,b in pcb:
    if a['type']=='LINE' and b['layerId'] in (1,2) and b['netName']: w[b['netName']][round(b['width'],1)]+=1
for n,c in w.items(): print(n,dict(c),end='; ')
print('\nVIA nets',collections.Counter(b['netName'] for b in v))
