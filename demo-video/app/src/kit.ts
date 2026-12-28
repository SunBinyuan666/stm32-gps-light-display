// 两支片子共用的动作组件
import * as THREE from 'three';
import {X,Z} from './board';
import {SX,SZ,SY} from './lines';
export const cl=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(x:number)=>{x=cl(x);return x*x*x*(x*(x*6-15)+10);},eo=(x:number)=>1-Math.pow(1-cl(x),4);
export const win=(t:number,a:number,b:number,i=.35,o=.35)=>ss((t-a)/i)*(1-ss((t-b+o)/o));
export const P3=(x:number,y:number,h=.1)=>new THREE.Vector3(X(x),h,Z(y));
export const SPI=['SPI_BL','SPI_CS','SPI_DC','SPI_RES','SPI_SDA','SPI_SCL'],GPSN=['GPS_TXD','$1N176','$1N171','$1N173'],PWR=['VBUS','VBAT','VCC','+3V3'];
export const baseCam=(o:any)=>({tx:0,ty:0,tz:0,az:0,el:40,d:120,fov:26,ap:0,foc:0,roll:0,sx:0,sy:0,...o});
export interface Fl{n:string[]|'all',a:number,b:number,I:number,v:number,st?:number,off?:number,gold?:boolean}
export function runFlow(flow:any,L:Fl[],t:number){const names=flow.names as string[];names.forEach((n,i)=>{let I=0,F=0,c=0;for(const f of L){if(t<f.a-.01||t>f.b)continue;const k=f.n==='all'?(i*7)%11:f.n.indexOf(n);if(k<0)continue;const s=f.a+k*(f.st??.05),q=f.I*win(t,Math.min(s,t),f.b,.01,.4)*(t>=s?1:0);if(q>I){I=q;F=(t-s)*f.v+(f.off||0);c=(f.gold||PWR.includes(n)&&f.gold!==false)?1:0;}}flow.set(n,I,F,c);});}
export const drop=(k:number,h:number)=>k<1?h*Math.pow(1-k,2.2):0;
/** 器件显隐与高度。land：落位时刻；off：起飞时刻 */
export function setParts(parts:any,t:number,land:Record<string,number>|null,h=26,dur=.42){for(const r in parts){const k=land?cl((t-(land[r]-dur))/dur):1,g=parts[r].g;g.visible=k>0;g.position.y=drop(k,h);}}
export function takeoff(parts:any,t:number,t0:number){for(const r in parts){const s=t0+((parts[r].x+40)/80)*.5,k=1-cl((t-s)/.5),g=parts[r].g;g.visible=k>0;g.position.y=26*Math.pow(1-k,2.2);}}
export const path=(p:number[][],k=1,c='',close=false)=>{let L=0;const s:number[]=[];for(let i=1;i<p.length;i++){s.push(Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));L+=s[i-1];}return `<path class="${c}" d="M${p.map(q=>q.map(v=>v.toFixed(2)).join(' ')).join('L')}${close?'Z':''}" stroke-dasharray="${L}" stroke-dashoffset="${L*(1-k)}"/>`;};
/** 尺寸线：沿板边长出，带端线和文字 */
export const dim=(a:THREE.Vector3,b:THREE.Vector3,nx:THREE.Vector3,label:string,t0:number,t1:number)=>(t:number,pr:any)=>{const k=ss((t-t0)/.6)*(1-ss((t-t1+.3)/.3)),A=pr(a),B=pr(b),m=[(A[0]+B[0])/2,(A[1]+B[1])/2],e=(v:THREE.Vector3,s:number)=>pr(v.clone().addScaledVector(nx,s)),q=(f:number)=>[m[0]+(A[0]-m[0])*f,m[1]+(A[1]-m[1])*f],w=(f:number)=>[m[0]+(B[0]-m[0])*f,m[1]+(B[1]-m[1])*f],n=pr(m&&a.clone().add(b).multiplyScalar(.5).addScaledVector(nx,4.2));
  return path([q(k),w(k)])+path([e(a,-2),e(a,1.5)],k)+path([e(b,-2),e(b,1.5)],k)+`<text class="b" text-anchor="middle" dominant-baseline="middle" x="${n[0]}" y="${n[1]}" opacity="${cl(k*2-1)}">${label}</text>`;};
/** 板上区域框 */
export const zone=(x0:number,y0:number,x1:number,y1:number,label:string,t0:number,t1:number,at:[number,number],anchor='middle',size=44)=>(t:number,pr:any)=>{const k=ss((t-t0)/.7),o=1-ss((t-t1+.3)/.3),h=.3,p=[[x0,y0],[x1,y0],[x1,y1],[x0,y1],[x0,y0]].map(q=>pr(P3(q[0],q[1],h))),l=pr(P3(at[0],at[1],h));
  return `<g opacity="${o}"><polygon points="${p.map((q:any)=>q.join()).join(' ')}" fill="#62C7B2" fill-opacity="${.13*k}"/>${path(p,k,'s')}<text class="b" style="font-size:${size}px;paint-order:stroke;stroke:#0E1513;stroke-width:8px" text-anchor="${anchor}" dominant-baseline="middle" x="${l[0]}" y="${l[1]}" opacity="${cl(k*2-1)}">${label}</text></g>`;};
