import {RenderBackend} from './RenderBackend.js';
import {MapBakeCache} from './MapBakeCache.js';
import {SpriteAtlas} from './SpriteAtlas.js';

const MAP_BAKE_VERSION=3;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const COLORS={verdant:'#84ce91',sunwell:'#f2c86e',aether:'#b49bff',bramble:'#76b88a',emberbloom:'#f49a66',moonwell:'#a9b9f3',wisp:'#b8e8d1',swarmer:'#9acb9c',runner:'#d5a0d8',brute:'#8e819d',flyer:'#8bd8d6',healer:'#dce8b8',shielder:'#829fae',splitter:'#d58da9',veiled:'#8a73b9',boss:'#e6bd82',miniBoss:'#b18bbd'};
function random(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function pathDistance(x,z,paths){
 let best=Infinity;
 for(let p=0;p<paths.length;p++)for(let i=0;i<paths[p].points.length-1;i++){
  const a=paths[p].points[i],b=paths[p].points[i+1],dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz;
  const t=den?clamp(((x-a[0])*dx+(z-a[1])*dz)/den,0,1):0;
  best=Math.min(best,Math.hypot(x-(a[0]+dx*t),z-(a[1]+dz*t)));
 }
 return best;
}
function drawTree(ctx,x,y,r,seed){
 const rnd=random(seed),shadow=ctx.createRadialGradient(x,y+r*.45,1,x,y+r*.45,r*1.2);
 shadow.addColorStop(0,'#07170e88');shadow.addColorStop(1,'#07170e00');ctx.fillStyle=shadow;ctx.beginPath();ctx.ellipse(x,y+r*.45,r*1.2,r*.55,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#5d4935';ctx.fillRect(x-r*.11,y-r*.15,r*.22,r*.72);
 for(let i=0;i<5;i++){
  const a=i*1.256+ rnd()*.25,rr=r*(.12+rnd()*.42),size=r*(.35+rnd()*.2);
  const g=ctx.createRadialGradient(x+Math.cos(a)*rr-size*.25,y+Math.sin(a)*rr-size*.28,1,x+Math.cos(a)*rr,y+Math.sin(a)*rr,size);
  g.addColorStop(0,'#b4d895');g.addColorStop(.48,'#5c9a61');g.addColorStop(1,'#1c4a30');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x+Math.cos(a)*rr,y+Math.sin(a)*rr,size,0,Math.PI*2);ctx.fill();
 }
}
function makeMapBake(map,margin){
 const worldW=map.size.width+margin*2,worldD=map.size.depth+margin*2;
 const width=3072,height=Math.round(width*worldD*.72/worldW),canvas=document.createElement('canvas');
 canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d',{alpha:false});
 const sx=width/worldW,sz=height/worldD,px=x=>(x+worldW*.5)*sx,pz=z=>(z+worldD*.5)*sz,rnd=random(map.chapter*3419+map.id.length*811+MAP_BAKE_VERSION);
 let g=ctx.createLinearGradient(0,0,width,height);g.addColorStop(0,'#294e37');g.addColorStop(.5,'#163a2a');g.addColorStop(1,'#0a251d');
 ctx.fillStyle=g;ctx.fillRect(0,0,width,height);
 for(let i=0;i<620;i++){
  const x=rnd()*width,y=rnd()*height,r=18+rnd()*64;
  const rg=ctx.createRadialGradient(x-r*.2,y-r*.25,1,x,y,r);rg.addColorStop(0,'#658e5a66');rg.addColorStop(1,'#0b291c00');
  ctx.fillStyle=rg;ctx.fillRect(x-r,y-r,r*2,r*2);
 }
 // The 2D world uses a painted meadow inside an enveloping forest, not a slab.
 const l=px(-map.size.width*.5),r=px(map.size.width*.5),t=pz(-map.size.depth*.5),b=pz(map.size.depth*.5);
 ctx.save();ctx.shadowColor='#03140d99';ctx.shadowBlur=70;ctx.shadowOffsetY=18;
 ctx.beginPath();ctx.moveTo(l+110,t+40);ctx.bezierCurveTo(l-25,t+220,l+10,b-95,l+145,b-18);
 ctx.bezierCurveTo(l+390,b+80,r-280,b+65,r-105,b-35);ctx.bezierCurveTo(r+30,b-210,r-10,t+155,r-135,t+45);
 ctx.bezierCurveTo(r-420,t-75,l+420,t-55,l+110,t+40);
 g=ctx.createLinearGradient(l,t,r,b);g.addColorStop(0,'#a4c77f');g.addColorStop(.5,'#81a969');g.addColorStop(1,'#4e774e');
 ctx.fillStyle=g;ctx.fill();ctx.restore();
 for(let i=0;i<1200;i++){
  const x=l+rnd()*(r-l),y=t+rnd()*(b-t),rad=2+rnd()*12;
  ctx.fillStyle=rnd()>.5?'#e2e0a21a':'#21452a20';ctx.beginPath();ctx.ellipse(x,y,rad*1.7,rad,.25,0,Math.PI*2);ctx.fill();
 }
 // Gentle streams through the distant shell.
 ctx.save();ctx.lineCap='round';
 for(let side of [-1,1]){
  ctx.beginPath();ctx.moveTo(px(side*(map.size.width*.5+margin*.35)),pz(-map.size.depth*.46));
  ctx.bezierCurveTo(px(side*(map.size.width*.5+margin*.3)),pz(-map.size.depth*.1),px(side*(map.size.width*.5+margin*.48)),pz(map.size.depth*.12),px(side*(map.size.width*.5+margin*.25)),pz(map.size.depth*.46));
  ctx.strokeStyle='#214e5566';ctx.lineWidth=31*sx;ctx.stroke();ctx.strokeStyle='#9bcac266';ctx.lineWidth=13*sx;ctx.stroke();
 }
 ctx.restore();
 // Packed paths, raised banks and airy Veil lanes.
 for(const route of map.paths){
  const pts=route.points;ctx.beginPath();ctx.moveTo(px(pts[0][0]),pz(pts[0][1]));
  for(let i=1;i<pts.length-1;i++){const mx=(pts[i][0]+pts[i+1][0])*.5,mz=(pts[i][1]+pts[i+1][1])*.5;ctx.quadraticCurveTo(px(pts[i][0]),pz(pts[i][1]),px(mx),pz(mz))}
  ctx.lineTo(px(pts.at(-1)[0]),pz(pts.at(-1)[1]));ctx.lineCap='round';ctx.lineJoin='round';
  if(route.lane==='air'){ctx.strokeStyle='#b4a4ff55';ctx.lineWidth=10*sx;ctx.stroke();ctx.setLineDash([18*sx,12*sx]);ctx.strokeStyle='#ddd2ffcc';ctx.lineWidth=2.5*sx;ctx.stroke();ctx.setLineDash([])}
  else{ctx.strokeStyle='#493e2c99';ctx.lineWidth=2.12*sx;ctx.stroke();ctx.strokeStyle='#927a53';ctx.lineWidth=1.75*sx;ctx.stroke();ctx.strokeStyle='#d5c397';ctx.lineWidth=1.4*sx;ctx.stroke()}
 }
 // Forest canopy clusters and small ground props.
 const trees=Math.max(36,Math.floor((map.decor?.trees||50)*1.1));
 for(let i=0;i<trees;i++){
  const x=(rnd()-.5)*map.size.width*.92,z=(rnd()-.5)*map.size.depth*.92;
  if(pathDistance(x,z,map.paths)<2.1)continue;
  drawTree(ctx,px(x),pz(z),(.95+rnd()*.8)*sx*2.5,map.chapter*1000+i);
 }
 for(let i=0;i<(map.decor?.rocks||85);i++){
  const x=(rnd()-.5)*map.size.width*.94,z=(rnd()-.5)*map.size.depth*.94;if(pathDistance(x,z,map.paths)<1.3)continue;
  const rr=(.12+rnd()*.2)*sx;ctx.fillStyle='#34493c';ctx.beginPath();ctx.ellipse(px(x),pz(z),rr*1.5,rr,.3,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#a2b18a88';ctx.beginPath();ctx.ellipse(px(x)-rr*.25,pz(z)-rr*.2,rr*.5,rr*.3,0,0,Math.PI*2);ctx.fill();
 }
 for(let i=0;i<(map.decor?.flowers||150);i++){
  const x=(rnd()-.5)*map.size.width*.95,z=(rnd()-.5)*map.size.depth*.95;if(pathDistance(x,z,map.paths)<1.1)continue;
  ctx.fillStyle=['#e5d197','#d9b4df','#f0ab9a','#c4dfb2'][Math.floor(rnd()*4)];
  ctx.beginPath();ctx.arc(px(x),pz(z),Math.max(1,1.5*sx),0,Math.PI*2);ctx.fill();
 }
 for(let i=0;i<(map.decor?.ruins||7);i++){
  const x=px((rnd()-.5)*map.size.width*.8),y=pz((rnd()-.5)*map.size.depth*.8);
  ctx.fillStyle='#637461';ctx.fillRect(x-9*sx,y-23*sx,18*sx,26*sx);ctx.fillStyle='#c9b98b';ctx.fillRect(x-14*sx,y-27*sx,28*sx,5*sx);
  ctx.fillStyle='#ddcd88';ctx.fillRect(x-1.5*sx,y-18*sx,3*sx,10*sx);
 }
 for(let i=0;i<(map.decor?.lanterns||8);i++){
  const x=px((rnd()-.5)*map.size.width*.9),y=pz((rnd()-.5)*map.size.depth*.9);
  const glow=ctx.createRadialGradient(x,y,0,x,y,22*sx);glow.addColorStop(0,'#ffe6a899');glow.addColorStop(1,'#ffe6a800');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,22*sx,0,Math.PI*2);ctx.fill();ctx.fillStyle='#ffe3a1';ctx.beginPath();ctx.arc(x,y,3*sx,0,Math.PI*2);ctx.fill();
 }
 // Build slots and the Heartroot are part of the baked ground.
 for(const slot of map.buildSlots){
  const x=px(slot.position[0]),y=pz(slot.position[2]),rr=16*sx;
  ctx.fillStyle='#14291f';ctx.beginPath();ctx.ellipse(x,y+3*sx,rr*1.5,rr,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#71836a';ctx.beginPath();ctx.ellipse(x,y,rr*1.3,rr*.85,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle=slot.bonus==='sacred-stone'?'#edd18b':'#9dd7a7';ctx.lineWidth=3*sx;ctx.beginPath();ctx.arc(x,y,rr,0,Math.PI*2);ctx.stroke();
 }
 const hx=px(map.exit.position[0]),hy=pz(map.exit.position[2]||0),halo=ctx.createRadialGradient(hx,hy,1,hx,hy,48*sx);
 halo.addColorStop(0,'#d3f5ccee');halo.addColorStop(1,'#a0e4a000');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(hx,hy,48*sx,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#3b8050';ctx.beginPath();ctx.arc(hx,hy,16*sx,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f2d99a';ctx.lineWidth=3*sx;ctx.beginPath();ctx.arc(hx,hy,22*sx,0,Math.PI*2);ctx.stroke();
 const vig=ctx.createRadialGradient(width*.5,height*.5,height*.12,width*.5,height*.5,width*.72);vig.addColorStop(.5,'#04150e00');vig.addColorStop(1,'#03130eaa');ctx.fillStyle=vig;ctx.fillRect(0,0,width,height);
 ctx.strokeStyle='#ddc88777';ctx.lineWidth=4*sx;ctx.strokeRect(12*sx,12*sz,width-24*sx,height-24*sz);
 return {canvas,worldW,worldD,width,height};
}
function makeEnemySprite(type){
 const c=document.createElement('canvas');c.width=160;c.height=160;const x=c.getContext('2d'),color=COLORS[type]||'#a28bc2';
 const glow=x.createRadialGradient(80,82,5,80,82,70);glow.addColorStop(0,color+'77');glow.addColorStop(1,color+'00');x.fillStyle=glow;x.fillRect(0,0,160,160);
 x.fillStyle='#07160d77';x.beginPath();x.ellipse(80,132,38,10,0,0,Math.PI*2);x.fill();
 const body=x.createRadialGradient(60,48,3,80,84,55);body.addColorStop(0,'#fff0d4');body.addColorStop(.18,color);body.addColorStop(1,'#2b3040');x.fillStyle=body;
 if(type==='flyer'||type==='boss'){x.beginPath();x.moveTo(72,76);x.lineTo(10,40);x.lineTo(33,108);x.lineTo(72,116);x.fill();x.beginPath();x.moveTo(88,76);x.lineTo(150,40);x.lineTo(127,108);x.lineTo(88,116);x.fill()}
 if(['brute','shielder','boss','miniBoss'].includes(type)){x.beginPath();for(let i=0;i<12;i++){const a=i*Math.PI/6,r=i%2?43:57,px=80+Math.cos(a)*r,py=80+Math.sin(a)*r;i?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.fill()}
 else{x.beginPath();x.ellipse(80,82,type==='swarmer'?29:37,type==='swarmer'?33:43,0,0,Math.PI*2);x.fill()}
 if(type==='splitter'){x.fillStyle='#f2c8df';for(let i=0;i<4;i++){const a=i*Math.PI*.5;x.beginPath();x.moveTo(80+Math.cos(a)*32,82+Math.sin(a)*32);x.lineTo(80+Math.cos(a)*62,82+Math.sin(a)*62);x.lineTo(80+Math.cos(a+.4)*30,82+Math.sin(a+.4)*30);x.fill()}}
 if(type==='healer'||type==='veiled'||type==='boss'){x.strokeStyle=type==='veiled'?'#c9b7ff':'#ffe8af';x.lineWidth=5;x.beginPath();x.ellipse(80,46,38,14,-.12,0,Math.PI*2);x.stroke()}
 if(type==='runner'){x.fillStyle='#e7c6f1';x.beginPath();x.moveTo(80,17);x.lineTo(110,67);x.lineTo(80,55);x.lineTo(50,67);x.fill()}
 if(type==='shielder'){x.fillStyle='#d8e5e4';x.beginPath();x.moveTo(27,69);x.lineTo(48,50);x.lineTo(54,120);x.lineTo(29,101);x.fill()}
 x.fillStyle='#fff2da';x.beginPath();x.ellipse(67,80,5,7,0,0,Math.PI*2);x.ellipse(94,80,5,7,0,0,Math.PI*2);x.fill();
 x.fillStyle='#26382e';x.beginPath();x.arc(67,81,2,0,Math.PI*2);x.arc(94,81,2,0,Math.PI*2);x.fill();return c;
}
function makeWardSprite(type,tier){
 const c=document.createElement('canvas');c.width=160;c.height=180;const x=c.getContext('2d'),color=COLORS[type]||'#9ad49d';
 const glow=x.createRadialGradient(80,68,3,80,74,70);glow.addColorStop(0,color+'99');glow.addColorStop(1,color+'00');x.fillStyle=glow;x.fillRect(0,0,160,160);
 x.fillStyle='#111f16aa';x.beginPath();x.ellipse(80,148,45,13,0,0,Math.PI*2);x.fill();
 const stone=x.createLinearGradient(42,125,116,150);stone.addColorStop(0,'#9ca58b');stone.addColorStop(.5,'#485946');stone.addColorStop(1,'#1b382b');x.fillStyle=stone;x.beginPath();x.ellipse(80,137,44,14,0,0,Math.PI*2);x.fill();
 if(type==='verdant'||type==='bramble'){
  x.strokeStyle='#85603f';x.lineWidth=13;x.beginPath();x.moveTo(80,120);x.lineTo(80,64);x.stroke();
  for(let i=0;i<6;i++){const a=i*Math.PI/3;x.fillStyle=i%2?'#4f925b':'#a0d38f';x.beginPath();x.ellipse(80+Math.cos(a)*27,55+Math.sin(a)*20,23,12,a,0,Math.PI*2);x.fill()}
  x.fillStyle=color;x.beginPath();x.moveTo(80,18);x.lineTo(98,51);x.lineTo(80,73);x.lineTo(62,51);x.closePath();x.fill();
 }else if(type==='sunwell'||type==='emberbloom'){
  x.fillStyle='#c19b58';x.fillRect(68,57,24,55);x.strokeStyle='#f4d58c';x.lineWidth=6;x.beginPath();x.arc(80,52,34,0,Math.PI*2);x.stroke();
  x.fillStyle='#fff0b4';x.shadowColor='#ffc568';x.shadowBlur=20;x.beginPath();x.arc(80,52,18,0,Math.PI*2);x.fill();x.shadowBlur=0;
 }else{
  x.fillStyle='#74689f';x.fillRect(67,77,26,38);x.fillStyle=color;x.beginPath();x.moveTo(80,17);x.lineTo(105,65);x.lineTo(80,93);x.lineTo(55,65);x.closePath();x.fill();
  x.strokeStyle='#dfd1ff';x.lineWidth=4;x.beginPath();x.ellipse(80,68,47,20,-.25,0,Math.PI*2);x.stroke();
 }
 if(tier>1){x.strokeStyle='#efda9a';x.lineWidth=3;x.beginPath();x.ellipse(80,66,53,25,.3,0,Math.PI*2);x.stroke()}
 if(tier>2){x.strokeStyle='#d1baff';x.lineWidth=2;x.beginPath();x.ellipse(80,66,61,32,-.4,0,Math.PI*2);x.stroke()}
 return c;
}

/** Static map baked once; active combat remains in the shared BattleSession. */
export class Render2DFixed extends RenderBackend{
 constructor(root,canvas,config={}){
  super('fixed2d',canvas);this.root=root;this.config=config;this.cache=new MapBakeCache();
  this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
  if(!this.ctx)throw new Error('Canvas 2D rendering is unavailable on this device.');
  this.image=null;this.initGeneration=0;this.mapRect={x:0,y:0,width:1,height:1};this.viewWidth=1;this.viewHeight=1;this.dpr=1;
  this.worldW=1;this.worldD=1;this.pointerStates=new Map();this.gestureSuppressed=false;this.frameMs=16.67;this.fps=60;this.frames=0;this.frameClock=0;this.lastTime=0;
  this.spriteCount=0;this.canvasOps=0;this.drawList=[];this.drawList.sort(this.sortEntities);
  this.spriteAtlas=new SpriteAtlas({width:2048,height:2048,padding:5});this.profilerVisible=false;
  this.margin=this.config.cameraModes?.twoDFrameMargin??8;this.point={x:0,y:0};
  this.profiler=document.createElement('div');this.profiler.hidden=true;
  this.profiler.style.cssText='position:fixed;z-index:145;left:10px;top:10px;padding:9px 12px;border:1px solid #d7bd7b99;border-radius:6px;background:#06180ff0;color:#efe3c5;font:700 10px/1.55 ui-monospace,monospace;white-space:pre;pointer-events:none';
  root.appendChild(this.profiler);
  this.onPointerDown=event=>{
   if(this.pointerStates.size>0)this.gestureSuppressed=true;
   this.pointerStates.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY});
  };
  this.onPointerMove=event=>{
   const p=this.pointerStates.get(event.pointerId);if(!p)return;
   p.x=event.clientX;p.y=event.clientY;
   if(Math.hypot(p.x-p.startX,p.y-p.startY)>6)this.gestureSuppressed=true;
  };
  this.onPointerUp=event=>{this.pointerStates.delete(event.pointerId)};
  canvas.addEventListener('pointerdown',this.onPointerDown,true);
  canvas.addEventListener('pointermove',this.onPointerMove,true);
  canvas.addEventListener('pointerup',this.onPointerUp,true);
  canvas.addEventListener('pointercancel',this.onPointerUp,true);
  this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(root);this.resize();
 }
 async init(map,world,session){
  const generation=++this.initGeneration;
  this.map=map;this.world=world;this.session=session;this.worldW=map.size.width+this.margin*2;this.worldD=map.size.depth+this.margin*2;
  const bakeVersion=this.config.cameraModes?.bakeVersion||MAP_BAKE_VERSION;
  const bake=await this.cache.getOrCreate(map,this.margin,async()=>makeMapBake(map,this.margin).canvas,bakeVersion);
  if(generation!==this.initGeneration){bake.image?.close?.();return}
  this.image=bake.image;this.bakeKey=bake.key;this.bakeCached=bake.cached;
  await this.buildSpriteAtlas(session,generation);
  if(generation!==this.initGeneration)return;
  this.resize();
 }
 syncEntities(session){this.session=session}
 resize(){
  const w=Math.max(1,this.root.clientWidth),h=Math.max(1,this.root.clientHeight);this.viewWidth=w;this.viewHeight=h;
  this.dpr=Math.min(window.devicePixelRatio||1,this.config.performance?.max2dDpr||3);
  this.canvas.width=Math.max(1,Math.round(w*this.dpr));this.canvas.height=Math.max(1,Math.round(h*this.dpr));
  this.canvas.style.width=w+'px';this.canvas.style.height=h+'px';this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
  if(this.image){const padX=w*.035,padY=h*.035,scale=Math.min((w-padX*2)/this.image.width,(h-padY*2)/this.image.height);
   this.mapRect.width=this.image.width*scale;this.mapRect.height=this.image.height*scale;
   this.mapRect.x=(w-this.mapRect.width)*.5;this.mapRect.y=(h-this.mapRect.height)*.5}
 }
 mapToScreen(x,z,out=this.point){
  out.x=this.mapRect.x+(x/this.worldW+.5)*this.mapRect.width;
  out.y=this.mapRect.y+(z/this.worldD+.5)*this.mapRect.height;return out;
 }
 consumeTap(){if(this.pointerStates.size>0||this.gestureSuppressed){if(this.pointerStates.size===0)this.gestureSuppressed=false;return false}return true}
 screenToWorld(clientX,clientY){
  if(!this.image||!this.mapRect.width||!this.mapRect.height)return null;
  const rect=this.canvas.getBoundingClientRect(),x=clientX-rect.left,y=clientY-rect.top;
  if(x<this.mapRect.x||x>this.mapRect.x+this.mapRect.width||y<this.mapRect.y||y>this.mapRect.y+this.mapRect.height)return null;
  return {x:((x-this.mapRect.x)/this.mapRect.width-.5)*this.worldW,z:((y-this.mapRect.y)/this.mapRect.height-.5)*this.worldD,y:0};
 }
 worldToScreen(x,z,out={x:0,y:0}){return this.mapToScreen(x,z,out)}
 sortEntities(a,b){return a._fvSortY-b._fvSortY}
 async buildSpriteAtlas(session,generation=this.initGeneration){
  this.spriteAtlas.dispose();const atlas=new SpriteAtlas({width:2048,height:2048,padding:5});this.spriteAtlas=atlas;
  const enemies=session?.registry?.data?.enemies||{},towers=session?.registry?.data?.towers||{};
  const enemyIds=Object.keys(enemies).sort(),towerIds=Object.keys(towers).sort();
  const spriteVersion=this.config.cameraModes?.spriteBakeVersion||1;
  const ids=['enemies:'+enemyIds.join(','),'towers:'+towerIds.join(',')].join('|');
  await atlas.buildCached('sprite-atlas-v'+spriteVersion+'-'+ids,()=>{
   const entries=[];
   for(const id of enemyIds)entries.push({key:'enemy:'+id,image:makeEnemySprite(id)});
   for(const id of towerIds)for(let tier=1;tier<=3;tier++)entries.push({key:'ward:'+id+':'+tier,image:makeWardSprite(id,tier)});
   return entries;
  });
  if(generation!==this.initGeneration)atlas.dispose();
 }
 drawSprite(key,x,y,width,height){
  const frame=this.spriteAtlas.frames.get(key);if(!frame)return false;
  this.ctx.drawImage(this.spriteAtlas.canvas,frame.x,frame.y,frame.width,frame.height,x,y,width,height);return true;
 }
 drawBackground(time){
  const ctx=this.ctx,w=this.viewWidth,h=this.viewHeight;
  ctx.fillStyle='#0a2419';ctx.fillRect(0,0,w,h);
  // Soft drifting pollen uses cached solid colours; the static map holds the vignette.
  ctx.globalAlpha=.13;
  for(let i=0;i<14;i++){const x=(i*.137*w+Math.sin(time*.00025+i)*14)%w,y=(i*.241*h+Math.cos(time*.00019+i)*11)%h;
   ctx.fillStyle=i%3===0?'#e6d49b':'#b8dca7';ctx.beginPath();ctx.arc(x,y,1.4+(i%3)*.45,0,Math.PI*2);ctx.fill()}
  ctx.globalAlpha=1;
 }
 drawWard(tower){
  const p=this.mapToScreen(tower.position.x,tower.position.z),unit=this.mapRect.width/this.worldW;
  const size=unit*2.9*(tower.level===3?1.1:tower.level===2?1.05:1),ctx=this.ctx;
  ctx.save();ctx.fillStyle='#07150c99';ctx.beginPath();ctx.ellipse(p.x,p.y+size*.35,size*.52,size*.2,0,0,Math.PI*2);ctx.fill();
  if(tower===this.session.selectedTower){
   const rangeRadius=tower.range*unit;
   ctx.fillStyle='#edce8b0c';ctx.beginPath();ctx.arc(p.x,p.y,rangeRadius,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#f0d58b';ctx.lineWidth=2;ctx.setLineDash([7,5]);ctx.beginPath();ctx.arc(p.x,p.y,rangeRadius,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  }
  this.drawSprite('ward:'+tower.def.id+':'+tower.level,p.x-size*.62,p.y-size*1.06,size*1.24,size*1.4);ctx.restore();this.spriteCount++;this.canvasOps+=3;
 }
 drawEnemy(enemy,time){
  if(enemy.def.behaviors?.includes('stealth')&&!this.session.isRevealed(enemy))return;
  const p=this.mapToScreen(enemy.position.x,enemy.position.z),ctx=this.ctx,unit=this.mapRect.width/this.worldW;
  const size=unit*(enemy.def.id==='boss'?2.9:enemy.def.id==='brute'||enemy.def.id==='miniBoss'?2.35:1.85);
  const bob=Math.sin(time*.006+enemy.progress*17)*2;
  ctx.save();ctx.fillStyle='#07150c77';ctx.beginPath();ctx.ellipse(p.x,p.y+size*.3,size*.46,size*.16,0,0,Math.PI*2);ctx.fill();
  if(enemy.air){ctx.globalAlpha=.45;ctx.beginPath();ctx.ellipse(p.x,p.y+size*.56,size*.55,size*.2,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
  this.drawSprite('enemy:'+enemy.def.id,p.x-size*.5,p.y-size*.72+bob,size,size);
  const ratio=clamp(enemy.hp/Math.max(1,enemy.maxHp),0,1),barW=size*.82,barY=p.y-size*.83+bob;
  ctx.fillStyle='#06170fee';ctx.fillRect(p.x-barW*.5,barY,barW,4);
  ctx.fillStyle=ratio>.55?'#91df9d':ratio>.25?'#e4c67e':'#e18a78';ctx.fillRect(p.x-barW*.5,barY,barW*ratio,4);
  ctx.restore();this.spriteCount++;this.canvasOps+=3;
 }
 drawProjectile(p){
  const point=this.mapToScreen(p.position.x,p.position.z),ctx=this.ctx,color='#'+(p.color>>>0).toString(16).padStart(6,'0');
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.2;ctx.fillStyle=color;ctx.beginPath();ctx.arc(point.x,point.y,11,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;ctx.fillStyle=color;ctx.beginPath();ctx.arc(point.x,point.y,4,0,Math.PI*2);ctx.fill();ctx.restore();this.canvasOps+=2;
 }
 drawEffects(){
  const effects=this.session.effects,ctx=this.ctx;
  for(let i=0;i<effects.length;i++){const e=effects[i],position=e.position||(e.mesh&&e.mesh.position);if(!position)continue;const p=this.mapToScreen(position.x,position.z),life=clamp(e.life/e.max,0,1);
   ctx.save();ctx.globalAlpha=life*.7;ctx.strokeStyle='#'+(e.color>>>0).toString(16).padStart(6,'0');ctx.lineWidth=2.5;
   ctx.beginPath();ctx.ellipse(p.x,p.y,(1-life)*30+4,(1-life)*14+3,0,0,Math.PI*2);ctx.stroke();ctx.restore();this.canvasOps++}
 }
 drawDamageText(){
  const labels=this.session.damageText||[],ctx=this.ctx;
  for(let i=0;i<labels.length;i++){const n=labels[i],p=this.mapToScreen(n.x,n.z),y=p.y-22-(1-n.life/n.max)*16;
   ctx.save();ctx.globalAlpha=clamp(n.life/n.max,0,1);ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#14251b';
   ctx.strokeText(String(Math.round(n.amount)),p.x,y);ctx.fillStyle='#fff0c9';ctx.fillText(String(Math.round(n.amount)),p.x,y);ctx.restore();this.canvasOps++}
 }
 renderFrame(delta,time,session){
  if(session)this.syncEntities(session);const start=performance.now();this.spriteCount=0;this.canvasOps=0;
  const ctx=this.ctx;ctx.setTransform(this.dpr,0,0,this.dpr,0,0);this.drawBackground(time);
  if(this.image){ctx.drawImage(this.image,this.mapRect.x,this.mapRect.y,this.mapRect.width,this.mapRect.height);this.canvasOps++}
  const s=this.session;
  if(s){
   this.drawList.length=0;
   for(let i=0;i<s.towers.length;i++){const t=s.towers[i];t._fvSortY=t.position.z;this.drawList.push(t)}
   for(let i=0;i<s.enemies.length;i++){const e=s.enemies[i];e._fvSortY=e.position.z;this.drawList.push(e)}
   this.drawList.sort(this.sortEntities);
   for(let i=0;i<this.drawList.length;i++){const item=this.drawList[i];if(item.slot!==undefined&&item.model)this.drawWard(item);else if(item.position&&item.def)this.drawEnemy(item,time)}
   for(let i=0;i<s.projectiles.length;i++)this.drawProjectile(s.projectiles[i]);
   this.drawEffects();this.drawDamageText();
  }
  const frameMs=this.lastTime?time-this.lastTime:delta*1000;this.lastTime=time;
  this.frameMs=this.frameMs*.82+frameMs*.18;this.frames++;this.frameClock+=frameMs/1000;
  if(this.frameClock>=1){this.fps=this.frames/this.frameClock;this.frames=0;this.frameClock=0}
  if(this.profilerVisible)this.updateProfiler(performance.now()-start);
 }
 updateProfiler(cpu){
  this.profiler.textContent='FANTASY VEIL · 2D FIXED'+
   '\nFPS '+this.fps.toFixed(1)+' · FRAME '+this.frameMs.toFixed(2)+' ms'+
   '\nCPU CANVAS '+cpu.toFixed(2)+' ms'+
   '\nCANVAS OPS '+this.canvasOps+' · SPRITES '+this.spriteCount+
   '\nATLAS '+this.spriteAtlas.frames.size+' SPRITES · '+(this.spriteAtlas.canvas.width*this.spriteAtlas.canvas.height*4/1048576).toFixed(1)+' MB'+
   ' · '+(this.spriteAtlas.cached?'CACHED':'BAKED')+
   '\nMAP BAKE '+(this.bakeCached?'INDEXEDDB CACHE':'GENERATED')+
   '\nBAKE KEY '+String(this.bakeKey||'').slice(0,42);
 }
 setProfilerVisible(value){this.profilerVisible=!!value;this.profiler.hidden=!value}
 recenter(){}
 async setWorld(map,world,session){this.initGeneration++;this.image?.close?.();this.image=null;return this.init(map,world,session)}
 dispose(){
  this.initGeneration++;
  this.resizeObserver?.disconnect();this.canvas.removeEventListener('pointerdown',this.onPointerDown,true);this.canvas.removeEventListener('pointermove',this.onPointerMove,true);this.canvas.removeEventListener('pointerup',this.onPointerUp,true);this.canvas.removeEventListener('pointercancel',this.onPointerUp,true);this.pointerStates.clear();this.image?.close?.();this.image=null;this.cache.dispose();
  this.spriteAtlas.dispose();this.profiler.remove();
 }
}
