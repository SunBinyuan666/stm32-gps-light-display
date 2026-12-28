# 用固件自己的 C 代码（app.c / nmea.c / lcd.c）按剧本跑一遍，得到屏幕画面和变量值，打包给页面使用
import os,subprocess,json,numpy as np
from PIL import Image
S={'a':dict(t0=105,ph=700,fx=8700,s=[(0,480,0,0),(8600,480,0,1),(13500,480,0,1),(15000,1700,0,1),(16500,1700,0,1),(17500,3000,0,1),(24500,3000,0,1),(25500,480,0,1)]+[x for f in(28500,30000,31500,33000) for x in((f-150,480,1,1),(f-30,480,0,1))]+[(35000,480,0,1)]),
   'b':dict(t0=12,ph=200,fx=4200,s=[(0,480,0,0),(4100,480,0,1),(5600,480,0,1),(6300,3000,0,1),(9000,3000,0,1)])}
for k,c in S.items():
    open(f'build/live_{k}.txt','w').write('\n'.join(' '.join(map(str,r)) for r in c['s'])+'\n')
    subprocess.run([os.path.abspath('tools/host/live.exe'),f'build/live_{k}.txt',f'build/live_{k}.bin',f'build/live_{k}.log',f'build/live_{k}.ev',str(c['ph']),str(c['fx'])],check=True)
    F=np.fromfile(f'build/live_{k}.bin',np.uint8).reshape(-1,240,240,2).astype(np.uint16);V=F[...,0]<<8|F[...,1];seen={};idx=[];U=[]
    for f in V:
        b=f.tobytes()
        if b not in seen:seen[b]=len(U);U.append(f)
        idx.append(seen[b])
    n=16;R=(len(U)+n-1)//n;A=np.zeros((R*240,n*240,3),np.uint8)
    for i,f in enumerate(U):y,x=divmod(i,n);A[y*240:y*240+240,x*240:x*240+240]=np.stack([(f>>11)*255//31,((f>>5)&63)*255//63,(f&31)*255//31],2)
    Image.fromarray(A).save(f'app/public/live_{k}.png',optimize=True)
    L=[l.split() for l in open(f'build/live_{k}.log')];ev=[l.split() for l in open(f'build/live_{k}.ev')]
    json.dump(dict(t0=c['t0'],dt=.05,cols=n,idx=idx,val=[int(l[1]) for l in L],dark=[int(l[2]) for l in L],page=[int(l[4]) for l in L],ev=[[round(c['t0']+int(e[0])/1000,3)]+e[1:] for e in ev]),open(f'app/src/live_{k}.json','w'))
    print(k,len(U),A.shape);[print('  ',round(c['t0']+int(e[0])/1000,3),*e[1:]) for e in ev]
