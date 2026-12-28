# 跳帧与闪烁检查：逐帧差异里，单帧突刺（一帧突变后又变回去＝闪烁；差异远高于前后＝跳帧）
import sys,glob,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
P=sorted(glob.glob(sys.argv[1]+'/*.png'))
def rd(p):
    im=Image.open(p).convert('L');return np.asarray(im.resize((im.width//8,im.height//8),Image.BOX),np.float32)
with ThreadPoolExecutor(10) as e:A=np.stack(list(e.map(rd,P)))
d=np.abs(np.diff(A,axis=0)).mean((1,2));d2=np.abs(A[2:]-A[:-2]).mean((1,2))
fl=[i+1 for i in range(len(d2)) if min(d[i],d[i+1])>1.2 and d2[i]<.35*min(d[i],d[i+1])]
j=[i+1 for i in range(3,len(d)-3) if d[i]>3 and d[i]>4*np.median(np.r_[d[i-3:i],d[i+1:i+4]])]
print('闪烁帧',[(i,round(i/60,2)) for i in fl]);print('突变帧',[(i,round(i/60,2),round(float(d[i-1]),1)) for i in j]);print('几乎不动的帧（平均差<0.02）',int((d<.02).sum()))
