import * as THREE from 'three';
import {SeededRandom} from '../core/SeededRandom.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function mesh(geo,mat,parent,pos){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m}
export class DioramaWorld{
 constructor(scene,map,textures,quality,events){this.scene=scene;this.root=new THREE.Group();this.root.name='DioramaWorldRoot';scene.add(this.root);this.map=map;this.tx=textures;this.q=quality;this.events=events;this.worldMargin=quality.worldMargin??36;this.terrainBuffer=quality.terrainBuffer??10;this.shellWidth=map.size.width+2*(this.worldMargin+this.terrainBuffer);this.shellDepth=map.size.depth+2*(this.worldMargin+this.terrainBuffer);this.rng=new SeededRandom(map.id.length*812+map.chapter*93);this.slots=[];this.slotHitObjects=[];this.animated=[];this.lights=[];this.pathCurves=[];this.water=[];this.groups={decor:new THREE.Group(),paths:new THREE.Group(),slots:new THREE.Group(),heart:new THREE.Group()};Object.values(this.groups).forEach(g=>this.root.add(g));this.materials=this.makeMaterials()}
 makeMaterials(){return{
  grass:this.tx.material('grass',{roughness:.95}),
  dirt:this.tx.material('dirt',{roughness:.98}),
  stone:this.tx.material('stone',{roughness:.8,clearcoat:.15}),
  bark:this.tx.material('bark',{roughness:.88}),
  leaves:this.tx.material('leaves',{roughness:.72,clearcoat:.18,wind:true}),
  canopy:new THREE.MeshPhysicalMaterial({color:0xb9df8a,roughness:.78,metalness:0,clearcoat:.28,clearcoatRoughness:.62,sheen:.5,sheenColor:0xc9efa0}),
  gold:this.tx.material('gold',{roughness:.24,metalness:.72,clearcoat:.8}),
  crystal:this.tx.material('crystal',{roughness:.16,metalness:.12,clearcoat:1,emissive:0x8b65dd,emissiveIntensity:.5}),
  water:this.tx.material('water',{roughness:.12,metalness:.2,clearcoat:1})
 }}
 heightAt(x,z){
  const amp=Math.max(.35,this.map.terrain?.heightAmplitude||.85);
  const broad=Math.sin(x*.19+this.map.chapter*.7)*.34+
   Math.cos(z*.23-this.map.chapter*.35)*.25+
   Math.sin((x+z)*.135)*.22+Math.cos((x-z)*.082)*.16;
  const detail=Math.sin(x*.61+z*.38)*Math.cos(z*.47-x*.22)*.045;
  const edge=Math.max(Math.abs(x)/(this.map.size.width*.5),Math.abs(z)/(this.map.size.depth*.5));
  const shoreline=Math.max(0,edge-.62);
  return .12+(broad+detail)*amp-shoreline*shoreline*.34;
 }
 build(){
  this.buildSurroundings();this.buildIsland();this.buildTerrain();this.buildPaths();this.buildWater();this.buildSlots();this.buildHeartroot();this.buildRuins();this.buildFlora();this.buildLanterns();this.buildLightShafts();return this
 }
 buildSurroundings(){
  const ocean=this.materials.water.clone();ocean.color.set(0x164d55);ocean.roughness=.32;ocean.metalness=.18;ocean.clearcoat=.45;ocean.transparent=false;ocean.opacity=1;ocean.side=THREE.FrontSide;
  const geo=new THREE.PlaneGeometry(this.shellWidth+34,this.shellDepth+34,72,64);geo.rotateX(-Math.PI/2);
  const p=geo.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,.035*Math.sin(x*.11+z*.07)+.018*Math.cos(z*.23))}
  geo.computeVertexNormals();
  const sea=new THREE.Mesh(geo,ocean);sea.position.y=-4.5;sea.receiveShadow=false;sea.castShadow=false;this.root.add(sea);this.openWater=sea;
  this.buildShellForest();
 }
 buildShellForest(){
  // Low-poly forest wall and mountain layers surround the playable zone.
  // The visible ground continues farther than the mathematically legal camera bounds.
  const count=Math.max(48,Math.floor(this.q.shellTreeCount||190));
  const trunkGeo=new THREE.CylinderGeometry(.13,.25,2.15,7);
  const crownGeo=new THREE.IcosahedronGeometry(.78,1);
  const trunkBatch=new THREE.InstancedMesh(trunkGeo,this.materials.bark,count);
  const crownBatch=new THREE.InstancedMesh(crownGeo,this.materials.canopy,count*4);
  const mountainGeo=new THREE.DodecahedronGeometry(1,1);
  const mountainMat=new THREE.MeshStandardMaterial({color:0x344f42,roughness:1});
  const mountains=new THREE.InstancedMesh(mountainGeo,mountainMat,Math.max(16,this.q.shellMountainCount||34));
  const dummy=new THREE.Object3D(),color=new THREE.Color();
  const innerX=this.map.size.width*.5+4,innerZ=this.map.size.depth*.5+4;
  const outerX=this.shellWidth*.5-4,outerZ=this.shellDepth*.5-4;
  let crowns=0;
  for(let i=0;i<count;i++){
   const side=i%4,u=this.rng.range(-1,1),scale=this.rng.range(1.05,2.15);
   let x=0,z=0;
   if(side===0){x=u*outerX;z=this.rng.pick([-1,1])*this.rng.range(innerZ,outerZ)}
   else if(side===1){z=u*outerZ;x=this.rng.pick([-1,1])*this.rng.range(innerX,outerX)}
   else if(side===2){x=this.rng.pick([-1,1])*this.rng.range(innerX,outerX);z=u*innerZ}
   else{z=this.rng.pick([-1,1])*this.rng.range(innerZ,outerZ);x=u*innerX}
   const y=this.heightAt(x,z);
   dummy.position.set(x,y+scale*.78,z);dummy.rotation.set(0,this.rng.range(0,6),0);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();trunkBatch.setMatrixAt(i,dummy.matrix);
   color.setHSL(.075+this.rng.range(-.02,.02),.3,.25+this.rng.range(0,.08));trunkBatch.setColorAt(i,color);
   for(let j=0;j<4;j++){
    const angle=j*Math.PI*.5+this.rng.range(-.35,.35),radius=this.rng.range(.2,.55)*scale;
    dummy.position.set(x+Math.cos(angle)*radius,y+scale*(1.25+this.rng.range(0,.65)),z+Math.sin(angle)*radius);
    dummy.rotation.set(this.rng.range(-.18,.18),angle,this.rng.range(-.18,.18));
    const crownScale=this.rng.range(.72,1.2)*scale;dummy.scale.set(crownScale,crownScale*.9,crownScale);dummy.updateMatrix();crownBatch.setMatrixAt(crowns,dummy.matrix);
    color.setHSL(.29+this.rng.range(-.025,.025),.36,.23+this.rng.range(0,.13));crownBatch.setColorAt(crowns,color);crowns++;
   }
  }
  trunkBatch.instanceMatrix.needsUpdate=true;trunkBatch.instanceColor.needsUpdate=true;
  crownBatch.count=crowns;crownBatch.instanceMatrix.needsUpdate=true;crownBatch.instanceColor.needsUpdate=true;
  trunkBatch.frustumCulled=false;crownBatch.frustumCulled=false;trunkBatch.castShadow=false;trunkBatch.receiveShadow=false;crownBatch.castShadow=false;crownBatch.receiveShadow=false;
  this.groups.decor.add(trunkBatch,crownBatch);

  const mountainCount=mountains.count;
  for(let i=0;i<mountainCount;i++){
   const a=i/mountainCount*Math.PI*2,r=this.rng.range(.82,1);
   const x=Math.cos(a)*outerX*r,z=Math.sin(a)*outerZ*r;
   const height=this.rng.range(5,11),wide=this.rng.range(4,9);
   dummy.position.set(x,-.3+height*.36,z);dummy.rotation.set(this.rng.range(-.08,.08),a,this.rng.range(-.08,.08));
   dummy.scale.set(wide,height,wide*.72);dummy.updateMatrix();mountains.setMatrixAt(i,dummy.matrix);
   color.setHSL(.34,.2,.22+this.rng.range(0,.08));mountains.setColorAt(i,color);
  }
  mountains.instanceMatrix.needsUpdate=true;mountains.instanceColor.needsUpdate=true;mountains.castShadow=false;mountains.receiveShadow=false;this.groups.decor.add(mountains);
 }
 buildIsland(){
  // No exposed floating slab: the ground and its shallow underlay continue
  // beyond every legal camera position. The camera never sees the underlay edge.
  const underlay=mesh(new THREE.PlaneGeometry(this.shellWidth,this.shellDepth),this.materials.dirt,this.root,[0,-.42,0]);
  underlay.rotation.x=-Math.PI/2;underlay.receiveShadow=false;underlay.castShadow=false;
 }
 buildUnderRoots(){
  for(let i=0;i<22;i++){const x=this.rng.range(-this.map.size.width*.48,this.map.size.width*.48),z=this.rng.pick([-this.map.size.depth/2-.18,this.map.size.depth/2+.18]),len=this.rng.range(.8,2.7);const root=mesh(new THREE.CylinderGeometry(.025,.12,len,7),this.materials.bark,this.root,[x,-1.5,z]);root.rotation.z=this.rng.range(-.9,.9);root.rotation.x=this.rng.range(-.5,.5)}
 }
 buildTerrain(){
  const w=this.shellWidth,d=this.shellDepth,seg=Math.max(88,this.q.terrainSegments||88);
  const geo=new THREE.PlaneGeometry(w,d,seg,Math.max(56,Math.floor(seg*d/w)));geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,colors=new Float32Array(pos.count*3),color=new THREE.Color();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),height=this.heightAt(x,z);
   pos.setY(i,height);
   const patch=Math.sin(x*.17+z*.09)*.5+Math.cos(z*.21-x*.13)*.5;
   const warmth=Math.max(0,Math.sin((x-z)*.075))*.06;
   const light=THREE.MathUtils.clamp(.66+patch*.055+height*.055+warmth,.54,.82);
   color.setHSL(.285+patch*.014,.42+warmth,.5+light*.27);
   colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const terrainMat=this.materials.grass.clone();terrainMat.color.set(0xffffff);terrainMat.vertexColors=true;terrainMat.roughness=.96;
  const top=new THREE.Mesh(geo,terrainMat);top.receiveShadow=true;top.castShadow=false;top.frustumCulled=false;this.root.add(top);
 }
 pathPoint(x,z){return V(x,this.heightAt(x,z)+.08,z)}
 buildPaths(){
  const roadMat=this.materials.dirt;
  const bankMat=new THREE.MeshStandardMaterial({color:0x74674c,roughness:.92});
  const airMat=new THREE.MeshPhysicalMaterial({color:0x8a7ee1,emissive:0x4b39ad,emissiveIntensity:.9,transparent:true,opacity:.3,roughness:.22,metalness:.25,clearcoat:1,side:THREE.DoubleSide});
  for(const path of this.map.paths){
   const points=path.points.map(p=>{const v=this.pathPoint(p[0],p[1]);if(path.lane==='air')v.y+=1.85;return v});
   const curve=new THREE.CatmullRomCurve3(points,false,'catmullrom',.3);
   this.pathCurves.push({id:path.id,lane:path.lane,curve});
   const samples=curve.getPoints(160),positions=[],uv=[],indices=[];
   const width=path.lane==='air'?.62:1.78;
   for(let i=0;i<samples.length;i++){
    const p=samples[i],t=curve.getTangent(i/(samples.length-1)),side=V(-t.z,0,t.x).normalize();
    for(const sign of [-1,1]){const q=p.clone().addScaledVector(side,sign*width);positions.push(q.x,q.y+(path.lane==='air'?0.015:.035),q.z);uv.push(i/8,sign>0?1:0)}
   }
   for(let i=0;i<samples.length-1;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
   const road=new THREE.Mesh(geometry,path.lane==='air'?airMat:roadMat);road.receiveShadow=true;this.groups.paths.add(road);
   if(path.lane==='ground'){
    for(const sign of [-1,1]){
     const bankPoints=samples.map((p,i)=>{const t=curve.getTangent(i/(samples.length-1)),side=V(-t.z,0,t.x).normalize();return p.clone().addScaledVector(side,sign*width*1.08).add(V(0,.13,0))});
     const bankCurve=new THREE.CatmullRomCurve3(bankPoints,false,'catmullrom',.25);
     const bank=new THREE.TubeGeometry(bankCurve,150,.14,8,false);
     mesh(bank,bankMat,this.groups.paths,[0,0,0]);
    }
   }else{
    const railMat=new THREE.MeshStandardMaterial({color:0xc2b4ff,emissive:0x7462d6,emissiveIntensity:1.25,roughness:.25,metalness:.45});
    const tangentStart=curve.getPointAt(.02),tangentEnd=curve.getPointAt(.98);
    const beacon1=mesh(new THREE.OctahedronGeometry(.22,1),railMat,this.groups.paths,[tangentStart.x,tangentStart.y,tangentStart.z]);
    const beacon2=mesh(new THREE.OctahedronGeometry(.22,1),railMat,this.groups.paths,[tangentEnd.x,tangentEnd.y,tangentEnd.z]);
    this.animated.push({object:beacon1,kind:'beacon',phase:0},{object:beacon2,kind:'beacon',phase:2});
   }
  }
  // Instanced stepping stones are scattered beside ground lanes.
  const rockGeo=new THREE.DodecahedronGeometry(.12,0),stones=new THREE.InstancedMesh(rockGeo,this.materials.stone,420),dummy=new THREE.Object3D();let n=0;
  for(const p of this.pathCurves.filter(p=>p.lane==='ground'))for(let i=0;i<90;i++){
   const t=this.rng.range(.04,.96),q=p.curve.getPoint(t),tan=p.curve.getTangent(t),side=V(-tan.z,0,tan.x).normalize(),sgn=this.rng.pick([-1,1]);
   dummy.position.copy(q).addScaledVector(side,sgn*this.rng.range(1.65,2.15));dummy.position.y=this.heightAt(dummy.position.x,dummy.position.z)+.02;
   const scale=this.rng.range(.4,1.15);dummy.scale.set(scale,this.rng.range(.45,.85),scale);dummy.rotation.set(this.rng.range(-.2,.2),this.rng.range(0,6),this.rng.range(-.2,.2));dummy.updateMatrix();stones.setMatrixAt(n++,dummy.matrix);
  }
  stones.count=n;stones.castShadow=true;stones.receiveShadow=true;this.groups.paths.add(stones);
 }
 buildWater(){
  const waterMat=this.materials.water.clone();
  waterMat.color.set(0x378c91);waterMat.transparent=false;waterMat.opacity=1;
  waterMat.side=THREE.DoubleSide;waterMat.roughness=.2;waterMat.metalness=.2;waterMat.clearcoat=.8;
  const foamMat=new THREE.MeshBasicMaterial({color:0xc4ead9,transparent:true,opacity:.42,depthWrite:false});
  const edges=this.map.terrain?.waterEdges||[];
  for(let edgeIndex=0;edgeIndex<edges.length;edgeIndex++){
   const edge=edges[edgeIndex],w=this.map.size.width,d=this.map.size.depth;
   let points;
   if(edge==='east')points=[[w*.5-1.15,-d*.56],[w*.5-1.65,-d*.2],[w*.5-1.05,d*.18],[w*.5-1.2,d*.56]];
   else if(edge==='west')points=[[-w*.5+1.15,-d*.56],[-w*.5+1.65,-d*.2],[-w*.5+1.05,d*.18],[-w*.5+1.2,d*.56]];
   else if(edge==='north')points=[[-w*.58,-d*.5+1.05],[-w*.18,-d*.5+1.55],[w*.18,-d*.5+.95],[w*.58,-d*.5+1.15]];
   else if(edge==='south')points=[[-w*.58,d*.5-1.05],[-w*.18,d*.5-1.55],[w*.18,d*.5-.95],[w*.58,d*.5-1.15]];
   else continue;
   const curve=new THREE.CatmullRomCurve3(points.map(p=>this.pathPoint(p[0],p[1]).add(V(0,.02,0))),false,'catmullrom',.28);
   const samples=curve.getPoints(120),positions=[],uv=[],indices=[],foamA=[],foamB=[];
   const halfWidth=1.18;
   for(let i=0;i<samples.length;i++){
    const p=samples[i],t=curve.getTangent(i/(samples.length-1)),side=V(-t.z,0,t.x).normalize();
    for(const sign of [-1,1]){
     const q=p.clone().addScaledVector(side,sign*halfWidth);
     positions.push(q.x,q.y,q.z);uv.push(i/12,sign>0?1:0);
     const bank=p.clone().addScaledVector(side,sign*(halfWidth+.11)).add(V(0,.015,0));
     (sign<0?foamA:foamB).push(bank);
    }
   }
   for(let i=0;i<samples.length-1;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
   const river=new THREE.Mesh(geometry,waterMat);river.receiveShadow=false;river.castShadow=false;river.frustumCulled=false;river.renderOrder=2;this.groups.paths.add(river);this.water.push(river);
   for(const bank of [foamA,foamB]){
    const foamCurve=new THREE.CatmullRomCurve3(bank,false,'catmullrom',.25);
    const line=mesh(new THREE.TubeGeometry(foamCurve,120,.045,6,false),foamMat,this.groups.paths,[0,0,0]);
    line.renderOrder=3;
   }
   // Pebble clusters and lily pads sit on the calmer edge of the water.
   const padGeo=new THREE.CircleGeometry(.22,12),padMat=new THREE.MeshStandardMaterial({color:0x6da77a,roughness:.72,side:THREE.DoubleSide});
   const pads=new THREE.InstancedMesh(padGeo,padMat,8),dummy=new THREE.Object3D();
   for(let i=0;i<8;i++){
    const t=.08+i*.117,p=curve.getPointAt(t);dummy.position.copy(p).add(V((i%2?1:-1)*1.45,.045,0));
    dummy.rotation.set(-Math.PI/2,this.rng.range(0,6),0);dummy.scale.setScalar(this.rng.range(.65,1.25));dummy.updateMatrix();pads.setMatrixAt(i,dummy.matrix);
   }
   pads.frustumCulled=false;pads.instanceMatrix.needsUpdate=true;this.groups.paths.add(pads);
  }
 }
 buildSlots(){
  this.map.buildSlots.forEach((data,index)=>{const [x,y,z]=data.position,h=this.heightAt(x,z),group=new THREE.Group();group.position.set(x,h+.06,z);this.groups.slots.add(group);
   const base=mesh(new THREE.CylinderGeometry(.55,.66,.2,8),this.materials.stone,group,[0,0,0]);const inlay=new THREE.Mesh(new THREE.TorusGeometry(.43,.035,8,32),new THREE.MeshStandardMaterial({color:data.bonus==='sacred-stone'?0xe7c879:0x9ed5a4,emissive:data.bonus==='sacred-stone'?0xa57836:0x2a7a4a,emissiveIntensity:.55,metalness:.7,roughness:.25}));inlay.rotation.x=Math.PI/2;inlay.position.y=.13;group.add(inlay);
   const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.12,0),new THREE.MeshStandardMaterial({color:0xc4edce,emissive:0x69bb89,emissiveIntensity:.5,transparent:true,opacity:.8}));crystal.position.y=.26;group.add(crystal);
   group.userData={kind:'build-slot',slot:index,data,occupied:false,bonus:data.bonus,crystal};base.userData.slotGroup=group;inlay.userData.slotGroup=group;crystal.userData.slotGroup=group;this.slotHitObjects.push(base,inlay,crystal);this.slots.push(group);
  });
 }
 buildHeartroot(){
  const group=this.groups.heart;const y=this.heightAt(12.8,2.4);
  const trunk=mesh(new THREE.CylinderGeometry(.38,.9,2.3,10),this.materials.bark,group,[12.8,y+1,2.4]);trunk.rotation.z=-.18;trunk.castShadow=true;
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,root=mesh(new THREE.CylinderGeometry(.05,.2,1.8,7),this.materials.bark,group,[12.8+Math.cos(a)*.75,y+.2,2.4+Math.sin(a)*.75]);root.rotation.z=Math.cos(a)*.8;root.rotation.x=Math.sin(a)*.8;root.castShadow=true}
  const coreMat=new THREE.MeshPhysicalMaterial({color:0x9de8ba,emissive:0x36c978,emissiveIntensity:2,roughness:.15,metalness:.1,transmission:.22,thickness:.6});
  const core=mesh(new THREE.IcosahedronGeometry(.75,2),coreMat,group,[12.8,y+2.55,2.4]);this.animated.push({object:core,kind:'heart',phase:0});
  for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(1.05+i*.22,.025,8,64),new THREE.MeshStandardMaterial({color:0xe7ce8c,emissive:0xb98740,emissiveIntensity:.8,metalness:.75,roughness:.25}));r.position.set(12.8,y+2.55,2.4);r.rotation.set(.8+i*.3,.4+i,.5);group.add(r);this.animated.push({object:r,kind:'orbit',speed:.25+i*.12,phase:i})}
  const light=new THREE.PointLight(0x7ce0a4,12,12,2);light.position.set(12.8,y+3.1,2.4);group.add(light);this.lights.push(light);
 }
 buildRuins(){
  const count=this.map.decor.ruins||6;for(let i=0;i<count;i++){const x=this.rng.range(-this.map.size.width*.5+1,this.map.size.width*.5-1),z=this.rng.range(-this.map.size.depth*.5+1,this.map.size.depth*.5-1);if(this.nearAnyPath(x,z,2.5)||this.nearSlot(x,z,1.8))continue;const y=this.heightAt(x,z),g=new THREE.Group();g.position.set(x,y,z);this.groups.decor.add(g);
   const height=this.rng.range(1.4,2.8);mesh(new THREE.CylinderGeometry(.28,.38,height,8),this.materials.stone,g,[0,height/2,0]);mesh(new THREE.BoxGeometry(.85,.18,.85),this.materials.stone,g,[0,height,0]);for(let k=0;k<3;k++){const rune=mesh(new THREE.BoxGeometry(.035,.42,.045),this.materials.gold,g,[0,height*.45,(k-1)*.13+.2]);rune.material=this.glowMaterial(0xd6c27e,0x98712e)}}
  // Mossy archways that frame the central grove
  for(const x of [-8,8]){const z=-8,y=this.heightAt(x,z),arch=new THREE.Group();arch.position.set(x,y,z);this.groups.decor.add(arch);mesh(new THREE.BoxGeometry(.35,2.8,.45),this.materials.stone,arch,[-1.1,1.4,0]);mesh(new THREE.BoxGeometry(.35,2.8,.45),this.materials.stone,arch,[1.1,1.4,0]);mesh(new THREE.BoxGeometry(2.6,.42,.7),this.materials.stone,arch,[0,2.8,0])}
 }
 glowMaterial(color,emissive){return new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:1.4,roughness:.32,metalness:.55})}
 nearAnyPath(x,z,r=1){for(const p of this.pathCurves){const pts=p.curve.getPoints(22);for(const q of pts)if(Math.hypot(q.x-x,q.z-z)<r+(p.lane==='air'?0:1.5))return true}return false}
 nearSlot(x,z,r=1){return this.map.buildSlots.some(s=>Math.hypot(s.position[0]-x,s.position[2]-z)<r)}
 buildFlora(){
  const density=this.q.foliageDensity||1,count=Math.floor((this.map.decor.trees||45)*density),leafMat=this.materials.leaves;
  this.makeInstancedTrees(count);
  this.makeInstancedDecor('rock',Math.floor((this.map.decor.rocks||70)*density));this.makeInstancedDecor('fern',Math.floor((this.map.decor.ferns||80)*density));this.makeInstancedDecor('mushroom',Math.floor((this.map.decor.mushrooms||30)*density));this.makeInstancedDecor('flower',Math.floor((this.map.decor.flowers||160)*density));
  // Clustered floating pollen motes
  const pollenGeo=new THREE.SphereGeometry(.025,6,6),pollenMat=new THREE.MeshBasicMaterial({color:0xe5e8a4,transparent:true,opacity:.7});const motes=new THREE.InstancedMesh(pollenGeo,pollenMat,150),dummy=new THREE.Object3D();this.pollen=motes;for(let i=0;i<150;i++){dummy.position.set(this.rng.range(-this.map.size.width*.5+1,this.map.size.width*.5-1),this.rng.range(.3,4),this.rng.range(-this.map.size.depth*.5+1,this.map.size.depth*.5-1));dummy.scale.setScalar(this.rng.range(.5,2));dummy.updateMatrix();motes.setMatrixAt(i,dummy.matrix)}this.groups.decor.add(motes);
 }
 makeInstancedTrees(count){
  if(!count)return;
  const trunkGeo=new THREE.CylinderGeometry(.18,.36,2.8,10,2);
  const branchGeo=new THREE.CylinderGeometry(.065,.16,1.55,8,2);
  const canopyGeo=new THREE.IcosahedronGeometry(1.02,1);
  const trunks=new THREE.InstancedMesh(trunkGeo,this.materials.bark,count);
  const branches=new THREE.InstancedMesh(branchGeo,this.materials.bark,count*3);
  const crowns=new THREE.InstancedMesh(canopyGeo,this.materials.canopy,count*9);
  const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  let trunkIndex=0,branchIndex=0,crownIndex=0,tries=0;
  while(trunkIndex<count&&tries<count*12){
   tries++;
   const x=this.rng.range(-this.map.size.width*.5+1.2,this.map.size.width*.5-1.2),z=this.rng.range(-this.map.size.depth*.5+1.2,this.map.size.depth*.5-1.2);
   if(this.nearAnyPath(x,z,2.2)||this.nearSlot(x,z,1.6))continue;
   const y=this.heightAt(x,z),scale=this.rng.range(.72,1.42),yaw=this.rng.range(0,Math.PI*2);
   dummy.position.set(x,y+1.35*scale,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();trunks.setMatrixAt(trunkIndex++,dummy.matrix);
   const trunkColor=new THREE.Color().setHSL(.075+this.rng.range(-.018,.018),.28+this.rng.range(0,.1),.27+this.rng.range(0,.1));trunks.setColorAt(trunkIndex-1,trunkColor);
   for(let b=0;b<3;b++){
    const a=yaw+b*Math.PI*2/3,dir=new THREE.Vector3(Math.cos(a)*.62,.78,Math.sin(a)*.62).normalize();
    dummy.position.set(x+Math.cos(a)*.38*scale,y+2.02*scale,z+Math.sin(a)*.38*scale);
    dummy.quaternion.setFromUnitVectors(up,dir);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();branches.setMatrixAt(branchIndex++,dummy.matrix);
   }
   for(let leaf=0;leaf<9;leaf++){
    const a=yaw+leaf*2.399963,ring=this.rng.range(.22,1.0),height=this.rng.range(2.55,3.95);
    dummy.position.set(x+Math.cos(a)*ring*scale,y+height*scale,z+Math.sin(a)*ring*scale);
    dummy.rotation.set(this.rng.range(-.22,.22),a+this.rng.range(-.35,.35),this.rng.range(-.22,.22));
    const size=this.rng.range(.88,1.38)*scale;dummy.scale.set(size*1.18,size*.92,size*1.08);dummy.updateMatrix();crowns.setMatrixAt(crownIndex,dummy.matrix);
    const tint=new THREE.Color().setHSL(.30+this.rng.range(-.035,.035),.34+this.rng.range(0,.18),.29+this.rng.range(0,.18));crowns.setColorAt(crownIndex++,tint);
   }
  }
  trunks.count=trunkIndex;branches.count=branchIndex;crowns.count=crownIndex;
  for(const inst of [trunks,branches,crowns]){inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true;inst.frustumCulled=false;inst.castShadow=inst===trunks;inst.receiveShadow=inst===trunks;this.groups.decor.add(inst)}
 }
 makeTree(x,z,s){
  const y=this.heightAt(x,z),tree=new THREE.Group();tree.position.set(x,y,z);tree.scale.setScalar(s);this.groups.decor.add(tree);
  const trunk=mesh(new THREE.CylinderGeometry(.18,.36,2.8,9),this.materials.bark,tree,[0,1.35,0]);trunk.rotation.z=this.rng.range(-.1,.1);
  for(let b=0;b<3;b++){let a=b*Math.PI*2/3,branch=mesh(new THREE.CylinderGeometry(.07,.16,1.5,7),this.materials.bark,tree,[Math.cos(a)*.42,2.05,Math.sin(a)*.42]);branch.rotation.z=Math.cos(a)*-.65;branch.rotation.x=Math.sin(a)*.65}
  const canopy=new THREE.Group();canopy.position.y=3.05;tree.add(canopy);
  for(let i=0;i<9;i++){let a=i*2.4,r=this.rng.range(.25,1.05),leaf=mesh(new THREE.IcosahedronGeometry(this.rng.range(.55,.9),1),this.materials.canopy,canopy,[Math.cos(a)*r,this.rng.range(-.15,1.15),Math.sin(a)*r]);leaf.scale.set(1.15,.8,.95);leaf.rotation.set(this.rng.range(-.2,.2),a,this.rng.range(-.2,.2));this.animated.push({object:leaf,kind:'sway',phase:this.rng.range(0,6),base:leaf.rotation.z})}
  this.animated.push({object:canopy,kind:'canopy',phase:this.rng.range(0,6),base:canopy.rotation.z});
 }
 makeInstancedDecor(kind,count){
  if(!count)return;let geo,mat;
  if(kind==='rock'){geo=new THREE.DodecahedronGeometry(.43,1);mat=this.materials.stone}
  else if(kind==='fern'){geo=new THREE.ConeGeometry(.11,.85,5);mat=this.materials.leaves}
  else if(kind==='mushroom'){geo=new THREE.ConeGeometry(.22,.16,10);mat=this.glowMaterial(0xc47c87,0x713d50)}
  else{geo=new THREE.SphereGeometry(.055,7,6);mat=this.glowMaterial(0xe9d49b,0x8a6f28)}
  const inst=new THREE.InstancedMesh(geo,mat,count),dummy=new THREE.Object3D();let i=0,tries=0;
  while(i<count&&tries<count*8){tries++;const x=this.rng.range(-this.map.size.width*.5+1.2,this.map.size.width*.5-1.2),z=this.rng.range(-this.map.size.depth*.5+1.2,this.map.size.depth*.5-1.2);if(this.nearAnyPath(x,z,.8)||this.nearSlot(x,z,.7))continue;const y=this.heightAt(x,z),s=kind==='rock'?this.rng.range(.8,1.75):this.rng.range(.55,1.6);dummy.position.set(x,y+(kind==='fern'?.25:kind==='rock'?.17:kind==='mushroom'?.1:.06),z);dummy.rotation.set(this.rng.range(-.2,.2),this.rng.range(0,6),this.rng.range(-.2,.2));dummy.scale.set(s,kind==='fern'?s*1.6:s,s);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);if(kind==='flower'){const col=new THREE.Color(this.rng.pick([0xe8d18d,0xc9a7dd,0xb8dfae]));inst.setColorAt(i,col)}else if(kind==='rock'){const col=new THREE.Color(this.rng.pick([0x9ba98f,0x778b7b,0x66776b,0xaaa98b]));inst.setColorAt(i,col)}i++}
  inst.count=i;inst.instanceMatrix.needsUpdate=true;inst.castShadow=kind==='rock';inst.receiveShadow=false;this.groups.decor.add(inst)
 }
 buildLanterns(){
  for(let i=0;i<(this.map.decor.lanterns||8);i++){const x=this.rng.range(-this.map.size.width*.5+1,this.map.size.width*.5-1),z=this.rng.range(-this.map.size.depth*.5+1,this.map.size.depth*.5-1);if(!this.nearAnyPath(x,z,1.2))continue;const y=this.heightAt(x,z),g=new THREE.Group();g.position.set(x,y,z);this.groups.decor.add(g);mesh(new THREE.CylinderGeometry(.05,.1,1.15,7),this.materials.bark,g,[0,.57,0]);const orb=mesh(new THREE.IcosahedronGeometry(.16,1),this.glowMaterial(0xffdfa0,0xe6a84e),g,[0,1.3,0]);if(this.lights.length<(this.q.maxDynamicLights||2)){const l=new THREE.PointLight(0xffca79,1.45,3);l.position.copy(orb.position);g.add(l);this.lights.push(l)}}
 }
 buildLightShafts(){
  const count=this.q.lightShaftCount||3,geo=new THREE.CylinderGeometry(.38,.95,10,9,1,true);
  const mat=new THREE.MeshBasicMaterial({color:0xe4e9ba,transparent:true,opacity:.045,depthWrite:false,side:THREE.DoubleSide});
  const shafts=new THREE.InstancedMesh(geo,mat,count),dummy=new THREE.Object3D();
  for(let i=0;i<count;i++){const x=this.rng.range(-12,12),z=this.rng.range(-7,7);dummy.position.set(x,5,z);dummy.rotation.set(this.rng.range(-.08,.08),this.rng.range(0,6),this.rng.range(-.08,.08));dummy.scale.setScalar(this.rng.range(.75,1.3));dummy.updateMatrix();shafts.setMatrixAt(i,dummy.matrix)}
  shafts.instanceMatrix.needsUpdate=true;shafts.castShadow=false;this.groups.decor.add(shafts);this.animated.push({object:shafts,kind:'beam',phase:0});
 }
 update(dt,time){
  const wind=this.materials.leaves.userData.windShader;if(wind)wind.uniforms.uVeilWind.value=time*.001;
  for(let i=0;i<this.animated.length;i++){const a=this.animated[i],o=a.object;
   if(a.kind==='sway')o.rotation.z=a.base+Math.sin(time*.0007+a.phase)*.055;
   else if(a.kind==='canopy')o.rotation.z=Math.sin(time*.00045+a.phase)*.025;
   else if(a.kind==='heart')o.scale.setScalar(1+Math.sin(time*.002)*.045);
   else if(a.kind==='orbit'){o.rotation.y+=dt*a.speed;o.rotation.x+=dt*a.speed*.3}
   else if(a.kind==='beam')o.material.opacity=.03+Math.sin(time*.0005+a.phase)*.012;
   else if(a.kind==='beacon')o.rotation.y+=dt*.7;
  }
  for(let i=0;i<this.water.length;i++){const m=this.water[i];if(m.material.normalMap)m.material.normalMap.offset.x=(time*.000018)*(i?1:-1);m.position.y=Math.sin(time*.001+i)*.012}
  if(this.openWater){if(this.openWater.material.normalMap)this.openWater.material.normalMap.offset.x=time*.000009;this.openWater.position.y=-4.35+Math.sin(time*.00045)*.018}
 }
 dispose(){
  this.scene.remove(this.root);
  const geometries=new Set(),materials=new Set();
  this.root.traverse(o=>{
   if(o.geometry)geometries.add(o.geometry);
   if(o.material){if(Array.isArray(o.material))for(const material of o.material)materials.add(material);else materials.add(o.material)}
  });
  for(const geometry of geometries)geometry.dispose();
  for(const material of materials)material.dispose();
 }
}