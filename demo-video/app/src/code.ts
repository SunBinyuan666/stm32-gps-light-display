// “代码 + 硬件”组件：代码面板、连到器件的引线、沿真实走线移动的字符、实拍窗口
import * as THREE from 'three';
import code from './code.json';
import {X,Z} from './board';
import {ss,cl,win} from './kit';
const io=(x:number)=>1-Math.pow(1-cl(x),4),ii=(x:number)=>cl(x)**3,esc=(s:string)=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const TK=/(\/\/.*$)|("(?:\\.|[^"])*"|'(?:\\.|[^'])*')|\b(for|if|else|break|case|return|switch|while|static|void|int|unsigned|char|bool|uint32_t|uint8_t|uint16_t|int16_t|true|false|const)\b|\b(\d+u?)\b|([A-Za-z_]\w*)(?=\()/g;
const paint=(s:string)=>{let r='',i=0;for(const m of s.matchAll(TK)){r+=esc(s.slice(i,m.index));const c=m[1]?'c':m[2]?'s':m[3]?'k':m[4]?'n':'f';r+=`<i class="${c}">${esc(m[0])}</i>`;i=m.index!+m[0].length;}return r+esc(s.slice(i));};
export interface View{t0:number,k:keyof typeof code,hl:[number,number,number][]} // hl：[起始行号, 结束行号, 亮起时刻]
export interface PanelO{t0:number,t1:number,x:number,y:number,w:number,h:number,size:number,views:View[],pulse?:number[]}
export class Panel{
  el=document.createElement('div');vs:{v:View,sl:HTMLElement,e:HTMLElement,rows:HTMLElement[],hb:HTMLElement,from:number}[]=[];tabs:HTMLElement[]=[];body:HTMLElement;ax=0;ay=0;ox=0;alpha=0;
  constructor(public o:PanelO){const e=this.el;e.className='cp';e.style.cssText=`left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;font-size:${o.size}px`;const hd=document.createElement('div');hd.className='ch';e.append(hd);this.body=document.createElement('div');this.body.className='cb';e.append(this.body);
    for(const v of o.views){const c=(code as any)[v.k],f=document.createElement('span');f.textContent=c.file;hd.append(f);this.tabs.push(f);const d=document.createElement('div');d.className='cv';const hb=document.createElement('div');hb.className='hb';d.append(hb);
      const cut=Math.min(...c.lines.filter((l:string)=>l.trim()).map((l:string)=>/^ */.exec(l)![0].length));const rows=c.lines.map((l:string,i:number)=>{const r=document.createElement('div');r.className='cl';const b=l.slice(cut),ind=/^ */.exec(b)![0].length;r.innerHTML=`<span class="ln">${c.from+i}</span><span class="cc" style="padding-left:${ind+2}ch;text-indent:-2ch">${paint(b.slice(ind)).replace(/(,|\()(?=[^ ])/g,'$1<wbr>')}</span>`;d.append(r);return r;});const sl=document.createElement('div');sl.className='sl';sl.append(d);this.body.append(sl);this.vs.push({v,sl,e:d,rows,hb,from:c.from});}
    document.getElementById('ui')!.append(e);}
  draw(t:number){const o=this.o,on=t>=o.t0&&t<o.t1;this.el.style.display=on?'':'none';this.alpha=0;if(!on)return;const k=io((t-o.t0)/.6)*(1-ii((t-(o.t1-.35))/.35));this.alpha=k;this.ox=-(1-k)*70;this.el.style.opacity=String(k);this.el.style.transform=k>.999?'none':`translateX(${this.ox}px)`;
    const H=this.body.clientHeight;let cur=0;this.vs.forEach((s,i)=>{if(t>=s.v.t0)cur=i;});
    this.vs.forEach((s,i)=>{const nx=this.vs[i+1]?.v.t0??1e9,vis=t>=s.v.t0-1e-6&&t<nx+.5;s.sl.style.display=vis?'':'none';this.tabs[i].style.display=i===cur?'':'none';if(!vis)return;
      const ty=((i?1-ss((t-s.v.t0)/.5):0)-ss((t-nx)/.5))*H,L=s.v.hl,rc=(j:number)=>{const [a,b]=L[j],A=s.rows[a-s.from],B=s.rows[b-s.from];return [A.offsetTop,B.offsetTop+B.offsetHeight-A.offsetTop];};
      const sc=(j:number)=>{const [y,h]=rc(j);return Math.min(Math.max(0,s.e.offsetHeight-H),Math.max(0,y+h/2-H*.5));};
      let j=-1;L.forEach((q,n)=>{if(t>=q[2])j=n;});let y=0,h=0,sy=sc(0),a=0;if(j>=0){const f=ss((t-L[j][2])/.35),p=j?rc(j-1):rc(0),q=rc(j);y=p[0]+(q[0]-p[0])*f;h=p[1]+(q[1]-p[1])*f;sy=j?sc(j-1)+(sc(j)-sc(j-1))*f:sc(0);a=j?1:f;}
      s.hb.style.cssText=`top:${Math.round(y)}px;height:${Math.round(h)}px;opacity:${a};background:rgba(98,199,178,${(.17+.4*Math.max(0,...(o.pulse||[]).map(p=>t>=p?1-cl((t-p)/.55):0))).toFixed(3)})`;s.sl.style.top=Math.round(ty)+'px';s.e.style.top=Math.round(-sy)+'px';
      s.rows.forEach((r,n)=>{const m=r.offsetTop+r.offsetHeight/2,g=a&&m>y&&m<y+h?a:0;r.style.opacity=String(j<0?.75:.38+.62*g);});
      if(i===cur){this.ax=o.x+o.w+this.ox;this.ay=o.y+this.body.offsetTop+Math.round(ty)-Math.round(sy)+y+h/2;}});}
}
type Pr=(v:THREE.Vector3)=>number[];
/** 引线：从高亮的代码行连到器件。out＝代码控制硬件，in＝硬件送给代码 */
export const link=(P:Panel,t0:number,t1:number,p:()=>THREE.Vector3,dir:'in'|'out',o:{col?:string,down?:number,r?:number}={})=>(t:number,pr:Pr)=>{
  const k=ss((t-t0)/.45)*P.alpha,f=1-ss((t-(t1-.3))/.3);if(k<=0||f<=0)return'';const B=pr(p()),r=o.r||16,c=o.col||'#62C7B2';let A=[P.ax,P.ay],M=[A[0]+46,A[1]];if(o.down){A=[P.o.x+P.o.w*o.down,P.o.y+P.o.h];M=[A[0],A[1]+40];}
  const d0=Math.hypot(B[0]-M[0],B[1]-M[1])||1,E=[B[0]-(B[0]-M[0])/d0*r,B[1]-(B[1]-M[1])/d0*r],Q=[A,M,E],g=[Math.hypot(M[0]-A[0],M[1]-A[1]),Math.hypot(E[0]-M[0],E[1]-M[1])],L=g[0]+g[1],at=(s:number)=>{const i=s<g[0]?0:1,q=i?(s-g[0])/g[1]:s/g[0];return [Q[i][0]+(Q[i+1][0]-Q[i][0])*q,Q[i][1]+(Q[i+1][1]-Q[i][1])*q];};
  let s=`<g opacity="${f}"><path style="stroke:${c};stroke-width:3;fill:none" d="M${Q.map(q=>q.map(v=>v.toFixed(1)).join(' ')).join('L')}" stroke-dasharray="${L}" stroke-dashoffset="${dir==='out'?L*(1-k):-L*(1-k)}"/>`;
  if(k>.98)for(let d=((t-t0)*330)%90;d<L;d+=90){const [x,y]=at(dir==='out'?d:L-d);s+=`<circle style="fill:${c}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6.5"/>`;}
  const u=((t-t0)%1);return s+`<circle class="o" style="stroke:${c}" cx="${B[0]}" cy="${B[1]}" r="${r}" opacity="${k}"/><circle class="o" style="stroke:${c}" cx="${B[0]}" cy="${B[1]}" r="${r+u*26}" opacity="${k*(1-u)*.8}"/></g>`;};
