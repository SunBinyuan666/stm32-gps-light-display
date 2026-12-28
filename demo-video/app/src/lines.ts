import * as THREE from 'three';
import {X,Z,TH} from './board';
const K=.118;export const SX=(x:number)=>(x-584)*K,SZ=(y:number)=>(y+418)*K,SY=16;
const COMMON=`uniform vec2 uRes;`;
/** 沿真实走线流动的光。每段带“离信号源距离”。 */
export class Flow{
  mesh:THREE.Mesh;names:string[];I:Float32Array;F:Float32Array;K:Float32Array;len:Record<string,number>={};u:any;
  constructor(flow:any){this.names=Object.keys(flow);const n=this.names.length;this.I=new Float32Array(n);this.F=new Float32Array(n);this.K=new Float32Array(n);
    const pos:number[]=[],a:number[]=[],idx:number[]=[];let v=0;
    this.names.forEach((nm,i)=>{this.len[nm]=flow[nm].len;for(const s of flow[nm].s){const [l,w,x1,y1,x2,y2,d1,d2]=s;const x=X(x1),z=Z(y1),X2=X(x2),z2=Z(y2),L=Math.hypot(X2-x,z2-z)||1,hx=-(z2-z)/L*w*.5,hz=(X2-x)/L*w*.5,ex=(X2-x)/L*w*.5,ez=(z2-z)/L*w*.5;
      for(const [px,pz,d,s1] of [[x-ex+hx,z-ez+hz,d1,1],[x-ex-hx,z-ez-hz,d1,-1],[X2+ex+hx,z2+ez+hz,d2,1],[X2+ex-hx,z2+ez-hz,d2,-1]]){pos.push(px,l?-TH-.07:.062,pz);a.push(i,d,s1,l);}idx.push(v,v+1,v+2,v+2,v+1,v+3);v+=4;}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('a',new THREE.Float32BufferAttribute(a,4));g.setIndex(idx);
    this.u={uI:{value:this.I},uF:{value:this.F},uK:{value:this.K},uT:{value:0},uTop:{value:0},uBot:{value:0},uCol:{value:new THREE.Color(0x62c7b2)},uCol2:{value:new THREE.Color(0xffc98a)},uPulse:{value:1}};
    const m=new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec4 a;varying vec4 vA;varying float vI,vF,vK;uniform float uI[${n}],uF[${n}],uK[${n}];uniform float uTop,uBot;void main(){vA=a;int i=int(a.x+.5);vI=uI[i];vF=uF[i];vK=uK[i];vec3 p=position;p.y+=a.w>.5?uBot:uTop;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying vec4 vA;varying float vI,vF,vK;uniform float uT,uPulse;uniform vec3 uCol,uCol2;void main(){float d=vA.y;float on=smoothstep(0.,1.2,vF-d);float head=exp(-pow((vF-d-1.)/2.2,2.))*step(0.,vF-d+1.5);float ph=fract((d-uT*26.)/15.);float pulse=exp(-pow((ph-.5)/.075,2.))*uPulse;float e=1.-.45*abs(vA.z);float k=vI*(on*(.5+1.9*pulse)+head*3.2);vec3 c=mix(mix(uCol,vec3(1.,.5,.16),vK),uCol2,clamp(head*.7+pulse*.35,0.,1.));gl_FragColor=vec4(c*k*e,clamp(on*vI*.55,0.,.7));}`});
    this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;}
  set(nm:string,i:number,f:number,c=0){const k=this.names.indexOf(nm);if(k>=0){this.I[k]=i;this.F[k]=f;this.K[k]=c;}}
}
/** 原理图连线 <-> PCB 走线 的形变线条 */
export class Morph{
  mesh:THREE.Mesh;labels:THREE.Mesh;u:any;
  constructor(sch:any,flow:any,parts:any,font:string){
    const segs:any[]=[];const push=(a:number[],b:number[],w:number[],c:number,m:number,dl:number,kind:number)=>segs.push({a,b,w,c,m,dl,kind});
    const by:Record<string,any[]>={};
    for(const w of sch.wires)for(const l of w.l){const key=flow[w.net]?w.net:'';(by[key]??=[]).push({l,m:w.m,mod:w.mod||0});}
    const near=(m:number,x:number,y:number)=>{let b:any=null,bd=1e9;for(const r in sch.parts){const p=sch.parts[r];if(p.m!==m||!parts[r])continue;const d=Math.hypot(p.x-x,p.y-y);if(d<bd){bd=d;b=r;}}return b;};
    const toPart=(r:string,x:number,y:number)=>{const p=sch.parts[r],q=parts[r];return [q.x+(x-p.x)*.05,.09,q.z+(y-p.y)*.05];};
    let ni=0;for(const k in by){const A=by[k];ni++;
      if(k&&!A[0].mod){const Bs=[...flow[k].s].sort((p:any,q:any)=>p[6]-q[6]),N=Math.max(A.length,Bs.length)*1;for(let i=0;i<N;i++){const s=A[Math.floor(i*A.length/N)],t=Bs[Math.floor(i*Bs.length/N)],n=Bs.length>=A.length;
          let [x1,y1,x2,y2]=s.l;if(n){const per=N/A.length,j=(i%per)/per,j2=j+1/per;[x1,y1,x2,y2]=[x1+(x2-x1)*j,y1+(y2-y1)*j,x1+(x2-x1)*Math.min(1,j2),y1+(y2-y1)*Math.min(1,j2)];}
          const sw=(x2-x1)*(t[4]-t[2])+(y2-y1)*(t[5]-t[3])<0,o=sw?[4,5,2,3]:[2,3,4,5],ly=t[0]?-TH-.08:.07;push([SX(x1),SY,SZ(y1),SX(x2),SY,SZ(y2)],[X(t[o[0]]),ly,Z(t[o[1]]),X(t[o[2]]),ly,Z(t[o[3]])],[.16,t[1]],1,s.m,(ni*5%9)/9,0);}}
      else for(const s of A){const [x1,y1,x2,y2]=s.l,r=near(s.m,(x1+x2)/2,(y1+y2)/2);if(!r)continue;push([SX(x1),SY,SZ(y1),SX(x2),SY,SZ(y2)],[...toPart(r,x1,y1),...toPart(r,x2,y2)],[.14,.05],s.mod?2:1,s.m,.5,1);}}
    for(const p of sch.prims){if(p.m<0)continue;const q=p.p,n=q.length/2,r=parts[p.r]?p.r:near(p.m,q[0],q[1]);if(!r)continue;for(let i=0;i<(p.c?n:n-1);i++){const j=(i+1)%n,x1=q[2*i],y1=q[2*i+1],x2=q[2*j],y2=q[2*j+1];push([SX(x1),SY,SZ(y1),SX(x2),SY,SZ(y2)],[...toPart(r,x1,y1),...toPart(r,x2,y2)],[p.r?.17:.12,.05],p.mod?2:0,p.m,.35,1);}}
    const A:number[]=[],A2:number[]=[],Bb:number[]=[],B2:number[]=[],E:number[]=[],F:number[]=[],idx:number[]=[];let v=0;
    for(const s of segs){for(const [e,sd] of[[0,1],[0,-1],[1,1],[1,-1]]){A.push(...s.a.slice(0,3));A2.push(...s.a.slice(3));Bb.push(...s.b.slice(0,3));B2.push(...s.b.slice(3));E.push(e,sd,s.w[0],s.w[1]);F.push(s.c,s.m,s.dl,s.kind);}idx.push(v,v+1,v+2,v+2,v+1,v+3);v+=4;}
    const g=new THREE.BufferGeometry();const at=(n:string,a:number[],k:number)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));at('position',A,3);at('a2',A2,3);at('b1',Bb,3);at('b2',B2,3);at('e',E,4);at('f',F,4);g.setIndex(idx);
    this.u={uMM:{value:new Float32Array(12)},uOff:{value:Array.from({length:12},()=>new THREE.Vector2())},uA:{value:0},uMod:{value:new Float32Array(12).fill(1)},uBase:{value:.5}};
    this.mesh=new THREE.Mesh(g,new THREE.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,depthTest:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec3 a2,b1,b2;attribute vec4 e,f;uniform float uMM[12],uMod[12];uniform vec2 uOff[12];varying vec4 vF;varying float vS,vL,vK;float ez(float x){return x*x*x*(x*(x*6.-15.)+10.);}void main(){vF=f;int mi=int(f.y+.5);float k=ez(clamp(uMM[mi]*1.45-f.z*.45,0.,1.));vK=k;vec3 o=vec3(uOff[mi].x,0.,uOff[mi].y);vec3 p=mix(position+o,b1,k),q=mix(a2+o,b2,k);float h=sin(k*3.14159)*6.;p.y+=h;q.y+=h;vec3 d=q-p;float L=length(d.xz);vec2 n=L>1e-4?vec2(-d.z,d.x)/L:vec2(0.);float w=mix(e.z,e.w,k)*.5;vec3 r=mix(p,q,e.x);r.xz+=n*w*e.y;vec2 t=L>1e-4?d.xz/L:vec2(0.);r.xz+=t*w*(e.x*2.-1.);vS=e.y;vL=uMod[int(f.y+.5)];gl_Position=projectionMatrix*modelViewMatrix*vec4(r,1.);}`,
      fragmentShader:`varying vec4 vF;varying float vS,vL,vK;uniform float uA,uBase;void main(){vec3 cu=vec3(.86,.47,.2),sg=vec3(.16,.62,.5),am=vec3(1.,.42,.12);vec3 c=vF.x<.5?cu:(vF.x<1.5?sg:am);float a=uA*mix(1.,1.-smoothstep(.72,1.,vK),step(.5,vF.w));float b=mix(uBase*.42+vL*1.1,1.7,vK);gl_FragColor=vec4(c*b*a*(1.-.3*abs(vS)),a*.6);}`}));
    this.mesh.frustumCulled=false;this.mesh.renderOrder=8;
    // 文字层
    const S=7,cv=document.createElement('canvas');cv.width=1169*S;cv.height=827*S;const c=cv.getContext('2d')!;c.fillStyle='#fff';
    for(const t of sch.texts){if(t.m<0||/SCREW/.test(t.t))continue;const sz=(t.k==='n'?6.4:t.k==='d'?9:7.6)*S;c.font=`${t.k==='d'?600:400} ${sz}px ${font}`;const al=t.a as string;c.textAlign=al.startsWith('L')?'left':al.startsWith('R')?'right':'center';c.textBaseline=al.includes('BOTTOM')?'alphabetic':al.includes('TOP')?'top':'middle';
      c.fillStyle=t.k==='d'?'#ff8080':t.k==='w'?'#80ff80':'#8080ff';c.fillText(t.t,t.x*S,(t.y+827)*S-(al.includes('BOTTOM')?S:0));}
    const tx=new THREE.CanvasTexture(cv);tx.anisotropy=16;tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;
    const pg=new THREE.BufferGeometry();{const P:number[]=[],U:number[]=[],Mi:number[]=[],Ix:number[]=[];sch.mods.forEach((m:any,i:number)=>{const [x0,y0,x1,y1]=m.box,b=P.length/3;for(const [x,y] of[[x0,y0],[x1,y0],[x0,y1],[x1,y1]]){P.push(SX(x),0,SZ(y));U.push(x/1169,-y/827);Mi.push(i);}Ix.push(b,b+2,b+1,b+1,b+2,b+3);});
    pg.setAttribute('position',new THREE.Float32BufferAttribute(P,3));pg.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));pg.setAttribute('mi',new THREE.Float32BufferAttribute(Mi,1));pg.setIndex(Ix);}
    this.labels=new THREE.Mesh(pg,new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{map:{value:tx},uA:{value:0},uBase:this.u.uBase,uMod:this.u.uMod,uOff:this.u.uOff,uMM:this.u.uMM},side:THREE.DoubleSide,
      vertexShader:`attribute float mi;varying vec2 vU;varying float vL;uniform float uMod[12],uMM[12];uniform vec2 uOff[12];void main(){vU=uv;int i=int(mi+.5);vL=uMod[i];vA2=1.-smoothstep(0.,.12,uMM[i]);vec3 p=position;p.xz+=uOff[i];gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`.replace('varying float vL;','varying float vL,vA2;'),
      fragmentShader:`varying vec2 vU;uniform sampler2D map;uniform float uA,uBase;varying float vL,vA2;void main(){vec4 t=texture2D(map,vU);float l=vL;t.a*=vA2;gl_FragColor=vec4(vec3(.78,.8,.74),t.a*uA*(.44*uBase+.75*l));}`}));
    this.labels.frustumCulled=false;this.labels.position.set(0,SY+.02,0);this.labels.renderOrder=9;}
}

