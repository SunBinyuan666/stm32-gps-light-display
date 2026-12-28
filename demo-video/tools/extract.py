"""Gerber + 钻孔 + 飞针网表 + 坐标文件 -> app/public/board.json (单位 mm, 原点=板左下角)"""
import re,json,math,csv,io,sys,time
import numpy as np
from shapely.geometry import Polygon,Point,LineString,box,MultiPolygon
from shapely.ops import unary_union,polygonize
from shapely import affinity,STRtree
G='source_copy/gerber/'
def arc(p,q,c,cw,n=None):
    a0=math.atan2(p[1]-c[1],p[0]-c[0]);a1=math.atan2(q[1]-c[1],q[0]-c[0]);r=math.hypot(p[0]-c[0],p[1]-c[1])
    if cw and a1>=a0-1e-9:a1-=2*math.pi
    if not cw and a1<=a0+1e-9:a1+=2*math.pi
    n=max(3,int(abs(a1-a0)*max(r,.3)/.05)+2);n=min(n,96)
    return [(c[0]+r*math.cos(a0+(a1-a0)*i/n),c[1]+r*math.sin(a0+(a1-a0)*i/n)) for i in range(1,n)]+[q]
def apshape(kind,v):
    if kind=='C':return Point(0,0).buffer(v[0]/2,24)
    if kind=='R':return box(-v[0]/2,-v[1]/2,v[0]/2,v[1]/2)
    if kind=='O':
        w,h=v[:2]
        if abs(w-h)<1e-6:return Point(0,0).buffer(w/2,24)
        return (LineString([(-(w-h)/2,0),((w-h)/2,0)]).buffer(h/2,12) if w>h else LineString([(0,-(h-w)/2),(0,(h-w)/2)]).buffer(w/2,12))
    if kind=='RoundRect':
        r=v[0];pts=[(v[1],v[2]),(v[3],v[4]),(-v[1],-v[2]),(-v[3],-v[4])];return Polygon(pts).convex_hull.buffer(r,8)
    raise Exception(kind)
def parse(fn):
    txt=open(G+fn,encoding='utf8',errors='replace').read()
    aps={};ap=None;cur=(0.,0.);mode='G01';reg=False;pol='D';ops=[];cont=[];conts=[]
    for l in txt.split('\n'):
        l=l.strip()
        if l.startswith('G04') or not l:continue
        m=re.match(r'%ADD(\d+)([A-Za-z]+),([\d.X-]+)\*%',l)
        if m:aps[int(m[1])]=(m[2],[float(x) for x in m[3].split('X')]);continue
        if l.startswith('%LP'):pol=l[3];continue
        m=re.match(r'(?:G54)?D(\d\d+)\*',l)
        if m:ap=int(m[1]);continue
        if l=='G36*':reg=True;conts=[];cont=[];continue
        if l=='G37*':
            if len(cont)>2:conts.append(cont)
            g=None
            for c in conts:
                p=Polygon(c)
                if not p.is_valid:p=p.buffer(0)
                g=p if g is None else g.symmetric_difference(p)
            ops.append(('region',g,pol,None));reg=False;continue
        m=re.match(r'(G0?[123])?(?:X(-?\d+))?(?:Y(-?\d+))?(?:I(-?\d+))?(?:J(-?\d+))?(?:D0?([123]))?\*',l)
        if not m or m[0]=='*':continue
        if m[1]:mode='G0'+m[1][-1]
        if not(m[2] or m[3]) and not m[6]:continue
        p=(int(m[2])/1e5 if m[2] else cur[0],int(m[3])/1e5 if m[3] else cur[1])
        d=m[6] or '1'
        if d=='1':
            pts=[p] if mode=='G01' else arc(cur,p,(cur[0]+int(m[4] or 0)/1e5,cur[1]+int(m[5] or 0)/1e5),mode=='G02')
            if reg:cont+=pts
            else:ops.append(('stroke',[cur]+pts,pol,aps[ap]))
        elif d=='2':
            if reg:
                if len(cont)>2:conts.append(cont)
                cont=[p]
        else:ops.append(('flash',p,pol,aps[ap]))
        cur=p
    return ops
