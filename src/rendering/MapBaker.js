import {createMapDefinition,SCALE} from '../content/MapDefinition.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function makeRandom(seed){let s=seed>>>0;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}}
function hash(x,y,seed=0){let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(seed|0,1442695041);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295}
function smooth(a,b,t){const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
function sampleSpline(points,steps=160){
 const out=[];
 for(let i=0;i<steps;i++){
  const t=i/(steps-1)*(points.length-1),segment=Math.min(points.length-2,Math.floor(t)),u=t-segment;
  const p0=points[Math.max(0,segment-1)],p1=points[segment],p2=points[segment+1],p3=points[Math.min(points.length-1,segment+2)];
  const u2=u*u,u3=u2*u;
  const x=.5*((2*p1[0])+(-p0[0]+p2[0])*u+(2*p0[0]-5*p1[0]+4*p2[0]-p3[0])*u2+(-p0[0]+3*p1[0]-3*p2[0]+p3[0])*u3);
  const z=.5*((2*p1[1])+(-p0[1]+p2[1])*u+(2*p0[1]-5*p1[1]+4*p2[1]-p3[1])*u2+(-p0[1]+3*p1[1]-3*p2[1]+p3[1])*u3);
  out.push([x,z]);
 }
 return out;
}
function distanceToPaths(x,z,paths){
 let best=Infinity;
 for(let p=0;p<paths.length;p++){
  const pts=paths[p].samples||paths[p].points;
  for(let i=0;i<pts.length-1;i++){
   const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],den=dx*dx+dz*dz;
   const t=den?clamp(((x-a[0])*dx+(z-a[1])*dz)/den,0,1):0;
   best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));
  }
 }
 return best;
}
function worldFrame(map,margin,aspect){
 const width=map.size.width,depth=map.size.depth;
 const marginX=Math.max(8,margin),marginZ=Math.max(2.8,margin*.35);
 const innerW=width+2*marginX,innerD=depth+2*marginZ;
 const worldW=Math.max(innerW,innerD*aspect),worldD=Math.max(innerD,innerW/aspect);
 return {worldW,worldD,aspect:Number(aspect.toFixed(3)),marginX:Math.max(0,(worldW-width)*.5),marginZ:Math.max(0,(worldD-depth)*.5),playable:{minX:-width/2,maxX:width/2,minZ:-depth/2,maxZ:depth/2}};
}
export function getMapBakeFrame(map,margin=8,aspect=16/9){return worldFrame(map,margin,aspect)}
function drawGrass(ctx,w,h,px,pz,frame,rng,scale){
 const palette=['#2f6b3a','#4f9a4b','#7dbb5b','#a9d46b'];
 const base=ctx.createLinearGradient(0,0,w,h);
 base.addColorStop(0,palette[1]);base.addColorStop(.48,palette[2]);base.addColorStop(1,palette[0]);
 ctx.fillStyle=base;ctx.fillRect(0,0,w,h);
 // Low-frequency colour fields: wide, restrained painterly patches, never hard-edged loops.
 for(let i=0;i<95;i++){
  const x=rng()*w,y=rng()*h,r=(.035+rng()*.075)*Math.min(w,h);
  const g=ctx.createRadialGradient(x-r*.2,y-r*.25,1,x,y,r);
  const light=rng()>.52;
  g.addColorStop(0,light?'#c0df7d55':'#174b2d66');
  g.addColorStop(.62,light?'#9cca6540':'#285b3740');
  g.addColorStop(1,'#2f6b3a00');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 // Fine grain and broad, barely-visible mowing bands.
 ctx.save();ctx.globalAlpha=.08;
 for(let y=0;y<h;y+=Math.max(18,Math.round(scale*.48))){
  ctx.fillStyle=(Math.floor(y/scale/1.2)%2)?'#d3e49a':'#153f2a';
  ctx.fillRect(0,y,w,Math.max(1,scale*.025));
 }
 ctx.restore();
 // Delicate grass clumps, small clover and flowers.
 const bladeCount=Math.round(w*h/5400);
 for(let i=0;i<bladeCount;i++){
  const x=rng()*w,y=rng()*h,len=scale*(.055+rng()*.105);
  ctx.strokeStyle=rng()>.55?'#276f3d':'#b7d37a';ctx.globalAlpha=.18+rng()*.25;ctx.lineWidth=Math.max(.7,scale*.018);
  ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x-scale*.035,y-len*.55,x+(rng()-.5)*scale*.12,y-len);ctx.stroke();
 }
 ctx.globalAlpha=1;
 for(let i=0;i<Math.round(w*h/14500);i++){
  const x=rng()*w,y=rng()*h,r=scale*(.025+rng()*.025);
  ctx.fillStyle=rng()>.5?'#d7e7a0':'#d3e2a1';ctx.globalAlpha=.22+rng()*.24;
  ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
 }
 ctx.globalAlpha=1;
}
function traceSamples(ctx,samples,px,pz){
 if(!samples.length)return;
 ctx.beginPath();ctx.moveTo(px(samples[0][0]),pz(samples[0][1]));
 for(let i=1;i<samples.length;i++)ctx.lineTo(px(samples[i][0]),pz(samples[i][1]));
}
function drawPath(ctx,route,px,pz,scale,rng){
 const air=route.lane==='air',samples=route.samples,base=air?scale*.85:scale*SCALE.pathWidth;
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 if(air){
  traceSamples(ctx,samples,px,pz);ctx.strokeStyle='#8e7de255';ctx.lineWidth=base*1.65;ctx.shadowColor='#ae9cff';ctx.shadowBlur=scale*.35;ctx.stroke();ctx.shadowBlur=0;
  traceSamples(ctx,samples,px,pz);ctx.strokeStyle='#d6c8ff';ctx.lineWidth=base*.74;ctx.setLineDash([scale*.5,scale*.34]);ctx.stroke();ctx.setLineDash([]);
  traceSamples(ctx,samples,px,pz);ctx.strokeStyle='#fff1df';ctx.globalAlpha=.48;ctx.lineWidth=Math.max(1,base*.12);ctx.stroke();
 }else{
  // Outer silhouette, packed shoulder, broad warm core, and sun-facing edge.
  traceSamples(ctx,samples,px,pz);ctx.strokeStyle='#4f432e';ctx.lineWidth=base+scale*.42;ctx.shadowColor='#173d2a88';ctx.shadowBlur=scale*.16;ctx.shadowOffsetY=scale*.12;ctx.stroke();
  ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  traceSamples(ctx,samples,px,pz);ctx.strokeStyle='#9b7546';ctx.lineWidth=base;ctx.stroke();
  const p0=samples[0],p1=samples[samples.length-1];
  const sand=ctx.createLinearGradient(px(p0[0]),pz(p0[1])-base*.5,px(p1[0]),pz(p1[1])+base*.5);
  sand.addColorStop(0,'#d9be86');sand.addColorStop(.5,'#d0b27a');sand.addColorStop(1,'#c9a66b');
  traceSamples(ctx,samples,px,pz);ctx.strokeStyle=sand;ctx.lineWidth=base*.82;ctx.stroke();
  traceSamples(ctx,samples,px,pz);ctx.strokeStyle='#f0d9a8';ctx.globalAlpha=.48;ctx.lineWidth=base*.24;ctx.translate(0,-base*.18);ctx.stroke();
  ctx.setTransform(1,0,0,1,0,0);ctx.globalAlpha=1;
  // Two shallow wheel ruts and subtle worn footprints along the track.
  for(const offset of [-.22,.22]){
   ctx.beginPath();let begun=false;
   for(let i=0;i<samples.length;i+=2){
    const a=samples[i],b=samples[Math.min(samples.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
    const x=a[0]-dz/len*offset*3.55,z=a[1]+dx/len*offset*3.55;
    if(!begun){ctx.moveTo(px(x),pz(z));begun=true}else ctx.lineTo(px(x),pz(z));
   }
   ctx.strokeStyle='#87654455';ctx.lineWidth=Math.max(1,scale*.045);ctx.stroke();
  }
  for(let i=7;i<samples.length-5;i+=11){
   const a=samples[i],b=samples[i+1],angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
   const side=(i%2?1:-1)*base*.17;
   ctx.save();ctx.translate(px(a[0]),pz(a[1]));ctx.rotate(angle);
   ctx.fillStyle='#856a49';ctx.globalAlpha=.22;ctx.beginPath();ctx.ellipse(side,0,scale*.12,scale*.055,0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  // Rounded end caps prevent abrupt, jagged spawn/exit cuts.
  for(const a of [samples[0],samples[samples.length-1]]){
   ctx.fillStyle='#c8a66f';ctx.beginPath();ctx.arc(px(a[0]),pz(a[1]),base*.41,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#856544';ctx.lineWidth=scale*.08;ctx.stroke();
  }
 }
 ctx.restore();
}
function drawTree(ctx,x,y,r,seed,scale){
 const rnd=makeRandom(seed);
 ctx.save();
 // Fixed upper-left light. The ground shadow and trunk share the same anchor.
 const shadow=ctx.createRadialGradient(x+r*.18,y+r*.56,1,x,y+r*.56,r*1.25);
 shadow.addColorStop(0,'#102a1b88');shadow.addColorStop(1,'#102a1b00');
 ctx.fillStyle=shadow;ctx.beginPath();ctx.ellipse(x+r*.12,y+r*.56,r*1.2,r*.54,-.12,0,Math.PI*2);ctx.fill();
 // Root flare and bark body.
 ctx.fillStyle='#59402a';ctx.beginPath();ctx.moveTo(x-r*.2,y+r*.34);ctx.lineTo(x-r*.12,y-r*.14);ctx.lineTo(x+r*.12,y-r*.14);ctx.lineTo(x+r*.2,y+r*.38);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#a77c4b';ctx.lineWidth=Math.max(2,r*.075);ctx.beginPath();ctx.moveTo(x-r*.035,y+r*.2);ctx.quadraticCurveTo(x-r*.08,y,x+r*.045,y-r*.08);ctx.stroke();
 for(let i=0;i<3;i++){
  const a=i*Math.PI*2/3+rnd()*.2,ex=x+Math.cos(a)*r*.3,ey=y+r*.24+Math.sin(a)*r*.16;
  ctx.strokeStyle='#60432c';ctx.lineWidth=r*.09;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y+r*.24);ctx.lineTo(ex,ey);ctx.stroke();
 }
 const blobs=[];
 for(let i=0;i<5;i++){
  const a=i*Math.PI*2/5+rnd()*.24,dist=r*(.12+rnd()*.28),rad=r*(.38+rnd()*.14);
  blobs.push({x:x+Math.cos(a)*dist,y:y-r*.24+Math.sin(a)*dist*.5,rad});
 }
 blobs.push({x:x-r*.04,y:y-r*.54,rad:r*.48});
 // Dark outline first, then green shade, then a lit upper-left glint.
 for(const b of blobs){ctx.fillStyle='#173e28';ctx.beginPath();ctx.arc(b.x,b.y,b.rad*1.06,0,Math.PI*2);ctx.fill()}
 for(let i=0;i<blobs.length;i++){
  const b=blobs[i],g=ctx.createRadialGradient(b.x-b.rad*.35,b.y-b.rad*.42,b.rad*.04,b.x,b.y,b.rad);
  g.addColorStop(0,'#a7d67b');g.addColorStop(.35,'#5eaa58');g.addColorStop(.78,'#347747');g.addColorStop(1,'#1d522f');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,b.rad,0,Math.PI*2);ctx.fill();
 }
 ctx.strokeStyle='#c2e39a88';ctx.lineWidth=Math.max(1.5,r*.035);ctx.beginPath();ctx.arc(x-r*.18,y-r*.55,r*.34,3.65,5.2);ctx.stroke();
 // A few leaf flecks give the canopy a painterly surface.
 for(let i=0;i<13;i++){const a=rnd()*Math.PI*2,d=rnd()*r*.72;ctx.fillStyle=i%2?'#b5df86':'#2a7040';ctx.globalAlpha=.25+rnd()*.2;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*d,y-r*.3+Math.sin(a)*d*.55,r*.07,r*.035,a,0,Math.PI*2);ctx.fill()}
 ctx.restore();
}
function drawRock(ctx,x,y,r,seed){
 const rnd=makeRandom(seed),sides=7,points=[];
 for(let i=0;i<sides;i++){const a=i/sides*Math.PI*2,rr=r*(.72+rnd()*.33);points.push([x+Math.cos(a)*rr,y+Math.sin(a)*rr*.72])}
 ctx.save();ctx.fillStyle='#132f22aa';ctx.beginPath();ctx.ellipse(x+r*.18,y+r*.45,r*1.05,r*.43,.1,0,Math.PI*2);ctx.fill();
 ctx.beginPath();for(let i=0;i<points.length;i++){i?ctx.lineTo(...points[i]):ctx.moveTo(...points[i])}ctx.closePath();
 const g=ctx.createLinearGradient(x-r,y-r,x+r,y+r);g.addColorStop(0,'#9cae8b');g.addColorStop(.38,'#687e69');g.addColorStop(1,'#344d40');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle='#294a36';ctx.lineWidth=Math.max(2,r*.09);ctx.stroke();
 ctx.fillStyle='#b4c39488';ctx.beginPath();ctx.ellipse(x-r*.18,y-r*.2,r*.28,r*.12,-.35,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawFlower(ctx,x,y,r,color,seed){
 const rnd=makeRandom(seed);ctx.save();ctx.fillStyle='#1d4f2e';ctx.fillRect(x-r*.07,y,r*.14,r*.65);
 for(let i=0;i<5;i++){const a=i*Math.PI*.4;ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x+Math.cos(a)*r*.34,y+Math.sin(a)*r*.34,r*.27,r*.19,a,0,Math.PI*2);ctx.fill()}
 ctx.fillStyle='#f4d885';ctx.beginPath();ctx.arc(x,y,r*.13,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawWaterEdge(ctx,edge,map,px,pz,scale,rng){
 const w=map.size.width,d=map.size.depth,reach=scale*1.55;
 let a,b,c,d2;
 if(edge==='east'){a=[w*.5+1,-d*.58];b=[w*.5+1.8,-d*.18];c=[w*.5+.65,d*.18];d2=[w*.5+1.2,d*.58]}
 else if(edge==='west'){a=[-w*.5-1,-d*.58];b=[-w*.5-1.5,-d*.18];c=[-w*.5-.6,d*.18];d2=[-w*.5-1,d*.58]}
 else if(edge==='north'){a=[-w*.58,-d*.5-1];b=[-w*.18,-d*.5-1.4];c=[w*.18,-d*.5-.7];d2=[w*.58,-d*.5-1.1]}
 else{a=[-w*.58,d*.5+1];b=[-w*.18,d*.5+1.2];c=[w*.18,d*.5+.6];d2=[w*.58,d*.5+1.1]}
 const points=[a,b,c,d2],samples=sampleSpline(points,96);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 traceSamples(ctx,samples,px,pz);ctx.strokeStyle='#173c3f';ctx.lineWidth=reach*2.05;ctx.stroke();
 traceSamples(ctx,samples,px,pz);
 const water=ctx.createLinearGradient(px(a[0]),pz(a[1])-reach,px(d2[0]),pz(d2[1])+reach);
 water.addColorStop(0,'#78b8aa');water.addColorStop(.22,'#398a83');water.addColorStop(.58,'#236c70');water.addColorStop(1,'#174a57');
 ctx.strokeStyle=water;ctx.lineWidth=reach*1.65;ctx.stroke();
 traceSamples(ctx,samples,px,pz);ctx.strokeStyle='#a8d8c3aa';ctx.lineWidth=reach*.13;ctx.stroke();
 for(let i=8;i<samples.length-4;i+=9){
  const p=samples[i],x=px(p[0])+(rng()-.5)*reach,y=pz(p[1])+(rng()-.5)*reach*.6;
  ctx.fillStyle='#d0e7c5aa';ctx.globalAlpha=.3+rng()*.35;ctx.beginPath();ctx.ellipse(x,y,scale*(.24+rng()*.28),scale*.035,.15,0,Math.PI*2);ctx.fill();
 }
 ctx.restore();return samples;
}
function drawRiver(ctx,samples,width,px,pz,scale){
 if(!samples?.length)return [];
 const points=samples.map(p=>[p[0],p[1]]);
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 traceSamples(ctx,points,px,pz);ctx.strokeStyle='#173e3f';ctx.lineWidth=width*scale*1.24;ctx.stroke();
 traceSamples(ctx,points,px,pz);
 const water=ctx.createLinearGradient(0,0,0,scale*width);
 water.addColorStop(0,'#7fd6c9');water.addColorStop(.38,'#398d88');water.addColorStop(1,'#1c6e7a');
 ctx.strokeStyle=water;ctx.lineWidth=width*scale;ctx.stroke();
 traceSamples(ctx,points,px,pz);ctx.strokeStyle='#b7e7d4aa';ctx.lineWidth=scale*.13;ctx.stroke();
 for(let i=8;i<points.length-3;i+=8){
  const p=points[i],x=px(p[0]),y=pz(p[1]);
  ctx.globalAlpha=.22+(i%3)*.08;ctx.strokeStyle='#e2fff0';ctx.lineWidth=scale*.035;
  ctx.beginPath();ctx.ellipse(x,y,scale*(.22+(i%4)*.1),scale*.035,.08,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();return points;
}
function drawSpawnPortal(ctx,portal,px,pz,scale){
 if(!portal?.position)return;
 const x=px(portal.position[0]),y=pz(portal.position[2]??portal.position[1]??0),r=scale*.9;
 ctx.save();
 const glow=ctx.createRadialGradient(x,y,1,x,y,r*2.1);glow.addColorStop(0,'#a9f3d399');glow.addColorStop(.45,'#55c6a755');glow.addColorStop(1,'#55c6a700');
 ctx.fillStyle=glow;ctx.beginPath();ctx.arc(x,y,r*2.1,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#445347';ctx.strokeStyle='#202f28';ctx.lineWidth=scale*.14;
 ctx.beginPath();ctx.roundRect(x-r*.95,y-r*.95,r*.38,r*1.85,scale*.12);ctx.roundRect(x+r*.57,y-r*.95,r*.38,r*1.85,scale*.12);ctx.fill();ctx.stroke();
 ctx.beginPath();ctx.roundRect(x-r*.93,y-r*1.2,r*1.86,r*.36,scale*.1);ctx.fill();ctx.stroke();
 ctx.strokeStyle='#a9e4c6';ctx.lineWidth=scale*.12;ctx.beginPath();ctx.ellipse(x,y-r*.05,r*.62,r*.82,0,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#f1d795';ctx.lineWidth=scale*.05;ctx.beginPath();ctx.ellipse(x,y-r*.05,r*.76,r*.94,0,0,Math.PI*2);ctx.stroke();
 ctx.fillStyle='#c1f5dd66';ctx.beginPath();ctx.ellipse(x,y-r*.05,r*.48,r*.7,0,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawBridge(ctx,route,waterSamples,worldToCanvas,scale){
 let best=Infinity,routePoint=null,waterPoint=null,routeIndex=0;
 for(let i=2;i<route.samples.length-2;i+=2){
  const a=route.samples[i];
  for(let j=2;j<waterSamples.length-2;j+=2){
   const b=waterSamples[j],distance=Math.hypot(a[0]-b[0],a[1]-b[1]);
   if(distance<best){best=distance;routePoint=a;waterPoint=b;routeIndex=i}
  }
 }
 // A bridge is only painted when this route actually crosses the water corridor.
 if(best>3.15||!routePoint||!waterPoint)return null;
 const midpoint=[(routePoint[0]+waterPoint[0])*.5,(routePoint[1]+waterPoint[1])*.5];
 const before=route.samples[Math.max(0,routeIndex-2)],after=route.samples[Math.min(route.samples.length-1,routeIndex+2)];
 const angle=Math.atan2(after[1]-before[1],after[0]-before[0])+Math.PI*.5;
 const p=worldToCanvas(midpoint[0],midpoint[1]),length=scale*2.9,width=scale*2.25;
 ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);
 ctx.fillStyle='#102b2599';ctx.beginPath();ctx.ellipse(0,scale*.16,length*.58,width*.62,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#59432d';ctx.strokeStyle='#302c22';ctx.lineWidth=scale*.09;
 ctx.beginPath();ctx.roundRect(-length*.5,-width*.5,length,width,scale*.15);ctx.fill();ctx.stroke();
 const wood=ctx.createLinearGradient(0,-width*.5,0,width*.5);wood.addColorStop(0,'#e0c28a');wood.addColorStop(.5,'#b38a55');wood.addColorStop(1,'#805b3d');
 ctx.fillStyle=wood;ctx.fillRect(-length*.46,-width*.42,length*.92,width*.84);
 for(let i=-3;i<=3;i++){
  const x=i*length*.12;ctx.fillStyle=i%2?'#c7a36c':'#d8b77d';ctx.fillRect(x-scale*.045,-width*.39,scale*.09,width*.78);
  ctx.strokeStyle='#6b5035';ctx.lineWidth=scale*.025;ctx.beginPath();ctx.moveTo(x,-width*.35);ctx.lineTo(x,width*.35);ctx.stroke();
 }
 ctx.strokeStyle='#7d613e';ctx.lineWidth=scale*.11;ctx.beginPath();ctx.moveTo(-length*.48,-width*.5);ctx.lineTo(length*.48,-width*.5);ctx.moveTo(-length*.48,width*.5);ctx.lineTo(length*.48,width*.5);ctx.stroke();
 for(const x of [-length*.43,length*.43])for(const y of [-width*.48,width*.48]){ctx.fillStyle='#f0d69b';ctx.beginPath();ctx.arc(x,y,scale*.06,0,Math.PI*2);ctx.fill()}
 ctx.restore();return midpoint;
}
function drawSlot(ctx,slot,px,pz,scale){
 const x=px(slot.position[0]),y=pz(slot.position[2]),r=scale*.72;
 ctx.save();
 ctx.fillStyle='#14332499';ctx.beginPath();ctx.ellipse(x+scale*.08,y+scale*.2,r*1.22,r*.68,-.08,0,Math.PI*2);ctx.fill();
 const stone=ctx.createRadialGradient(x-r*.3,y-r*.36,1,x,y,r);
 stone.addColorStop(0,'#c1c3a0');stone.addColorStop(.45,'#7b8b72');stone.addColorStop(1,'#344b3a');
 ctx.fillStyle=stone;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#263d30';ctx.lineWidth=scale*.13;ctx.stroke();
 ctx.strokeStyle=slot.bonus==='sacred-stone'?'#f1cd7f':'#9de0aa';ctx.lineWidth=scale*.055;ctx.beginPath();ctx.arc(x,y,r*.78,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#e9d99f99';ctx.lineWidth=scale*.025;ctx.beginPath();ctx.arc(x,y,r*.9,.2,Math.PI*1.65);ctx.stroke();
 ctx.fillStyle=slot.bonus==='sacred-stone'?'#f0d48c':'#b5e6a7';ctx.globalAlpha=.22;ctx.beginPath();ctx.arc(x,y,r*.48,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
 ctx.fillStyle='#2e4636';ctx.beginPath();ctx.arc(x,y,scale*.1,0,Math.PI*2);ctx.fill();
 ctx.restore();
}
function drawDecor(ctx,map,frame,rng,px,pz,scale,paths){
 const isClear=(x,z,pad)=>distanceToPaths(x,z,paths)>pad&&map.buildSlots.every(slot=>Math.hypot(slot.position[0]-x,slot.position[2]-z)>2.1);
 const zone={x:map.size.width*.5,z:map.size.depth*.5};
 const treeCount=Math.max(42,Math.floor((map.decor?.trees||55)*.9));
 let placed=0,tries=0;
 while(placed<treeCount&&tries<treeCount*16){
  tries++;const x=(rng()-.5)*zone.x*1.86,z=(rng()-.5)*zone.z*1.84;
  if(!isClear(x,z,2.7))continue;
  drawTree(ctx,px(x),pz(z),scale*(.92+rng()*.52),map.chapter*4000+placed,scale);placed++;
 }
 const rocks=Math.max(50,map.decor?.rocks||65);
 for(let i=0;i<rocks;i++){
  const x=(rng()-.5)*zone.x*1.92,z=(rng()-.5)*zone.z*1.9;
  if(!isClear(x,z,2.25))continue;
  drawRock(ctx,px(x),pz(z),scale*(.19+rng()*.22),map.chapter*7000+i);
 }
 const flowerCount=map.decor?.flowers||150;
 const flowers=['#f08bb0','#f4efd1','#f4d56f','#d6b6ec'];
 for(let i=0;i<flowerCount;i++){
  const x=(rng()-.5)*zone.x*1.92,z=(rng()-.5)*zone.z*1.9;
  if(!isClear(x,z,1.8))continue;
  drawFlower(ctx,px(x),pz(z),scale*(.085+rng()*.06),flowers[Math.floor(rng()*flowers.length)],map.chapter*9000+i);
 }
 // Stumps, moss logs and clustered mushrooms make the clearings feel occupied.
 const props=map.decor?.mushrooms||24;
 for(let i=0;i<props;i++){
  const x=(rng()-.5)*zone.x*1.84,z=(rng()-.5)*zone.z*1.82;
  if(!isClear(x,z,2))continue;
  const cx=px(x),cy=pz(z),r=scale*(.18+rng()*.12);
  ctx.fillStyle='#57432e';ctx.fillRect(cx-r*.16,cy-r*.1,r*.32,r*.62);
  ctx.fillStyle=i%2?'#c67b89':'#d5b68b';ctx.beginPath();ctx.ellipse(cx,cy-r*.1,r,r*.42,0,Math.PI,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#7d5747';ctx.lineWidth=scale*.035;ctx.stroke();
 }
 // Stone ruins with a softened silhouette, runic window and moss.
 for(let i=0;i<(map.decor?.ruins||6);i++){
  const x=(rng()-.5)*zone.x*1.5,z=(rng()-.5)*zone.z*1.5;if(!isClear(x,z,3))continue;
  const cx=px(x),cy=pz(z),r=scale*(.35+rng()*.22);
  ctx.fillStyle='#253d30aa';ctx.beginPath();ctx.ellipse(cx,cy+r*.46,r*1.2,r*.4,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#728174';ctx.fillRect(cx-r*.26,cy-r*.6,r*.52,r*1.1);
  ctx.fillStyle='#b4b493';ctx.fillRect(cx-r*.42,cy-r*.72,r*.84,r*.18);
  ctx.fillStyle='#2b4938';ctx.fillRect(cx-r*.08,cy-r*.35,r*.16,r*.55);
  ctx.strokeStyle='#d8c583';ctx.lineWidth=scale*.04;ctx.beginPath();ctx.moveTo(cx,cy-r*.25);ctx.lineTo(cx-r*.1,cy);ctx.lineTo(cx,cy+r*.16);ctx.stroke();
 }
 // Ferns add a fine mid-ground layer while staying clear of routes and sockets.
 const fernCount=map.decor?.ferns||70;
 for(let i=0;i<fernCount;i++){
  const x=(rng()-.5)*zone.x*1.86,z=(rng()-.5)*zone.z*1.84;if(!isClear(x,z,2.0))continue;
  const cx=px(x),cy=pz(z),r=scale*(.28+rng()*.22),angle=rng()*Math.PI*2;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
  ctx.strokeStyle='#235936';ctx.lineWidth=scale*.045;ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(r*.12,-r*.65,0,-r*1.18);ctx.stroke();
  for(let leaf=0;leaf<5;leaf++){
   const yy=-r*(.2+leaf*.18),side=leaf%2?1:-1;
   for(const sign of [-1,1]){
    ctx.fillStyle=leaf%2?'#4e9a54':'#83bc65';ctx.strokeStyle='#285b37';ctx.lineWidth=Math.max(1,scale*.018);
    ctx.beginPath();ctx.ellipse(sign*r*.2,yy, r*.24,r*.075,sign*.32,0,Math.PI*2);ctx.fill();ctx.stroke();
   }
  }
  ctx.restore();
 }
 // Dense low shrubs give the forest understory volume without obscuring combat lanes.
 const bushCount=Math.max(24,Math.floor(treeCount*.7));
 for(let i=0;i<bushCount;i++){
  const x=(rng()-.5)*zone.x*1.9,z=(rng()-.5)*zone.z*1.88;if(!isClear(x,z,2.35))continue;
  const cx=px(x),cy=pz(z),r=scale*(.24+rng()*.18);
  ctx.fillStyle='#173e28';ctx.beginPath();ctx.ellipse(cx,cy+r*.28,r*1.22,r*.5,0,0,Math.PI*2);ctx.fill();
  for(let k=0;k<4;k++){
   const bx=cx+(k-1.5)*r*.38,by=cy-r*(.15+rng()*.2),br=r*(.48+rng()*.15);
   const g=ctx.createRadialGradient(bx-br*.3,by-br*.35,1,bx,by,br);
   g.addColorStop(0,'#a9d77a');g.addColorStop(.48,'#5ba25c');g.addColorStop(1,'#245b35');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(bx,by,br,0,Math.PI*2);ctx.fill();
   ctx.strokeStyle='#204b2e';ctx.lineWidth=Math.max(1,scale*.025);ctx.stroke();
  }
 }
 // Mossy fallen logs with readable cut ends.
 const logCount=Math.max(8,Math.floor((map.decor?.trees||45)*.14));
 for(let i=0;i<logCount;i++){
  const x=(rng()-.5)*zone.x*1.8,z=(rng()-.5)*zone.z*1.8;if(!isClear(x,z,2.5))continue;
  const cx=px(x),cy=pz(z),len=scale*(.65+rng()*.55),angle=rng()*Math.PI;
  ctx.save();ctx.translate(cx,cy);ctx.rotate(angle);
  ctx.fillStyle='#243c2a99';ctx.beginPath();ctx.ellipse(0,scale*.11,len*.66,scale*.2,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#75563a';ctx.strokeStyle='#3e3c2c';ctx.lineWidth=scale*.055;ctx.beginPath();ctx.roundRect(-len*.5,-scale*.13,len,scale*.25,scale*.12);ctx.fill();ctx.stroke();
  ctx.fillStyle='#c4a078';ctx.beginPath();ctx.ellipse(-len*.5,0,scale*.12,scale*.13,0,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.fillStyle='#4d8b4d';ctx.beginPath();ctx.ellipse(len*.04,-scale*.13,len*.2,scale*.06,-.1,0,Math.PI*2);ctx.fill();
  ctx.restore();
 }
 // Lanterns: warm glass cores, dark metal collars and a subtle baked light pool.
 for(let i=0;i<(map.decor?.lanterns||8);i++){
  const x=(rng()-.5)*zone.x*1.72,z=(rng()-.5)*zone.z*1.72;if(!isClear(x,z,2.2))continue;
  const cx=px(x),cy=pz(z),r=scale*.48;
  const glow=ctx.createRadialGradient(cx,cy-r*.25,1,cx,cy-r*.25,r*2.4);
  glow.addColorStop(0,'#ffe4a477');glow.addColorStop(.42,'#f4c76b25');glow.addColorStop(1,'#f4c76b00');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(cx,cy-r*.25,r*2.4,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#4b3c2b';ctx.fillRect(cx-scale*.045,cy-r*.1,scale*.09,r*.95);
  ctx.fillStyle='#b88d4e';ctx.fillRect(cx-r*.28,cy-r*.52,r*.56,r*.18);
  ctx.fillStyle='#f7dd9d';ctx.fillRect(cx-r*.2,cy-r*.34,r*.4,r*.4);
  ctx.strokeStyle='#51452f';ctx.lineWidth=scale*.045;ctx.strokeRect(cx-r*.2,cy-r*.34,r*.4,r*.4);
  ctx.fillStyle='#fff4cb';ctx.beginPath();ctx.arc(cx,cy-r*.15,scale*.07,0,Math.PI*2);ctx.fill();
 }
 // Veil runestones: carved basalt pillars with a clear glyph and a modest aura.
 for(let i=0;i<(map.decor?.runestones||7);i++){
  const x=(rng()-.5)*zone.x*1.55,z=(rng()-.5)*zone.z*1.55;if(!isClear(x,z,2.7))continue;
  const cx=px(x),cy=pz(z),r=scale*(.28+rng()*.12);
  const glow=ctx.createRadialGradient(cx,cy,1,cx,cy,r*2.2);glow.addColorStop(0,'#a8e7ce55');glow.addColorStop(1,'#a8e7ce00');
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(cx,cy,r*2.2,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#18372b';ctx.beginPath();ctx.ellipse(cx+r*.1,cy+r*.42,r*.85,r*.28,0,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.moveTo(cx-r*.42,cy+r*.26);ctx.lineTo(cx-r*.32,cy-r*.72);ctx.lineTo(cx,cy-r);ctx.lineTo(cx+r*.34,cy-r*.68);ctx.lineTo(cx+r*.46,cy+r*.26);ctx.closePath();
  const stone=ctx.createLinearGradient(cx-r,cy-r,cx+r,cy+r);stone.addColorStop(0,'#b5b89b');stone.addColorStop(.45,'#637c72');stone.addColorStop(1,'#263e3a');ctx.fillStyle=stone;ctx.fill();ctx.strokeStyle='#263f35';ctx.lineWidth=scale*.065;ctx.stroke();
  ctx.strokeStyle='#c9f0d4';ctx.lineWidth=scale*.045;ctx.beginPath();ctx.moveTo(cx,cy-r*.65);ctx.lineTo(cx-r*.16,cy-r*.15);ctx.lineTo(cx,cy+r*.08);ctx.lineTo(cx+r*.16,cy-r*.15);ctx.closePath();ctx.stroke();
 }
 // Shell trees on the outer ring continue the world beyond the playable meadow.
 for(let side=0;side<4;side++){
  const count=side%2?18:Math.max(20,Math.floor(treeCount*.32));
  for(let i=0;i<count;i++){
   const t=(i+.5)/count;
   let x,z;
   if(side===0){x=-zone.x-frame.marginX+(zone.x*2+frame.marginX*2)*t;z=-zone.z-frame.marginZ*.62}
   else if(side===1){x=zone.x*.5+frame.marginX*.55;z=-zone.z+zone.z*2*t}
   else if(side===2){x=zone.x+frame.marginX-(zone.x*2+frame.marginX*2)*t;z=zone.z+frame.marginZ*.62}
   else{x=-zone.x*.5-frame.marginX*.55;z=zone.z-zone.z*2*t}
   drawTree(ctx,px(x),pz(z),scale*(1.0+rng()*.5),map.chapter*15000+side*1000+i,scale);
  }
 }
}
function drawMapFrame(ctx,w,h,scale){
 const vignette=ctx.createRadialGradient(w*.5,h*.48,Math.min(w,h)*.22,w*.5,h*.5,Math.max(w,h)*.78);
 vignette.addColorStop(.58,'#153b2600');vignette.addColorStop(1,'#102b20b8');ctx.fillStyle=vignette;ctx.fillRect(0,0,w,h);
 const light=ctx.createLinearGradient(0,0,w*.55,h*.3);light.addColorStop(0,'#fff4c51c');light.addColorStop(1,'#fff4c500');ctx.fillStyle=light;ctx.fillRect(0,0,w,h);
}
export function bakeMap(map,{margin=8,aspect=16/9,maxDimension=4096,qualityScale=1,definition=null}={}){
 const shared=definition||createMapDefinition(map);
 const frame=worldFrame(map,margin,aspect),max=Math.max(1024,Math.min(4096,maxDimension||4096));
 const ppu=Math.min(72*qualityScale,max/frame.worldW,max/frame.worldD);
 const width=Math.max(512,Math.floor(frame.worldW*ppu)),height=Math.max(512,Math.floor(frame.worldD*ppu));
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
 const px=x=>(x+frame.worldW*.5)*ppu,pz=z=>(z+frame.worldD*.5)*ppu;
 const worldToCanvas=(x,z)=>({x:px(x),y:pz(z)});
 const rng=makeRandom(shared.seed);
 drawGrass(ctx,width,height,px,pz,frame,rng,ppu);
 drawMapFrame(ctx,width,height,ppu);
 // Shared route and river samples come from the exact same MapDefinition used by Three.js.
 const validationPaths=shared.paths.map(route=>({...route,samples:route.samples.map(point=>[point[0],point[1]])}));
 const displayPaths=shared.roadSegments.map(segment=>({...segment,samples:segment.samples.map(point=>[point[0],point[1]])}));
 const waterPaths=shared.river?[drawRiver(ctx,shared.river.samples,shared.river.width,px,pz,ppu)]:[];
 for(const route of displayPaths)drawPath(ctx,route,px,pz,ppu,rng);
 for(const route of displayPaths)if(route.lane==='ground'&&waterPaths.length){
  for(const water of waterPaths)drawBridge(ctx,route,water.map(point=>point),worldToCanvas,ppu);
 }
 drawDecor(ctx,map,frame,rng,px,pz,ppu,displayPaths);
 for(const slot of map.buildSlots)drawSlot(ctx,slot,px,pz,ppu);
 drawSpawnPortal(ctx,shared.spawnPortal,px,pz,ppu);
 // Heartroot is drawn at the shared exit coordinates.
 const ex=shared.exit.position[0],ez=shared.exit.position[2]??shared.exit.position[1]??0,hx=px(ex),hy=pz(ez);
 const halo=ctx.createRadialGradient(hx,hy,ppu*.12,hx,hy,ppu*1.7);halo.addColorStop(0,'#d4f5c8dd');halo.addColorStop(.3,'#7acb8a77');halo.addColorStop(1,'#7acb8a00');
 ctx.fillStyle=halo;ctx.beginPath();ctx.arc(hx,hy,ppu*1.7,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#5a3e2a';ctx.fillRect(hx-ppu*.32,hy-ppu*.95,ppu*.64,ppu*1.9);
 for(let i=0;i<9;i++){const a=i*Math.PI*2/9;ctx.fillStyle=i%2?'#5b9f5a':'#8fc875';ctx.beginPath();ctx.ellipse(hx+Math.cos(a)*ppu*.62,hy-ppu*1.05+Math.sin(a)*ppu*.42,ppu*.7,ppu*.42,a,0,Math.PI*2);ctx.fill()}
 return {canvas,worldW:frame.worldW,worldD:frame.worldD,frame,ppu,paths:validationPaths.map(path=>({id:path.id,lane:path.lane,samples:path.samples})),worldToCanvas};
}
export function validateMapBake(bake,map){
 const ctx=bake.canvas.getContext('2d',{willReadFrequently:true});
 const image=ctx.getImageData(0,0,bake.canvas.width,bake.canvas.height),pixels=image.data;
 const failures=[],samples=[],emptyRegions=[];
 const width=bake.canvas.width,height=bake.canvas.height;
 const ppu=bake.ppu||width/Math.max(1,bake.worldW||map.size.width);
 // Bridges and deliberate route props can cover the exact spline centreline.
 // Validate the road surface in a small neighbourhood instead of requiring
 // the centre pixel itself to be sand-coloured.
 const searchRadius=Math.max(6,Math.round(ppu*1.3));
 const step=Math.max(2,Math.floor(ppu*.035));
 const isRoad=(r,g,b)=>r>135&&r>g*1.015&&g>b*1.18;
 for(const route of bake.paths||[]){
  if(route.lane!=='ground')continue;
  for(let index=0;index<route.samples.length;index+=5){
   const point=route.samples[index],pixel=bake.worldToCanvas(point[0],point[1]);
   const x=clamp(Math.round(pixel.x),0,width-1),y=clamp(Math.round(pixel.y),0,height-1),offset=(y*width+x)*4;
   const centerRgb=[pixels[offset],pixels[offset+1],pixels[offset+2]];
   let nearest=null,nearestDistance=Infinity;
   // First inspect the exact centre, then scan outward only when a bridge,
   // buildable prop or antialiased edge legitimately obscures it.
   if(isRoad(...centerRgb))nearestDistance=0;
   else{
    for(let dy=-searchRadius;dy<=searchRadius;dy+=step){
     const yy=y+dy;if(yy<0||yy>=height)continue;
     for(let dx=-searchRadius;dx<=searchRadius;dx+=step){
      const distance=Math.hypot(dx,dy);if(distance>searchRadius||distance>=nearestDistance)continue;
      const xx=x+dx;if(xx<0||xx>=width)continue;
      const o=(yy*width+xx)*4;
      if(isRoad(pixels[o],pixels[o+1],pixels[o+2])){nearestDistance=distance;nearest=[pixels[o],pixels[o+1],pixels[o+2]]}
     }
    }
   }
   const ok=nearestDistance<=searchRadius;
   const sample={path:route.id,index,x,y,rgb:centerRgb,nearestRoadRgb:nearest,distancePx:Number.isFinite(nearestDistance)?Number(nearestDistance.toFixed(1)):null,isRoad:ok};
   samples.push(sample);if(!ok)failures.push(sample);
  }
 }
 // The background shell must contain painted, opaque ground at every coarse grid cell.
 const columns=9,rows=7;
 for(let gy=0;gy<rows;gy++)for(let gx=0;gx<columns;gx++){
  const x=clamp(Math.floor((gx+.5)/columns*width),0,width-1),y=clamp(Math.floor((gy+.5)/rows*height),0,height-1),offset=(y*width+x)*4;
  const alpha=pixels[offset+3],brightness=pixels[offset]+pixels[offset+1]+pixels[offset+2];
  if(alpha<245||brightness<18)emptyRegions.push({x,y,alpha,brightness});
 }
 return {ok:failures.length===0&&emptyRegions.length===0,failures,samples,emptyRegions,
  dimensions:[width,height],pathSamples:samples.length,gridSamples:columns*rows,searchRadiusPx:searchRadius};
}
