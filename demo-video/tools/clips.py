# 从录像取出实拍片段（静音，逐帧），并跟踪屏幕模块的位置，供画面稳定取景。用法：clips.py 录像路径
import sys,os,json,cv2,subprocess,numpy as np
from concurrent.futures import ThreadPoolExecutor
V=sys.argv[1];OUT='app/public/foot2';C={'fix':(17.8,6.8),'cover':(88.0,6.2),'trend':(35.3,6.4),'page':(51.8,6.2),'beep':(66.2,7.4)}
ANC={'fix':(204,(862,517,436,372)),'cover':(186,(667,770,388,253)),'trend':(192,(786,633,379,315)),'page':(186,(791,603,322,264)),'beep':(222,(931,538,350,276))}
def one(k):
    s,d=C[k];o=f'{OUT}/{k}';os.makedirs(o,exist_ok=True)
    if not os.path.exists(f'{o}/{int(d*60):04d}.jpg'):subprocess.run(['ffmpeg','-v','error','-y','-ss',str(s),'-i',V,'-an','-vf','fps=60','-frames:v',str(int(d*60)),'-q:v','2',f'{o}/%04d.jpg'],stdin=subprocess.DEVNULL,check=True)
    # 从可靠的锚点帧出发，用光流向前后两个方向跟踪屏幕四角
    n=int(d*60);rd=lambda i:cv2.imread(f'{o}/{i+1:04d}.jpg',0);a,(x,y,w,h)=ANC[k];P=[None]*n;P[a]=[x,y,w,h]
    for st in(1,-1):
        A=rd(a);B=np.array([x-w/2,y-h/2,x+w/2,y+h/2],float).reshape(2,2);i=a
        while 0<=i+st<n:
            C2=rd(i+st);m=np.zeros_like(A);x0,y0,x1,y1=np.clip(B.ravel(),0,1919).astype(int);m[y0:y1,x0:x1]=255
            p=cv2.goodFeaturesToTrack(A,160,.01,8,mask=m);M=None
            if p is not None and len(p)>8:
                q,ok,_=cv2.calcOpticalFlowPyrLK(A,C2,p,None,winSize=(31,31),maxLevel=4);g=ok.ravel()>0
                if g.sum()>8:M,_=cv2.estimateAffinePartial2D(p[g],q[g],method=cv2.RANSAC,ransacReprojThreshold=2)
            if M is not None:
                z=float(np.clip(np.hypot(M[0,0],M[1,0]),.985,1.015));c=B.mean(0);c2=M[:,:2]@c+M[:,2];B=c2+(B-c)*z
            i+=st;A=C2;P[i]=[*B.mean(0),*(B[1]-B[0])]
    P=np.array(P)
    from scipy.ndimage import median_filter,gaussian_filter1d
    Q=np.stack([gaussian_filter1d(median_filter(P[:,c],15,mode='nearest'),9,mode='nearest') for c in range(4)],1)
    return k,Q.round(1).tolist(),P.std(0).round(1).tolist()
with ThreadPoolExecutor(5) as e:R=list(e.map(one,C))
json.dump({k:q for k,q,_ in R},open('app/public/track.json','w'))
for k,q,s in R:print(k,len(q),q[0],q[len(q)//2],q[-1],s)
