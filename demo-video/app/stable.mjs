// 同一时刻、不同渲染顺序的画面必须一致；同时核对快速截图与普通截图逐像素相同
import {chromium} from 'playwright';import {serve} from './serve.mjs';import {execFileSync} from 'child_process';import fs from 'fs';
const f=process.argv[2],Ts=process.argv[3].split(',').map(Number),sz=f==='b'?{width:1080,height:1920}:{width:1920,height:1080},d='../render/st/_s';fs.mkdirSync(d,{recursive:true});
const sv=await serve(new URL('./public',import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1')),br=await chromium.launch({headless:true,channel:'chromium',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--force_high_performance_gpu','--force-color-profile=srgb','--hide-scrollbars']});
const p=await br.newPage({viewport:sz});await p.goto(`${sv.url}?film=${f}&n=24`);await p.waitForFunction('window.ready||window.failed',null,{timeout:60000});const c=await p.context().newCDPSession(p);
const fast=async n=>fs.writeFileSync(`${d}/${n}.png`,Buffer.from((await c.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true})).data,'base64'));
for(const t of Ts){await p.evaluate(t=>window.draw(t),t);await fast(f+t+'_1');}for(const t of [...Ts].reverse()){await p.evaluate(t=>window.draw(t),t+1/60);await p.evaluate(t=>window.draw(t),t);await fast(f+t+'_2');if(t===Ts[1])fs.writeFileSync(`${d}/${f}${t}_3.png`,await p.screenshot({animations:'allow'}));}
await br.close();sv.close();console.log(execFileSync('python',['-c',`
import numpy as np,sys
from PIL import Image
r=lambda n:np.asarray(Image.open('${d}/${f}'+n+'.png').convert('RGB'),np.int16)
for t in '${Ts.join(',')}'.split(','):print(t,'最大差',np.abs(r(t+'_1')-r(t+'_2')).max())
print('快速/普通截图最大差',np.abs(r('${Ts[1]}_2')-r('${Ts[1]}_3')).max())`],{encoding:'utf8',env:{...process.env,PYTHONIOENCODING:'utf8'}}));
