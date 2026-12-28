import * as THREE from 'three';
import {FullScreenQuad} from 'three/examples/jsm/postprocessing/Pass.js';
import {studioEnv} from './board';
// 低差异序列，固定种子：同一 t 永远得到同一画面
const hal=(i:number,b:number)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
export interface Cam{tx:number,ty:number,tz:number,az:number,el:number,d:number,fov:number,ap:number,foc:number,roll:number,sx:number,sy:number}
/** 多次采样累积：抗锯齿、景深、柔和阴影、环境光遮蔽、运动模糊都来自真实的重复渲染 */
export class Stage{
  r:THREE.WebGLRenderer;scene=new THREE.Scene();cam:THREE.PerspectiveCamera;key:THREE.DirectionalLight;dome:THREE.DirectionalLight;rim:THREE.DirectionalLight;
  s:THREE.WebGLRenderTarget;acc:THREE.WebGLRenderTarget;b:THREE.WebGLRenderTarget[]=[];add:FullScreenQuad;fin:FullScreenQuad;blur:FullScreenQuad;floor:THREE.Mesh;lum=1;exposure=1.05;rimK=1;bloom=.5;
  constructor(public w:number,public h:number,public N:number){
    const r=this.r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(w,h);r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.autoClear=true;
    document.getElementById('gl')!.appendChild(r.domElement);
    this.scene.background=new THREE.Color(0x000000);this.scene.environment=studioEnv(r);
    this.cam=new THREE.PerspectiveCamera(30,w/h,.5,900);
    const L=(c:number,s:number)=>{const l=new THREE.DirectionalLight(c,1);l.castShadow=true;l.shadow.mapSize.set(s,s);const k=l.shadow.camera;k.left=k.bottom=-62;k.right=k.top=62;k.near=1;k.far=320;l.shadow.normalBias=.03;l.shadow.bias=-.0002;this.scene.add(l,l.target);return l;};
    this.key=L(0xfff7ee,4096);this.dome=L(0xdfeae6,2048);this.rim=new THREE.DirectionalLight(0xffd9a8,1);this.scene.add(this.rim);this.rim.position.set(30,24,-90);
    const o={type:THREE.HalfFloatType,colorSpace:THREE.LinearSRGBColorSpace,samples:4};this.s=new THREE.WebGLRenderTarget(w,h,o);this.acc=new THREE.WebGLRenderTarget(w,h,{type:THREE.FloatType,depthBuffer:false});
    for(const k of[2,2,4,4,8,8,16,16])this.b.push(new THREE.WebGLRenderTarget(Math.ceil(w/k),Math.ceil(h/k),{type:THREE.HalfFloatType,depthBuffer:false}));
    const V=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
    this.add=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:{t:{value:this.s.texture},k:{value:1}},vertexShader:V,fragmentShader:`varying vec2 u;uniform sampler2D t;uniform float k;void main(){gl_FragColor=vec4(min(texture2D(t,u).rgb,vec3(6.))*k,1.);}`,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthTest:false,depthWrite:false}));
    this.blur=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:{t:{value:null},d:{value:new THREE.Vector2()},th:{value:0}},vertexShader:V,fragmentShader:`varying vec2 u;uniform sampler2D t;uniform vec2 d;uniform float th;void main(){vec3 c=vec3(0.);float W=0.;for(int i=-6;i<=6;i++){float f=float(i),g=exp(-f*f/14.);c+=texture2D(t,u+d*f).rgb*g;W+=g;}c/=W;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*(th>0.?smoothstep(th,th*2.6,l):1.),1.);}`,depthTest:false,depthWrite:false}));
    this.fin=new FullScreenQuad(new THREE.ShaderMaterial({uniforms:{t:{value:this.acc.texture},b1:{value:this.b[1].texture},b2:{value:this.b[3].texture},b3:{value:this.b[5].texture},b4:{value:this.b[7].texture},k:{value:.5},ex:{value:1},asp:{value:w/h},gr:{value:0}},vertexShader:V,
      fragmentShader:`varying vec2 u;uniform sampler2D t,b1,b2,b3,b4;uniform float k,ex,asp,gr;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      vec3 ac(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec3 c=texture2D(t,u).rgb+k*(texture2D(b1,u).rgb*.3+texture2D(b2,u).rgb*.3+texture2D(b3,u).rgb*.25+texture2D(b4,u).rgb*.2);vec2 q=(u-.5)*vec2(min(asp,1.),min(1./asp,1.))*2.;float v=1.-.34*smoothstep(.55,1.5,length(q));
      vec3 bg=vec3(.0044,.0075,.0065)*(1.15-.55*length(q));c=ac(c*ex*v+bg);c=pow(c,vec3(1./2.2));c+=(h(u*917.+gr)-.5)*.011;gl_FragColor=vec4(c,1.);}`,depthTest:false,depthWrite:false}));
    this.floor=new THREE.Mesh(new THREE.PlaneGeometry(900,900).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x0b1311,roughness:.95,metalness:0,envMapIntensity:.35}));
    (this.floor.material as any).onBeforeCompile=(s:any)=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
      s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vW;').replace('#include <color_fragment>',`#include <color_fragment>
      {vec2 g=abs(fract(vW.xz/10.+.5)-.5)*10.;vec2 fw=fwidth(vW.xz);float ln=max(1.-smoothstep(.04,.04+fw.x*1.2,g.x),1.-smoothstep(.04,.04+fw.y*1.2,g.y));float fd=exp(-dot(vW.xz,vW.xz)/16000.);diffuseColor.rgb+=vec3(.05,.085,.075)*ln*fd*.55;diffuseColor.rgb*=.35+.65*fd;}`).replace('#include <opaque_fragment>',`#include <opaque_fragment>\ngl_FragColor.rgb*=exp(-pow(length(vW.xz)/150.,4.));`);};
    this.floor.receiveShadow=true;this.scene.add(this.floor);}
  place(c:Cam){const e=THREE.MathUtils.degToRad(Math.min(c.el,110)),a=THREE.MathUtils.degToRad(c.az),k=this.cam;k.fov=c.fov;k.position.set(c.tx+c.d*Math.cos(e)*Math.sin(a),c.ty+c.d*Math.sin(e),c.tz+c.d*Math.cos(e)*Math.cos(a));k.up.set(-Math.sin(e)*Math.sin(a),Math.cos(e),-Math.sin(e)*Math.cos(a));k.lookAt(c.tx,c.ty,c.tz);k.rotateZ(THREE.MathUtils.degToRad(c.roll));k.near=Math.max(.05,Math.min(4,c.d*.05));k.far=c.d+700;k.updateMatrixWorld();}
  render(t:number,state:(t:number)=>Cam,shutter=.5){
    const r=this.r,N=this.N;r.setRenderTarget(this.acc);r.setClearColor(0,0);r.clear();const P=this.cam;
    for(let i=0;i<N;i++){const c=state(Math.max(0,t+((i+.5)/N-.5)*shutter/60));this.place(c);P.updateProjectionMatrix();
      const f=c.foc||c.d,ra=Math.sqrt(hal(i+1,2))*c.ap,th=hal(i+1,3)*6.28318,dx=ra*Math.cos(th),dy=ra*Math.sin(th),pe=P.projectionMatrix.elements;
      P.translateX(dx);P.translateY(dy);P.updateMatrixWorld();pe[8]+=-pe[0]*dx/f+(hal(i+1,5)-.5)*2/this.w-c.sx;pe[9]+=-pe[5]*dy/f+(hal(i+1,7)-.5)*2/this.h-c.sy;P.projectionMatrixInverse.copy(P.projectionMatrix).invert();
      const lr=Math.sqrt(hal(i+1,7))*17,lt=hal(i+1,2)*6.28318;this.key.position.set(-58+lr*Math.cos(lt),92,-34+lr*Math.sin(lt));this.key.target.position.set(0,0,0);
      const u1=hal(i+1,3),dr=Math.sqrt(u1)*.96,da=hal(i+1,5)*6.28318;this.dome.position.set(dr*Math.cos(da)*110,Math.sqrt(1-dr*dr)*110,dr*Math.sin(da)*110);
      const l=this.lum;this.key.intensity=2.5*l;this.dome.intensity=1.15*l;this.rim.intensity=.75*l*this.rimK;this.scene.environmentIntensity=.62*l;
      r.setRenderTarget(this.s);r.setClearColor(0,1);r.render(this.scene,P);r.autoClear=false;(this.add.material as any).uniforms.k.value=1/N;r.setRenderTarget(this.acc);this.add.render(r);r.autoClear=true;}
    const B=this.blur.material as any;let src=this.acc.texture;for(let i=0;i<8;i+=2){const a=this.b[i],b=this.b[i+1];B.uniforms.t.value=src;B.uniforms.th.value=i?0:.85;B.uniforms.d.value.set(1.15/a.width,0);r.setRenderTarget(a);this.blur.render(r);B.uniforms.t.value=a.texture;B.uniforms.th.value=0;B.uniforms.d.value.set(0,1.15/b.height);r.setRenderTarget(b);this.blur.render(r);src=b.texture;}
    const U=(this.fin.material as any).uniforms;U.k.value=this.bloom;U.ex.value=this.exposure;U.gr.value=Math.round(t*60)%97;r.setRenderTarget(null);this.fin.render(r);r.getContext().finish();}
}