/** 卫星信号到天线的弧线 */
export const waves=(p:THREE.Vector3,t0:number,t1:number,s=1)=>(t:number,pr:any)=>{const [x,y]=pr(p),o=win(t,t0,t1);let r='';for(let i=0;i<4;i++){const f=1-((t*.9+i/4)%1),R=(30+f*230)*s;r+=`<path class="s" style="stroke-width:${3.5*s}" opacity="${o*Math.sin(Math.PI*f)}" d="M${x+R*Math.cos(-2.0)} ${y+R*Math.sin(-2.0)}A${R} ${R} 0 0 1 ${x+R*Math.cos(-.75)} ${y+R*Math.sin(-.75)}"/>`;}return r;};
/** 改板后的蜂鸣器电路（简化）。rel 为主控松开 PB6 的时刻 */
export const buzzer=(t0:number,t1:number,rel:number,x0:number,y0:number,s:number,beeps:number[])=>(t:number)=>{
  const o=win(t,t0,t1,.5,.4),k=ss((t-t0)/1.1),on=t>=rel,w=(p:number[][],c='w')=>path(p,k,c),gnd=(x:number,y:number)=>w([[x-22,y],[x+22,y]])+w([[x-13,y+8],[x+13,y+8]])+w([[x-5,y+16],[x+5,y+16]]),res=(x:number,y:number)=>`<rect x="${x-13}" y="${y}" width="26" height="76" fill="#0E1513" stroke="#E6E8E1" stroke-width="3"/>`;
  const dots=(p:number[][],col:string)=>{let L=0;const g=p.slice(1).map((q,i)=>{const l=Math.hypot(q[0]-p[i][0],q[1]-p[i][1]);L+=l;return l;});let r='';for(let d=(t*170)%46;d<L;d+=46){let a=d,i=0;while(a>g[i]){a-=g[i];i++;}const f=a/g[i];r+=`<circle style="fill:${col}" r="7" cx="${p[i][0]+(p[i+1][0]-p[i][0])*f}" cy="${p[i][1]+(p[i+1][1]-p[i][1])*f}"/>`;}return r;};
  const by=300,sw=on?`M150 ${by+58}L122 ${by+112}`:`M150 ${by+58}L150 ${by+118}`;const bp=beeps.some(b=>t>=b&&t<b+.12);let ring='';for(const b of beeps){const f=(t-b)/.45;if(f>0&&f<1)for(const j of[0,.25])ring+=`<circle class="o" style="stroke:#C08A4E" cx="560" cy="130" r="${52+(f+j)*60}" opacity="${(1-f)*.9}"/>`;}
  return `<g opacity="${o}" transform="translate(${x0} ${y0}) scale(${s})" class="ck">`+w([[270,20],[600,20]])+`<text class="m" x="270" y="-2">3.3 V</text>`
  +w([[300,20],[300,by]])+res(300,110)+`<text x="224" y="140" text-anchor="end">1 kΩ</text><text class="d" x="224" y="174" text-anchor="end">后加的飞线</text>`
  +w([[150,by],[490,by]])+w([[150,by],[150,by+58]])+`<rect x="60" y="${by+34}" width="180" height="112" rx="10" fill="none" stroke="#62C7B2" stroke-width="3"/><path class="w" style="stroke-width:5;stroke:${on?'#C08A4E':'#62C7B2'}" d="${sw}"/>`+w([[150,by+118],[150,by+178]])+gnd(150,by+178)+`<text class="m" x="48" y="${by+98}" text-anchor="end">PB6</text>`
  +w([[390,by],[390,by+178]])+res(390,by+48)+gnd(390,by+178)+`<text class="m d" x="414" y="${by+96}">10 kΩ</text>`
  +w([[490,by-38],[490,by+38]])+w([[490,by-14],[560,by-60],[560,182]])+w([[490,by+14],[560,by+60],[560,by+178]])+gnd(560,by+178)+`<path style="fill:#E6E8E1;stroke:none" d="M556 ${by+58}l-22 -3l10 -15z"/><text x="596" y="${by+4}">Q2 三极管</text><text class="d" x="596" y="${by+120}">直接接地</text>`
  +w([[560,20],[560,78]])+`<circle class="o" cx="560" cy="130" r="52" style="fill:${bp?'#C08A4E':'#0E1513'}"/><text x="636" y="140">蜂鸣器</text>`+ring
  +(k>.98?(on?dots([[300,20],[300,by],[490,by],[490,by+14],[560,by+60],[560,by+178]],'#62C7B2')+dots([[560,182],[560,by-60],[490,by-14],[490,by+14],[560,by+60],[560,by+178]],'#C08A4E'):dots([[300,20],[300,by],[150,by],[150,by+178]],'#62C7B2')):'')+`</g>`;};
export {SX,SZ,SY,X,Z};
