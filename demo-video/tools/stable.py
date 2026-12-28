# 历史无关性：同一时间点，用不同的绘制顺序各渲一次，画面应完全相同
import sys,glob,os,numpy as np
from PIL import Image
a,b=sys.argv[1:3]
for p in sorted(glob.glob(a+'/t*.png')):
    q=b+'/'+os.path.basename(p)
    if not os.path.exists(q):continue
    A,B=[np.asarray(Image.open(x).convert('RGB'),int) for x in(p,q)];x=np.abs(A-B);y=np.argwhere(x.max(2)>6)
    print(os.path.basename(p),'最大差',x.max(),'像素',len(y),'范围',(y.min(0).tolist(),y.max(0).tolist()) if len(y) else '')
