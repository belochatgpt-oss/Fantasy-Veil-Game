import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';

const FinishPass={
 uniforms:{tDiffuse:{value:null},time:{value:0},tilt:{value:.012},vignette:{value:.22}},
 vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse; uniform float time; uniform float tilt; uniform float vignette; varying vec2 vUv; void main(){float band=abs(vUv.y-.5);float blur=clamp((band-.22)*tilt,0.0,.004);vec4 c=texture2D(tDiffuse,vUv)*.4;c+=texture2D(tDiffuse,vUv+vec2(blur,0.0))*.15;c+=texture2D(tDiffuse,vUv-vec2(blur,0.0))*.15;c+=texture2D(tDiffuse,vUv+vec2(0.0,blur))*.15;c+=texture2D(tDiffuse,vUv-vec2(0.0,blur))*.15;float v=smoothstep(.82,.18,length((vUv-.5)*vec2(1.05,1.1)));c.rgb*=mix(1.0,v,vignette);gl_FragColor=c;}'
};
export class Renderer3D{
 constructor(root,canvas,quality='Ultra'){
  this.root=root;this.canvas=canvas;this.qualityName=quality;this.qualities=null;this.dprScale=1;this.onQualityFallback=null;this.lowFpsTime=0;this.fps=60;this.frames=0;this.frameClock=0;
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',stencil:false,depth:true});
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.14;
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#9cb99d');this.scene.fog=new THREE.FogExp2('#a8bca0',.014);
  this.target=new THREE.Vector3(0,0,0);this.baseHeight=10;
  this.camera=new THREE.OrthographicCamera(-15,15,10,-10,.1,150);this.camera.position.set(19,34,24);this.camera.lookAt(this.target);
  this.ambient=new THREE.HemisphereLight(0xdff1df,0x243629,1.7);this.scene.add(this.ambient);
  this.sun=new THREE.DirectionalLight(0xffdfaa,3.35);this.sun.position.set(-14,24,-12);this.sun.castShadow=true;this.sun.shadow.mapSize.set(4096,4096);this.sun.shadow.camera.left=-24;this.sun.shadow.camera.right=24;this.sun.shadow.camera.top=24;this.sun.shadow.camera.bottom=-24;this.sun.shadow.camera.near=.5;this.sun.shadow.camera.far=90;this.sun.shadow.bias=-.00016;this.sun.shadow.normalBias=.022;this.sun.shadow.radius=4;this.scene.add(this.sun);this.scene.add(this.sun.target);
  this.fill=new THREE.DirectionalLight(0x9bd5b2,.85);this.fill.position.set(14,12,14);this.scene.add(this.fill);
  this.composer=new EffectComposer(this.renderer);this.composer.addPass(new RenderPass(this.scene,this.camera));
  this.ssao=new SSAOPass(this.scene,this.camera,Math.max(1,innerWidth),Math.max(1,innerHeight));this.ssao.kernelRadius=9;this.ssao.minDistance=.002;this.ssao.maxDistance=.14;
  this.bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),1.15,.42,.78);
  this.finish=new ShaderPass(FinishPass);this.finish.uniforms.tilt.value=.018;this.finish.uniforms.vignette.value=.18;
  this.output=new OutputPass();this.composer.addPass(this.ssao);this.composer.addPass(this.bloom);this.composer.addPass(this.finish);this.composer.addPass(this.output);
  this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  this.applyQuality(quality);
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(root);window.addEventListener('orientationchange',()=>setTimeout(()=>this.resize(),120));this.resize();
  this.drag=null;this.installCameraGestures();
 }
 applyQuality(name){
  const presets=this.qualities||{Ultra:{pixelRatioCap:3,shadowMapSize:4096,ssao:true,bloom:1.35,dprScale:1},High:{pixelRatioCap:2.25,shadowMapSize:2048,ssao:true,bloom:1,dprScale:.86},Medium:{pixelRatioCap:1.5,shadowMapSize:1024,ssao:false,bloom:.65,dprScale:.72}};
  const q=presets[name]||presets.Ultra;this.qualityName=name;this.dprScale=q.dprScale||1;
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,q.pixelRatioCap)*this.dprScale);this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.sun.shadow.mapSize.set(q.shadowMapSize,q.shadowMapSize);this.ssao.enabled=!!q.ssao;this.bloom.strength=q.bloom;this.renderer.shadowMap.needsUpdate=true;
  this.resize();
 }
 setPresets(quality){this.qualities=quality}
 resize(){
  const w=Math.max(1,this.root.clientWidth),h=Math.max(1,this.root.clientHeight),aspect=w/h;
  this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,({Ultra:3,High:2.25,Medium:1.5}[this.qualityName]||3))*this.dprScale);
  this.renderer.setSize(w,h,false);this.composer.setSize(w,h);
  const halfH=Math.max(9.8,15.7/aspect);this.camera.left=-halfH*aspect;this.camera.right=halfH*aspect;this.camera.top=halfH;this.camera.bottom=-halfH;this.camera.updateProjectionMatrix();
  this.sun.shadow.camera.updateProjectionMatrix();
 }
 installCameraGestures(){
  const el=this.canvas;let pointers=new Map(),startPinch=0,startZoom=1,gestureConsumed=false;
  el.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===1){this.drag={x:e.clientX,y:e.clientY,target:this.target.clone(),moved:false};el.setPointerCapture?.(e.pointerId)}else if(pointers.size===2){gestureConsumed=true;const p=[...pointers.values()];startPinch=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);startZoom=this.camera.zoom;this.drag=null}});
  el.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pointers.size===2){const p=[...pointers.values()],d=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);if(startPinch>0)this.camera.zoom=THREE.MathUtils.clamp(startZoom*d/startPinch,.72,1.65);this.camera.updateProjectionMatrix();return}if(this.drag){const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;if(Math.hypot(dx,dy)>5)this.drag.moved=true;if(this.drag.moved){const scale=(this.camera.top-this.camera.bottom)/this.root.clientHeight/this.camera.zoom;const right=new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld,0),forward=new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld,2);this.target.addScaledVector(right,-dx*scale);this.target.addScaledVector(forward,dy*scale);this.target.x=THREE.MathUtils.clamp(this.target.x,-5,5);this.target.z=THREE.MathUtils.clamp(this.target.z,-3,3);this.updateCamera()}}});
  const release=e=>{this.lastGestureMoved=!!this.drag?.moved||gestureConsumed;pointers.delete(e.pointerId);if(pointers.size<2)startPinch=0;this.drag=null;if(pointers.size===0)gestureConsumed=false};el.addEventListener('pointerup',release);el.addEventListener('pointercancel',release);el.addEventListener('wheel',e=>{this.camera.zoom=THREE.MathUtils.clamp(this.camera.zoom*Math.exp(-e.deltaY*.001),.72,1.65);this.camera.updateProjectionMatrix();},{passive:true});
 }
 updateCamera(){this.camera.position.set(this.target.x+19,this.target.y+34,this.target.z+24);this.camera.lookAt(this.target)}
 pointerNDC(event){const rect=this.canvas.getBoundingClientRect();this.pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);this.raycaster.setFromCamera(this.pointer,this.camera)}
 pick(event,objects){this.pointerNDC(event);return this.raycaster.intersectObjects(objects,true)}
 groundPoint(event){this.pointerNDC(event);const point=new THREE.Vector3();return this.raycaster.ray.intersectPlane(this.groundPlane,point)?point:null}
 render(dt,time){
  this.sun.position.x=-14+Math.sin(time*.0001)*2;this.sun.position.z=-12+Math.cos(time*.00008)*2;this.finish.uniforms.time.value=time;
  this.composer.render(dt);
  this.frames++;this.frameClock+=dt;if(this.frameClock>=1){this.fps=this.frames/this.frameClock;this.frames=0;this.frameClock=0;if(this.fps<30&&this.qualityName==='Ultra')this.lowFpsTime+=1;else this.lowFpsTime=0;if(this.lowFpsTime>=5){this.lowFpsTime=0;this.applyQuality('High');this.onQualityFallback?.('High')}}
 }
 get stats(){return this.renderer.info.render}
 dispose(){this.resizeObserver?.disconnect();this.composer.dispose();this.renderer.dispose()}
}
