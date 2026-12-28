import {gsap} from 'gsap';
import {X,Z} from './board';
import cues from './cues.json';
import {filmA} from './filmA';
import {filmB} from './filmB';
const Q=cues.sample;
const cam=(o:any)=>({tx:0,ty:0,tz:0,az:0,el:40,d:120,fov:26,ap:0,foc:0,roll:0,sx:0,sy:0,...o});
const cl=(x:number,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(x:number)=>{x=cl(x);return x*x*x*(x*(x*6-15)+10);};
const SPI=['SPI_BL','SPI_CS','SPI_DC','SPI_RES','SPI_SDA','SPI_SCL'],GPS=['GPS_TXD','GPS_RXD','$1N176','$1N177'],PWR=['VBUS','VBAT','VCC','+3V3'],USB=['USB_D+','USB_D-','CH340_TXD','CH340_RXD'];
export const WAVES=[[/^[RCL]\d+$/,/^LED/],[/^D\d/,/^Q/,/^U/,/^X/],[/^SW|^RST/,/^R13/,/^BUZ/],[/^CN|^RF|^BT|^H1|^P1|^USB/]];
/** 器件落位：t0 起分波，每波落在八分音符上 */
export function landing(parts:any,t0:number,step:number){const o:Record<string,number>={};for(const r in parts){const w=r==='R13'?2:WAVES.findIndex(w=>w.some(x=>x.test(r)));o[r]=t0+Math.max(0,w)*step+((X(0)*-1+parts[r].x)/80)*.12;}return o;}
export function applyLanding(parts:any,L:Record<string,number>,t:number,h=26){for(const r in parts){const k=cl((t-(L[r]-.42))/.42),g=parts[r].g;g.visible=k>0;const b=k<1?h*Math.pow(1-k,2.2):0;g.position.y=b;}}
const showAll=(p:any)=>{for(const r in p){p[r].g.visible=true;p[r].g.position.y=0;}};
export const films:Record<string,any>={
 sample:{size:[1920,1080],dur:15,build({S,tl,flow,morph,parts,overlay:o}:any){
  const C=S.cam;Object.assign(C,cam({tx:X(31),ty:.3,tz:Z(26.6),az:-62,el:17,d:21,fov:30,ap:.3,roll:-2}));Object.assign(S,{lum:.62,floor:-10,bloom:.55,morph:1,mA:0});
  // 1 微距沿屏幕信号线滑行
  tl.to(C,{tx:X(14),tz:Z(28.2),az:-38,el:24,d:24,ap:.28,duration:3.1,ease:'sine.inOut'},0);
  // 2 拉远露出整板
  tl.to(C,{tx:0,ty:0,tz:2,az:-20,el:40,d:142,ap:.3,roll:0,sx:.0,sy:.17,duration:1.5,ease:'power3.inOut'},Q.pull-.1).to(S,{lum:1,duration:1.4,ease:'sine.inOut'},Q.pull-.1);
  tl.to(C,{az:-8,el:46,duration:1.9,ease:'sine.inOut'},4.4);
  // 3 垂直顶拍，灯暗，走线浮起变回原理图
  tl.to(C,{az:0,el:89.6,d:222,ap:0,sy:.1,tz:-2,duration:1.5,ease:'power2.inOut'},6.0).to(S,{lum:0,duration:1.0,ease:'power2.inOut'},6.25).to(S,{mA:1,duration:.35},6.4).to(S,{morph:0,duration:1.3,ease:'none'},Q.lift).to(S,{lab:1,duration:.4},7.6);
  tl.to(C,{d:212,duration:2,ease:'sine.inOut'},7.5);
  // 4 原理图落成走线，器件归位
  tl.to(S,{lab:0,duration:.3},Q.drop-.1).to(S,{morph:1,duration:1.3,ease:'none'},Q.drop).to(S,{lum:1,duration:1.0,ease:'power2.inOut'},10.2).to(C,{d:138,sy:.17,tz:0,az:0,duration:1.6,ease:'power2.inOut'},9.6).to(S,{mA:0,duration:.25},10.78);
  // 5 分层
  tl.to(C,{el:22,az:-30,d:232,ty:12,tz:0,sx:.36,sy:-.13,fov:26,ap:.2,duration:1.2,ease:'power3.inOut'},12).to(S,{ex:1,floor:-24,duration:1.3,ease:'power3.inOut'},Q.explode-.15).to(S,{cop:1,duration:1},Q.explode).to(C,{az:-20,duration:1.7,ease:'sine.out'},13.75);
  // 屏幕模块：插上（4.5 秒落拍）、点亮（5.0 秒）、滑出；最后随第四拍器件一起落位
  tl.set(S,{scr:0,scrY:46},0).set(S,{scr:1},3.9).to(S,{scrY:0,duration:.6,ease:'power3.in'},Q.plug-.6).to(S,{scrOn:1,led:1,duration:.12},Q.on).to(S,{scrOn:0,led:0,duration:.2},5.85).to(S,{scrX:-150,duration:.65,ease:'power2.in'},5.8).set(S,{scr:0,scrX:-130,scrY:9},6.6);
  tl.set(S,{scr:1},11.0).to(S,{scrX:0,duration:.72,ease:'power3.out'},11.02).to(S,{scrY:0,duration:.22,ease:'power2.in'},Q.waves[3]-.22).to(S,{scrOn:1,led:1,duration:.12},Q.explode).set(S,{page:1},Q.last);
  const L=landing(parts,Q.waves[0],.5);
  o.text({t0:-.6,t1:3.05,main:'这块板子，是我自己画的',x:.07,y:.76,size:92});
  o.text({t0:Q.title,t1:6.35,main:'GPS 定位显示板',sub:'收卫星信号，看位置，也看光线强弱',x:.5,y:.79,align:'c',size:92,subSize:38});
  o.text({t0:6.95,t1:9.65,main:'先画原理图',sub:'原理图：说明谁和谁相连的图纸',x:.5,y:.81,align:'c',size:76,subSize:36});
  o.text({t0:9.85,t1:12.4,main:'再变成真实走线',sub:'走线：板子里代替电线的铜',x:.5,y:.81,align:'c',size:76,subSize:36});
  o.text({t0:12.5,t1:15.4,main:'两层铜，一起走线',sub:'每条线都来自我的设计文件',x:.06,y:.09,size:76,subSize:36});
  o.text({t0:12.9,t1:15.4,sub:'器件外形为示意模型，屏幕为示意数据',x:.06,y:.92,subSize:24,tag:true});
  return {frame(t:number){
    const all=flow.names as string[];
    all.forEach((n,i)=>{let I=0,F=0;
      if(t<6.8){const k=SPI.indexOf(n);if(k>=0){I=1;F=(t+.35-k*.26)*17;}else{I=.85*ss((t-2.6-((i*7)%11)*.05)/.5);F=(t-2.6-((i*7)%11)*.05)*46;}I*=1-ss((t-6.3)/.45);I*=1-.55*ss((t-3.4)/1);}
      else if(t>10.65){I=.75*ss((t-10.65)/.3);F=999;if(t>12.2)I=.75+.35*ss((t-12.2)/.8);}
      flow.set(n,I,F);});
    flow.u.uPulse.value=t<3?.6:1;
    const M=morph.u.uMod.value as Float32Array;const seq=[[0,11,10],[1,2],[6,9,8],[5,4,3]];M.fill(0);seq.forEach((g,i)=>g.forEach(m=>{M[m]=ss((t-Q.mods[i])/.2);}));
    if(t<9.5)showAll(parts);else applyLanding(parts,L,t);
  }};}},
 a:filmA,b:filmB,
};
