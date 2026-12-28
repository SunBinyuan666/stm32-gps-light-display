import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
// 单位 mm。板中心为原点；x 向右，-z 为板的上方，y=0 为板顶面。
export const X=(x:number)=>x-40, Z=(y:number)=>25-y, TH=1.2;
export const C={bg:0x0e1513,text:'#E6E8E1',copper:0xc08a4e,signal:0x62c7b2};
type Poly=number[][];
const shape=(p:Poly)=>{const v=(r:number[])=>{const o:THREE.Vector2[]=[];for(let i=0;i<r.length;i+=2)o.push(new THREE.Vector2(X(r[i]),r[i+1]-25));return o;};
  const s=new THREE.Shape(v(p[0]));for(let i=1;i<p.length;i++)s.holes.push(new THREE.Path(v(p[i])));return s;};
function sheet(ps:Poly[],y:number,h:number,mat:THREE.Material,down=false){
  const g=h>0?new THREE.ExtrudeGeometry(ps.map(shape),{depth:h,bevelEnabled:false,curveSegments:1}):new THREE.ShapeGeometry(ps.map(shape),1);
  g.rotateX(-Math.PI/2);g.translate(0,down?y-h:y,0);
  const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.castShadow=false;return m;}
export const mats={
  mask:new THREE.MeshPhysicalMaterial({color:0x090a0b,roughness:.55,metalness:0,clearcoat:.12,clearcoatRoughness:.38,side:THREE.DoubleSide}),
  maskCu:new THREE.MeshPhysicalMaterial({color:0x17191c,roughness:.42,metalness:.12,clearcoat:.14,clearcoatRoughness:.4,side:THREE.DoubleSide}),
  gold:new THREE.MeshStandardMaterial({color:0xc4c6c4,roughness:.3,metalness:1,side:THREE.DoubleSide}),
  copper:new THREE.MeshStandardMaterial({color:0xc6804a,roughness:.45,metalness:1,side:THREE.DoubleSide}),
  silk:new THREE.MeshStandardMaterial({color:0xe9ebe6,roughness:.75,side:THREE.DoubleSide}),
  fr4:new THREE.MeshStandardMaterial({color:0x8d7f45,roughness:.7,side:THREE.DoubleSide}),
};
const M=(color:number,roughness:number,metalness=0,o:any={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...o});
const P={black:M(0x131416,.55),blackG:M(0x1b1c1f,.38),tin:M(0xc9ccd0,.3,1),steel:M(0xa9adb1,.32,1),goldP:M(0xd3a04c,.25,1),white:M(0xd8d9d4,.5),red:M(0xb3140f,.38),brown:M(0x4b3129,.55),green:M(0x0b5a2c,.5),orange:M(0xb4501c,.55),ldr:M(0xb9b3a4,.45),trace:M(0x5a5148,.5)};
const B=(w:number,h:number,d:number,x:number,y:number,z:number,m:THREE.Material,r=.08)=>{const e=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.01,h/2.01,d/2.01)),m);e.position.set(x,y+h/2,z);return e;};
const Cy=(r1:number,r2:number,h:number,x:number,y:number,z:number,m:THREE.Material,n=64)=>{const e=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);e.position.set(x,y+h/2,z);return e;};
const G=(...m:THREE.Object3D[])=>{const g=new THREE.Group();g.add(...m);return g;};
function lathe(pts:number[][],m:THREE.Material){return new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(p[0],p[1])),72),m);}
const custom:Record<string,()=>THREE.Group>={
  button(){const g=G(B(6,3.3,6,0,.1,0,P.blackG,.25),B(5.5,.18,5.5,0,3.35,0,P.steel,.05),lathe([[0,3.5],[1.72,3.5],[1.7,4.85],[1.45,5.05],[0,5.05]],P.blackG));g.children.pop();
    for(const x of[-1,1])for(const z of[-1,1])g.add(B(1.5,.16,.7,x*3.85,.05,z*2.25,P.tin,.04),B(.16,1.1,.7,x*3.08,.05,z*2.25,P.tin,.04),Cy(.32,.32,.12,x*2.15,3.5,z*2.15,P.blackG,20));return g;},
  cap(){return G(lathe([[0,2.4],[1.72,2.4],[1.72,3.5],[1.7,4.85],[1.45,5.05],[0,5.05]],P.blackG));},
  buzzer(){const g=G(lathe([[0,.2],[4.4,.2],[4.5,.35],[4.5,5.2],[4.28,5.5],[1,5.5],[.85,5.35],[.85,4.2],[0,4.2]],P.black));
    g.add(B(1.1,.06,.26,-2.7,5.48,-1.6,P.white,.02),B(.26,.06,1.1,-2.7,5.48,-1.6,P.white,.02));return g;},
  battery(){const s=new THREE.Shape();const n=30;for(let i=0;i<=n*4;i++){const a=i/(n*4)*Math.PI*2,k=(i%4<2)?7.5:7.15;const x=Math.cos(a)*k,y=Math.sin(a)*k;i?s.lineTo(x,y):s.moveTo(x,y);}
    const h=new THREE.Path();h.absarc(0,0,6.3,0,Math.PI*2,true);s.holes.push(h);
    const r=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:4.1,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:2}),P.brown);r.rotation.x=-Math.PI/2;r.position.y=.3;
    return G(r,Cy(7,7,.7,0,.15,0,P.brown),B(3.4,4.3,8.2,6.1,.15,0,P.brown,.3),B(10,.22,2.2,-1.2,.95,0,P.goldP,.08),B(4.2,.2,1,-.4,1.35,0,P.goldP,.08),B(.25,3.2,5,4.9,1,0,P.goldP,.08),B(4.2,.25,2.7,-7.4,.04,0,P.goldP,.06),B(2.8,.25,2.7,7.6,.04,0,P.goldP,.06));},
  gnss(){const g=G(B(9.7,.8,10.1,0,.05,0,P.green,.05),B(8.1,1.55,9.3,0,.85,0,P.steel,.22));
    for(let i=0;i<9;i++)for(const s of[-1,1])g.add(B(.75,.84,.72,s*4.62,.03,(i-4)*1.1,P.goldP,.1));
    g.add(Cy(.28,.28,.02,-3.2,2.4,-3.9,P.black,24));return g;},
  sma(){const g=G(B(6.4,1.1,6.4,0,.35,0,P.goldP,.12),B(5.9,7.2,5.9,0,1.45,0,P.goldP,.55));
    for(const x of[-1,1])for(const z of[-1,1])g.add(Cy(.5,.5,2.6,x*2.54,-2.1,z*2.54,P.goldP,20));
    const p:number[][]=[[0,0],[1.9,0],[2.5,.3],[2.6,1.2],[3.05,1.4]];for(let y=1.6;y<8.6;y+=.62)p.push([3.12,y],[3.12,y+.2],[2.84,y+.34],[2.84,y+.5]);p.push([3.0,8.9],[2.35,8.9],[2.3,4],[0,4]);
    const b=lathe(p,P.goldP);b.rotation.z=-Math.PI/2;b.position.set(2.7,5.4,0);g.add(b);const c=Cy(.6,.6,4.5,0,0,0,P.goldP,24);c.rotation.z=-Math.PI/2;c.position.set(9,5.4,0);g.add(c);return g;},
  ldr(){const s=new THREE.Shape();s.absellipse(0,0,2.55,2.15,0,Math.PI*2);const e=(h:number,b:number,m:THREE.Material,y:number)=>{const q=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,curveSegments:40}),m);q.rotation.x=-Math.PI/2;q.position.y=y;return q;};
    const g=G(e(1.5,0,P.ldr,.45),e(.25,0,P.ldr,2.0));for(let i=0;i<6;i++){const z=-1.25+i*.5;g.add(B(2.1,.05,.13,0,2.29,z,P.trace,.02));if(i<5)g.add(B(.13,.05,.6,i%2?-1:1,2.29,z+.25,P.trace,.02));}
    for(const x of[-1.5,1.5])g.add(Cy(.25,.25,2,x,-1.5,0,P.tin,16));return g;},
};
const KI:[RegExp,string][]=[[/^R0603/,'R0603'],[/^C0603/,'C0603'],[/^L0603/,'L0603'],[/^LED0603/,'LED0603'],[/^SOT-23-5/,'SOT235'],[/^SOT-23/,'SOT23'],[/^SOD-323/,'SOD323'],[/^SOP-8/,'SOP8'],[/^LQFP-48/,'LQFP48'],[/^CRYSTAL/,'XTAL'],[/^USB-C/,'USBC'],[/^CONN-TH/,'XH2'],[/^HDR-TH_4P/,'HDR4'],[/^HDR-TH_8P/,'SOCK8']];
const CU:Record<string,string>={BT1:'battery',BUZZER1:'buzzer',CN2:'gnss',RF1:'sma',R13:'ldr',RST1:'button',SW1:'button',SW2:'button',SW3:'button'};
function flatten(src:THREE.Object3D){ // 同材质合并，减少绘制次数
  src.updateMatrixWorld(true);const by=new Map<string,{m:THREE.Material,g:THREE.BufferGeometry[]}>();
  src.traverse(o=>{const m=o as THREE.Mesh;if(!m.isMesh)return;let g=m.geometry.clone().applyMatrix4(m.matrixWorld);if(g.index)g=g.toNonIndexed();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);if(!g.attributes.normal)g.computeVertexNormals();
    const mt=m.material as THREE.MeshStandardMaterial;const k=mt.color?mt.color.getHexString()+(mt.metalness>.5?'m':'')+mt.roughness.toFixed(2):mt.uuid;if(!by.has(k))by.set(k,{m:mt,g:[]});by.get(k)!.g.push(g);});
  const out=new THREE.Group();by.forEach(v=>{const m=new THREE.Mesh(mergeGeometries(v.g),v.m);m.castShadow=m.receiveShadow=true;out.add(m);});return out;}