/** 沿真实走线取一条折线：从离 near 最近的端点走回信号源 */
export function trace(flowD:any,net:string,near:[number,number]){const S=flowD[net].s as number[][];const D=(x:number,y:number,a:number,b:number)=>Math.hypot(x-a,y-b);let q=near,pts:THREE.Vector3[]=[],used=new Set<number>(),cur=1e9;
  for(let n=0;n<S.length;n++){let b=-1,bd=1e9,fl=0;S.forEach((s,i)=>{if(used.has(i))return;const e=[[s[2],s[3],s[6],0],[s[4],s[5],s[7],1]];for(const [x,y,d,k] of e){const o=e[k?0:1];if(o[2]>d+1e-6||d>cur+.3)continue;const w=D(x,y,q[0],q[1]);if(w<bd){bd=w;b=i;fl=k;}}});if(b<0||(n&&bd>.4))break;const s=S[b];used.add(b);const A=fl?[s[4],s[5]]:[s[2],s[3]],B=fl?[s[2],s[3]]:[s[4],s[5]];if(!pts.length)pts.push(new THREE.Vector3(X(A[0]),.5,Z(A[1])));pts.push(new THREE.Vector3(X(B[0]),.5,Z(B[1])));q=[B[0],B[1]];cur=fl?s[6]:s[7];if(cur<.05)break;}
  return pts;}
