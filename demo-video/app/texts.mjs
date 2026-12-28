// 导出字幕表：node texts.mjs a|b > ../build/texts_a.json
import {chromium} from 'playwright';import {serve} from './serve.mjs';import fs from 'fs';
const f=process.argv[2],sz=f==='b'?{width:1080,height:1920}:{width:1920,height:1080};
const sv=await serve(new URL('./public',import.meta.url).pathname.replace(/^\/([A-Z]:)/i,'$1')),br=await chromium.launch({headless:true,channel:'chromium',args:['--use-angle=d3d11','--enable-gpu']});
const p=await br.newPage({viewport:sz});await p.goto(`${sv.url}?film=${f}&n=8`);await p.waitForFunction('window.ready||window.failed',null,{timeout:60000});
const r=await p.evaluate(async()=>{const o=window.ctx.overlay,out=[];const L=Object.values(o).filter(Array.isArray).flat().filter(x=>x&&x.e&&x.t0!==undefined);
 for(const x of L){const t=Math.max(0,(Math.max(x.t0,0)+x.t1)/2);await window.draw(Math.min(t,window.duration-.02));for(const c of x.e.children){const s=(c.textContent||'').trim();if(!s)continue;const g=document.createRange();g.selectNodeContents(c);const b=g.getBoundingClientRect();out.push({t0:x.t0,t1:x.t1,s,h:parseFloat(getComputedStyle(c).fontSize),l:b.left,r:b.right,t:b.top,b:b.bottom});}}return out;});
fs.writeFileSync(`../build/texts_${f}.json`,JSON.stringify(r,null,0));console.log(f,r.length);await br.close();sv.close();
