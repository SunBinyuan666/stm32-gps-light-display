# 声画同步实测：声音起音时刻 对比 画面变化时刻。用法（在 app/ 下）：sync.py 片名 帧目录 音频
import sys,json,numpy as np
from PIL import Image
from scipy.io import wavfile
from scipy.signal import butter,sosfilt
name,frames,wav=sys.argv[1:4];Q=json.load(open('src/cues.json',encoding='utf8'))[name]
sr,x=wavfile.read(wav);x=x.astype(float).mean(1)
hi=sosfilt(butter(4,1800,'high',fs=sr,output='sos'),x);e=np.convolve(hi**2,np.ones(96)/96,'same')
def onset(t):
    i0=int((t-.05)*sr);s=e[i0:int((t+.05)*sr)];b=np.median(s[:int(.04*sr)]);k=np.argmax(s>max(b*4,s.max()*.12));return t-.05+k/sr
fr=lambda i:np.asarray(Image.open(f'{frames}/{i:05d}.png').convert('L').resize((480,270)),float)
def diffs(t):c=round(t*60);return c,[np.abs(fr(i+1)-fr(i)).mean() for i in range(c-6,c+5)]
def stop(t):c,d=diffs(t);return (c-6+int(np.argmin(np.diff(d)))+1)/60
def start(t): # 第一张变亮的帧：画面最亮 6% 像素的增亮，首次超过总增亮的 15%
    c=round(t*60);A=[fr(i) for i in range(c-4,c+9)];m=(A[-1]-A[3])>40
    if m.sum()<20:return float('nan')
    v=np.array([a[m].mean() for a in A]);k=int(np.argmax(v>v[3]+.15*(v[-1]-v[3])));return (c-4+k)/60
E=[('屏幕插上',Q['plug'],stop),('屏幕点亮',Q['on'],start),('屏幕归位',Q['waves'][3],stop)]
if name=='a':E+=[('代码段屏幕插上',Q['lcdin'],stop),('代码段屏幕点亮',Q['lcdon'],start),('蜂鸣器响',Q['rel'],start)]
for n,t,f in E:print(f'{n}：计划 {t:.3f}  声音 {onset(t):.3f}  画面 {f(t):.3f}  差 {(f(t)-onset(t))*60:+.2f} 帧')