/** 一串字符沿折线移动；返回已到达终点的字符数 */
export const train=(txt:string,t0:number,sp:number,gap:number,L:number,t:number)=>{let n=0;for(let i=0;i<txt.length;i++)if((t-t0)*sp-i*gap>=L)n++;return n;};
export const chars=(txt:string,pts:()=>THREE.Vector3[],t0:number,t1:number,sp:number,gap:number,o:{size?:number,col?:string,pre?:()=>number[][]}={})=>(t:number,pr:Pr)=>{const Q=[...(o.pre?o.pre():[]),...pts().map(pr)],g=Q.slice(1).map((q,i)=>Math.hypot(q[0]-Q[i][0],q[1]-Q[i][1])),L=g.reduce((a,b)=>a+b,0),f=1-ss((t-(t1-.3))/.3);let r='';
  for(let i=0;i<txt.length;i++){let s=(t-t0)*sp-i*gap;if(s<=0||s>=L)continue;const a=Math.min(1,s/40,(L-s)/30);let j=0;while(s>g[j]){s-=g[j];j++;}const q=s/g[j];r+=`<text class="m" style="font-size:${o.size||30}px;font-weight:600;fill:${o.col||'#FFD9A0'};paint-order:stroke;stroke:#0E1513;stroke-width:7px" text-anchor="middle" dominant-baseline="middle" opacity="${(a*f).toFixed(3)}" x="${(Q[j][0]+(Q[j+1][0]-Q[j][0])*q).toFixed(1)}" y="${(Q[j][1]+(Q[j+1][1]-Q[j][1])*q).toFixed(1)}">${esc(txt[i])}</text>`;}return r;};
/** 变量读数条：数值来自固件代码的真实运算结果 */
export const meter=(x:number,y:number,w:number,t0:number,t1:number,L:any,s=1)=>(t:number)=>{const o=win(t,t0,t1,.4,.3),i=Math.max(0,Math.min(L.val.length-1,Math.floor((t-L.t0)/L.dt+1e-6))),v=Math.max(0,L.val[i]),dk=L.dark[i],c=dk?'#62C7B2':'#C08A4E',th=2100/4095*w;
  return `<g opacity="${o}" transform="translate(${x} ${y})"><text class="m" style="font-size:${34*s}px;fill:#cfd4ca" x="0" y="0">光线读数 filtered</text><text class="m" style="font-size:${58*s}px;font-weight:700;fill:${c}" text-anchor="end" x="${w}" y="${4*s}">${v}</text><rect x="0" y="${24*s}" width="${w}" height="${22*s}" rx="${6*s}" fill="#22302c"/><rect x="0" y="${24*s}" width="${v/4095*w}" height="${22*s}" rx="${6*s}" fill="${c}"/><path style="stroke:#E6E8E1;stroke-width:4" d="M${th} ${14*s}V${56*s}"/><text style="font-size:${28*s}px;fill:#cfd4ca" text-anchor="middle" x="${th}" y="${88*s}">阈值 2100</text><text style="font-size:${28*s}px;fill:#cfd4ca" x="0" y="${88*s}">亮</text><text style="font-size:${28*s}px;fill:#cfd4ca" text-anchor="end" x="${w}" y="${88*s}">暗</text></g>`;};
/** 实拍窗口：每个输出帧对应录像里的一帧；取景跟随屏幕模块，画面稳定 */
export interface Clip{t0:number,t1:number,k:string,off:number,box:(t:number)=>number[],view:(t:number,q:number[])=>number[],wipe?:number}
export class Clips{L:(Clip&{e:HTMLElement,im:HTMLImageElement})[]=[];tr:any=null;ln=document.createElement('div');
  constructor(public W:number,public H:number){this.ln.className='wl';}
  async load(L:Clip[]){this.tr=await(await fetch('track.json')).json();const u=document.getElementById('ui')!;for(const c of L){const e=document.createElement('div'),im=document.createElement('img');e.className='clip';e.append(im);u.prepend(e);this.L.push({...c,e,im});}[...this.L].reverse().forEach(c=>u.prepend(c.e));this.L.at(-1)?.e.after(this.ln);}
  async draw(t:number){this.ln.style.display='none';await Promise.all(this.L.map(async c=>{const on=t>=c.t0-1e-6&&t<c.t1;c.e.style.display=on?'':'none';if(!on)return;const T=this.tr[c.k],n=Math.min(T.length-1,c.off+Math.round((t-c.t0)*60)),src=`foot2/${c.k}/${String(n+1).padStart(4,'0')}.jpg`;if(c.im.getAttribute('src')!==src)c.im.src=src;await c.im.decode();
    const [l,tp,r,b]=c.box(t).map(Math.round),w=r-l,h=b-tp;let [cx,cy,s]=c.view(t,T[n]);s=Math.max(s,w/1920,h/1080);cx=Math.min(1920-w/2/s,Math.max(w/2/s,cx));cy=Math.min(1080-h/2/s,Math.max(h/2/s,cy));const f=c.wipe?ss((t-c.t0)/c.wipe):1;
    c.e.style.cssText=`left:${l}px;top:${tp}px;width:${w}px;height:${h}px;border-radius:${l+tp>1||r<this.W-1&&this.W>this.H?16:0}px;clip-path:inset(0 ${(1-f)*100}% 0 0)`;c.im.style.transform=`translate(${(w/2-cx*s).toFixed(3)}px,${(h/2-cy*s).toFixed(3)}px) scale(${s.toFixed(5)})`;
    if(f>0&&f<1){this.ln.style.cssText=`left:${Math.round(l+w*f)-2}px;top:${tp}px;height:${h}px;opacity:${Math.sin(Math.PI*f)}`;}}));}
}
