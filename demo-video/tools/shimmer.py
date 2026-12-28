# 字幕抖动检查：字幕静止期间，同一像素“变了又变回去”就算抖动。用法：shimmer.py 片名 帧目录（字幕表由 texts.mjs 导出）
import sys,json,os,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
f,d=sys.argv[1:3];T=json.load(open(f'build/texts_{f}.json',encoding='utf8'));D=176 if f=='a' else 28
def one(x):
    a,b=max(x['t0'],0)+1.0,min(x['t1'],D)-.45
    if b-a<.2:return None
    s=round((a+b)/2*60)-5;P=[f'{d}/{i:05d}.png' for i in range(s,s+10)]
    if not all(map(os.path.exists,P)):return None
    box=[int(x['l'])-4,int(x['t'])-4,int(x['r'])+4,int(x['b'])+4]
    A=np.stack([np.asarray(Image.open(p).convert('L').crop(box),np.int16) for p in P]);e=np.abs(np.diff(A,axis=0));r=np.abs(A[2:]-A[:-2])
    n=((np.minimum(e[:-1],e[1:])>20)&(r<8)).sum((1,2)).max();return x['s'],s,int(n)
with ThreadPoolExecutor(6) as e:R=[r for r in e.map(one,T) if r]
bad=[r for r in R if r[2]>12];print(f'{d}：检查 {len(R)} 段，抖动 {len(bad)} 段，最多 {max([r[2] for r in R],default=0)} 像素');print(bad[:12])
