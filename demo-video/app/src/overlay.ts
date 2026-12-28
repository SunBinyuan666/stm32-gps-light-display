import * as THREE from 'three';
export interface Txt{t0:number,t1:number,main?:string,sub?:string,x:number,y:number,size?:number,align?:'l'|'c'|'r',subSize?:number,tag?:boolean}
export interface Pin{t0:number,t1:number,p:()=>THREE.Vector3,dx:number,dy:number,label:string,sub?:string}
import {Panel,PanelO,Clips} from './code';
const io=(x:number)=>{x=Math.min(1,Math.max(0,x));return 1-Math.pow(1-x,4);},ii=(x:number)=>{x=Math.min(1,Math.max(0,x));return x*x*x;};
/** 文字：HTML + CSS，位置只由 t 决定 */
export class Overlay{
  el=document.getElementById('ui')!;svg=document.querySelector('#lead')! as SVGSVGElement;T:(Txt&{e:HTMLElement,ch:HTMLElement[],s?:HTMLElement})[]=[];P:(Pin&{e:HTMLElement,l:SVGPathElement,c:SVGCircleElement})[]=[];
  G:{t0:number,t1:number,fn:(t:number,pr:(v:THREE.Vector3)=>number[])=>string,g:SVGGElement}[]=[];film:{t0:number,t1:number,box:(t:number)=>number[],from:number,zoom:(t:number)=>number[]}|null=null;img=document.getElementById('foot') as HTMLImageElement;
  CP:Panel[]=[];clips:Clips;panel(o:PanelO){const p=new Panel(o);this.CP.push(p);return p;}
  /** 任意 SVG 图形，内容只由 t 决定 */
  svgf(t0:number,t1:number,fn:(t:number,pr:(v:THREE.Vector3)=>number[])=>string){const g=document.createElementNS('http://www.w3.org/2000/svg','g') as SVGGElement;this.svg.append(g);this.G.push({t0,t1,fn,g});}
  /** 实拍画面：每个输出帧对应一张原始帧，等解码完成才截图 */
  async foot(t:number){await this.clips.draw(t);const f=this.film,e=this.img;if(!f||t<f.t0-1e-6||t>=f.t1){e.style.display='none';return;}const n=f.from+Math.round((t-f.t0)*60),src=`foot/${String(n).padStart(4,'0')}.jpg`;if(e.getAttribute('src')!==src){e.src=src;}await e.decode();e.style.display='';const [l,tp,r,b]=f.box(t),[z,ox,oy]=f.zoom(t);e.style.clipPath=`inset(${tp*100}% ${(1-r)*100}% ${(1-b)*100}% ${l*100}% round ${(l+tp>.002?14:0)}px)`;e.style.transformOrigin='0 0';e.style.transform='none';(e.style as any).objectViewBox=`inset(${oy*(1-1/z)*100}% ${(1-ox)*(1-1/z)*100}% ${(1-oy)*(1-1/z)*100}% ${ox*(1-1/z)*100}%)`;}
  constructor(public W:number,public H:number){this.clips=new Clips(W,H);}
  text(o:Txt){const e=document.createElement('div');e.className='txt '+(o.align||'l')+(o.tag?' tag':'');const ch:HTMLElement[]=[];
    if(o.main){const m=document.createElement('div');m.className='main';m.style.fontSize=(o.size||76)+'px';for(const c of o.main){const w=document.createElement('span'),i=document.createElement('i');w.className='w';i.textContent=c===' '?'\u00a0':c;w.appendChild(i);m.appendChild(w);ch.push(i);}e.appendChild(m);}
    let s:HTMLElement|undefined;if(o.sub){s=document.createElement('div');s.className='sub';s.style.fontSize=(o.subSize||34)+'px';s.innerHTML=o.sub;e.appendChild(s);}this.el.appendChild(e);this.T.push({...o,e,ch,s});}
  pin(o:Pin){const e=document.createElement('div');e.className='pin';e.innerHTML=`<b>${o.label}</b>${o.sub?`<span>${o.sub}</span>`:''}`;this.el.appendChild(e);const n='http://www.w3.org/2000/svg',l=document.createElementNS(n,'path') as SVGPathElement,c=document.createElementNS(n,'circle') as SVGCircleElement;this.svg.append(l,c);this.P.push({...o,e,l,c});}
  draw(t:number,pr:(v:THREE.Vector3)=>number[]){
    for(const o of this.T){const on=t>=o.t0-1e-6&&t<o.t1;o.e.style.display=on?'':'none';if(!on)continue;const out=ii((t-(o.t1-.3))/.3);
      // 位置取整、静止时不留 transform：字的边缘每帧都落在同样的像素上，不会抖
      const ow=o.e.offsetWidth;o.e.style.left=Math.round(o.x*this.W-(o.align==='c'?ow/2:o.align==='r'?ow:0))+'px';o.e.style.top=Math.round(o.y*this.H)+'px';
      // t=0 就要有字：起始时间为负的文字直接处于已进场状态
      o.e.style.setProperty('--k',String(io((t-o.t0)/.5)*(1-out)));o.ch.forEach((c,i)=>{const k=io((t-o.t0-i*.022)/.5);const y=(1-k)*108-out*108;c.style.transform=Math.abs(y)<.02?'none':`translateY(${y}%)`;});
      if(o.s){const k=io((t-o.t0-.22)/.55);o.s.style.opacity=String(k*(1-out));o.s.style.transform=k>.999?'none':`translateX(${(1-k)*(-18)}px)`;}}
    for(const p of this.CP)p.draw(t);
    for(const o of this.G){const on=t>=o.t0-1e-6&&t<o.t1;o.g.innerHTML=on?o.fn(t,pr):'';}
    for(const o of this.P){const on=t>=o.t0&&t<o.t1;const d=on?'':'none';o.e.style.display=d;o.l.style.display=d;o.c.style.display=d;if(!on)continue;const [x,y]=pr(o.p()),k=io((t-o.t0)/.45)*(1-ii((t-(o.t1-.25))/.25)),x2=x+o.dx,y2=y+o.dy,dir=Math.sign(o.dx)||1;
      const ex=x+(x2-x)*k,ey=y+(y2-y)*k;o.l.setAttribute('d',`M${x} ${y}L${ex} ${ey}${k>.9?`h${dir*26*(k-.9)*10}`:''}`);o.c.setAttribute('cx',String(x));o.c.setAttribute('cy',String(y));o.c.setAttribute('r',String(6*k));
      o.e.style.opacity=String(Math.max(0,(k-.55)/.45));o.e.style.left=(x2+dir*36)+'px';o.e.style.top=y2+'px';o.e.style.transform=`translate(${dir<0?'-100%':'0'},-50%)`;}
  }
}
