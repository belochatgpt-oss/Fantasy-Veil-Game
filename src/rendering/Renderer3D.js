import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {SSAOPass} from 'three/addons/postprocessing/SSAOPass.js';
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {CameraController} from './CameraController.js';

const FinishPass={
 uniforms:{tDiffuse:{value:null},time:{value:0},tilt:{value:.006},vignette:{value:.16}},
 vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:'uniform sampler2D tDiffuse; uniform float time; uniform float tilt; uniform float vignette; varying vec2 vUv; void main(){float band=abs(vUv.y-.5);float blur=clamp((band-.32)*tilt,0.0,.0015);vec4 c=texture2D(tDiffuse,vUv)*.4;c+=texture2D(tDiffuse,vUv+vec2(blur,0.0))*.15;c+=texture2D(tDiffuse,vUv-vec2(blur,0.0))*.15;c+=texture2D(tDiffuse,vUv+vec2(0.0,blur))*.15;c+=texture2D(tDiffuse,vUv-vec2(0.0,blur))*.15;float v=smoothstep(.88,.22,length((vUv-.5)*vec2(1.04,1.08)));c.rgb*=mix(1.0,v,vignette);gl_FragColor=c;}'
};

const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

export class Renderer3D{
 constructor(root,canvas,quality='Ultra'){
  this.root=root;this.canvas=canvas;this.qualityName=quality;this.qualities=null;
  this.onQualityFallback=null;this.onProfilerToggle=null;this.onPerformanceNotice=null;
  this.fps=60;this.frames=0;this.frameClock=0;this.frameMs=16.67;this.cpuMs=0;this.simulationCpuMs=0;this.simulationCpuPending=0;this.gpuMs=null;this.lastRenderTime=0;
  this.renderScale=.9;this.slowFrames=0;this.fastFrames=0;this.lastProfileUpdate=0;
  this.textureStatsSource=null;this.performanceSettings={enableDynamicResolution:true,drsMinimumScale:.68,drsDownFrameMs:18.5,drsUpFrameMs:14,drsDownFrames:75,drsUpFrames:210};this.lastStats={calls:0,triangles:0,geometries:0,textures:0};
  this.gameStats={enemies:0,towers:0,projectiles:0,effects:0};
  this.renderer=new THREE.WebGLRenderer({canvas,antialias:false,alpha:false,powerPreference:'high-performance',stencil:false,depth:true,precision:'highp'});
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.08;
  this.renderer.info.autoReset=false;
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#789a8c');this.scene.fog=new THREE.FogExp2('#789a8c',.012);
  this.target=new THREE.Vector3(0,0,0);
  this.camera=new THREE.OrthographicCamera(-15,15,10,-10,.1,180);
  this.camera.position.set(0,34,34);this.camera.lookAt(this.target);
  this.ambient=new THREE.HemisphereLight(0xdff1df,0x243629,1.35);this.scene.add(this.ambient);
  this.sun=new THREE.DirectionalLight(0xffdfaa,2.9);this.sun.position.set(-14,24,-12);this.sun.castShadow=true;
  this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.camera.left=-25;this.sun.shadow.camera.right=25;this.sun.shadow.camera.top=25;this.sun.shadow.camera.bottom=-25;this.sun.shadow.camera.near=.5;this.sun.shadow.camera.far=90;this.sun.shadow.bias=-.00016;this.sun.shadow.normalBias=.022;this.sun.shadow.radius=3;this.scene.add(this.sun);this.scene.add(this.sun.target);
  this.fill=new THREE.DirectionalLight(0x9bd5b2,.55);this.fill.position.set(14,12,14);this.scene.add(this.fill);

  this.composer=new EffectComposer(this.renderer);
  this.renderPass=new RenderPass(this.scene,this.camera);this.composer.addPass(this.renderPass);
  this.ssao=new SSAOPass(this.scene,this.camera,Math.max(1,innerWidth),Math.max(1,innerHeight));
  this.ssao.kernelRadius=6;this.ssao.minDistance=.002;this.ssao.maxDistance=.105;this.composer.addPass(this.ssao);
  this.bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.92,.34,.82);this.composer.addPass(this.bloom);
  this.finish=new ShaderPass(FinishPass);this.finish.uniforms.tilt.value=.006;this.finish.uniforms.vignette.value=.16;this.composer.addPass(this.finish);
  this.output=new OutputPass();this.composer.addPass(this.output);

