import * as THREE from 'three';

const PALETTES={
 grass:['#133e2b','#28613a','#568346','#b0b95f'],
 dirt:['#40352a','#786044','#a8875d','#c4a77a'],
 stone:['#273b43','#52636a','#879187','#b3ad91'],
 bark:['#30251c','#59432b','#896443','#b59a68'],
 leaves:['#16482f','#32784a','#63a45c','#c1ce78'],
 water:['#143a43','#1d6870','#4a9b91','#a4c7a1'],
 gold:['#6c471e','#b47c35','#e7c477','#fff0b5'],
 crystal:['#35265f','#6952a1','#b4a0e4','#f0dbff']
};
function seeded(seed){let s=seed>>>0;return()=>{s=(1664525*s+1013904223)>>>0;return s/4294967296}}
function canvas(size){const c=document.createElement('canvas');c.width=c.height=size;return c}
function radial(ctx,x,y,r,colors){const g=ctx.createRadialGradient(x-r*.25,y-r*.3,r*.05,x,y,r);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function textureCanvas(kind,size=1024){
 const c=canvas(size),ctx=c.getContext('2d'),rng=seeded(kind.length*9109+size*17),p=PALETTES[kind];
 const base=ctx.createLinearGradient(0,0,size,size);p.forEach((color,i)=>base.addColorStop(i/(p.length-1),color));ctx.fillStyle=base;ctx.fillRect(0,0,size,size);
 if(kind==='grass'){
   for(let i=0;i<size*2;i++){const x=rng()*size,y=rng()*size,l=3+rng()*16;ctx.strokeStyle=p[Math.floor(rng()*3)];ctx.globalAlpha=.13+rng()*.28;ctx.lineWidth=.7+rng()*1.7;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-2,y-l*.4,x+(rng()-.5)*5,y-l);ctx.stroke()}
   for(let i=0;i<360;i++){const x=rng()*size,y=rng()*size;ctx.fillStyle=rng()>.5?'#d2d27c':'#7dbe75';ctx.globalAlpha=.25+rng()*.45;ctx.beginPath();ctx.ellipse(x,y,2+rng()*3,1+rng()*2,rng()*3,0,Math.PI*2);ctx.fill()}
   for(let i=0;i<90;i++){const x=rng()*size,y=rng()*size;ctx.fillStyle=rng()>.5?'#f1d99a':'#e6c4d5';ctx.globalAlpha=.55;ctx.beginPath();ctx.arc(x,y,1.5+rng()*2.5,0,Math.PI*2);ctx.fill()}
 }else if(kind==='dirt'){
   for(let i=0;i<1100;i++){const x=rng()*size,y=rng()*size,r=1+rng()*9;ctx.fillStyle=rng()>.45?'#493c2f':'#d0b083';ctx.globalAlpha=.12+rng()*.35;ctx.beginPath();ctx.ellipse(x,y,r,r*.45,rng()*3,0,Math.PI*2);ctx.fill()}
   for(let i=0;i<150;i++){const x=rng()*size,y=rng()*size;ctx.strokeStyle='#41382d';ctx.globalAlpha=.18;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rng()*22,y+rng()*12);ctx.stroke()}
   for(let i=0;i<35;i++){let x=rng()*size,y=rng()*size;ctx.fillStyle='#78945a';ctx.globalAlpha=.5;ctx.fillRect(x,y,3+rng()*9,2)}
 }else if(kind==='stone'){
   const cell=size/9;for(let y=0;y<9;y++)for(let x=0;x<9;x++){const px=x*cell+(y%2)*cell*.5,py=y*cell;ctx.fillStyle=['#344953','#59696b','#78857b','#9b9a83'][Math.floor(rng()*4)];ctx.globalAlpha=.17+rng()*.26;ctx.fillRect(px+3,py+3,cell-7,cell-7);ctx.globalAlpha=1;ctx.strokeStyle='#172e34';ctx.lineWidth=4;ctx.strokeRect(px+1,py+1,cell-2,cell-2);ctx.strokeStyle='#b4ad89';ctx.globalAlpha=.22;ctx.lineWidth=1;ctx.strokeRect(px+5,py+5,cell-10,cell-10)}
   for(let i=0;i<190;i++){const x=rng()*size,y=rng()*size;ctx.fillStyle='#4c8054';ctx.globalAlpha=.28+rng()*.32;ctx.beginPath();ctx.arc(x,y,1+rng()*4,0,7);ctx.fill()}
 }else if(kind==='bark'){
   for(let i=0;i<95;i++){let x=rng()*size;ctx.strokeStyle=i%3?'#302519':'#c19a63';ctx.globalAlpha=.2+rng()*.3;ctx.lineWidth=2+rng()*8;ctx.beginPath();ctx.moveTo(x,0);ctx.bezierCurveTo(x-15, size*.3,x+17,size*.65,x-4,size);ctx.stroke()}
   for(let i=0;i<14;i++){let x=rng()*size,y=rng()*size;ctx.strokeStyle='#241c16';ctx.globalAlpha=.5;ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,5+rng()*9,9+rng()*18,rng(),0,7);ctx.stroke()}
 }else if(kind==='leaves'){
   for(let i=0;i<450;i++){let x=rng()*size,y=rng()*size;ctx.save();ctx.translate(x,y);ctx.rotate(rng()*Math.PI);ctx.fillStyle=p[Math.floor(rng()*p.length)];ctx.globalAlpha=.25+rng()*.5;ctx.beginPath();ctx.ellipse(0,0,4+rng()*17,2+rng()*6,0,0,7);ctx.fill();ctx.strokeStyle='#d4e59a';ctx.globalAlpha=.3;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-12,0);ctx.lineTo(12,0);ctx.stroke();ctx.restore()}
 }else if(kind==='water'){
   for(let i=0;i<800;i++){let x=rng()*size,y=rng()*size;ctx.strokeStyle=rng()>.4?'#c2efdc':'#65b7b3';ctx.globalAlpha=.08+rng()*.22;ctx.lineWidth=1+rng()*3;ctx.beginPath();ctx.ellipse(x,y,5+rng()*28,1+rng()*3,rng()*.3,0,7);ctx.stroke()}
 }else if(kind==='gold'||kind==='crystal'){
   for(let i=0;i<250;i++){let x=rng()*size,y=rng()*size;ctx.strokeStyle=i%2?'#fff1c3':'#ffffff';ctx.globalAlpha=.05+rng()*.25;ctx.lineWidth=1+rng()*4;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+rng()*25,y+rng()*90);ctx.stroke()}
 }
 ctx.globalAlpha=1;
 const edge=ctx.createLinearGradient(0,0,size,size);edge.addColorStop(0,'rgba(255,255,255,.12)');edge.addColorStop(.5,'rgba(255,255,255,0)');edge.addColorStop(1,'rgba(0,0,0,.17)');ctx.fillStyle=edge;ctx.fillRect(0,0,size,size);
 return c;
}
function emissiveField(kind,size){
 const c=canvas(size),ctx=c.getContext('2d'),rng=seeded(size+kind.length*191);ctx.fillStyle='#000000';ctx.fillRect(0,0,size,size);
 if(kind==='stone'||kind==='gold'||kind==='crystal'){ctx.strokeStyle=kind==='crystal'?'#8a72dc':'#bb914f';ctx.lineWidth=Math.max(2,size/420);ctx.globalAlpha=.35;for(let i=0;i<18;i++){let x=rng()*size,y=rng()*size;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rng()-.5)*size*.18,y+(rng()-.5)*size*.18);ctx.stroke()}}
 if(kind==='leaves'||kind==='grass'){ctx.strokeStyle='#a5de88';ctx.globalAlpha=.28;ctx.lineWidth=Math.max(1,size/700);for(let i=0;i<140;i++){let x=rng()*size,y=rng()*size;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+8,y-18,x+12,y-32);ctx.stroke()}}
 ctx.globalAlpha=1;return c;
}
function heightField(kind,size){
 const c=canvas(size),ctx=c.getContext('2d'),rng=seeded(size+kind.length*71);ctx.fillStyle='#808080';ctx.fillRect(0,0,size,size);
 for(let i=0;i<size*1.5;i++){let x=rng()*size,y=rng()*size,r=1+rng()*12,v=90+rng()*100;ctx.fillStyle='rgb('+v+','+v+','+v+')';ctx.globalAlpha=.2+rng()*.38;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill()}
 if(kind==='grass'||kind==='leaves'||kind==='bark'){for(let i=0;i<size;i+=4){let x=rng()*size;ctx.strokeStyle='rgb(190,190,190)';ctx.globalAlpha=.18;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x+rng()*8,size);ctx.stroke()}}
 ctx.globalAlpha=1;return c;
}
function normalFromHeight(height){
 const size=height.width,src=height.getContext('2d').getImageData(0,0,size,size),out=canvas(size),ctx=out.getContext('2d'),dst=ctx.createImageData(size,size),data=src.data,target=dst.data;
 const sample=(x,y)=>data[((y+size)%size*size+(x+size)%size)*4];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=(y*size+x)*4,l=sample(x-1,y),r=sample(x+1,y),u=sample(x,y-1),d=sample(x,y+1);
  const nx=128+(l-r)*.42,ny=128+(u-d)*.42;
  target[i]=Math.max(0,Math.min(255,nx));target[i+1]=Math.max(0,Math.min(255,ny));target[i+2]=255;target[i+3]=255;
 }
 ctx.putImageData(dst,0,0);return out;
}
function packedMaterialField(kind,size){
 const c=canvas(size),ctx=c.getContext('2d'),image=ctx.createImageData(size,size),data=image.data,rng=seeded(size+kind.length*313);
 const roughBase=kind==='stone'?.82:kind==='bark'?.86:kind==='grass'?.94:kind==='dirt'?.96:kind==='leaves'?.68:kind==='water'?.24:kind==='gold'?.26:kind==='crystal'?.18:.78;
 const metalBase=kind==='gold'?.82:kind==='water'?.18:kind==='crystal'?.12:0;
 for(let i=0;i<data.length;i+=4){
  const variation=(rng()-.5)*.12;
  data[i]=244;
  data[i+1]=Math.round(Math.max(0,Math.min(1,roughBase+variation))*255);
  data[i+2]=Math.round(Math.max(0,Math.min(1,metalBase+(kind==='gold'?(rng()-.5)*.12:0)))*255);
  data[i+3]=255;
 }
 ctx.putImageData(image,0,0);return c;
}
function canvasTexture(c,color=false){
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;if(color)t.colorSpace=THREE.SRGBColorSpace;return t;
}
export class TextureFactory{
 constructor(renderer){this.renderer=renderer;this.cache=new Map();this.emissiveCache=new Map()}
 get(kind,size=1024){
  const key=kind+':'+size;if(this.cache.has(key))return this.cache.get(key);
  const base=textureCanvas(kind,size),height=heightField(kind,size);
  const orm=canvasTexture(packedMaterialField(kind,size));
  const maps={map:canvasTexture(base,true),normalMap:canvasTexture(normalFromHeight(height)),roughnessMap:orm,metalnessMap:orm};
  const max=this.renderer?.capabilities?.getMaxAnisotropy?.()||8;Object.values(maps).forEach(t=>{t.anisotropy=Math.min(12,max);t.generateMipmaps=true});
  this.cache.set(key,maps);return maps;
 }
 getEmissive(kind,size=1024){
  const key=kind+':'+size;if(this.emissiveCache.has(key))return this.emissiveCache.get(key);
  const texture=canvasTexture(emissiveField(kind,size),true);
  texture.anisotropy=Math.min(8,this.renderer?.capabilities?.getMaxAnisotropy?.()||8);
  this.emissiveCache.set(key,texture);return texture;
 }
 material(kind,options={}){
  const maps=this.get(kind,options.resolution||1024);
  const physical=options.physical??(['gold','crystal','water'].includes(kind));
  const Material=physical?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
  const material=new Material({
   map:maps.map,normalMap:maps.normalMap,roughnessMap:maps.roughnessMap,metalnessMap:maps.metalnessMap,
   roughness:options.roughness??.82,metalness:options.metalness??0,
   ...(physical?{clearcoat:options.clearcoat??.08,clearcoatRoughness:options.clearcoatRoughness??.55}:{}),
   normalScale:new THREE.Vector2(.22,.22),color:options.color||0xffffff,
   emissive:options.emissive||0x000000,
   ...(options.emissive?{emissiveMap:this.getEmissive(kind,options.resolution||1024)}:{}),
   emissiveIntensity:options.emissiveIntensity||0,side:options.side||THREE.FrontSide
  });
  if(options.wind){
   material.onBeforeCompile=shader=>{
    shader.uniforms.uVeilWind={value:0};
    shader.vertexShader='uniform float uVeilWind;\\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\ntransformed.x += sin(position.y*1.7 + uVeilWind + position.x*1.1) * 0.045 * max(0.0, position.y);');
    material.userData.windShader=shader;
   };
   material.customProgramCacheKey=()=> 'veil-wind-v1';
  }
  return material;
 }
 get estimatedBytes(){
  const textures=new Set();
  for(const maps of this.cache.values())Object.values(maps).forEach(t=>textures.add(t));
  for(const t of this.emissiveCache.values())textures.add(t);
  let bytes=0;
  for(const texture of textures){const image=texture.image;if(image?.width&&image?.height)bytes+=image.width*image.height*4*1.3333}
  return bytes;
 }
 dispose(){
  const textures=new Set();for(const maps of this.cache.values())for(const texture of Object.values(maps))textures.add(texture);
  for(const texture of this.emissiveCache.values())textures.add(texture);
  for(const texture of textures)texture.dispose();
  this.cache.clear();this.emissiveCache.clear();
 }
}
