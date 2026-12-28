"""嘉立创EDA 工程备份里的原理图 -> app/public/sch.json（矢量，单位=原理图格点，y 向下）"""
import sys,json,math,collections
sys.path.insert(0,'tools');import epru
D=epru.load(epru.NEW)
sym={d['h']['uuid']:d['r'] for d in D if d['h']['docType']=='SYMBOL'}
S=[(a,b) for a,b in [d for d in D if d['h']['docType']=='SCH_PAGE'][0]['r'] if b]
attr=collections.defaultdict(dict);attrs=[]
for a,b in S:
    if a['type']=='ATTR':attr[b['parentId']][b['key']]=b;attrs.append((a,b))
rects=[];titles=[];prims=[];texts=[]
for a,b in S:
    if a['type']=='RECT':rects.append([b['dotX1'],b['dotY1'],b['dotX2'],b['dotY2']])
    if a['type']=='TEXT':titles.append((b['value'],b['x'],b['y']))
mods=[]
for r in rects:
    r=[min(r[0],r[2]),min(r[1],r[3]),max(r[0],r[2]),max(r[1],r[3])]
    t=[t for t in titles if r[0]<=t[1]<=r[2] and r[1]<=t[2]<=r[3]]
    mods.append(dict(box=r,title=t[0][0].replace('\n','') if t else '?'))
def mod(x,y):
    for i,m in enumerate(mods):
        b=m['box']
        if b[0]-1<=x<=b[2]+1 and b[1]-1<=y<=b[3]+1:return i
    return -1
unk=collections.Counter()
def arc3(p,m,q,n=24):
    ax,ay=p;bx,by=m;cx,cy=q;d=2*(ax*(by-cy)+bx*(cy-ay)+cx*(ay-by))
    if abs(d)<1e-9:return [p,m,q]
    ux=((ax*ax+ay*ay)*(by-cy)+(bx*bx+by*by)*(cy-ay)+(cx*cx+cy*cy)*(ay-by))/d;uy=((ax*ax+ay*ay)*(cx-bx)+(bx*bx+by*by)*(ax-cx)+(cx*cx+cy*cy)*(bx-ax))/d
    r=math.hypot(ax-ux,ay-uy);A=[math.atan2(y-uy,x-ux) for x,y in(p,m,q)];f=lambda a,b:(b-a)%(2*math.pi)
    ccw=f(A[0],A[1])<f(A[0],A[2]);sw=f(A[0],A[2]) if ccw else -f(A[2],A[0])
    return [(ux+r*math.cos(A[0]+sw*i/n),uy+r*math.sin(A[0]+sw*i/n)) for i in range(n+1)]
parts={};PWRS=[]
for a,b in S:
    if a['type']!='COMPONENT':continue
    at=attr[a['id']];sid=(at.get('Symbol') or {}).get('value');rows=sym.get(sid)
    if not rows or 'Title Block' in at or b['x']==0:continue
    th=math.radians(b['rotation'] or 0);c,s=round(math.cos(th)),round(math.sin(th));mi=b.get('isMirror')
    def T(x,y):
        if mi:x=-x
        return (round(b['x']+x*c+y*s*SG,2),round(b['y']-SG*x*s+y*c,2))
    SG=1
    des=(at.get('Designator') or {}).get('value','');M=mod(b['x'],b['y'])
    if des:parts[des]=dict(x=b['x'],y=b['y'],m=M)
    # 电源符号：原图隐藏了名称，按符号自带的全局网络名补出，方便阅读
    gn=(at.get('Global Net Name') or at.get('Name') or {}).get('value','')
    if not des and gn and gn!='GND' and M>=0:PWRS.append((M,gn,b['x'],b['y'],len(prims)))
    pa={}
    for ra,rb in rows:
        if ra['type']=='ATTR':pa.setdefault(rb.get('parentId'),{})[rb['key']]=rb
    P=lambda pts,cl=0,k='s':prims.append(dict(k=k,m=M,r=des,c=cl,p=[v for q in pts for v in T(*q)]))
    for ra,rb in rows:
        t=ra['type']
        if t=='POLY':
            pts=rb['points'];pts=[(q['x'],q['y']) for q in pts] if pts and isinstance(pts[0],dict) else list(zip(pts[::2],pts[1::2]))
            P(pts,int(bool(rb.get('closed'))))
        elif t=='RECT':x1,y1,x2,y2=rb['dotX1'],rb['dotY1'],rb['dotX2'],rb['dotY2'];P([(x1,y1),(x2,y1),(x2,y2),(x1,y2)],1)
        elif t in('CIRCLE','ELLIPSE'):
            cx,cy=rb.get('centerX',rb.get('x')),rb.get('centerY',rb.get('y'));r=rb.get('radius',rb.get('radiusX'));P([(cx+r*math.cos(i*math.pi/12),cy+r*math.sin(i*math.pi/12)) for i in range(24)],1)
        elif t=='ARC':
            q=rb;P(arc3((q['startX'],q['startY']),(q.get('referX',q.get('midX')),q.get('referY',q.get('midY'))),(q['endX'],q['endY'])))
        elif t=='PIN':
            r=math.radians(rb['rotation'] or 0);L=rb['length'];P([(rb['x'],rb['y']),(rb['x']+L*round(math.cos(r)),rb['y']-L*round(math.sin(r)))],0,'p')
            q=pa.get(ra['id'],{})
            for key in('Pin Name','Pin Number'):
                v=q.get(key)
                if v and v.get('valueVisible') and not(key=='Pin Name' and v['value']==(q.get('Pin Number') or {}).get('value')) and v.get('x') is not None:
                    x,y=T(v['x'],v['y']);texts.append(dict(t=v['value'],x=x,y=y,m=M,k='n',a=v.get('align') or 'LEFT_BOTTOM',r=((v.get('rotation') or 0)+(b['rotation'] or 0))%360,mi=int(bool(mi)),s=7))
        elif t not in('PART','ATTR','DOCHEAD','META','CANVAS','ELE_PLACEHOLDER'):unk[t]+=1
