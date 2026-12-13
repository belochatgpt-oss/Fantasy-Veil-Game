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
