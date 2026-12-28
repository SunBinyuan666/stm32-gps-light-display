import * as THREE from 'three';
import {gsap} from 'gsap';
import {buildBoard,X,Z} from './board';
import {Flow,Morph,Beams} from './lines';
import {Stage,Cam} from './stage';
import {Overlay} from './overlay';
import {films} from './films';
const q=new URLSearchParams(location.search),film=films[q.get('film')||'sample'];const [W,H]=film.size;
document.documentElement.style.setProperty('--w',W+'px');document.documentElement.style.setProperty('--h',H+'px');
(async()=>{
  await Promise.all(['400 40px "NSC"','600 40px "NSC"','800 40px "NSC"','400 40px "MONO"'].map(f=>document.fonts.load(f,'板子A1')));
  const st=new Stage(W,H,+(q.get('n')||24)),base=st.N;const bd=await buildBoard();st.scene.add(bd.root);
  const [flowD,sch]=await Promise.all(['flow.json','sch.json'].map(async f=>(await fetch(f)).json()));
  const flow=new Flow(flowD),pp:any={};for(const r in bd.parts)pp[r]={x:bd.parts[r].x,z:bd.parts[r].y};
  const morph=new Morph(sch,flowD,pp,'"MONO","NSC"');const beams=new Beams(flowD,bd.data.holes,flow);st.scene.add(flow.mesh,morph.mesh,morph.labels,beams.mesh);
  const S:any={cam:{} as Cam,lum:1,ex:0,floor:-9,morph:1,mA:0,lab:0,flowI:0,bloom:.5,cop:0,partsY:0,scrX:0,scrY:0,scrOn:0,page:0,led:0,scr:1,mm:0,xray:0,hold:0,fly:0,beam:0,rim:1,base:.5,live:0};
  const tl=gsap.timeline({paused:true});const ctx={S,tl,st,bd,flow,flowD,morph,beams,sch,W,H,parts:bd.parts,overlay:new Overlay(W,H)};
  const film_=film.build(ctx);await film_.load?.();tl.time(0);
  const cu=new THREE.Color(0xb5713f),b0=new THREE.Color(0x17191c);
  let shut=.5,fast=0;const probe=(t:number)=>{const c=state(Math.max(0,t));return [c.tx,c.ty,c.tz,c.az,c.el,c.d,c.sx,c.sy];}; // fast：每帧画面大约移动了多少（占画面比例），快则加密采样，避免重影
  const state=(t:number):Cam=>{tl.time(t);film_.frame?.(t);
    st.lum=S.lum;st.rimK=(1-.8*S.cop)*S.rim;morph.u.uBase.value=S.base;const mo=S.mA>0&&(S.mm?1:S.morph>.001&&S.morph<.999);st.N=Math.max(8,Math.round(base*(mo||fast>.012?2:S.cam.ap>.2&&S.cam.d<60?1:.6)));shut=mo?.2:.5;st.bloom=S.bloom;st.floor.position.y=S.floor;const e=S.ex;
    bd.fly.visible=S.fly>.5;(flow.mesh.material as THREE.ShaderMaterial).depthTest=S.xray<.5;beams.update(e*7+.05,-e*8-1.25,S.beam>.5);bd.L.parts.position.y=S.hold?0:e*17+S.partsY;bd.L.silk.position.y=e*11.5;bd.L.top.position.y=e*7;bd.L.bot.position.y=-e*8;flow.u.uTop.value=e*7;flow.u.uBot.value=-e*8;flow.u.uT.value=t;
    for(const m of[bd.maskCuT,bd.maskCuB]){m.color.copy(b0).lerp(cu,S.cop);m.metalness=.12+.88*S.cop;m.roughness=.52;m.clearcoat=.14*(1-S.cop);}
    bd.screen.visible=S.scr>.5;bd.screen.position.set(S.scrX,S.scrY+e*31,0);const lm=bd.lcd.material as THREE.MeshBasicMaterial;lm.map=S.live>.5?bd.live:bd.pages[Math.round(S.page)];lm.color.setScalar(S.scrOn*1.25);
    for(const r in bd.leds){const m=bd.leds[r],b=(m as any).box;b.visible=S.led>.01;const q=film_.leds?film_.leds(t,r):1,g=(r==='LED1'?[3.2,.12,.06]:[.1,2.6,.5]).map(v=>v*q);if(q<.02)b.visible=false;m.color.setRGB(g[0]*S.led,g[1]*S.led,g[2]*S.led);(m as any).glow.color.copy(m.color).multiplyScalar(.26*Math.max(0,1-S.ex*1.5));}
    if(!S.mm)(morph.u.uMM.value as Float32Array).fill(S.morph);morph.u.uA.value=S.mA;(morph.labels.material as any).uniforms.uA.value=S.lab;morph.mesh.visible=S.mA>.001;morph.labels.visible=S.lab>.001;flow.mesh.visible=true;
    return S.cam;};
  const w=window as any;w.duration=film.dur;w.draw=async(t:number)=>{{const a=probe(t-1/240),b=probe(t+1/240),d=Math.max(b[5],1);fast=2*(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/d*2+Math.hypot(b[3]-a[3],b[4]-a[4])*.0175+Math.abs(b[5]-a[5])/d*.6+Math.hypot(b[6]-a[6],b[7]-a[7])*.5);}film_.live?.(t);const go=film_.gl?film_.gl(t):1;st.r.domElement.style.opacity=String(go);state(t);if(go>0)st.render(t,state,shut);state(t);st.place(S.cam);st.cam.updateProjectionMatrix();const pe=st.cam.projectionMatrix.elements;pe[8]-=S.cam.sx;pe[9]-=S.cam.sy;ctx.overlay.draw(t,(v:THREE.Vector3)=>{const p=v.clone().applyMatrix4(st.cam.matrixWorldInverse).applyMatrix4(st.cam.projectionMatrix);return [(p.x+1)/2*W,(1-p.y)/2*H];});await ctx.overlay.foot(t);return t;};
  w.ctx=ctx;await w.draw(+(q.get('t')||0));w.ready=true;
})().catch(e=>{console.error(e.stack||e);(window as any).failed=String(e.stack||e);});