  this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();this.groundPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  this.basePixelRatio=1;this.pixelRatio=1;this.flickerDetector=null;this.resizeSignature=null;this.resizeRequestCount=0;this.renderTargetResizeCount=0;this.resizeObserver=new ResizeObserver(entries=>{this.flickerDetector?.recordEvent('resize-observer',{width:this.root.clientWidth,height:this.root.clientHeight,entries:entries.length,mode:'2.5D'});this.resize()});this.resizeObserver.observe(root);
  this.onOrientationChange=()=>this.resize();window.addEventListener('orientationchange',this.onOrientationChange);
  this.cameraController=new CameraController(this,canvas);
  this.createProfiler();
   this.profileVisible=false;
  this.gpuExtension=this.renderer.getContext().getExtension('EXT_disjoint_timer_query_webgl2');
  this.pendingGpuQuery=null;
  this.applyQuality(quality);this.resize();
  this.handleContextLost=this.handleContextLost.bind(this);this.handleContextRestored=this.handleContextRestored.bind(this);
  canvas.addEventListener('webglcontextlost',this.handleContextLost,false);canvas.addEventListener('webglcontextrestored',this.handleContextRestored,false);
 }
 createProfiler(){
  const panel=document.createElement('div');panel.id='fantasy-performance-overlay';panel.hidden=true;
  panel.style.cssText='position:fixed;z-index:140;top:8px;left:8px;max-width:min(340px,90vw);padding:9px 11px;border:1px solid rgba(224,198,133,.62);border-radius:6px;background:rgba(4,15,11,.92);color:#eee2c2;font:700 10px/1.55 ui-monospace,SFMono-Regular,Consolas,monospace;white-space:pre;pointer-events:none;box-shadow:0 8px 28px #0008;backdrop-filter:blur(8px);';
  panel.textContent='FANTASY VEIL · PERFORMANCE\nWaiting for frame samples…';this.root.appendChild(panel);this.profilerPanel=panel;panel.hidden=true;this.profileVisible=false;
 }
 setProfilerVisible(value){this.profilerPanel.hidden=!value;this.profileVisible=!!value;this.onProfilerToggle?.(!!value)}
 setTextureStatsSource(source){this.textureStatsSource=source}
 recordSimulationCPU(milliseconds){this.simulationCpuPending+=Math.max(0,milliseconds||0)}
 setGameStats(session){
  this.gameStats.enemies=session?.enemies.length||0;this.gameStats.towers=session?.towers.length||0;
  this.gameStats.projectiles=session?.projectiles.length||0;this.gameStats.effects=session?.effects.length||0;
 }
 setMapBounds(width,depth,camera={},margin=34){
  this.cameraController.setMapBounds(width,depth,camera,margin);
 }
 applyQuality(name){
  const presets=this.qualities||{
   Ultra:{pixelRatioCap:3,shadowMapSize:2048,ssao:true,bloom:.95,dprScale:1,ssaoScale:.62},
   High:{pixelRatioCap:2.25,shadowMapSize:1536,ssao:false,bloom:.78,dprScale:.92,ssaoScale:.5},
   Medium:{pixelRatioCap:1.6,shadowMapSize:1024,ssao:false,bloom:.58,dprScale:.82,ssaoScale:.5}
  };
  const q=presets[name]||presets.Ultra;this.qualityName=name;this.quality=q;
  this.basePixelRatio=Math.min(devicePixelRatio||1,q.pixelRatioCap||2.5);
  this.renderScale=clamp(q.dprScale??this.renderScale,.68,1);
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.sun.shadow.mapSize.set(q.shadowMapSize||2048,q.shadowMapSize||2048);
  this.ssao.enabled=!!q.ssao;this.bloom.strength=q.bloom??.85;
  this.resize();
 }
 setPresets(quality){this.qualities=quality}
 setPerformanceConfig(settings){this.performanceSettings={...this.performanceSettings,...(settings||{})}}
 resize(){
  const w=Math.max(1,this.root.clientWidth),h=Math.max(1,this.root.clientHeight);
  this.pixelRatio=this.basePixelRatio*this.renderScale;
  const signature=[w,h,this.pixelRatio].map(v=>Number(v).toFixed(3)).join('x');const changed=signature!==this.resizeSignature;this.resizeRequestCount++;
  this.flickerDetector?.recordEvent('webgl-resize-request',{width:w,height:h,pixelRatio:this.pixelRatio,changed,request:this.resizeRequestCount});
  if(changed&&this.resizeSignature!==null){this.renderTargetResizeCount++;this.flickerDetector?.recordEvent('render-target-resize-request',{width:w,height:h,pixelRatio:this.pixelRatio,count:this.renderTargetResizeCount})}
  this.resizeSignature=signature;
  this.renderer.setPixelRatio(this.pixelRatio);this.composer.setPixelRatio(this.pixelRatio);
  this.renderer.setSize(w,h,false);this.composer.setSize(w,h);
  const aspect=w/h;const halfH=Math.max(9.4,15.2/aspect);
  this.camera.left=-halfH*aspect;this.camera.right=halfH*aspect;this.camera.top=halfH;this.camera.bottom=-halfH;this.camera.updateProjectionMatrix();
  if(this.quality?.ssaoScale&&this.ssao.enabled)this.ssao.setSize(Math.max(1,Math.round(w*this.quality.ssaoScale)),Math.max(1,Math.round(h*this.quality.ssaoScale)));
  this.sun.shadow.camera.updateProjectionMatrix();this.cameraController?.onViewportChanged();
 }
 updateDynamicResolution(frameMs){
  const p=this.performanceSettings;
  if(!this.quality||this.qualityName==='Medium'||p.enableDynamicResolution===false)return;
  if(frameMs>(p.drsDownFrameMs??18.5)){this.slowFrames++;this.fastFrames=0}
  else if(frameMs<(p.drsUpFrameMs??14)){this.fastFrames++;this.slowFrames=0}
  else{this.slowFrames=Math.max(0,this.slowFrames-1);this.fastFrames=Math.max(0,this.fastFrames-1)}
  const minimum=p.drsMinimumScale??.68,downSamples=p.drsDownFrames??75,upSamples=p.drsUpFrames??210;
  if(this.slowFrames>=downSamples&&this.renderScale>minimum){const previous=this.renderScale;this.renderScale=Math.max(minimum,this.renderScale-.05);this.flickerDetector?.recordEvent('dynamic-resolution-change',{direction:'down',from:previous,to:this.renderScale,frameMs,threshold:p.drsDownFrameMs??18.5,frames:downSamples});this.slowFrames=0;this.resize();this.profilerNotice='DRS ↓ '+Math.round(this.renderScale*100)+'%';this.onPerformanceNotice?.(this.profilerNotice)}
  else if(this.fastFrames>=upSamples&&this.renderScale<1){const previous=this.renderScale;this.renderScale=Math.min(1,this.renderScale+.025);this.flickerDetector?.recordEvent('dynamic-resolution-change',{direction:'up',from:previous,to:this.renderScale,frameMs,threshold:p.drsUpFrameMs??14,frames:upSamples});this.fastFrames=0;this.resize();this.profilerNotice='DRS ↑ '+Math.round(this.renderScale*100)+'%';this.onPerformanceNotice?.(this.profilerNotice)}
 }
 pollGpuTimer(){
  const gl=this.renderer.getContext(),ext=this.gpuExtension,q=this.pendingGpuQuery;
  if(!ext||!q)return;
  if(gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
   if(!gl.getParameter(ext.GPU_DISJOINT_EXT))this.gpuMs=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;
   gl.deleteQuery(q);this.pendingGpuQuery=null;
  }
 }
 beginGpuTimer(){
  const gl=this.renderer.getContext(),ext=this.gpuExtension;
  if(!ext||this.pendingGpuQuery)return;
  const query=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,query);this.pendingGpuQuery=query;
 }
 endGpuTimer(){if(this.gpuExtension&&this.pendingGpuQuery)this.renderer.getContext().endQuery(this.gpuExtension.TIME_ELAPSED_EXT)}
 render(dt,time,session=null){
  const frameStart=performance.now(),wallTime=Number.isFinite(time)?time:frameStart;
  const frameMs=this.lastRenderTime?Math.max(0,wallTime-this.lastRenderTime):Math.max(0,dt*1000);
  this.lastRenderTime=wallTime;
  this.renderer.info.reset();this.pollGpuTimer();this.beginGpuTimer();
  this.sun.position.x=-14+Math.sin(wallTime*.0001)*1.1;this.sun.position.z=-12+Math.cos(wallTime*.00008)*1.1;
  this.finish.uniforms.time.value=wallTime;this.composer.render(Math.min(dt,.05));this.endGpuTimer();
  const cpu=performance.now()-frameStart;this.cpuMs=this.cpuMs?this.cpuMs*.85+cpu*.15:cpu;
  const simulationCpu=this.simulationCpuPending;this.simulationCpuPending=0;this.simulationCpuMs=this.simulationCpuMs?this.simulationCpuMs*.82+simulationCpu*.18:simulationCpu;
  this.frameMs=this.frameMs*.88+frameMs*.12;
  this.frames++;this.frameClock+=frameMs/1000;
  if(this.frameClock>=1){this.fps=this.frames/this.frameClock;this.frames=0;this.frameClock=0}
  this.updateDynamicResolution(this.frameMs);
  this.lastStats.calls=this.renderer.info.render.calls;this.lastStats.triangles=this.renderer.info.render.triangles;this.lastStats.geometries=this.renderer.info.memory.geometries;this.lastStats.textures=this.renderer.info.memory.textures;
  if(session)this.setGameStats(session);
  if(this.profileVisible&&time-this.lastProfileUpdate>250)this.updateProfiler();
  this.renderer.info.reset();
 }
 updateProfiler(){
  this.lastProfileUpdate=performance.now();
  const heap=performance.memory?.usedJSHeapSize;
  const textureMB=this.textureStatsSource?.estimatedBytes?this.textureStatsSource.estimatedBytes/1048576:null;
  const mb=heap?((heap/1048576).toFixed(1)+' MB'):'n/a';
  const gpu=this.gpuMs==null?'n/a':this.gpuMs.toFixed(2)+' ms';
  const notice=this.profilerNotice?('\n'+this.profilerNotice):'';
  this.profilerPanel.textContent=
   'FANTASY VEIL · '+this.qualityName+' · DRS '+Math.round(this.renderScale*100)+'%'+
   '\nFPS '+this.fps.toFixed(1)+' · FRAME '+this.frameMs.toFixed(2)+' ms'+
   '\nCPU sim '+this.simulationCpuMs.toFixed(2)+' ms · render '+this.cpuMs.toFixed(2)+' ms'+
   '\nGPU '+gpu+
   '\nCALLS '+this.lastStats.calls+' · TRI '+this.lastStats.triangles.toLocaleString()+
   '\nGEO '+this.lastStats.geometries+' · TEX '+this.lastStats.textures+
   '\nTEX MEM '+(textureMB==null?'n/a':textureMB.toFixed(1)+' MB')+' · JS '+mb+
   '\nENEMY '+this.gameStats.enemies+' · WARD '+this.gameStats.towers+
   ' · SHOT '+this.gameStats.projectiles+' · VFX '+this.gameStats.effects+notice;
 }
 get stats(){return this.lastStats}
 updateCamera(){this.cameraController.positionCamera()}
 pointerNDC(event){const rect=this.canvas.getBoundingClientRect();this.pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);this.raycaster.setFromCamera(this.pointer,this.camera)}
 pick(event,objects){this.pointerNDC(event);return this.raycaster.intersectObjects(objects,true)}
 groundPoint(event){this.pointerNDC(event);const point=new THREE.Vector3();return this.raycaster.ray.intersectPlane(this.groundPlane,point)?point:null}
 handleContextLost(event){event.preventDefault();this.flickerDetector?.recordEvent('webgl-context-lost',{});this.contextLost=true;this.profilerPanel.hidden=false;this.profilerPanel.textContent='FANTASY VEIL\nGRAPHICS CONTEXT LOST\nWaiting for the browser to restore WebGL…'}
 handleContextRestored(){this.flickerDetector?.recordEvent('webgl-context-restored',{});this.contextLost=false;this.resize();this.setProfilerVisible(false)}
 dispose(){
  this.cameraController.dispose();this.resizeObserver?.disconnect();window.removeEventListener('orientationchange',this.onOrientationChange);
  this.canvas.removeEventListener('webglcontextlost',this.handleContextLost);this.canvas.removeEventListener('webglcontextrestored',this.handleContextRestored);
  if(this.pendingGpuQuery){this.renderer.getContext().deleteQuery(this.pendingGpuQuery);this.pendingGpuQuery=null}
  this.composer.dispose();this.renderer.dispose();this.profilerPanel.remove();
 }
}