wires=collections.defaultdict(list);WID={a['id'] for a,b in S if a['type']=='WIRE'}
for a,b in S:
    if a['type']=='LINE' and b.get('lineGroup') in WID:wires[b['lineGroup']].append([b['startX'],b['startY'],b['endX'],b['endY']])
W=[]
for g,l in wires.items():
    n=(attr[g].get('NET') or {}).get('value','');W.append(dict(net=n,m=mod(l[0][0],l[0][1]),l=l))
for a,b in attrs:
    if b.get('valueVisible') and b['value'] and not b['value'].startswith('=') and b.get('x') is not None and b['key'] in('Designator','Value','Name','NET','Global Net Name','Manufacturer Part','Description') and (mod(b['x'],b['y'])>=0):
        texts.append(dict(t=b['value'],x=b['x'],y=b['y'],m=mod(b['x'],b['y']),k={'Designator':'d','NET':'w','Name':'w','Global Net Name':'w'}.get(b['key'],'v'),a=b.get('align') or 'LEFT_BOTTOM',r=(b.get('rotation') or 0)%360,mi=0,s=b.get('fontSize') or 8))
for M,gn,x,y,i in PWRS:
    p=[v for q in prims[i:i+3] if q['r']=='' for v in q['p']];xs,ys=p[::2],p[1::2];cx,cy=(min(xs)+max(xs))/2,(min(ys)+max(ys))/2;dx,dy=cx-x,cy-y
    if abs(dx)>abs(dy):texts.append(dict(t=gn,x=(max(xs)+2 if dx>0 else min(xs)-2),y=cy,m=M,k='w',a=('LEFT' if dx>0 else 'RIGHT')+'_MIDDLE',r=0,mi=0,s=8))
    else:texts.append(dict(t=gn,x=x,y=(min(ys)-2 if dy<0 else max(ys)+2),m=M,k='w',a='CENTER_BOTTOM' if dy<0 else 'CENTER_TOP',r=0,mi=0,s=8))
print('补电源名',[(p[1],p[2],p[3]) for p in PWRS])
# ---- 蜂鸣器驱动按用户说明的实板修改绘制：R15 短接；3V3 经 1kΩ 飞线到 BUZZER 网络 ----
q=parts['R15'];x,y=q['x'],q['y'];mm=q['m']
W.append(dict(net='GND',m=mm,mod=1,l=[[x,y-20,x-12,y-20],[x-12,y-20,x-12,y+20],[x-12,y+20,x,y+20]]))
bz=[w for w in W if w['net']=='BUZZER' and w['m']==mm][0]['l'];by=bz[0][1];bx=min(min(l[0],l[2]) for l in bz)-10
W.append(dict(net='BUZZER',m=mm,mod=1,l=[[bx,by-60,bx,by-45],[bx,by-25,bx,by],[bx,by,bx+10,by]]))
prims.append(dict(k='s',m=mm,r='FLY',c=1,mod=1,p=[bx-4,by-45,bx+4,by-45,bx+4,by-25,bx-4,by-25]));prims.append(dict(k='s',m=mm,r='FLY',c=0,mod=1,p=[bx-8,by-60,bx+8,by-60]))
texts+=[dict(t='+3V3',x=bx,y=by-63,m=mm,k='w',a='CENTER_BOTTOM',r=0,mi=0,s=8),dict(t='1kΩ',x=bx-6,y=by-35,m=mm,k='d',a='RIGHT_MIDDLE',r=0,mi=0,s=8)]
json.dump(dict(mods=mods,prims=prims,wires=W,texts=texts,parts=parts),open('app/public/sch.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':'))
print([m['title'] for m in mods],len(prims),len(W),len(texts),len(parts),dict(unk))
from PIL import Image,ImageDraw,ImageFont
K=2;im=Image.new('RGB',(1169*K,827*K),(14,21,19));d=ImageDraw.Draw(im);F=ImageFont.truetype('C:/Windows/Fonts/msyh.ttc',7*K)
o=lambda p:[(p[i]*K,p[i+1]*K+827*K) for i in range(0,len(p),2)]
for q in prims:
    p=o(q['p']);d.line(p+(p[:1] if q['c'] else []),fill=(192,138,78),width=2)
for w in W:
    for l in w['l']:d.line(o(l),fill=(98,199,178),width=2)
for t in texts:d.text((t['x']*K,t['y']*K+827*K),t['t'],font=F,fill=(230,232,225),anchor={'L':'l','R':'r','C':'m'}[t['a'][0]]+('s' if 'BOTTOM' in t['a'] else 'm' if 'MIDDLE' in t['a'] else 'a'))
print('网络(原理图)',len({w['net'] for w in W}))
for m in mods:d.rectangle([m['box'][0]*K,m['box'][1]*K+827*K,m['box'][2]*K,m['box'][3]*K+827*K],outline=(80,100,90))
im.save('build/sch.png')