def geom(op):
    k,g,pol,ap=op
    if k=='region':return g
    if k=='flash':return affinity.translate(apshape(*ap),*g)
    w=ap[1][0]
    return LineString(g).buffer(w/2,8) if len(g)>1 and any(q!=g[0] for q in g) else Point(g[0]).buffer(w/2,12)
def compose(ops):
    res=None;batch=[];pol='D'
    def flush():
        nonlocal res,batch
        if not batch:return
        u=unary_union(batch);res=(u if pol=='D' else Polygon()) if res is None else (res.union(u) if pol=='D' else res.difference(u));batch=[]
    for o in ops:
        if o[2]!=pol:flush();pol=o[2]
        g=geom(o)
        if g is not None and not g.is_empty:batch.append(g)
    flush();return res
def polys(g,tol=.004):
    g=g.simplify(tol)
    L=[g] if g.geom_type=='Polygon' else [p for p in getattr(g,'geoms',[]) if p.geom_type=='Polygon']
    r=lambda c:[round(v,3) for xy in list(c)[:-1] for v in xy]
    return [[r(p.exterior.coords)]+[r(i.coords) for i in p.interiors if Polygon(i).area>.0008] for p in L if p.area>.0008]
if __name__=='__main__':
    t0=time.time();out={}
    top,bot=parse('Gerber_TopLayer.GTL'),parse('Gerber_BottomLayer.GBL')
    # drills
    holes=[]
    for fn,pl in(('Drill_PTH_Through.DRL',1),('Drill_NPTH_Through.DRL',0)):
        T={};t=None
        for l in open(G+fn):
            m=re.match(r'T(\d+)C([\d.]+)',l)
            if m:T[m[1]]=float(m[2]);continue
            m=re.match(r'T(\d+)',l)
            if m:t=m[1];continue
            m=re.match(r'X([\d.]+)Y([\d.]+)(?:G85X([\d.]+)Y([\d.]+))?',l)
            if m:
                x,y=float(m[1]),float(m[2]);x2,y2=(float(m[3]),float(m[4])) if m[3] else (x,y)
                holes.append([x,y,x2,y2,T[t],pl])
    hg=unary_union([(LineString([h[:2],h[2:4]]) if h[0]!=h[2] or h[1]!=h[3] else Point(h[:2])).buffer(h[4]/2,16) for h in holes])
    # nets: union-find on copper primitives, seeded by flying-probe pads
    fp=json.load(open(G+'FlyingProbeTesting.json',encoding='utf8'));MM=.0254
    pads=[dict(zip(fp['pins']['fields'],r)) for r in fp['pins']['rows']]
    items=[]
    for lay,ops in((0,top),(1,bot)):
        for o in ops:items.append((lay,o,geom(o)))
    geos=[i[2] for i in items];par=list(range(len(items)))
    def f(i):
        while par[i]!=i:par[i]=par[par[i]];i=par[i]
        return i
    for lay in(0,1):
        idx=[i for i in range(len(items)) if items[i][0]==lay];tr=STRtree([geos[i] for i in idx])
        a,b=tr.query([geos[i] for i in idx],predicate='intersects')
        for p,q in zip(a,b):
            if p<q:par[f(idx[p])]=f(idx[q])
    tr=[STRtree([geos[i] for i in range(len(items)) if items[i][0]==l]) for l in(0,1)];ix=[[i for i in range(len(items)) if items[i][0]==l] for l in(0,1)]
    for h in holes:
        if not h[5]:continue
        ring=Point(h[0],h[1]).buffer(h[4]/2+.06);S=[ix[l][j] for l in(0,1) for j in tr[l].query(ring,predicate='intersects')]
        for s in S[1:]:par[f(s)]=f(S[0])
    names={};conf=[]
    for p in pads:
        c=Point(p['PIN_X']*MM,p['PIN_Y']*MM)
        ls=(0,1) if p['HOLE_SIZE'] else ((0,) if p['LAYER']=='T' else (1,))
        for l in ls:
            for j in tr[l].query(c.buffer(.05),predicate='intersects'):
                r=f(ix[l][j]);n=p['NET_NAME']
                if n:
                    if names.get(r,n)!=n:conf.append((p['PIN_NAME'],n,names[r]))
                    names[r]=n
    print('网络冲突',len(conf),conf[:6])
    tracks={};un=0
    for i,(lay,o,g) in enumerate(items):
        if o[0]!='stroke':continue
        n=names.get(f(i))
        if not n:un+=1;continue
        tracks.setdefault(n,[]).append([lay,round(o[3][1][0],3)]+[round(v,3) for q in o[1] for v in q])
    print('走线网络',len(tracks),'未识别',un,round(time.time()-t0,1))
    ctop,cbot=unary_union([g for l,o,g in items if l==0]),unary_union([g for l,o,g in items if l==1])
    ctop,cbot=ctop.buffer(0).difference(hg),cbot.buffer(0).difference(hg)
    mt,mb=compose(parse('Gerber_TopSolderMaskLayer.GTS')),compose(parse('Gerber_BottomSolderMaskLayer.GBS'))
    board=Polygon([(3,0),(77,0)]+arc((77,0),(80,3),(77,3),False)+[(80,47)]+arc((80,47),(77,50),(77,47),False)+[(3,50)]+arc((3,50),(0,47),(3,47),False)+[(0,3)]+arc((0,3),(3,0),(3,3),False))
    silk=compose(parse('Gerber_TopSilkscreenLayer.GTO')).buffer(0)
    json.dump(polys(silk),open('build/silk_raw.json','w'))
    PRIV=json.load(open('tools/privacy_boxes.json',encoding='utf8')) if len(sys.argv)<2 else []
    if PRIV:silk=silk.difference(unary_union([box(*b['box']) for b in PRIV]))
    silk=silk.difference(mt).intersection(board)
    out.update(board=polys(board),holes=[[round(v,3) for v in h[:5]]+[h[5]] for h in holes],
      copTopMask=polys(ctop.difference(mt)),copTopBare=polys(ctop.intersection(mt)),copBotMask=polys(cbot.difference(mb)),copBotBare=polys(cbot.intersection(mb)),
      copTop=polys(ctop),copBot=polys(cbot),openTop=polys(mt.difference(ctop).difference(hg)),silk=polys(silk),
      nets=tracks,pads=[[p['PIN_NAME'],round(p['PIN_X']*MM,3),round(p['PIN_Y']*MM,3),p['NET_NAME'],p['HOLE_SIZE']] for p in pads])
    import subprocess
    rows=list(csv.reader(io.StringIO(open([__import__('glob').glob('source_copy/PickAndPlace*')][0][0],encoding='utf-16').read()),delimiter='\t'))
    H=rows[0];mil=lambda s:round(float(s.replace('mil',''))*MM,3)
    out['parts']=[dict(ref=r[0],dev=r[1],fp=r[2],x=mil(r[3]),y=mil(r[4]),rot=float(r[H.index('Rotation')])) for r in rows[1:] if r]
    json.dump(out,open('app/public/board.json','w'),separators=(',',':'))
    for k in('copTopMask','copTopBare','copBotMask','silk','openTop'):print(k,len(out[k]),sum(len(c)//2 for p in out[k] for c in p))
    print('parts',len(out['parts']),'holes',len(holes),'sec',round(time.time()-t0,1))
    print('顶层铺铜占比',round(ctop.area/board.area,3),'底层',round(cbot.area/board.area,3))
