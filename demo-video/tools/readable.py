# 字幕检查：每段字的停留时长、字高、安全区、长度（直接从页面里的字幕表读取）
import json,sys
for f in ['a','b']:
    T=json.load(open(f'build/texts_{f}.json',encoding='utf8'));W,H=(1920,1080) if f=='a' else (1080,1920);D=176 if f=='a' else 28
    lim=2.5 if f=='a' else 1.5;bad=0
    print(f'== {f} 共 {len(T)} 段')
    for x in T:
        dur=min(x['t1'],D)-max(x['t0'],0);h=x['h']/H*100;m=[x['l']/W,1-x['r']/W,x['t']/H,1-x['b']/H]
        e=[]
        if dur<lim-1e-6:e.append(f'停留{dur:.2f}')
        if f=='b':
            if h<3:e.append(f'字高{h:.1f}%')
            if min(m[:2])<.08:e.append(f'左右{min(m[:2]):.3f}')
            if min(m[2:])<.12:e.append(f'上下{min(m[2:]):.3f}')
            if len(x['s'].replace(' ',''))>12:e.append('超12字')
        elif min(m)<.03:e.append('贴边')
        bad+=bool(e)
        if e or f=='b':print(('✗' if e else '✓'),f"{max(x['t0'],0):.2f}-{min(x['t1'],D):.2f}",x['s'],f'{h:.1f}%',*e)
    print('不合要求',bad)
