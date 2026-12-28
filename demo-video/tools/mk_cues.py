# 生成完整版 / 朋友圈版的时间表（画面与声音共用）。固件事件取自 live_*.ev，实拍蜂鸣时刻取自录像原声的频谱测量
import json
C=json.load(open('src/cues.json',encoding='utf8'));A=C['a'];LA=json.load(open('src/live_a.json'))['ev'];LB=json.load(open('src/live_b.json'))['ev']
snd=lambda L:[e[0] for i,e in enumerate(L) if e[2]=='sound=1' and L[i-1][2]=='sound=0'];pg=lambda L:[e[0] for i,e in enumerate(L) if i and e[3]!=L[i-1][3]]
old=[e for e in A['ev'] if e[0]<99]
A.update(dur=176,last=171,code=99.5,read=105,parse=109,draw=111,lcdin=112,lcdon=112.5,fix=113.7,meas=117,judge=121,dark=snd(LA)[0],rel=129,beeps=[129,130],keys=133,press=[133.35,134.85,136.35,137.85],pages=pg(LA),foot=139,clip=[139,145.3,150.7,156,161.5,168],footEnd=168,waves=[169.5,170,170.5,171])
A.pop('sat',None)
c=A['clip'];off=dict(fix=0,cover=16,trend=20,page=10,beep=9)
A['off']=off;f=lambda k,i,n:round(c[i]+(n-off[k])/60,3)
A['ef']=dict(fix=f('fix',0,214),cover=f('cover',1,107),trend=f('trend',2,91),page=[f('page',3,n) for n in(44,180,222,278)],dur=[f('beep',4,96),f('beep',4,253)])
rb=[(18.19,.12),(19.45,.12),(20.71,.12),(22.53,.12)];r5=[(66.59,.04),(67.77,.08),(68.73,.08),(69.73,.08),(70.41,.12),(71.26,.12)]
A['real']=[[round(c[0]+s-17.8-off['fix']/60,3),d] for s,d in rb]+[[round(c[4]+s-66.2-off['beep']/60,3),d] for s,d in r5]
A['sections']=[[0,3,0],[3,18,2],[18,38,1],[38,54,2],[54,60,1],[60,76,2],[76,95,3],[95,99.5,2],[99.5,105,1],[105,117,2],[117,125,1],[125,131.5,-1],[131.5,139,2],[139,150.5,2],[150.5,168,3],[168,176,2]]
ev=[[99.3,'whoosh',1.2],[100.5,'type',3.6],[105,'run'],[106,'type',2.6],[109,'tick',79],[110.9,'whoosh',1],[112,'plug'],[112.5,'on'],[113.7,'tick',86],[116.8,'whoosh',1],[118.5,'tick',74],[121,'tick',79],[A['dark'],'buzz',.12],[A['dark'],'tick',86],[125,'whoosh',1.1],[129,'beep'],[130,'beep'],[131.3,'whoosh',1.1],[132.5,'plug']]
ev+=[[t+.1,'key'] for t in A['press']]+[[t,'tick',79+3*i] for i,t in enumerate(A['pages'])]
ev+=[[138.9,'whoosh',1.1],[140.5,'whoosh',.9],[A['ef']['fix'],'on']]+[[t-.15,'whoosh',.6] for t in c[1:5]]+[[A['ef']['cover'],'tick',86],[A['ef']['trend'],'tick',86]]+[[t,'tick',76+3*i] for i,t in enumerate(A['ef']['page'])]+[[t,'tick',81] for t in A['ef']['dur']]
ev+=[[t,'buzz',d] for t,d in A['real']]+[[167.4,'whoosh',1.2],[169.5,'land',0],[170,'land',1],[170.5,'land',2],[171,'on'],[171,'land',3]]
A['ev']=old+sorted(ev,key=lambda e:e[0])
B=C['b'];B.update(dur=28,last=26,plug=4.5,on=5,code=15,fix=16.2,dark=snd(LB)[0],clip=[20,22.5,25],waves=[21,22,23,26]);B.pop('follow',None)
B['off']=dict(cover=50,page=150);g=lambda k,i,n:round(B['clip'][i]+(n-B['off'][k])/60,3);B['ef']=dict(cover=g('cover',0,107),page=[g('page',1,n) for n in(180,222,278)])
B['sections']=[[0,2,1],[2,7,3],[7,10,2],[10,15,3],[15,17.5,2],[17.5,25,3],[25,28,2]]
B['ev']=[[0,'rise'],[1.8,'whoosh',1.1],[4.5,'plug'],[5,'on'],[7,'whoosh',1.2],[8.5,'tick',79],[9,'tick',83],[9.9,'whoosh',1.1],[11,'land',0],[11.5,'land',1],[12,'land',2],[12.5,'land',3],[12.7,'whoosh',1.1],[14.8,'whoosh',1],[15.4,'type',.8],[16.2,'tick',86],[17.5,'tick',79],[B['dark'],'buzz',.12],[B['dark'],'tick',86],[19.8,'whoosh',.9],[B['ef']['cover'],'tick',86],[22.3,'whoosh',.6]]+[[t,'tick',79+3*i] for i,t in enumerate(B['ef']['page'])]+[[24.7,'whoosh',1.1],[26,'on'],[26,'land',3]]
json.dump(C,open('src/cues.json','w',encoding='utf8'),ensure_ascii=False,indent=0)
print(A['ef'],A['real'],A['dark'],A['pages']);print(B['ef'],B['dark'])
