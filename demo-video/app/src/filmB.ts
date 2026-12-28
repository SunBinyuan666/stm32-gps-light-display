import cues from './cues.json';
import live from './live_b.json';
import {link} from './code';
import {X,Z,SX,SZ,SY,P3,SPI,GPSN,baseCam,ss,win,cl,runFlow,setParts,waves,Fl} from './kit';
const Q=cues.b;
/** 朋友圈版 28 秒，竖屏独立构图：板子斜放占满竖幅，原理图按两列重排 */
export const filmB={size:[1080,1920],dur:28,build({S,tl,bd,flow,morph,beams,sch,parts,overlay:o}:any){
  const C=S.cam,io='sine.inOut',p2='power2.inOut',p3='power3.inOut';
  const go=(t:number,d:number,v:any,e=p2)=>tl.to(C,{...v,duration:d,ease:e},t),set=(t:number,v:any)=>tl.set(S,v,t),to=(t:number,d:number,v:any,e=p2)=>tl.to(S,{...v,duration:d,ease:e},t);
  Object.assign(C,baseCam({tx:X(26),ty:.3,tz:Z(27.5),az:-74,el:25,d:25,fov:40,ap:.28,sy:-.05}));Object.assign(S,{lum:.6,floor:-10,morph:1,scr:0,scrY:46,beam:1});
  const T=(t0:number,t1:number,main:string,size=116)=>o.text({t0,t1,main,x:.5,y:.15,align:'c',size}),tag=(t0:number,t1:number,sub:string)=>o.text({t0,t1,sub,x:.5,y:.805,align:'c',subSize:66,tag:true});
  T(-.6,2.05,'PCB 最终个人作业',104);T(2.1,4.6,'GPS 定位显示板',112);T(4.65,7.1,'收卫星，显示位置',104);T(7.15,9.9,'先画原理图');T(9.95,12.6,'再变成电路板');T(12.65,14.95,'上下两层铜');T(15,17.4,'再写代码');T(17.45,19.95,'代码控制硬件');T(20,22.45,'遮住光，灯就亮');T(22.5,24.95,'按一下，换一页');T(25,29,'PCB 最终个人作业',104);
  tag(4.9,7,'示意数据');tag(13,14.9,'示意模型');tag(15.2,17.4,'示意数据');tag(20.2,24.9,'实物录像');tag(25.4,29,'GPS 定位显示板');
  go(0,1.6,{tx:X(24.5),d:22.5,az:-68},io);go(1.45,1.5,{el:44},'power2.out');go(1.6,1.4,{tx:0,ty:0,tz:0,az:-66,d:240,sy:-.1,ap:.25},p3);to(1.9,1,{lum:1},io);go(3,4,{az:-42},io);
  o.svgf(2.3,4.7,waves(P3(80,40,7),2.4,4.7,.95));
  set(3.6,{scr:1,scrX:-150,scrY:18});to(3.65,.6,{scrX:0},'power3.out');to(Q.plug-.4,.4,{scrY:0},'power3.in');to(Q.on-.012,.06,{scrOn:1,led:1},'none');
  // 原理图
  to(6.75,.6,{scrX:-150},'power2.in');to(6.75,.15,{scrOn:0,led:0});set(7.35,{scr:0});
  go(6.9,1.5,{az:0,el:89.6,d:330,tx:0,tz:0,ty:0,sy:-.03,ap:0},p2);to(7,.9,{lum:0});to(7.1,.3,{mA:1});to(Q.lift,1.15,{morph:0},'none');to(8.2,.35,{lab:1});go(8.4,1.5,{d:290,sy:-.075},io);
  to(9.8,.25,{lab:0});to(Q.drop,1.05,{morph:1},'none');to(10.4,.8,{lum:1});go(10,1.6,{az:-90,el:80,d:240,sy:-.1},p2);to(11,.25,{mA:0});go(11.6,1.5,{el:66,az:-78,sy:-.11},io);
  set(11.4,{scr:1,scrX:-130,scrY:14});to(11.45,.7,{scrX:0},'power3.out');to(12.15,.35,{scrY:0},'power3.in');to(12.6,.12,{scrOn:1,led:1});
  set(12,{live:1});
  // 分层
  go(12.55,1,{az:-54,el:20,d:268,ty:10,sy:-.04,ap:.2});to(12.7,.9,{ex:1.25,floor:-28,cop:1},p3);to(12.6,.6,{rim:.35});go(13.6,1,{az:-46},io);to(14.5,.7,{rim:.8});to(14.45,.7,{ex:0,cop:0,floor:-10},p3);
  // 代码 + 硬件
  go(14.45,1,{tx:0,ty:0,tz:0,az:0,el:72,d:300,sy:-.27,ap:0},p2);go(15.5,1.8,{el:76},io);go(17.3,.9,{el:103,d:296},p2);go(18.3,1.6,{d:288},io);
  const P=o.panel({t0:15,t1:19.95,x:75,y:440,w:930,h:520,size:39,pulse:[Q.fix,Q.dark],views:[{t0:15,k:'main',hl:[[38,38,15.6]]},{t0:17.4,k:'light',hl:[[19,19,17.7],[20,20,Q.dark]]}]});
  o.svgf(15.6,17.4,link(P,15.7,17.35,()=>P3(3.2,24,14),'out',{down:.1,r:22}));o.svgf(18,19.95,link(P,Q.dark-.3,19.9,()=>P3(7,44.7,1),'out',{down:.1,r:30}));to(17.7,.6,{lum:.5});
  // 实拍
  const c=Q.clip,box=[0,470,1080,1500],vw=(z:number,dx:number,dy:number)=>(t:number,q:number[])=>[q[0]+q[2]*dx-540/z,q[1]+q[3]*dy,z],grow=(t:number)=>{const k=ss((t-c[0])/.4);return [540-540*k,975-505*k,540+540*k,975+525*k];},shr=(t:number)=>{const k=1-ss((t-24.75)/.35);return [540-540*k,975-505*k,540+540*k,975+525*k];};
  const clips=[{t0:c[0],t1:c[1]+.35,k:'cover',off:Q.off.cover,box:grow,view:vw(1.7,.52,-.12)},{t0:c[1],t1:c[2]+.1,k:'page',off:Q.off.page,box:(t:number)=>t<24.7?box:shr(t),view:vw(1.7,.52,.12),wipe:.35}];
  // 收尾
  set(20.6,{ex:0,scr:1,scrX:0,scrY:30,scrOn:0,led:0,live:0,page:0,lum:1,floor:-10});tl.set(C,baseCam({tx:0,ty:3,tz:0,az:-58,el:42,d:250,sy:-.1,ap:.22,fov:40}),20.6);go(24.7,3.3,{az:-44,el:46,d:236,ty:0},'sine.out');
  to(Q.waves[3]-.5,.5,{scrY:0},'power3.in');to(25.988,.06,{scrOn:1,led:1},'none');
  // 竖屏两列版式：[左, 上]，单位为图纸格
  const pos:Record<number,[number,number]>={1:[0,0],0:[485,0],6:[0,215],5:[420,215],4:[420,480],11:[0,640],2:[420,600],10:[0,820],3:[420,745],9:[420,860],8:[620,860],7:[900,900]},cx=405,cy=525,K=.118;
  const off=morph.u.uOff.value as any[];for(const k in pos){const b=sch.mods[+k].box;off[+k].set(((pos[k][0]-cx)-(b[0]-584))*K,((pos[k][1]-cy)-(b[1]+418))*K);}
  const mk=(w:number[],h=.1)=>{const L:Record<string,number>={};for(const r in parts){const i=/^[RCL]\d|^LED/.test(r)&&r!=='R13'?0:/^(D|Q|U|X)\d/.test(r)?1:/^(SW|RST|BUZ|R13)/.test(r)?2:3;L[r]=w[i]+(parts[r].x+40)/80*h;}return L;},L1=mk(Q.waves0),L2=mk(Q.waves);
  const F:Fl[]=[{n:SPI,a:-.5,b:2.6,I:1,v:22,st:.15},{n:'all',a:2.4,b:7.2,I:.65,v:50},{n:'all',a:10.9,b:14.8,I:.9,v:70},{n:SPI,a:15.6,b:17.5,I:1.5,v:50,st:.05},{n:['ADC_GL'],a:17.4,b:20,I:1.5,v:40},{n:['LED3','BUZZER'],a:Q.dark-.02,b:20,I:1.3,v:300,st:0},{n:'all',a:24.6,b:29,I:.7,v:40}];
  const M=morph.u.uMod.value as Float32Array;
  const li=(t:number)=>Math.max(0,Math.min(live.idx.length-1,Math.floor((t-live.t0)/live.dt+1e-6)));
  return {async load(){await bd.setLive('live_b.png');await o.clips.load(clips);},live(t:number){if(t>11.9&&t<20.6)bd.showLive(live.idx[li(t)],live.cols);},gl(t:number){return t<20?1:t<20.5?1-ss((t-20)/.4):t<24.7?0:ss((t-24.7)/.4);},
    leds(t:number,r:string){if(r==='LED1'||t<12||t>20.6)return 1;return r==='LED2'?((t-12)%1<.5?1:0):r==='LED3'?(t>=Q.fix?1:0):live.dark[li(t)];},
    frame(t:number){runFlow(flow,F,t);M.fill(0);for(let i=0;i<12;i++)M[i]=ss((t-Q.mods0-(pos[i]?.[1]||0)/900*.9)/.2);
    if(t<9.9)setParts(parts,t,null);else if(t<20.6)setParts(parts,t,L1);else{for(const r in parts){const k=cl((t-(L2[r]-.4))/.4);parts[r].g.visible=true;parts[r].g.position.y=21.25*(1-k*k*k);}}
  }};}};
