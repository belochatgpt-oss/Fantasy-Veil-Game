import {RenderBackend} from './RenderBackend.js';
import {MapBakeCache} from './MapBakeCache.js';
import {SpriteAtlas} from './SpriteAtlas.js';
import {bakeMap,validateMapBake,getMapBakeFrame} from './MapBaker.js';
import {RenderDoctor} from './RenderDoctor.js';

const MAP_BAKE_VERSION=7
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const COLORS={verdant:'#84ce91',sunwell:'#f2c86e',aether:'#b49bff',bramble:'#76b88a',emberbloom:'#f49a66',moonwell:'#a9b9f3',wisp:'#b8e8d1',swarmer:'#9acb9c',runner:'#d5a0d8',brute:'#8e819d',flyer:'#8bd8d6',healer:'#dce8b8',shielder:'#829fae',splitter:'#d58da9',veiled:'#8a73b9',boss:'#e6bd82',miniBoss:'#b18bbd'};

function makeEnemySprite(type){
 const c=document.createElement('canvas');c.width=256;c.height=288;const x=c.getContext('2d');
 const color=COLORS[type]||'#a28bc2',dark='#172a20',light='#f5edcf';
 const glow=x.createRadialGradient(128,128,8,128,128,122);glow.addColorStop(0,color+'88');glow.addColorStop(.55,color+'30');glow.addColorStop(1,color+'00');
 x.fillStyle=glow;x.fillRect(0,0,256,288);
 const outline=(draw,width=8)=>{x.lineJoin='round';x.lineCap='round';x.lineWidth=width;x.strokeStyle=dark;draw();x.stroke()};
 const bodyGradient=(top=color,bottom='#302d43')=>{const g=x.createLinearGradient(74,45,178,226);g.addColorStop(0,'#fff0d5');g.addColorStop(.2,top);g.addColorStop(.7,color);g.addColorStop(1,bottom);return g};
 // The art is a complete, outlined painted silhouette with a shared contact-shadow anchor.
 x.fillStyle='#09170d88';x.beginPath();x.ellipse(128,253,61,17,0,0,Math.PI*2);x.fill();
 if(type==='brute'||type==='boss'||type==='miniBoss'){
  outline(()=>{x.beginPath();x.moveTo(85,190);x.lineTo(70,245);x.lineTo(111,245);x.lineTo(125,212);x.lineTo(147,245);x.lineTo(190,245);x.lineTo(171,182);x.closePath();x.fillStyle='#4f493f';x.fill()});
  outline(()=>{x.beginPath();x.moveTo(65,105);x.lineTo(43,69);x.lineTo(72,77);x.lineTo(91,40);x.lineTo(111,72);x.lineTo(146,56);x.lineTo(162,79);x.lineTo(193,70);x.lineTo(187,112);x.lineTo(178,176);x.lineTo(151,207);x.lineTo(92,204);x.lineTo(70,173);x.closePath();x.fillStyle=bodyGradient('#8f9a72','#322f35');x.fill()});
  x.fillStyle='#718e60';for(let i=0;i<8;i++){const px=68+(i%4)*34,py=94+Math.floor(i/4)*36;x.beginPath();x.arc(px,py,12+(i%3)*3,0,Math.PI*2);x.fill()}
  // Bark plates, moss and root fissures.
  x.strokeStyle='#2b392b';x.lineWidth=5;for(let i=0;i<4;i++){x.beginPath();x.moveTo(92+i*19,91);x.lineTo(84+i*22,153);x.lineTo(103+i*17,183);x.stroke()}
  x.fillStyle='#b4d18a';x.beginPath();x.ellipse(93,91,24,9,-.3,0,Math.PI*2);x.fill();
  x.fillStyle='#f4e6bd';x.beginPath();x.ellipse(108,129,8,13,0,0,Math.PI*2);x.ellipse(151,129,8,13,0,0,Math.PI*2);x.fill();
  x.fillStyle='#29362a';x.beginPath();x.arc(109,130,3.5,0,Math.PI*2);x.arc(151,130,3.5,0,Math.PI*2);x.fill();
  for(let i=0;i<5;i++){const px=82+i*23;x.strokeStyle='#8eb779';x.lineWidth=4;x.beginPath();x.moveTo(px,182);x.quadraticCurveTo(px-10,205,px+7,222);x.stroke()}
 }else if(type==='runner'){
  outline(()=>{x.beginPath();x.moveTo(47,119);x.lineTo(68,68);x.lineTo(94,99);x.lineTo(121,84);x.lineTo(143,93);x.lineTo(165,72);x.lineTo(198,86);x.lineTo(215,121);x.lineTo(183,156);x.lineTo(164,190);x.lineTo(125,207);x.lineTo(86,191);x.lineTo(65,159);x.closePath();x.fillStyle=bodyGradient('#c99bdb','#352d50');x.fill()});
  outline(()=>{x.beginPath();x.moveTo(72,86);x.lineTo(59,21);x.lineTo(113,76);x.closePath();x.fillStyle='#886cae';x.fill()});
  outline(()=>{x.beginPath();x.moveTo(145,80);x.lineTo(178,24);x.lineTo(181,105);x.closePath();x.fillStyle='#795f9b';x.fill()});
  outline(()=>{x.beginPath();x.moveTo(174,143);x.quadraticCurveTo(230,128,225,78);x.quadraticCurveTo(262,135,211,178);x.lineTo(174,176);x.closePath();x.fillStyle='#ad88cb';x.fill()});
  x.strokeStyle='#e8d2f1';x.lineWidth=7;x.beginPath();x.moveTo(80,183);x.lineTo(66,230);x.moveTo(155,183);x.lineTo(174,231);x.stroke();
  x.fillStyle=light;x.beginPath();x.ellipse(116,122,7,10,0,0,Math.PI*2);x.ellipse(157,120,7,10,0,0,Math.PI*2);x.fill();
  x.fillStyle='#242638';x.beginPath();x.arc(117,123,3,0,Math.PI*2);x.arc(158,121,3,0,Math.PI*2);x.fill();
 }else if(type==='flyer'){
  outline(()=>{x.beginPath();x.moveTo(115,116);x.lineTo(21,49);x.lineTo(45,149);x.lineTo(105,180);x.closePath();x.fillStyle='#5d958e';x.fill()});
  outline(()=>{x.beginPath();x.moveTo(141,116);x.lineTo(235,49);x.lineTo(211,149);x.lineTo(151,180);x.closePath();x.fillStyle='#4f8d8d';x.fill()});
  for(let i=0;i<4;i++){x.strokeStyle='#b9e8d7';x.lineWidth=3;x.beginPath();x.moveTo(128,125);x.lineTo(35+i*13,68+i*16);x.moveTo(128,125);x.lineTo(221-i*13,68+i*16);x.stroke()}
  outline(()=>{x.beginPath();x.moveTo(128,57);x.lineTo(166,111);x.lineTo(157,202);x.lineTo(128,233);x.lineTo(99,202);x.lineTo(90,111);x.closePath();x.fillStyle=bodyGradient('#9fe1d2','#315d66');x.fill()});
  x.fillStyle=light;x.beginPath();x.arc(115,126,7,0,Math.PI*2);x.arc(141,126,7,0,Math.PI*2);x.fill();
 }else if(type==='wisp'||type==='veiled'||type==='healer'){
  // Floating spirit with a tapered, curling tail.
  outline(()=>{x.beginPath();x.moveTo(91,167);x.bezierCurveTo(47,143,65,73,111,52);x.bezierCurveTo(165,25,205,89,177,142);x.bezierCurveTo(158,176,159,203,193,237);x.bezierCurveTo(144,220,130,208,129,187);x.bezierCurveTo(112,213,89,221,63,235);x.bezierCurveTo(83,207,92,189,91,167);x.closePath();x.fillStyle=bodyGradient(type==='veiled'?'#b2a0e5':'#c0f0d8','#3d5571');x.fill()});
  x.fillStyle='#fff7da';x.beginPath();x.ellipse(112,112,9,12,0,0,Math.PI*2);x.ellipse(153,108,9,12,0,0,Math.PI*2);x.fill();
  x.fillStyle='#27374a';x.beginPath();x.arc(113,113,3.5,0,Math.PI*2);x.arc(154,109,3.5,0,Math.PI*2);x.fill();
  x.strokeStyle=type==='veiled'?'#cebaff':'#e5f5d0';x.lineWidth=5;x.beginPath();x.ellipse(132,58,48,15,-.2,0,Math.PI*2);x.stroke();
  if(type==='healer'){x.strokeStyle='#f5d88d';x.lineWidth=4;x.beginPath();x.ellipse(132,43,56,20,.25,0,Math.PI*2);x.stroke()}
 }else if(type==='shielder'){
  outline(()=>{x.beginPath();x.moveTo(79,72);x.lineTo(128,42);x.lineTo(177,72);x.lineTo(188,164);x.lineTo(128,220);x.lineTo(68,164);x.closePath();x.fillStyle=bodyGradient('#a3bac3','#35485a');x.fill()});
  outline(()=>{x.beginPath();x.moveTo(27,88);x.lineTo(77,57);x.lineTo(96,174);x.lineTo(57,216);x.lineTo(27,175);x.closePath();x.fillStyle='#d2e2dc';x.fill()});
  x.strokeStyle='#f0d59b';x.lineWidth=7;x.beginPath();x.moveTo(61,98);x.lineTo(61,178);x.moveTo(42,137);x.lineTo(79,137);x.stroke();
  x.fillStyle='#fff0ce';x.beginPath();x.arc(113,121,7,0,Math.PI*2);x.arc(150,121,7,0,Math.PI*2);x.fill();
 }else{
  // Swarm/splitter crystal spirit.
  outline(()=>{x.beginPath();x.moveTo(128,28);x.lineTo(190,100);x.lineTo(167,191);x.lineTo(128,225);x.lineTo(88,191);x.lineTo(65,100);x.closePath();x.fillStyle=bodyGradient('#e9d7ff','#615294');x.fill()});
  x.strokeStyle='#fff1d8';x.lineWidth=5;x.beginPath();x.moveTo(128,35);x.lineTo(128,211);x.moveTo(72,103);x.lineTo(181,158);x.stroke();
  for(let i=0;i<4;i++){const a=i*Math.PI*.5,px=128+Math.cos(a)*86,py=126+Math.sin(a)*86;x.fillStyle='#c7b6f4';x.beginPath();x.moveTo(px,py-15);x.lineTo(px+13,py);x.lineTo(px,py+15);x.lineTo(px-13,py);x.closePath();x.fill()}
 }
 // Small etched marks, sharp specular accents and the same dark outline language.
 x.strokeStyle='#ffffff88';x.lineWidth=3;x.beginPath();x.moveTo(79,78);x.quadraticCurveTo(98,58,118,67);x.stroke();
 x.fillStyle='#fff3d2';x.globalAlpha=.9;x.beginPath();x.arc(91,78,4,0,Math.PI*2);x.fill();x.globalAlpha=1;
 return c;
}
function makeWardSprite(type,tier=1){
 const c=document.createElement('canvas');c.width=288;c.height=320;const x=c.getContext('2d');
 const color=COLORS[type]||'#9ad49d',dark='#182b20';
 const glow=x.createRadialGradient(144,122,8,144,122,142);glow.addColorStop(0,color+'88');glow.addColorStop(.55,color+'24');glow.addColorStop(1,color+'00');x.fillStyle=glow;x.fillRect(0,0,288,320);
 // Heavy carved pedestal with bevels, moss and a rune inlay.
 x.fillStyle='#07150c99';x.beginPath();x.ellipse(145,286,103,23,0,0,Math.PI*2);x.fill();
 const stone=x.createLinearGradient(65,244,224,296);stone.addColorStop(0,'#c1c2a1');stone.addColorStop(.25,'#798b79');stone.addColorStop(.7,'#435c49');stone.addColorStop(1,'#1c3428');
 x.fillStyle=stone;x.beginPath();x.moveTo(52,263);x.lineTo(72,242);x.lineTo(215,242);x.lineTo(236,263);x.lineTo(220,291);x.lineTo(68,291);x.closePath();x.fill();x.strokeStyle=dark;x.lineWidth=9;x.stroke();
 x.strokeStyle='#dfcc8d';x.lineWidth=5;x.beginPath();x.ellipse(144,262,72,17,0,0,Math.PI*2);x.stroke();
 for(let i=0;i<8;i++){const a=i*Math.PI/4;x.fillStyle='#c8d69a';x.beginPath();x.arc(144+Math.cos(a)*68,262+Math.sin(a)*14,4,0,Math.PI*2);x.fill()}
 if(type==='verdant'||type==='bramble'){
  x.strokeStyle=dark;x.lineWidth=28;x.lineCap='round';x.beginPath();x.moveTo(145,248);x.bezierCurveTo(109,208,167,154,137,94);x.stroke();
  const bark=x.createLinearGradient(112,85,172,237);bark.addColorStop(0,'#b98a52');bark.addColorStop(.45,'#745036');bark.addColorStop(1,'#3c2c22');
  x.strokeStyle=bark;x.lineWidth=20;x.beginPath();x.moveTo(145,245);x.bezierCurveTo(111,203,166,157,137,92);x.stroke();
  for(let i=0;i<3;i++){x.strokeStyle='#9bd37c';x.lineWidth=5;x.beginPath();x.moveTo(126+i*15,219);x.bezierCurveTo(82+i*12,174,198-i*15,147,135+i*8,96);x.stroke()}
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,px=144+Math.cos(a)*52,py=95+Math.sin(a)*25;x.fillStyle=dark;x.beginPath();x.ellipse(px,py,29,21,a,0,Math.PI*2);x.fill();const g=x.createRadialGradient(px-10,py-9,1,px,py,31);g.addColorStop(0,'#c5e89b');g.addColorStop(.4,'#75b76a');g.addColorStop(1,'#245e37');x.fillStyle=g;x.beginPath();x.ellipse(px,py,26,18,a,0,Math.PI*2);x.fill()}
  x.fillStyle='#b7f1a4';x.beginPath();x.moveTo(145,43);x.lineTo(170,86);x.lineTo(145,115);x.lineTo(120,86);x.closePath();x.fill();x.strokeStyle=dark;x.lineWidth=7;x.stroke();
  if(tier>=2){for(let i=0;i<5;i++){const a=i*Math.PI*2/5;x.fillStyle='#e9d58c';x.beginPath();x.arc(144+Math.cos(a)*78,84+Math.sin(a)*28,7,0,Math.PI*2);x.fill()}}
 }else if(type==='sunwell'||type==='emberbloom'){
  x.fillStyle=dark;x.beginPath();x.moveTo(112,239);x.lineTo(118,135);x.lineTo(170,135);x.lineTo(176,239);x.closePath();x.fill();
  const gold=x.createLinearGradient(104,130,185,248);gold.addColorStop(0,'#fff0b1');gold.addColorStop(.34,'#dfb461');gold.addColorStop(.7,'#a66b32');gold.addColorStop(1,'#62401e');
  x.fillStyle=gold;x.fillRect(119,135,50,102);x.strokeStyle=dark;x.lineWidth=8;x.strokeRect(119,135,50,102);
  x.fillStyle='#d59d4e';x.beginPath();x.moveTo(89,139);x.lineTo(105,111);x.lineTo(183,111);x.lineTo(199,139);x.lineTo(178,158);x.lineTo(109,158);x.closePath();x.fill();x.strokeStyle=dark;x.lineWidth=8;x.stroke();
  x.strokeStyle='#f4d58a';x.lineWidth=8;x.beginPath();x.arc(144,91,57,0,Math.PI*2);x.stroke();
  for(let i=0;i<12;i++){const a=i*Math.PI/6,px=144+Math.cos(a)*73,py=91+Math.sin(a)*73;x.fillStyle='#edcf86';x.beginPath();x.moveTo(px,py);x.lineTo(px+Math.cos(a)*17,py+Math.sin(a)*17);x.lineTo(px-Math.sin(a)*6,py+Math.cos(a)*6);x.closePath();x.fill()}
  const fire=x.createRadialGradient(144,84,2,144,84,39);fire.addColorStop(0,'#fff7ca');fire.addColorStop(.35,'#ffd36d');fire.addColorStop(1,'#e68a2a00');x.fillStyle=fire;x.beginPath();x.arc(144,84,39,0,Math.PI*2);x.fill();
 }else{
  x.fillStyle=dark;x.beginPath();x.moveTo(144,28);x.lineTo(200,113);x.lineTo(178,232);x.lineTo(144,253);x.lineTo(110,232);x.lineTo(88,113);x.closePath();x.fill();
  const crystal=x.createLinearGradient(100,40,190,238);crystal.addColorStop(0,'#f0e4ff');crystal.addColorStop(.28,'#b9a1ed');crystal.addColorStop(.62,'#7655b5');crystal.addColorStop(1,'#30244f');
  x.fillStyle=crystal;x.beginPath();x.moveTo(144,38);x.lineTo(188,115);x.lineTo(168,221);x.lineTo(144,244);x.lineTo(120,221);x.lineTo(100,115);x.closePath();x.fill();
  x.strokeStyle='#e6d9ff';x.lineWidth=5;x.beginPath();x.moveTo(144,39);x.lineTo(144,241);x.moveTo(103,117);x.lineTo(182,183);x.stroke();
  x.strokeStyle='#c9b2ff';x.lineWidth=7;x.beginPath();x.ellipse(144,132,91,31,-.24,0,Math.PI*2);x.stroke();
  for(let i=0;i<4;i++){const a=i*Math.PI/2,xp=144+Math.cos(a)*102,yp=132+Math.sin(a)*38;x.fillStyle='#e6d8ff';x.beginPath();x.moveTo(xp,yp-19);x.lineTo(xp+13,yp);x.lineTo(xp,yp+19);x.lineTo(xp-13,yp);x.closePath();x.fill();x.strokeStyle=dark;x.lineWidth=4;x.stroke()}
 }
 if(tier>=2){x.strokeStyle='#f6dfa0';x.lineWidth=6;x.beginPath();x.ellipse(144,133,112,45,.28,0,Math.PI*2);x.stroke()}
 if(tier>=3){x.strokeStyle='#d9c4ff';x.lineWidth=5;x.beginPath();x.ellipse(144,132,124,60,-.38,0,Math.PI*2);x.stroke();x.fillStyle='#f4e7b7';for(let i=0;i<4;i++){x.beginPath();x.arc(144+Math.cos(i*Math.PI/2)*112,132+Math.sin(i*Math.PI/2)*45,8,0,Math.PI*2);x.fill()}}
 // Lit rim and etched rune symbols on the stone base.
 x.strokeStyle='#f2e0a088';x.lineWidth=4;x.beginPath();x.moveTo(66,253);x.lineTo(83,245);x.lineTo(203,245);x.stroke();
 return c;
}
/** Static map baked once; active combat remains in the shared BattleSession. */
export class Render2DFixed extends RenderBackend{
 constructor(root,canvas,config={}){
  super('fixed2d',canvas);
  this.root=root;this.config=config;this.cache=new MapBakeCache();
  this.ctx=canvas.getContext('2d',{alpha:false,desynchronized:true});
  if(!this.ctx)throw new Error('Canvas 2D rendering is unavailable on this device.');
  this.image=null;this.map=null;this.world=null;this.session=null;this.ready=false;this.readyPromise=Promise.resolve(false);this.flickerDetector=null;this.frameCulledIds=new Set();this.frameHiddenIds=new Set();this.canvasResizeCount=0;
  this.initGeneration=0;this.mapRect={x:0,y:0,width:1,height:1};this.viewWidth=1;this.viewHeight=1;this.dpr=1;this.worldW=1;this.worldD=1;this.ppu=1;
  this.pointerStates=new Map();this.gestureSuppressed=false;
  this.frameMs=16.67;this.fps=60;this.frames=0;this.frameClock=0;this.lastTime=0;
  this.spriteCount=0;this.visibleEntityCount=0;this.culledEntityCount=0;this.rendererEntityCount=0;this.duplicateIdCount=0;this.canvasOps=0;this.lastPoolStats={acquires:0,releases:0};
  this.mapBakeCount=0;this.atlasBakeCount=0;this.bakeAfterReady=0;this.renderedFrames=0;this.textureUploadsThisFrame=0;
  this.drawList=[];this.drawList.sort(this.sortEntities);this.seenEntityIds=new Set();this.renderedEntityIds=new Set();
  this.spriteAtlas=new SpriteAtlas({width:2048,height:2048,padding:5});this.spriteAtlasKey='';this.missingFrames=new Set();
  this.profilerVisible=false;this.profiler=document.createElement('div');this.profiler.hidden=true;
  this.profiler.style.cssText='position:fixed;z-index:145;left:10px;top:10px;padding:9px 12px;border:1px solid #d7bd7b99;border-radius:6px;background:#06180ff2;color:#efe3c5;font:700 10px/1.55 ui-monospace,monospace;white-space:pre;pointer-events:none;box-shadow:0 8px 25px #0008';
  root.appendChild(this.profiler);this.doctor=new RenderDoctor(root);
  this.margin=this.config.cameraModes?.twoDFrameMargin??8;
  this.maxDimension=Math.min(4096,this.config.cameraModes?.bakeMaxDimension||4096);this.qualityName='Crisp';
  this.point={x:0,y:0};this.pngExportCount=0;this.ambientTime=0;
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
  this.resizeObserver=new ResizeObserver(entries=>{this.flickerDetector?.recordEvent('resize-observer',{width:this.root.clientWidth,height:this.root.clientHeight,entries:entries.length,mode:'2D'});this.resize()});this.resizeObserver.observe(root);this.resize();
  this.onContextLost=event=>{event.preventDefault();this.doctor.reportError(new Error('2D canvas context lost'),'context');};
  this.onContextRestored=()=>{this.resize();this.doctor.warn('context-restored','2D canvas context restored; retained map and atlas are reused')};
  canvas.addEventListener('contextlost',this.onContextLost);
  canvas.addEventListener('contextrestored',this.onContextRestored);
 }
 async init(map,world,session){
  const generation=++this.initGeneration,wasReady=this.ready,previousBakeKey=this.bakeKey,previousAtlasKey=this.spriteAtlasKey;
  if(this.session!==session)this.lastPoolStats={acquires:0,releases:0};
  const aspect=Math.max(.75,this.root.clientWidth/Math.max(1,this.root.clientHeight));
  const margin=this.margin,bakeVersion=this.config.cameraModes?.bakeVersion||MAP_BAKE_VERSION;
  const deviceTier=this.config.performance?.max2dDpr>=2.5?'ultra':this.config.performance?.max2dDpr>=1.75?'high':'balanced';
  const frame=getMapBakeFrame(map,margin,aspect);
  const qualityScale=this.qualityName==='Crisp'?1.15:this.qualityName==='Balanced'?.88:.68;
  const task=(async()=>{
   const result=await this.cache.getOrCreate(map,margin,()=>bakeMap(map,{margin,aspect,maxDimension:this.maxDimension,qualityScale,definition:world?.definition}),bakeVersion,
    {resolution:this.maxDimension,aspect,deviceTier:deviceTier+'-'+this.qualityName});
   let regeneratedBake=false;
   if(generation!==this.initGeneration){result.image?.close?.();return false}
   let metadata=result.metadata||{worldW:frame.worldW,worldD:frame.worldD,ppu:result.image.width/frame.worldW,aspect};
   // Validate real pixels from the baked image, including IndexedDB cache hits.
   const checkCanvas=document.createElement('canvas');checkCanvas.width=result.image.width;checkCanvas.height=result.image.height;
   const checkCtx=checkCanvas.getContext('2d',{willReadFrequently:true});checkCtx.drawImage(result.image,0,0);
   const ppu=metadata.ppu||checkCanvas.width/metadata.worldW;
   const descriptor={canvas:checkCanvas,worldW:metadata.worldW,worldD:metadata.worldD,paths:metadata.paths||[],
    ppu,worldToCanvas:(x,z)=>({x:(x+metadata.worldW*.5)*ppu,y:(z+metadata.worldD*.5)*ppu})};
   let validation=validateMapBake(descriptor,map);this.pathTest=validation;
   if(!validation.ok){
    console.warn('[Fantasy Veil Map Bake] Path-neighbourhood self-test failed; regenerating once.',{failures:validation.failures,emptyRegions:validation.emptyRegions,searchRadiusPx:validation.searchRadiusPx});
    const regenerated=bakeMap(map,{margin,aspect,maxDimension:this.maxDimension,qualityScale,definition:world?.definition});
    validation=validateMapBake(regenerated,map);this.pathTest=validation;
    if(!validation.ok){const details=validation.failures.slice(0,3).map(f=>f.path+'#'+f.index+' rgb('+f.rgb.join(',')+')').join('; ');console.error('[Fantasy Veil Map Bake] Regenerated image still failed validation.',validation);throw new Error('Map bake validation failed after regeneration: '+validation.failures.length+' route samples; '+details);}
    await this.cache.write(result.key,regenerated.canvas,bakeVersion,{worldW:regenerated.worldW,worldD:regenerated.worldD,ppu:regenerated.ppu,aspect,frame:regenerated.frame,paths:regenerated.paths});
    regeneratedBake=true;result.image?.close?.();result.image=await createImageBitmap(regenerated.canvas);
    metadata={worldW:regenerated.worldW,worldD:regenerated.worldD,ppu:regenerated.ppu,aspect,frame:regenerated.frame,paths:regenerated.paths};
    result.metadata=metadata;
    this.mapBakeCount++;
   }
   if(generation!==this.initGeneration){result.image?.close?.();return false}
   const atlasChanged=await this.ensureSpriteAtlas(session,generation);
   if(generation!==this.initGeneration){result.image?.close?.();return false}
   const previous=this.image;
   this.map=map;this.world=world;this.session=session;this.image=result.image;
   this.worldW=metadata.worldW;this.worldD=metadata.worldD;this.ppu=ppu;
   this.mapAspect=aspect;this.bakeKey=result.key;this.bakeCached=result.cached;
   if(!result.cached)this.mapBakeCount++;
   if(atlasChanged)this.atlasBakeCount++;
   if(!result.cached&&!regeneratedBake)this.mapBakeCount++;
   if(wasReady&&result.key===previousBakeKey&&!result.cached)this.bakeAfterReady++;
   if(wasReady&&this.spriteAtlasKey===previousAtlasKey&&atlasChanged)this.bakeAfterReady++;
   this.ready=!!this.image&&this.spriteAtlas.ready;
   this.resize();previous?.close?.();
   this.doctor.record({mapBakes:this.mapBakeCount,atlasBakes:this.atlasBakeCount,bakeAfterReady:this.bakeAfterReady,
    atlasPages:this.spriteAtlas.pageCount,atlasFrames:this.spriteAtlas.frames.size,textureUploads:0,simulatedEntities:0,rendererEntities:0,
    visibleSprites:0,culledEntities:0,poolAcquires:0,poolReleases:0,duplicateIds:0});
   return this.ready;
  })();
  this.readyPromise=task;
  return await task;
 }
 async ensureSpriteAtlas(session,generation=this.initGeneration){
  const enemies=session?.registry?.data?.enemies||{},towers=session?.registry?.data?.towers||{};
  const enemyIds=Object.keys(enemies).sort(),towerIds=Object.keys(towers).sort();
  const spriteVersion=this.config.cameraModes?.spriteBakeVersion||2;
  const key='sprite-atlas-v'+spriteVersion+'|'+enemyIds.join(',')+'|'+towerIds.join(',');
  if(this.spriteAtlas.ready&&this.spriteAtlasKey===key)return false;
  // Build into a separate atlas. The active atlas remains drawable until the replacement is complete.
  const next=new SpriteAtlas({width:2048,height:2048,padding:5});
  await next.buildCached(key,()=>{
   const entries=[];
   for(const id of enemyIds)entries.push({key:'enemy:'+id,image:makeEnemySprite(id)});
   for(const id of towerIds)for(let tier=1;tier<=3;tier++)entries.push({key:'ward:'+id+':'+tier,image:makeWardSprite(id,tier)});
   return entries;
  });
  if(generation!==this.initGeneration){next.dispose();return false}
  const previous=this.spriteAtlas;
  this.spriteAtlas=next;this.spriteAtlasKey=key;previous?.dispose();
  return !next.cached;
 }
 syncEntities(session){if(this.session!==session)this.lastPoolStats={acquires:0,releases:0};this.session=session}
 resize(){
  const w=Math.max(1,this.root.clientWidth),h=Math.max(1,this.root.clientHeight);this.viewWidth=w;this.viewHeight=h;
  this.dpr=Math.min(window.devicePixelRatio||1,this.config.performance?.max2dDpr||3);
  const pixelWidth=Math.max(1,Math.round(w*this.dpr)),pixelHeight=Math.max(1,Math.round(h*this.dpr));
  const changed=this.canvas.width!==pixelWidth||this.canvas.height!==pixelHeight;
  if(this.canvas.width!==pixelWidth)this.canvas.width=pixelWidth;
  if(this.canvas.height!==pixelHeight)this.canvas.height=pixelHeight;
  if(changed){this.canvasResizeCount++;this.flickerDetector?.recordEvent('canvas-resize',{width:pixelWidth,height:pixelHeight,dpr:this.dpr,count:this.canvasResizeCount})}
  this.canvas.style.width=w+'px';this.canvas.style.height=h+'px';this.ctx.setTransform(this.dpr,0,0,this.dpr,0,0);
  if(this.image){
   // Cover the complete gameplay viewport. The bake is already aspect-aware,
   // but the game canvas can be shorter than the root after HUD/safe-area layout.
   // Contain produced visible side bars; cover crops only decorative shell margins.
   const scale=Math.max(w/this.image.width,h/this.image.height);
   this.mapRect.width=this.image.width*scale;this.mapRect.height=this.image.height*scale;
   this.mapRect.x=(w-this.mapRect.width)*.5;this.mapRect.y=(h-this.mapRect.height)*.5;
  }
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
 drawSprite(key,x,y,width,height){
  const frame=this.spriteAtlas.frames.get(key);
  if(frame&&this.spriteAtlas.canvas){this.ctx.drawImage(this.spriteAtlas.canvas,frame.x,frame.y,frame.width,frame.height,x,y,width,height);return true}
  if(!this.missingFrames.has(key)){this.missingFrames.add(key);this.doctor.reportError(new Error('Missing atlas frame: '+key),'atlas')}
  const ctx=this.ctx;ctx.save();ctx.fillStyle='#ff35dd';ctx.strokeStyle='#24102b';ctx.lineWidth=3;ctx.fillRect(x,y,width,height);ctx.strokeRect(x,y,width,height);
  ctx.fillStyle='#1e1026';ctx.font='bold 10px system-ui';ctx.textAlign='center';ctx.fillText('MISSING',x+width*.5,y+height*.5);ctx.restore();
  return true;
 }
 drawBackground(time){
  const ctx=this.ctx,w=this.viewWidth,h=this.viewHeight;
  ctx.fillStyle='#123b28';ctx.fillRect(0,0,w,h);
  // The static map bake owns lighting and vignette; only light forest silhouettes
  // are drawn here to fill any extra aspect-ratio margin without per-frame gradients.
  for(let i=0;i<22;i++){
   const x=(i*.137*w+Math.sin(time*.00013+i)*10)%w,y=(i*.277*h+Math.cos(time*.00011+i)*9)%h,r=Math.max(8,Math.min(w,h)*(.025+(i%4)*.008));
   ctx.fillStyle=i%3?'#0e3022':'#527b4a';ctx.globalAlpha=.44;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#9cbd71';ctx.globalAlpha=.16;ctx.beginPath();ctx.arc(x-r*.22,y-r*.3,r*.55,0,Math.PI*2);ctx.fill();
  }
  ctx.globalAlpha=1;
 }
 drawWard(tower){
  const p=this.mapToScreen(tower.position.x,tower.position.z),unit=this.mapRect.width/this.worldW;
  const width=unit*(tower.def.id==='aether'?4.8:4.55)*(tower.level===3?1.12:tower.level===2?1.06:1);
  const height=width*1.17,ctx=this.ctx;
  ctx.save();
  ctx.fillStyle='#10211766';
  ctx.beginPath();ctx.ellipse(p.x+width*.1,p.y+height*.28,width*.67,width*.23,-.12,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d4e0a018';ctx.beginPath();ctx.ellipse(p.x-width*.08,p.y+height*.21,width*.36,width*.09,-.12,0,Math.PI*2);ctx.fill();
  if(tower===this.session.selectedTower){
   const rangeRadius=tower.range*unit;
   ctx.fillStyle='#edce8b10';ctx.beginPath();ctx.arc(p.x,p.y,rangeRadius,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#e5cf87';ctx.lineWidth=2.4;ctx.setLineDash([8,6]);ctx.beginPath();ctx.arc(p.x,p.y,rangeRadius,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  }
  this.drawSprite('ward:'+tower.def.id+':'+tower.level,p.x-width*.5,p.y-height*.84,width,height);
  ctx.restore();this.spriteCount++;this.visibleEntityCount++;this.canvasOps+=4;
 }
 drawEnemy(enemy,time){
  const p=this.mapToScreen(enemy.position.x,enemy.position.z),ctx=this.ctx,unit=this.mapRect.width/this.worldW;
  if(enemy.def.behaviors?.includes('stealth')&&!this.session.isRevealed(enemy)){this.culledEntityCount++;this.frameHiddenIds.add(String(enemy.id??'unknown'));return}
  const width=unit*(enemy.def.id==='boss'?3.6:enemy.def.id==='brute'||enemy.def.id==='miniBoss'?3.05:2.58);
  const height=width*1.1,bob=enemy.air?Math.sin(time*.006+enemy.progress*17)*3:Math.sin(time*.004+enemy.progress*9)*1.4;
  const shadowX=p.x+width*.12,shadowY=p.y+height*.28;
  ctx.save();ctx.fillStyle='#0c1a125c';ctx.beginPath();ctx.ellipse(shadowX,shadowY,width*(enemy.air?.30:.48),width*(enemy.air?.11:.17),-.12,0,Math.PI*2);ctx.fill();
  if(enemy.air){ctx.fillStyle='#a6d6c433';ctx.beginPath();ctx.ellipse(shadowX,shadowY,width*.42,width*.13,0,0,Math.PI*2);ctx.fill()}
  this.drawSprite('enemy:'+enemy.def.id,p.x-width*.5,p.y-height*.79+bob,width,height);
  const ratio=clamp(enemy.hp/Math.max(1,enemy.maxHp),0,1),barW=width*.86,barY=p.y-height*.84+bob;
  ctx.fillStyle='#08170fee';ctx.fillRect(p.x-barW*.5-1,barY-1,barW+2,6);
  ctx.fillStyle=ratio>.55?'#9ae39d':ratio>.25?'#edce7c':'#e88d80';ctx.fillRect(p.x-barW*.5,barY,barW*ratio,4);
  if(enemy.statuses?.size){
   let icon=0;for(const key of enemy.statuses.keys()){ctx.fillStyle=key==='burn'?'#ff9b57':key==='poison'?'#9fd66e':key==='slow'?'#8ec5f2':'#d0b7ff';ctx.beginPath();ctx.arc(p.x+barW*.5+icon*9,barY-5,3.2,0,Math.PI*2);ctx.fill();icon++;if(icon===3)break}
  }
  ctx.restore();this.spriteCount++;this.visibleEntityCount++;this.canvasOps+=5;
 }
 drawProjectile(p){
  const point=this.mapToScreen(p.position.x,p.position.z),ctx=this.ctx,color='#'+(p.color>>>0).toString(16).padStart(6,'0');
  ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.28;ctx.fillStyle=color;ctx.beginPath();ctx.arc(point.x,point.y,14,0,Math.PI*2);ctx.fill();
  ctx.globalAlpha=1;ctx.fillStyle=color;ctx.beginPath();ctx.arc(point.x,point.y,5,0,Math.PI*2);ctx.fill();ctx.restore();this.canvasOps+=2;
 }
 drawEffects(){
  const effects=this.session.effects,ctx=this.ctx;
  for(let i=0;i<effects.length;i++){const e=effects[i],position=e.position||(e.mesh&&e.mesh.position);if(!position)continue;
   const p=this.mapToScreen(position.x,position.z),life=clamp(e.life/e.max,0,1);
   ctx.save();ctx.globalAlpha=life*.68;ctx.strokeStyle='#'+(e.color>>>0).toString(16).padStart(6,'0');ctx.lineWidth=3;
   ctx.beginPath();ctx.ellipse(p.x,p.y,(1-life)*34+5,(1-life)*15+4,0,0,Math.PI*2);ctx.stroke();ctx.restore();this.canvasOps++;
  }
 }
 drawDamageText(){
  const labels=this.session.damageText||[],ctx=this.ctx;
  for(let i=0;i<labels.length;i++){const n=labels[i],p=this.mapToScreen(n.x,n.z),y=p.y-25-(1-n.life/n.max)*18;
   ctx.save();ctx.globalAlpha=clamp(n.life/n.max,0,1);ctx.font='bold 17px system-ui';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='#14251b';
   ctx.strokeText(String(Math.round(n.amount)),p.x,y);ctx.fillStyle='#fff0c9';ctx.fillText(String(Math.round(n.amount)),p.x,y);ctx.restore();this.canvasOps++;
  }
 }
 drawAmbientLife(time){
  const ctx=this.ctx,w=this.viewWidth,h=this.viewHeight;
  ctx.save();ctx.globalAlpha=.26;
  for(let i=0;i<10;i++){
   const phase=time*.00012+i*1.71,x=(i*.173*w+Math.sin(phase)*26)%w,y=(i*.291*h+Math.cos(phase*.8)*18)%h;
   ctx.fillStyle=i%3===0?'#f4df9a':'#b9e5a8';ctx.beginPath();ctx.arc(x,y,1.3+(i%3)*.4,0,Math.PI*2);ctx.fill();
  }
  ctx.restore();
 }
 renderErrorFrame(error){
  const ctx=this.ctx,w=this.viewWidth,h=this.viewHeight;
  ctx.setTransform(this.dpr,0,0,this.dpr,0,0);ctx.fillStyle='#082019';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#f0d58b';ctx.font='700 18px Georgia,serif';ctx.textAlign='center';ctx.fillText('THE VEIL STUMBLED',w*.5,h*.46);
  ctx.fillStyle='#e2b2a1';ctx.font='12px ui-monospace,monospace';
  const message=String(error?.message||error).slice(0,130);ctx.fillText(message,w*.5,h*.53);
  ctx.fillStyle='#a9c3ad';ctx.font='11px system-ui';ctx.fillText('Render Doctor recorded this frame error.',w*.5,h*.59);
 }
 renderFrame(delta,time,session){
  if(session)this.syncEntities(session);
  const start=performance.now();this.spriteCount=0;this.visibleEntityCount=0;this.culledEntityCount=0;this.rendererEntityCount=0;this.duplicateIdCount=0;this.canvasOps=0;this.textureUploadsThisFrame=0;
  const ctx=this.ctx;ctx.setTransform(this.dpr,0,0,this.dpr,0,0);this.drawBackground(time);
  if(this.image){ctx.drawImage(this.image,this.mapRect.x,this.mapRect.y,this.mapRect.width,this.mapRect.height);this.canvasOps++}
  const battle=this.session;
  if(battle){
   this.drawList.length=0;this.seenEntityIds.clear();this.renderedEntityIds.clear();this.frameCulledIds.clear();this.frameHiddenIds.clear();
   for(let i=0;i<battle.towers.length;i++){const tower=battle.towers[i];tower._fvSortY=tower.position.z;this.drawList.push(tower)}
   for(let i=0;i<battle.enemies.length;i++){const enemy=battle.enemies[i];enemy._fvSortY=enemy.position.z;this.drawList.push(enemy)}
   this.rendererEntityCount=this.drawList.length;
   for(let i=0;i<this.drawList.length;i++){
    const item=this.drawList[i],id=String(item.id??item.model?.uuid??'unknown');
    if(this.seenEntityIds.has(id))this.duplicateIdCount++;else this.seenEntityIds.add(id);
    const point=this.mapToScreen(item.position.x,item.position.z),pad=48;
    if(point.x< -pad||point.x>this.viewWidth+pad||point.y< -pad||point.y>this.viewHeight+pad){this.culledEntityCount++;this.frameCulledIds.add(id);continue}
    const before=this.visibleEntityCount;
    if(item.slotIndex!==undefined&&item.model)this.drawWard(item);
    else if(item.position&&item.def)this.drawEnemy(item,time);
    if(this.visibleEntityCount>before)this.renderedEntityIds.add(id);
   }
   for(let i=0;i<battle.projectiles.length;i++)this.drawProjectile(battle.projectiles[i]);
   this.drawEffects();this.drawDamageText();
  }
  this.drawAmbientLife(time);
  const frameMs=this.lastTime?time-this.lastTime:delta*1000;this.lastTime=time;
  this.frameMs=this.frameMs*.82+frameMs*.18;this.frames++;this.frameClock+=frameMs/1000;this.renderedFrames++;
  if(this.frameClock>=1){this.fps=this.frames/this.frameClock;this.frames=0;this.frameClock=0}
  const entityCount=battle?battle.towers.length+battle.enemies.length:0;
  const poolTotals=this.poolStats(battle);
  const poolStats={acquires:Math.max(0,poolTotals.acquires-this.lastPoolStats.acquires),releases:Math.max(0,poolTotals.releases-this.lastPoolStats.releases)};
  this.lastPoolStats=poolTotals;
  const renderCpuMs=performance.now()-start;
  this.flickerDetector?.recordFrame({mode:'2D FIXED',time,entityIds:this.seenEntityIds,drawnIds:this.renderedEntityIds,culledIds:this.frameCulledIds,hiddenIds:this.frameHiddenIds,simEntityCount:entityCount,rendererEntityCount:this.rendererEntityCount,atlasPages:this.spriteAtlas.ready?this.spriteAtlas.pageCount:0,textureUploads:0,renderTargetRecreations:0,canvasResizes:this.canvasResizeCount,poolAcquire:poolStats.acquires,poolRelease:poolStats.releases});
  this.doctor.record({presentation:'2D FIXED',simulatedEntities:entityCount,rendererEntities:this.rendererEntityCount,visibleSprites:this.visibleEntityCount,
   culledEntities:this.culledEntityCount,duplicateIds:this.duplicateIdCount,atlasPages:this.spriteAtlas.ready?this.spriteAtlas.pageCount:0,
   atlasFrames:this.spriteAtlas.frames.size,textureUploads:this.textureUploadsThisFrame,poolAcquires:poolStats.acquires,poolReleases:poolStats.releases,
   mapBakes:this.mapBakeCount,atlasBakes:this.atlasBakeCount,bakeAfterReady:this.bakeAfterReady,fps:this.fps,frameMs:this.frameMs,
   drawCalls:null,triangles:null,canvasOps:this.canvasOps,renderCpuMs});
  if(this.profilerVisible)this.updateProfiler(renderCpuMs);
 }
 poolStats(session){
  let acquires=session?.renderPoolAcquireCount||0,releases=session?.renderPoolReleaseCount||0;
  const factories=session?.enemyFactory;
  if(factories?.pools)for(const pool of factories.pools.values()){acquires+=pool.acquireCount||0;releases+=pool.releaseCount||0}
  if(session?.projectilePool){acquires+=session.projectilePool.acquireCount||0;releases+=session.projectilePool.releaseCount||0}
  return {acquires,releases};
 }
 updateProfiler(cpu){
  const atlas=this.spriteAtlas,bytes=atlas?.estimatedBytes||0;
  this.profiler.textContent='FANTASY VEIL · 2D FIXED'+
   '\nFPS '+this.fps.toFixed(1)+' · FRAME '+this.frameMs.toFixed(2)+' ms · CPU '+cpu.toFixed(2)+' ms'+
   '\nENTITIES '+this.rendererEntityCount+' · VISIBLE '+this.visibleEntityCount+' · CULLED '+this.culledEntityCount+
   '\nATLAS '+atlas.frames.size+' SPRITES · '+(bytes/1048576).toFixed(1)+' MB · '+atlas.pageCount+' PAGE'+
   '\nMAP '+(this.bakeCached?'INDEXEDDB':'BAKED')+' · '+this.image?.width+'×'+this.image?.height+
   '\nPATH SELF-TEST '+(this.pathTest?.ok?'PASS':'CHECK')+' · UPLOADS '+this.textureUploadsThisFrame+
   '\n2D QUALITY '+this.qualityName+' · BAKES '+this.mapBakeCount+' MAP / '+this.atlasBakeCount+' ATLAS';
 }
 setQuality(name){
  const presets={Crisp:4096,Balanced:3072,Fast:2048};
  if(!presets[name])throw new Error('Unknown 2D quality preset: '+name);
  if(name===this.qualityName)return this.readyPromise;
  this.qualityName=name;this.maxDimension=Math.min(presets[name],this.config.cameraModes?.bakeMaxDimension||4096);
  if(this.map)return this.init(this.map,this.world,this.session);
  return Promise.resolve(false);
 }
 setProfilerVisible(value){this.profilerVisible=!!value;this.profiler.hidden=!value}
 setRenderDoctorVisible(value){return this.doctor.toggle(value)}
 async exportMapPNG(){
  if(!this.image)throw new Error('The fixed map is not ready yet.');
  const canvas=document.createElement('canvas');canvas.width=this.image.width;canvas.height=this.image.height;
  canvas.getContext('2d').drawImage(this.image,0,0);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw new Error('The map PNG could not be created.');
  const url=URL.createObjectURL(blob),anchor=document.createElement('a');
  anchor.href=url;anchor.download='fantasy-veil-'+(this.map?.id||'map')+'-2d-bake.png';anchor.click();
  URL.revokeObjectURL(url);this.pngExportCount++;return true;
 }
 recenter(){}
 async setWorld(map,world,session){return this.init(map,world,session)}
 dispose(){
  this.initGeneration++;this.ready=false;
  this.resizeObserver?.disconnect();
  this.canvas.removeEventListener('pointerdown',this.onPointerDown,true);this.canvas.removeEventListener('pointermove',this.onPointerMove,true);
  this.canvas.removeEventListener('pointerup',this.onPointerUp,true);this.canvas.removeEventListener('pointercancel',this.onPointerUp,true);
  this.canvas.removeEventListener('contextlost',this.onContextLost);this.canvas.removeEventListener('contextrestored',this.onContextRestored);
  this.pointerStates.clear();this.image?.close?.();this.image=null;this.cache.dispose();this.spriteAtlas.dispose();this.profiler.remove();this.doctor.dispose();
 }
}