/** 过孔里的光柱：信号过孔跟随所在网络的光，接地过孔按离中心的距离依次亮起 */
export class Beams{
  mesh:THREE.InstancedMesh;v:{x:number,z:number,n:string,d:number}[]=[];col:Float32Array;gnd=0;gr=0;u:any;
  constructor(flowD:any,holes:number[][],private flow:Flow){
    const sd=(x:number,y:number,s:number[])=>{const [,,a,b,c,d]=s,L=(c-a)**2+(d-b)**2,t=L?Math.min(1,Math.max(0,((x-a)*(c-a)+(y-b)*(d-b))/L)):0;return [Math.hypot(x-a-t*(c-a),y-b-t*(d-b)),s[6]+(s[7]-s[6])*t];};
    for(const h of holes){if(h[4]>=.5||!h[5])continue;let n='',dd=0;const lay=new Set<number>();for(const k in flowD)for(const s of flowD[k].s){const [q,d]=sd(h[0],h[1],s);if(q<.12){n=k;dd=d;lay.add(s[0]);}}if(n&&lay.size<2)continue;this.v.push({x:X(h[0]),z:Z(h[1]),n,d:dd});}
    const g=new THREE.CylinderGeometry(.13,.13,1,8,1,true);this.u={};
    this.mesh=new THREE.InstancedMesh(g,new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),this.v.length);this.mesh.frustumCulled=false;this.mesh.renderOrder=6;this.col=new Float32Array(this.v.length*3);this.mesh.instanceColor=new THREE.InstancedBufferAttribute(this.col,3);}
  update(top:number,bot:number,on:boolean){this.mesh.visible=on;if(!on)return;const m=new THREE.Matrix4(),h=Math.max(.01,top-bot);this.v.forEach((v,i)=>{m.makeScale(1,h,1);m.setPosition(v.x,(top+bot)/2,v.z);this.mesh.setMatrixAt(i,m);let a=0,c=[1,.5,.16];
      if(v.n){const k=this.flow.names.indexOf(v.n);a=this.flow.I[k]*Math.min(1,Math.max(0,(this.flow.F[k]-v.d)/2))*.9;if(!this.flow.K[k])c=[.16,.62,.5];}else a=this.gnd*Math.min(1,Math.max(0,(this.gr-Math.hypot(v.x,v.z))/3));
      for(let j=0;j<3;j++)this.col[i*3+j]=c[j]*a;});this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor!.needsUpdate=true;}
}