export interface Part{cap?:THREE.Object3D,ref:string,g:THREE.Group,x:number,y:number,h:number}
export async function buildBoard(){
  const d=await(await fetch('board.json')).json(),pin1=await(await fetch('models/pin1.json')).json();
  const root=new THREE.Group(),L={silk:new THREE.Group(),top:new THREE.Group(),core:new THREE.Group(),bot:new THREE.Group(),parts:new THREE.Group()};
  root.add(L.silk,L.top,L.core,L.bot,L.parts);
  const outline:Poly=d.board[0];const circ=(h:number[],r=h[4]/2)=>{const o:number[]=[],a=Math.atan2(h[3]-h[1],h[2]-h[0]),n=20;for(let i=0;i<=n;i++){const t=a+Math.PI/2+Math.PI*i/n;o.push(h[0]+r*Math.cos(t),h[1]+r*Math.sin(t));}for(let i=0;i<=n;i++){const t=a-Math.PI/2+Math.PI*i/n;o.push(h[2]+r*Math.cos(t),h[3]+r*Math.sin(t));}return o;};
  // 超出板边或相互重叠的孔不参与挖孔，避免三角化出错
  const hs=(d.holes as number[][]),holed:Poly=[outline[0],...hs.map(h=>circ(h))];
  const core=sheet([holed],-TH+.02,TH-.04,mats.fr4);core.castShadow=true;L.core.add(core);
  const mk=sheet([holed],0,0,mats.mask),mb=sheet([holed],-TH,0,mats.mask);L.core.add(mk,mb);
  L.core.add(sheet(d.openTop,.006,0,mats.fr4));
  const maskCuT=mats.maskCu.clone(),maskCuB=mats.maskCu.clone();
  L.top.add(sheet(d.copTopMask,.004,.035,maskCuT),sheet(d.copTopBare,.004,.05,mats.gold));
  L.bot.add(sheet(d.copBotMask,-TH-.004,.035,maskCuB,true),sheet(d.copBotBare,-TH-.004,.05,mats.gold,true));
  L.silk.add(sheet(d.silk,.047,0,mats.silk));
  const bar=hs.filter(h=>h[5]).map(h=>{const g=new THREE.CylinderGeometry(h[4]/2-.005,h[4]/2-.005,TH+.06,h[4]>1?40:14,1,true);g.scale(h[0]!==h[2]?1:1,1,1);g.translate((X(h[0])+X(h[2]))/2,-TH/2,Z((h[1]+h[3])/2));return h[0]!==h[2]?null:g;}).filter(Boolean) as THREE.BufferGeometry[];
  const barrels=new THREE.Mesh(mergeGeometries(bar),mats.gold);L.core.add(barrels);
  // 器件
  const gl=new GLTFLoader(),cache:Record<string,THREE.Group>={};
  await Promise.all([...new Set(KI.map(k=>k[1]))].map(async k=>{const s=(await gl.loadAsync(`models/${k}.glb`)).scene;s.scale.setScalar(1000);s.position.y=-TH;const w=new THREE.Group();w.add(s);w.traverse(o=>{const m=(o as THREE.Mesh).material as THREE.MeshStandardMaterial;if(m?.color){const c=m.color,l=(c.r+c.g+c.b)/3,sat=Math.max(c.r,c.g,c.b)-Math.min(c.r,c.g,c.b);m.side=THREE.DoubleSide;
      if(sat<.08&&l>.3&&k!=='XH2'&&k!=='LED0603'){m.metalness=1;m.roughness=.3;m.color.setHex(0xc9ccd0);}else if(l<.12){m.metalness=0;m.roughness=.5;m.color.setHex(0x17181b);}else if(sat>.15&&k.match(/SOCK|HDR|USB|LQFP/)){m.metalness=1;m.roughness=.28;}else{m.metalness=0;m.roughness=.5;}if(k==='C0603'&&!m.metalness)m.color.setHex(0x9a7a50);}});cache[k]=flatten(w);}));
  for(const k in custom)cache['_'+k]=flatten(custom[k]());
  const p1=new Map<string,number[]>();for(const p of d.pads){const m=/^(.+)_1$/.exec(p[0]);if(m&&!p1.has(m[1]))p1.set(m[1],p);}
  const parts:Record<string,Part>={};
  for(const q of d.parts){
    if(q.ref.startsWith('SCREW'))continue;const g=new THREE.Group();let rot=0,px=q.x,py=q.y;
    let cap:THREE.Object3D|undefined;if(CU[q.ref])g.add(cache['_'+CU[q.ref]].clone());if(CU[q.ref]==='button'){cap=cache['_cap'].clone();g.add(cap);}
    if(!CU[q.ref]){const k=KI.find(k=>k[0].test(q.fp))![1];g.add(cache[k].clone());const a=pin1[k],b=p1.get(q.ref) as any;
      if(k==='USBC'){rot=Math.PI/2;px=q.x-.35;}
      else if(k==='XH2'){rot=Math.PI/2;px=b[1];py=q.y-1.25;}
      else{const off=[b[1]-q.x,b[2]-q.y];
        if(k==='HDR4'||k==='SOCK8'){ // 库模型以 1 脚为原点，沿 -y 排列
          rot=Math.atan2(-off[1],-off[0])+Math.PI/2;px=b[1];py=b[2];}
        else{let best=1e9;for(let i=0;i<4;i++){const t=i*Math.PI/2,x=a[0]*Math.cos(t)-a[1]*Math.sin(t),y=a[0]*Math.sin(t)+a[1]*Math.cos(t),e=Math.hypot(x-off[0],y-off[1]);if(e<best){best=e;rot=t;}}if(best>.6)console.warn('pin1 偏差',q.ref,best.toFixed(2));}}}
    g.rotation.y=rot;g.position.set(X(px),.05,Z(py));const w=new THREE.Group();w.add(g);w.name=q.ref;L.parts.add(w);
    const bb=new THREE.Box3().setFromObject(w);parts[q.ref]={cap,ref:q.ref,g:w,x:X(q.x),y:Z(q.y),h:bb.max.y};
  }
  // 屏幕模块：尺寸和位置按用户实物录像目测（约 39 x 31 mm，插在 P1 上，居中于 P1），属示意外形
  const sg=new THREE.Group(),blue=M(0x0d3f8f,.42),pcb=(()=>{const s=new THREE.Shape(),w=39,h=31,r=.6;s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
    for(const x of[-1,1])for(const y of[-1,1]){const p=new THREE.Path();p.absarc(x*(w/2-2.4),y*(h/2-2.4),1.25,0,Math.PI*2,true);s.holes.push(p);}const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:1.2,bevelEnabled:false,curveSegments:32}),blue);m.rotation.x=-Math.PI/2;return m;})();
  const body=G(pcb,B(27.6,1.5,28,.6,1.2,-.6,P.blackG,.15),B(15,.25,2.6,.6,1.3,14.6,P.brown,.05));
  for(const x of[-1,1])for(const z of[-1,1]){const q=new THREE.Mesh(new THREE.RingGeometry(1.25,2.05,48).rotateX(-Math.PI/2),mats.gold);q.position.set(x*17.1,1.21,z*13.1);body.add(q);}
  const px0=-16.7;body.add(B(2.5,2.5,20.3,px0,-2.5,0,P.black,.1));for(let i=0;i<8;i++){const z=(i-3.5)*2.54;body.add(B(.64,11,.64,px0,-8.6,z,P.goldP,.1),lathe([[1,1.2],[.75,1.5],[.4,1.95],[0,2.1]],P.tin).translateX(px0).translateZ(z));}
  sg.add(flatten(body));
  const img=await Promise.all([0,1,2,3,4,5].map(async i=>{const m=new Image();m.src=`lcd${i}.png`;await m.decode();return m;}));const cv=document.createElement('canvas');cv.width=cv.height=1200;const c2=cv.getContext('2d')!;c2.imageSmoothingEnabled=false;
  const pages=img.map(m=>{c2.drawImage(m,0,0,1200,1200);const k=document.createElement('canvas');k.width=k.height=1200;k.getContext('2d')!.drawImage(cv,0,0);const t=new THREE.CanvasTexture(k);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=16;return t;});
  const lcd=new THREE.Mesh(new THREE.PlaneGeometry(24.4,24.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:pages[0],color:0}));lcd.position.set(.6,2.72,-.9);sg.add(lcd);
  sg.position.set(X(3)-px0,11.2,Z(27));const sw=new THREE.Group();sw.add(sg);root.add(sw);
  // 固件实时画面：从图集里取一格，放大到贴图
  const lcv=document.createElement('canvas');lcv.width=lcv.height=1200;const lc=lcv.getContext('2d')!;lc.imageSmoothingEnabled=false;const live=new THREE.CanvasTexture(lcv);live.colorSpace=THREE.SRGBColorSpace;live.anisotropy=16;let atlas:HTMLImageElement|null=null,last=-1;
  const setLive=async(f:string)=>{atlas=new Image();atlas.src=f;await atlas.decode();},showLive=(i:number,cols:number)=>{if(!atlas||i===last)return;last=i;lc.drawImage(atlas,(i%cols)*240,Math.floor(i/cols)*240,240,240,0,0,1200,1200);live.needsUpdate=true;};
  // 指示灯发光面：LED1 红，LED2~4 绿
  const gc=document.createElement('canvas');gc.width=gc.height=128;const gx=gc.getContext('2d')!,gg=gx.createRadialGradient(64,64,0,64,64,64);gg.addColorStop(0,'rgba(255,255,255,1)');gg.addColorStop(.12,'rgba(255,255,255,.75)');gg.addColorStop(.35,'rgba(255,255,255,.22)');gg.addColorStop(1,'rgba(255,255,255,0)');gx.fillStyle=gg;gx.fillRect(0,0,128,128);const gt=new THREE.CanvasTexture(gc);
  const leds:Record<string,THREE.MeshBasicMaterial>={};for(const r of['LED1','LED2','LED3','LED4']){const m=new THREE.MeshBasicMaterial({color:0}),b=new THREE.Mesh(new RoundedBoxGeometry(.95,.42,.72,2,.1),m);b.position.set(parts[r].x,parts[r].h-.13,parts[r].y);b.visible=false;const hm=new THREE.MeshBasicMaterial({map:gt,color:0,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:m.toneMapped}),hq=new THREE.Mesh(new THREE.PlaneGeometry(8.5,8.5),hm);hq.rotation.x=-Math.PI/2;hq.position.y=.16;b.add(hq);(m as any).glow=hm;parts[r].g.add(b);leds[r]=m;(m as any).box=b;}
  // 改板飞线（来自用户说明）：H1 的 3.3 V 串 1 kΩ 到 R14 的 2 号焊盘；R15 两端短接。走向为示意
  const fly=new THREE.Group(),fm=M(0xd06a1c,.45),V=(x:number,y:number,h:number)=>new THREE.Vector3(X(x),h,Z(y));
  const tube=(p:THREE.Vector3[])=>new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),80,.32,12),fm);
  fly.add(tube([V(18.29,47.3,1),V(18.6,45,3.6),V(20.5,41,5),V(21.6,36.5,5)]),tube([V(21.6,27.5,5),V(21.4,22.5,4.6),V(20.2,17.6,2.6),V(18.8,15.95,.8)]));
  const rb=Cy(.95,.95,5.4,0,-2.7,0,M(0xc9b48a,.5),28);const rg=new THREE.Group();rg.add(rb);for(const [i,c] of[[-1.5,0x5a2d12],[-.6,0x111111],[.3,0xa8201a],[1.7,0xb98a2c]] as number[][])rg.add(Cy(.98,.98,.42,0,i-.2,0,M(c,.45),28));rg.add(Cy(.22,.22,9.2,0,-4.6,0,P.tin,12));rg.rotation.x=Math.PI/2;rg.position.copy(V(21.6,32,5));fly.add(rg);
  const bl=(x:number,y:number,r:number)=>{const m=new THREE.Mesh(new THREE.SphereGeometry(r,24,16),P.tin);m.scale.y=.7;m.position.copy(V(x,y,.35));return m;};fly.add(bl(18.8,15.95,.7),bl(18.29,47.3,.7),bl(18.75,17.83,.62),bl(20.35,17.83,.62),B(1.7,.3,.45,X(19.55),.62,Z(17.83),P.tin,.12));
  fly.traverse(o=>{o.castShadow=o.receiveShadow=true;});fly.visible=false;root.add(fly);
  return {root,L,parts,data:d,maskCuT,maskCuB,screen:sw,lcd,pages,leds,fly,live,setLive,showLive};
}
export function studioEnv(r:THREE.WebGLRenderer){ // 自制棚灯环境：两块柔光箱 + 一条轮廓光
  const s=new THREE.Scene();s.background=new THREE.Color(0x05090a);
  const q=(w:number,h:number,x:number,y:number,z:number,c:number,i:number)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i),side:THREE.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);s.add(m);};
  q(9,4,-4,8,-3,0xf4f4ef,4);q(3,10,10,4,1,0xcfe9e4,3.2);q(14,1,0,3.2,-11,0xffe9d0,4.5);q(5,3,-9,3,7,0x8fc9bd,1.3);q(30,30,0,-9,0,0x0a100e,.6);
  const p=new THREE.PMREMGenerator(r);const t=p.fromScene(s,.03).texture;p.dispose();return t;}
