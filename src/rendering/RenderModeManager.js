import {Render25D} from './Render25D.js';
import {Render2DFixed} from './Render2DFixed.js';

const MODES=['free25d','fixed2d'];

export class RenderModeManager{
 constructor(renderer,root,canvas2d,config){
  this.renderer=renderer;this.root=root;this.canvas2d=canvas2d;this.config=config;
  this.free=new Render25D(renderer);this.fixed=new Render2DFixed(root,canvas2d,config);
  this.backends={free25d:this.free,fixed2d:this.fixed};this.mode='free25d';
  this.map=null;this.world=null;this.session=null;this.profilerVisible=false;this.transitionToken=0;this.switchGeneration=0;this.lastDoctorTime=0;this.lastDoctorPool={acquires:0,releases:0};
  this.free.canvas.style.transition='opacity 420ms ease';
  this.fixed.canvas.style.transition='opacity 420ms ease';
  this.free.canvas.style.opacity='1';this.fixed.canvas.style.opacity='0';
  this.fixed.canvas.style.display='none';this.fixed.canvas.style.pointerEvents='none';
 }
 async init(map,world,session,initialMode='free25d'){
  this.map=map;this.world=world;this.session=session;
  await this.free.init(map,world,session);
  if(initialMode==='fixed2d'){
   await this.switchTo('fixed2d',false);
  }else{
   this.mode='free25d';session?.setRenderMode('free25d');this.setVisible('free25d',false);
   this.preparePromise=this.fixed.init(map,world,session).catch(error=>{this.prepareError=error;console.warn('Fixed-camera preparation failed:',error);return null});
  }
 }
 async attach(map,world,session){
  this.map=map;this.world=world;this.session=session;
  await this.free.init(map,world,session);
  if(this.mode==='fixed2d'){
   await this.fixed.setWorld(map,world,session);this.preparePromise=null;this.prepareError=null;
  }else{
   this.prepareError=null;
   this.preparePromise=this.fixed.setWorld(map,world,session).catch(error=>{this.prepareError=error;console.warn('Fixed-camera preparation failed:',error);return null});
  }
 }
 get active(){return this.backends[this.mode]}
 async switchTo(mode,animate=true){
  if(!MODES.includes(mode))throw new Error('Unknown camera mode: '+mode);
  if(mode===this.mode)return false;
  const generation=++this.switchGeneration;
  if(mode==='fixed2d'){
   if(this.preparePromise)await this.preparePromise;
   if(generation!==this.switchGeneration)return false;
   if(this.fixed.readyPromise)await this.fixed.readyPromise;
   if(generation!==this.switchGeneration)return false;
   if(!this.fixed.ready)await this.fixed.init(this.map,this.world,this.session);
   if(generation!==this.switchGeneration)return false;
   if(!this.fixed.ready)throw new Error('The 2D battlefield did not finish preparing its map and sprite atlas.');
  }else{
   // The Three.js scene stays warm; only refresh its viewport and model transforms.
   this.free.resize();
  }
  if(generation!==this.switchGeneration)return false;
  this.mode=mode;
  this.session?.setRenderMode(mode);
  this.setVisible(mode,animate);
  if(this.profilerVisible){
   if(mode==='fixed2d'){this.renderer.setProfilerVisible(false);this.fixed.setProfilerVisible(true)}
   else{this.fixed.setProfilerVisible(false);this.renderer.setProfilerVisible(true)}
  }
  return true;
 }
 setVisible(mode,animate=true){
  const outgoing=mode==='fixed2d'?this.free.canvas:this.fixed.canvas;
  const incoming=mode==='fixed2d'?this.fixed.canvas:this.free.canvas;
  const token=++this.transitionToken;
  incoming.style.display='block';incoming.style.pointerEvents='auto';outgoing.style.pointerEvents='none';
  if(!animate){incoming.style.opacity='1';outgoing.style.opacity='0';return}
  incoming.style.opacity='0';incoming.getBoundingClientRect();
  requestAnimationFrame(()=>{if(token!==this.transitionToken)return;incoming.style.opacity='1';outgoing.style.opacity='0'});
  window.setTimeout(()=>{if(token!==this.transitionToken)return;outgoing.style.display='none'},460);
 }
 setRenderDoctorVisible(value){return this.fixed.setRenderDoctorVisible(value)}
 setProfilerVisible(value){
  this.profilerVisible=!!value;
  if(this.mode==='fixed2d'){this.renderer.setProfilerVisible(false);this.fixed.setProfilerVisible(value)}
  else{this.fixed.setProfilerVisible(false);this.renderer.setProfilerVisible(value)}
 }
 resize(){this.free.resize();this.fixed.resize()}
 syncEntities(session){this.session=session;this.active.syncEntities(session)}
 renderFrame(delta,time,session){
  if(session)this.session=session;
  const started=performance.now();
  try{
   this.active.renderFrame(delta,time,this.session);
   if(this.mode==='free25d')this.recordFreeModeDoctor(time,performance.now()-started);
  }catch(error){
   this.fixed.doctor.reportError(error,this.mode+'-render');
   this.fixed.doctor.toggle(true);
   if(this.mode==='fixed2d')this.fixed.renderErrorFrame(error);
   else console.error('[Fantasy Veil] 2.5D frame failed; see Render Doctor.',error);
  }
 }
 recordFreeModeDoctor(time,cpuMs){
  const session=this.session;if(!session)return;
  const count=session.towers.length+session.enemies.length;
  let visible=session.towers.length;
  for(let i=0;i<session.enemies.length;i++)if(session.enemies[i].model?.visible)visible++;
  const totals=this.fixed.poolStats(session);
  const pool={acquires:Math.max(0,totals.acquires-this.lastDoctorPool.acquires),releases:Math.max(0,totals.releases-this.lastDoctorPool.releases)};
  this.lastDoctorPool=totals;
  const frameMs=this.lastDoctorTime?time-this.lastDoctorTime:cpuMs;this.lastDoctorTime=time;
  const stats=this.renderer.stats||{};
  this.fixed.doctor.record({
   presentation:'2.5D FREE',simulatedEntities:count,rendererEntities:count,
   visibleSprites:visible,culledEntities:count-visible,duplicateIds:0,
   atlasPages:0,atlasFrames:0,textureUploads:null,
   poolAcquires:pool.acquires,poolReleases:pool.releases,
   mapBakes:this.fixed.mapBakeCount,atlasBakes:this.fixed.atlasBakeCount,bakeAfterReady:this.fixed.bakeAfterReady,
   fps:this.renderer.fps||0,frameMs,drawCalls:stats.calls??null,triangles:stats.triangles??null,renderCpuMs:cpuMs
  });
 }
 screenToWorld(clientX,clientY){return this.active.screenToWorld(clientX,clientY)}
 worldToScreen(x,z,out){return this.active.worldToScreen(x,z,out)}
 recenter(){this.active.recenter()}
 dispose(){this.switchGeneration++;this.fixed.dispose();this.free.dispose();this.renderer.dispose()}
}
