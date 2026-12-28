
import cues from './cues.json';
import live from './live_a.json';
import {link,trace,chars,train,meter} from './code';
import {X,Z,SX,SZ,SY,P3,SPI,GPSN,PWR,baseCam,ss,win,cl,runFlow,setParts,takeoff,dim,zone,waves,buzzer,path,Fl} from './kit';
const Q=cues.a;
/** 完整版 176 秒，横屏 */
export const filmA={size:[1920,1080],dur:176,build({S,tl,st,bd,flow,flowD,morph,beams,sch,parts,overlay:o}:any){
  const C=S.cam,io='sine.inOut',p2='power2.inOut',p3='power3.inOut';
  const go=(t:number,d:number,v:any,e=p2)=>tl.to(C,{...v,duration:d,ease:e},t),set=(t:number,v:any)=>tl.set(S,v,t),to=(t:number,d:number,v:any,e=p2)=>tl.to(S,{...v,duration:d,ease:e},t);
  Object.assign(C,baseCam({tx:X(31),ty:.3,tz:Z(26.6),az:-62,el:17,d:21,fov:30,ap:.3,roll:-2}));Object.assign(S,{lum:.62,floor:-10,bloom:.55,morph:1,mA:0,scr:0,scrY:46});
  const B=(t0:number,t1:number,main:string,sub='',x=.5,y=.8,size=78)=>o.text({t0,t1,main,sub:sub||undefined,x,y,align:x===.5?'c':'l',size,subSize:38});
  const L=(t0:number,t1:number,main:string,sub='',size=76,y=.1)=>B(t0,t1,main,sub,.06,y,size);
  // A1 微距 / A2 整板
  go(0,3.1,{tx:X(14),tz:Z(28.2),az:-38,el:24,d:24,ap:.28},io);
  go(2.9,1.5,{tx:0,ty:0,tz:2,az:-20,el:40,d:142,ap:.25,roll:0,fov:26,sy:.17},p3);to(2.9,1.4,{lum:1},io);
  set(3.9,{scr:1});to(Q.plug-.6,.6,{scrY:0},'power3.in');to(Q.on-.012,.06,{scrOn:1,led:1},'none');
  o.text({t0:-.6,t1:3.05,main:'PCB 最终个人作业',x:.07,y:.76,size:92});
  o.text({t0:3.5,t1:6.6,main:'GPS 定位显示板',sub:'这次作业做的板子',x:.5,y:.79,align:'c',size:92,subSize:38});
  // A3 环绕
  go(4.4,7.6,{az:34,el:36,d:150},io);
  B(6.75,9.4,'收卫星信号，显示位置');set(9.5,{page:1});B(9.55,12.1,'也看光线，变暗会响');
  // A4 尺寸与层数
  go(11.9,1.6,{az:14,el:50,d:172,sy:.2,tz:3});go(13.5,2.2,{az:4,el:48},io);
  o.svgf(12.4,15.2,dim(P3(0,-5,-1),P3(80,-5,-1),{x:0,y:0,z:1} as any,'80 mm',12.5,15.2));o.svgf(12.9,15.2,dim(P3(85,0,-1),P3(85,50,-1),{x:1,y:0,z:0} as any,'50 mm',13,15.2));
  B(12.25,15.1,'比银行卡还小一点','',.5,.865,72);to(14.6,.8,{rim:.12});to(17.9,.6,{rim:1});
  go(15,1.6,{az:-34,el:17,d:92,tx:8,tz:12,ty:2,sy:.16,ap:.22});go(16.6,1.4,{az:-28},io);B(15.4,18.1,'双层板，55 个器件','双层板：正反两面都能走线');
  to(17.3,.7,{scrX:-150},'power2.in');to(17.35,.2,{scrOn:0,led:0});set(18.1,{scr:0});
  // A5 走线变回原理图
  go(17.9,1.7,{tx:0,ty:0,tz:-2,az:0,el:89.6,d:240,ap:0,sy:.14});to(18.3,1,{lum:0});to(18.4,.35,{mA:1});to(Q.lift,1.3,{morph:0},'none');to(19.6,.4,{lab:1});
  B(18.8,21.4,'第一步：画原理图','原理图：说明谁和谁相连的图纸',.5,.815,72);to(21.2,.6,{base:.13});to(36.6,.8,{base:.5});
  // A6 输入
  go(21.1,1.3,{tx:SX(577),tz:SZ(-705)+4,ty:SY,d:84,sy:.1},p3);go(22.4,1.4,{d:80},io);go(23.7,1.2,{tx:SX(925),tz:SZ(-322)+3,d:56},p3);go(24.9,1.5,{d:52},io);
  B(21.6,24.15,'输入一：卫星信号','天线收进来，定位模块算出坐标',.5,.8);B(24.2,26.7,'输入二：光线强弱','光敏电阻：光越暗，电阻越大',.5,.8);
  // A7 处理
  go(26.4,1.3,{tx:SX(545),tz:SZ(-400),d:122,sx:.3,sy:0},p3);go(27.7,4,{d:114},io);L(26.95,29.6,'处理：主控芯片','相当于大脑',76,.38);L(29.65,32.2,'读信号，做判断','再告诉屏幕和蜂鸣器',76,.38);
  // A8 输出
  go(31.8,1.3,{tx:SX(955),tz:SZ(-377),d:112,sx:.28},p3);go(33.1,3.6,{d:104},io);o.svgf(24.3,26.6,(t:number,pr:any)=>{const q=sch.parts.R13,a=[[-13,-24],[22,-24],[22,24],[-13,24],[-13,-24]].map(([x,y])=>pr(new (P3(0,0).constructor as any)(SX(q.x+x),SY,SZ(q.y+y))));return path(a,ss((t-24.4)/.6),'',true);});L(32.35,36.6,'输出：看得见，听得见','屏幕、指示灯、蜂鸣器',72,.38);
  // A9 模块逐个归位
  go(36.6,1.7,{tx:0,ty:0,tz:-2,d:240,sx:0,sy:.14},p3);go(41,4.2,{d:148,sy:.17},io);to(38.6,2.2,{lum:1});to(38.6,.3,{lab:1});set(38,{mm:1});
  B(37.4,41.4,'每个模块，都有自己的位置','',.5,.875,72);B(41.5,45.9,'第二步：布局','布局：决定每个器件放在哪',.5,.81,72);to(44.9,.4,{mA:0});set(45.4,{mm:0,morph:1,lab:0});
  // A10 分区
  go(45.6,1.6,{el:56,az:-10,d:150,tz:3,sy:.12});go(47.2,6.4,{az:10,el:52},io);
  const zs:[number,number,number,number,string,[number,number],any?][]=[[52.5,32.5,79.6,47.6,'定位',[63,49.8]],[53,8.6,79.6,17.6,'供电',[66,19.8]],[29,14.2,41,31.6,'主控',[35,34]],[.6,16,11.6,41.5,'屏幕和指示灯',[13,37.5],'start'],[8.5,1.6,72,8.4,'按键',[48.5,10.4]]];
  zs.forEach((z,i)=>o.svgf(Q.zones[i],54.2,zone(z[0],z[1],z[2],z[3],z[4],Q.zones[i],54.2,z[5],z[6]||'middle',46)));
  B(46.3,54,'同类电路，放在一起','每一块各管一件事',.5,.82,72);
  // A11 过孔
  go(53.7,1.7,{tx:X(42.2),ty:.1,tz:Z(24.2),az:24,el:42,d:15,ap:.16,sy:.06},p3);go(55.4,2.1,{az:10,d:13},io);set(53,{beam:1});
  B(54.7,60.2,'过孔：连通上下层的小孔','信号从这里换到另一面',.5,.8,72);
  go(57.3,1.5,{az:-12,el:10,d:104,tx:X(43),tz:Z(16),ty:2.4,ap:.12,sy:.1},p3);to(56.8,.8,{rim:.1});to(68,1,{rim:.6});to(57.4,1.3,{cop:1,ex:.95,floor:-20},p3);go(58.8,1.4,{az:-20},io);
  // A12 分层
  go(60.1,1.5,{tx:0,ty:7,tz:0,az:-34,el:23,d:206,sx:.3,sy:-.06,ap:.2},p3);to(60.3,1.3,{ex:1.15,cop:1,floor:-27},p3);go(61.6,6.2,{az:-12,el:19},io);
  L(60.7,64.1,'第三步：布线','把板子拆开，两层铜都在走线');
  const pin=(t0:number,t1:number,x:number,y:number,h:()=>number,dx:number,dy:number,label:string,sub='')=>o.pin({t0,t1,p:()=>P3(x,y,h()),dx,dy,label,sub});
  pin(Q.layers[0],67.9,2,4,()=>S.ex*7,-150,-70,'顶层铜');pin(Q.layers[1],67.9,2,2,()=>-.6,-150,20,'绝缘板芯');pin(Q.layers[2],67.9,2,1,()=>-S.ex*8-1.2,-150,60,'底层铜');
  L(64.2,67.9,'中间隔着绝缘板','所以两面的线可以交叉');
  // A13 跟随信号
  go(67.7,1.5,{tx:X(56),ty:0,tz:Z(36),az:12,el:52,d:80,sx:0,sy:.16,ap:0},p3);to(67.5,1,{lum:.72});to(75.4,1,{lum:1});to(79.8,1,{lum:.8});to(99.2,1,{lum:1});to(67.7,1.1,{ex:0,cop:0,floor:-10},p3);set(68.9,{xray:1});go(69.3,2.9,{tx:X(42),tz:Z(33)},io);go(72.2,3,{tx:X(20),tz:Z(28),az:-10},io);
  B(69.1,72.2,'信号从定位模块出发');B(72.3,75.7,'到主控，再到屏幕座','发光的线，都是真实走线');
  set(75.5,{xray:0});
  // A14 器件回到半空
  go(75.3,1.7,{tx:0,ty:8,tz:0,az:26,el:24,d:182,sx:0,sy:.1,ap:.2},p3);to(75.6,1.1,{ex:.8,floor:-20,cop:.75},p3);go(77,2.9,{az:10},io);B(76.3,79.9,'再看三个设计细节');
  // A15 去耦电容
  go(79.7,1.7,{tx:X(35.5),ty:.6,tz:Z(27),az:-16,el:46,d:36,ap:.2,sy:.12},p3);to(79.7,1.2,{ex:0,floor:-10},p3);go(81.4,3.5,{az:6,d:34},io);
  ([['C9',150,-120,'1.4 mm'],['C11',-150,60,'1.7 mm'],['C10',-150,-90,'2.4 mm']] as any[]).forEach(([r,dx,dy,s],i)=>o.pin({t0:Q.decap[i],t1:84.9,p:()=>P3(parts[r].x+40,25-parts[r].y,1),dx,dy,label:r,sub:'离引脚 '+s}));
  B(80.9,85,'小电容紧挨着芯片','给芯片就近补电，供电更稳',.5,.8,72);
  // A16 线宽
  go(84.8,1.6,{tx:X(48.5),ty:0,tz:Z(30.6),az:-14,el:56,d:23,ap:.16,sy:.1},p3);go(86.4,3.5,{az:4},io);
  o.pin({t0:Q.wide[0],t1:89.9,p:()=>P3(46,29.5),dx:-190,dy:90,label:'电源线',sub:'0.508 mm'});o.pin({t0:Q.wide[1],t1:89.9,p:()=>P3(52,32.7),dx:170,dy:-110,label:'信号线',sub:'0.254 mm'});
  B(86,90,'电源线宽一倍','线越宽，走大电流越轻松',.5,.8,72);
  // A17 地
  go(89.8,1.5,{tx:0,ty:3,tz:0,az:-30,el:25,d:196,sx:.3,sy:-.03,ap:.2},p3);to(89.9,1.3,{ex:1.1,cop:1,floor:-27},p3);go(91.3,3.6,{az:-10},io);
  L(90.7,95,'两面铺铜，一百多个孔接地','接地：所有电路共用的零点',68);
  // A18 供电
  to(94.9,1.2,{ex:0,cop:0,floor:-10},p3);go(94.8,1.5,{tx:16,ty:0,tz:7,az:-6,el:54,d:122,sx:0,sy:.09,ap:0},p3);go(96.3,3,{tx:4,az:2,d:134},io);set(95.2,{beam:0,xray:0});to(94.9,.8,{lum:.72});
  o.pin({t0:Q.pwr[0],t1:99.3,p:()=>P3(76.4,25,3.4),dx:-60,dy:-150,label:'5 V',sub:'USB 口进来'});o.pin({t0:Q.pwr[1],t1:99.3,p:()=>P3(56.3,13.8,1.2),dx:-150,dy:90,label:'稳压芯片',sub:'把电压降下来'});o.pin({t0:Q.pwr[2],t1:99.3,p:()=>P3(35,26.7,1.7),dx:-150,dy:-120,label:'3.3 V',sub:'送到每个芯片'});
  B(95.4,99.4,'先把 5 V 变成 3.3 V','',.5,.84,72);o.text({t0:95.4,t1:99.3,sub:'原理示意',x:.06,y:.04,subSize:34,tag:true});
  // C 代码 + 硬件：左边是真实源码，右边是板子，引线把代码行和它控制的器件连起来
  const UX=110,PY=275,PH=500,SH=.5,el=(t:number,d:number,v:any)=>go(t,d,{sx:SH,sy:.02,ap:0,ty:0,...v},p3);
  const T=(t0:number,t1:number,main:string,sub:string)=>L(t0,t1,main,sub,70,.075);
  el(99.2,1.5,{tx:0,tz:1,az:-14,el:58,d:252});go(100.7,4.2,{az:-6},io);
  const P=o.panel({t0:99.7,t1:125.2,x:UX,y:PY,w:800,h:PH,size:25,pulse:[Q.fix,Q.dark],views:[
    {t0:99.7,k:'main',hl:[[17,17,105.1],[19,19,106.6]]},{t0:109,k:'nmea',hl:[[83,84,109.5],[85,85,113.2]]},{t0:111,k:'main',hl:[[38,38,111.5]]},{t0:117,k:'main',hl:[[33,33,117.5],[34,34,119.2]]},{t0:121,k:'light',hl:[[19,19,121.4],[20,20,Q.dark],[21,21,Q.dark+.9]]}]});
  T(99.7,104.9,'第四步：写入代码','代码变成 0 和 1，从下载口写进芯片');
  const H1=():any=>P3(15.7,47.75,8),swd=trace(flowD,'SWDIO',[15.7,47.75]),gps=[P3(56.6,38.2,.5),...trace(flowD,'GPS_TXD',[33,22]).reverse()],sda=trace(flowD,'SPI_SDA',[3,27]).reverse(),adc=trace(flowD,'ADC_GL',[33,22]).reverse();
  const BIT='0110100101100010110100111001011010010110';
  o.svgf(100.3,105,chars(BIT,()=>swd,100.4,104.9,430,36,{size:32,pre:()=>[[P.ax-10,PY+90],[P.ax+60,PY+60]]}));
  o.pin({t0:100.6,t1:104.8,p:H1,dx:60,dy:-110,label:'下载口',sub:'程序从这里写入'});o.pin({t0:101.6,t1:104.8,p:()=>P3(35,26.7,1.7),dx:170,dy:150,label:'主控芯片',sub:'STM32'});
  // C1 读卫星数据
  const NM='$GNRMC,093007.000,A,0307.40736,S,10142.00000,E';
  el(104.9,1.4,{tx:4,tz:-3,az:4,el:60,d:236});go(106.3,4.6,{az:-3},io);
  T(105,110.9,'读：接收卫星数据','定位模块送来一串字符，读完拆成经纬度');
  o.svgf(105.2,108.95,link(P,105.4,108.9,()=>P3(35,26.7,1.7),'in'));o.svgf(105.4,109.4,chars(NM,()=>gps,105.6,109.4,520,27,{size:32}));
  o.svgf(99.4,111,waves(P3(80,40,7),105,109.2));
  o.svgf(105.8,111,(t:number)=>{const n=Math.floor(cl((t-106.1)/2.6)*NM.length),k=win(t,105.9,111,.3,.3);return `<g opacity="${k}"><text class="m" style="font-size:27px;fill:#9fb0a8" x="${UX}" y="835">nav.line（示意数据）</text><text class="m" style="font-size:29px;font-weight:600;fill:#FFD9A0" x="${UX}" y="882">${NM.slice(0,n)}</text>${t>109.4?`<text class="m" style="font-size:36px;font-weight:700;fill:#62C7B2" x="${UX}" y="945" opacity="${ss((t-109.4)/.3)}">纬度 -3.123456  经度 101.700000</text>`:''}</g>`;});
  // C2 画屏幕
  set(110.9,{scr:1,scrX:0,scrY:50,live:1,scrOn:0,led:0});to(Q.lcdin-.6,.6,{scrY:0},'power3.in');to(Q.lcdon-.012,.06,{scrOn:1,led:1},'none');
  el(110.9,1.4,{tx:-6,tz:0,az:-8,el:64,d:246});go(112.3,4.5,{az:2},io);
  T(111,116.9,'画：把坐标送上屏幕','程序一行一行刷新，共 240 行');
  o.svgf(111.6,116.9,link(P,111.8,116.8,()=>P3(3.2,33,14),'out'));
  // C3 光线
  el(116.9,1.4,{tx:4,tz:0,az:0,el:80,d:238});go(118.3,2.4,{d:235},io);go(120.7,1.1,{el:103,d:232},p2);
  T(117,120.9,'测：光线变暗','每 20 毫秒测一次，数值越大越暗');T(121,125.1,'判断：变暗就提醒','超过阈值，最上面的绿灯亮，蜂鸣器响');
  o.svgf(117.3,121,link(P,117.7,120.9,()=>P3(60.86,21.8,2.6),'in',{r:34}));o.svgf(121.5,125.1,link(P,Q.dark-.35,125,()=>P3(7,44.7,1),'out',{r:26}));o.svgf(117.2,125.1,meter(UX,862,800,117.6,125.1,live));
  to(118.5,1.5,{lum:.72});to(121.5,1,{lum:.5});to(124.8,.9,{lum:.72});
  o.text({t0:105,t1:125.1,sub:'光点速度和屏幕数据为示意，画面由板上固件的代码生成',x:.5,y:.945,subSize:26,tag:true});
  // A20 蜂鸣器（改板后）
  to(125,.7,{scrX:-190},'power2.in');to(125.3,.2,{scrOn:0,led:0});set(126,{scr:0});set(125.7,{fly:1});
  go(125.4,1.5,{tx:X(17.5),ty:0,tz:Z(25),az:10,el:48,d:100,sx:.6,sy:-.04,ap:.1},p3);go(126.9,4.4,{az:3,d:95},io);
  L(125.8,128.7,'平时：主控拉低，不响','电流被 PB6 引走',62,.075);L(128.8,131.6,'天黑：主控松手，就响','电流流进三极管，蜂鸣器通电',62,.075);
  o.svgf(125.9,131.6,buzzer(126,131.6,Q.rel,130,440,.92,Q.beeps));o.text({t0:126.3,t1:131.6,sub:'已按改板后的电路画，飞线走向为示意',x:.06,y:.93,subSize:28,tag:true});
  o.svgf(128.9,131.5,(t:number,pr:any)=>{const [x,y]=pr(P3(9.5,13.1,5.6));let r='';for(const b of Q.beeps)for(const j of[0,.22]){const f=(t-b)/.6-j;if(f>0&&f<1)r+=`<circle class="o" style="stroke:#C08A4E" cx="${x}" cy="${y}" r="${30+f*120}" opacity="${1-f}"/>`;}return r;});
  o.panel({t0:126.3,t1:131.6,x:110,y:268,w:800,h:108,size:24,views:[{t0:126.3,k:'init',hl:[[66,66,126.6]]},{t0:128.8,k:'ind',hl:[[158,158,128.9]]}]});
  // C5 按键翻页
  set(131.3,{fly:0,scr:1,scrX:0,scrY:50,scrOn:1,led:1,beam:0});to(131.9,.6,{scrY:0},'power3.in');to(131.4,.8,{lum:1});
  el(131.3,1.5,{tx:0,tz:3,az:-5,el:62,d:252});go(132.8,6,{az:5},io);
  const K=o.panel({t0:131.8,t1:139.3,x:UX,y:PY,w:800,h:PH,size:25,pulse:Q.pages,views:[{t0:131.8,k:'keys',hl:[[51,51,132.3]]},{t0:134.2,k:'cmd',hl:[[30,30,134.4]]}]});
  T(131.8,138.9,'按键：按一下，换一页','同一个按键，轮流切换四页');
  o.svgf(132.3,134.2,link(K,132.5,134.2,()=>P3(31.67,5,5.2),'in',{r:34}));o.svgf(134.4,138.9,link(K,134.5,138.8,()=>P3(3.2,33,14),'out'));
  o.svgf(133,138.9,(t:number,pr:any)=>{const [x,y]=pr(P3(31.67,5,5));let r='';for(const b of Q.press){const f=(t-b-.12)/.6;if(f>0&&f<1)r+=`<circle class="o" style="stroke:#C08A4E;stroke-width:4" cx="${x}" cy="${y}" r="${36+f*70}" opacity="${1-f}"/>`;}return r;});
  o.pin({t0:132.4,t1:138.8,p:()=>P3(33.5,4,4),dx:120,dy:90,label:'SW1',sub:'翻页键'});
  // D 实物演示：先满屏，再缩到右边，左边是对应的代码
  const c=Q.clip,full=[0,0,1920,1080],side=[935,150,1855,930],mix=(a:number[],b:number[],k:number)=>a.map((v,i)=>v+(b[i]-v)*k);
  const vw=(z:number,dx=.48,dy=.12)=>(t:number,q:number[])=>[q[0]+q[2]*dx,q[1]+q[3]*dy,z];
  const box0=(t:number)=>{const g=ss((t-139)/.75),h=ss((t-141.65)/.7);return h>0?mix(full,side,h):mix([1330,430,1500,540],full,g);};
  const clips=[{t0:c[0],t1:c[1]+.5,k:'fix',off:Q.off.fix,box:box0,view:(t:number,q:number[])=>{const h=ss((t-141.65)/.7);return [q[0]+q[2]*(.36-.12*h),q[1]+q[3]*.05,1.12+.06*h];}},
    {t0:c[1],t1:c[2]+.5,k:'cover',off:Q.off.cover,box:()=>side,view:vw(1.24,.2,-.12),wipe:.5},{t0:c[2],t1:c[3]+.5,k:'trend',off:Q.off.trend,box:()=>side,view:vw(1.22,.2,.05),wipe:.5},
    {t0:c[3],t1:c[4]+.5,k:'page',off:Q.off.page,box:()=>side,view:vw(1.36,.18,.1),wipe:.5},{t0:c[4],t1:c[5]+.1,k:'beep',off:Q.off.beep,box:(t:number)=>mix(side,[924,574,936,584],ss((t-167.35)/.7)),view:(t:number,q:number[])=>[q[0]+q[2]*.18,q[1]+q[3]*.1,1.36-1.34*ss((t-167.35)/.7)],wipe:.5}];
  o.text({t0:139.2,t1:141.75,main:'第五步：实物演示',sub:'真实录像，屏幕上是真实数据',x:.06,y:.075,size:76,subSize:38});
  const R=o.panel({t0:142.1,t1:167.7,x:UX-30,y:PY,w:800,h:PH,size:25,pulse:[Q.ef.fix,Q.ef.cover,Q.ef.trend,...Q.ef.page,...Q.ef.dur],views:[{t0:142.1,k:'nmea',hl:[[83,84,Q.ef.fix]]},{t0:c[1],k:'light',hl:[[18,18,c[1]+.5],[20,20,Q.ef.cover]]},{t0:c[2],k:'hist',hl:[[44,44,c[2]+.5]]},{t0:c[3],k:'cmd',hl:[[30,30,c[3]+.4]]},{t0:c[4],k:'cmd',hl:[[33,33,c[4]+.4],[34,34,Q.ef.dur[0]+.8]]}]});
  T(142.3,145.2,'搜到卫星，显示坐标','定位成功，坐标写进变量');T(c[1]+.05,c[2]-.05,'遮住光，读数升高','超过阈值，最上面的绿灯亮起');T(c[2]+.05,c[3]-.05,'光线变化，画成曲线','最近 60 秒的读数都记在里面');T(c[3]+.05,c[4]-.05,'按一下，换一页','四页轮流：坐标、曲线、诊断、提示音');T(c[4]+.05,167.6,'提示音长短可调','40、80、120 毫秒三档');
  // 右侧窗口与代码之间的连线
  o.svgf(142.4,167.4,(t:number)=>{const x0=UX-30+800,k=win(t,142.6,167.4,.4,.3)*R.alpha,y=R.ay,g=935-x0;let s=`<g opacity="${k}"><path style="stroke:#62C7B2;stroke-width:3;fill:none" d="M${x0} ${y}H935"/>`;for(let d=(t*110)%35;d<g;d+=35)s+=`<circle style="fill:#62C7B2" cx="${x0+d}" cy="${y}" r="6"/>`;return s+'</g>';});
  // E 归位定格
  set(140.6,{lum:0,scr:1,scrX:0,scrY:46,scrOn:0,led:0,page:0,live:0,beam:0});to(167.1,1.1,{lum:1});tl.set(C,baseCam({tz:2,az:-34,el:38,d:158,sy:.17,ap:.22}),140.6);go(167.3,8.7,{az:-14,el:42,d:140},'sine.out');
  to(Q.waves[3]-.6,.6,{scrY:0},'power3.in');to(170.988,.06,{scrOn:1,led:1},'none');
  o.text({t0:169.2,t1:177,main:'PCB 最终个人作业',sub:'GPS 定位显示板',x:.5,y:.79,align:'c',size:92,subSize:44});
  o.text({t0:12.3,t1:18.1,sub:'器件外形为示意模型，屏幕为示意数据',x:.06,y:.91,subSize:28,tag:true});
  // 落位时刻：A9 按模块，结尾按类别
  const seq=[9,8,10,11,0,2,1,6,4,3,5],L9:Record<string,number>={},L14:Record<string,number>={},L22:Record<string,number>={};
  for(const r in parts){const m=sch.parts[r]?.m??6;L9[r]=Q.drop[seq.indexOf(m)]+1;const w=/^[RCL]\d|^LED/.test(r)?0:/^(D|Q|U|X)\d/.test(r)?1:/^(SW|RST|BUZ)/.test(r)?2:3,w2=r==='R13'?2:w;L14[r]=Q.parts[w2]+(parts[r].x+40)/80*.1;L22[r]=Q.waves[w2]+(parts[r].x+40)/80*.1;}
  const F:Fl[]=[{n:SPI,a:-.35,b:6.4,I:1,v:17,st:.26},{n:'all',a:2.6,b:12,I:.6,v:46},{n:'all',a:12,b:18.6,I:.45,v:60},{n:'all',a:44.6,b:54,I:.5,v:60},
    {n:['GPS_TXD'],a:53.6,b:60.6,I:1.25,v:30,off:12},{n:'all',a:60.4,b:68,I:1,v:60},{n:GPSN,a:Q.follow-.6,b:76,I:1.3,v:15,st:0},{n:SPI,a:Q.tolcd-.5,b:76,I:1.3,v:17,st:.08},{n:'all',a:76,b:80.5,I:.45,v:60},
    {n:['+3V3'],a:80.6,b:85.2,I:.8,v:90,off:40,gold:true},{n:['+3V3'],a:Q.wide[0]-.3,b:90,I:1.3,v:120,off:30,gold:true},{n:['CH340_TXD','CH340_RXD'],a:Q.wide[1]-.2,b:90,I:1.2,v:60},{n:'all',a:90,b:95,I:.35,v:90},
    {n:['VBUS'],a:Q.pwr[0],b:99.6,I:1.4,v:12,gold:true},{n:['VCC'],a:Q.pwr[0]+.7,b:99.6,I:1.4,v:14,gold:true},{n:['+3V3'],a:Q.pwr[1]+.2,b:99.6,I:1.3,v:62,gold:true},
    {n:['SWDIO','SWCLK'],a:100.3,b:105,I:1.1,v:60,st:.1},{n:['$1N171','$1N173'],a:105,b:111,I:1.4,v:14,st:0},{n:['$1N176','GPS_TXD'],a:105.4,b:111,I:1.3,v:34,st:0},{n:SPI,a:111.8,b:117,I:1.4,v:60,st:.05},{n:['ADC_GL'],a:117.6,b:125,I:1.4,v:26},{n:['LED3','BUZZER'],a:Q.dark-.02,b:125,I:1.3,v:300,st:0},
    {n:['BUZZER'],a:126.1,b:131.5,I:1.1,v:40},{n:['SW1'],a:132.6,b:138.9,I:1.1,v:60},{n:SPI,a:134.4,b:138.9,I:1.2,v:60,st:.05},{n:'all',a:169.5,b:177,I:.6,v:50}];
  const M=morph.u.uMod.value as Float32Array,MM=morph.u.uMM.value as Float32Array;
  const li=(t:number)=>Math.max(0,Math.min(live.idx.length-1,Math.floor((t-live.t0)/live.dt+1e-6))),pr1=(t:number)=>{let y=0;for(const b of Q.press)y=Math.max(y,win(t,b,b+.36,.12,.14));return y;};
  return {async load(){await bd.setLive('live_a.png');await o.clips.load(clips);},live(t:number){if(t>105&&t<140.5)bd.showLive(live.idx[li(t)],live.cols);},
    gl(t:number){return t>139.8&&t<167.1?0:t<139.8?1:ss((t-167.1)/.5);},
    leds(t:number,r:string){if(r==='LED1'||t<110||t>140)return 1;const n=li(t);return r==='LED2'?((t-105)%1<.5?1:0):r==='LED3'?(t>=Q.fix?1:0):live.dark[n];},
    frame(t:number){parts.SW1.cap.position.y=-.8*pr1(t);
    runFlow(flow,F,t);flow.u.uPulse.value=t<3?.6:1;
    const base=ss((t-19.7)/.3)*.0;M.fill(base);const li=(i:number,a:number,b:number,v=1)=>{M[i]=Math.max(M[i],v*win(t,a,b,.25,.4));};
    for(let i=0;i<12;i++){li(i,Q.mods0,21.3,.75);li(i,36.8,46);}li(1,Q.input,24);li(5,Q.light,26.6,.9);li(6,Q.mcu-.3,32);li(5,Q.out[0],36.9);li(4,Q.out[1],36.9);
    if(S.mm)for(let i=0;i<12;i++){const k=seq.indexOf(i);MM[i]=k<0?cl((t-39)/1):cl((t-Q.drop[k])/1);}
    beams.gnd=1.2*win(t,Q.gnd-.2,95.1,.2,.4);beams.gr=(t-Q.gnd)*32;
    if(t<38)setParts(parts,t,null);else if(t<67.9)setParts(parts,t,L9);else if(t<75)takeoff(parts,t,68);else if(t<150)setParts(parts,t,L14);else setParts(parts,t,L22);
  }};}};
