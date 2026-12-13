import * as THREE from 'three';
import {SeededRandom} from '../core/SeededRandom.js';
import {createMapDefinition,terrainHeightAt,SCALE,assertPathContinuity} from '../content/MapDefinition.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function mesh(geo,mat,parent,pos){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.castShadow=false;m.receiveShadow=false;parent.add(m);return m}
export class DioramaWorld{
 constructor(scene,map,textures,quality,events){this.scene=scene;this.root=new THREE.Group();this.root.name='DioramaWorldRoot';scene.add(this.root);this.map=map;this.definition=createMapDefinition(map);const continuity=assertPathContinuity(this.definition);if(!continuity.ok)throw new Error('Map '+map.id+' has discontinuous route samples: '+JSON.stringify(continuity.errors.slice(0,3)));this.tx=textures;this.q=quality;this.events=events;this.worldMargin=quality.worldMargin??36;this.terrainBuffer=quality.terrainBuffer??10;this.shellWidth=map.size.width+2*(this.worldMargin+this.terrainBuffer);this.shellDepth=map.size.depth+2*(this.worldMargin+this.terrainBuffer);this.rng=new SeededRandom(this.definition.seed);this.slots=[];this.slotHitObjects=[];this.animated=[];this.lights=[];this.pathCurves=[];this.water=[];this.groups={decor:new THREE.Group(),paths:new THREE.Group(),slots:new THREE.Group(),heart:new THREE.Group(),portal:new THREE.Group()};Object.values(this.groups).forEach(g=>this.root.add(g));this.materials=this.makeMaterials()}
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
 heightAt(x,z){return terrainHeightAt(this.map,x,z)}
 build(){
  this.buildSurroundings();this.buildIsland();this.buildTerrain();this.buildPaths();this.buildWater();this.buildSlots();this.buildSpawnPortal();this.buildHeartroot();this.buildRuins();this.buildFlora();this.buildLanterns();this.buildLightShafts();return this
 }
 buildSurroundings(){
  // The whole visible world is one continuous heightfield. There is no
  // separate ocean plane or floating island underlay.
  this.buildShellForest();
 }
 buildShellForest(){
  // Low-poly forest wall and mountain layers surround the playable zone.
  // The visible ground continues farther than the mathematically legal camera bounds.
  const count=Math.max(48,Math.floor(this.q.shellTreeCount||190));
  const trunkGeo=new THREE.CylinderGeometry(.42,.7,6.6,9,3);
  const crownGeo=new THREE.IcosahedronGeometry(1.28,2);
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
   const side=i%4,u=this.rng.range(-1,1),scale=this.rng.range(.9,1.55);
   let x=0,z=0;
   if(side===0){x=u*outerX;z=this.rng.pick([-1,1])*this.rng.range(innerZ,outerZ)}
   else if(side===1){z=u*outerZ;x=this.rng.pick([-1,1])*this.rng.range(innerX,outerX)}
   else if(side===2){x=this.rng.pick([-1,1])*this.rng.range(innerX,outerX);z=u*innerZ}
   else{z=this.rng.pick([-1,1])*this.rng.range(innerZ,outerZ);x=u*innerX}
   const y=this.heightAt(x,z);
   dummy.position.set(x,y+scale*3.25,z);dummy.rotation.set(0,this.rng.range(0,6),0);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();trunkBatch.setMatrixAt(i,dummy.matrix);
   color.setHSL(.075+this.rng.range(-.02,.02),.3,.25+this.rng.range(0,.08));trunkBatch.setColorAt(i,color);
   for(let j=0;j<4;j++){
    const angle=j*Math.PI*.5+this.rng.range(-.35,.35),radius=this.rng.range(.2,.55)*scale;
    dummy.position.set(x+Math.cos(angle)*radius,y+scale*(4.35+this.rng.range(0,1.55)),z+Math.sin(angle)*radius);
    dummy.rotation.set(this.rng.range(-.18,.18),angle,this.rng.range(-.18,.18));
    const crownScale=this.rng.range(.86,1.28)*scale;dummy.scale.set(crownScale,crownScale*.9,crownScale);dummy.updateMatrix();crownBatch.setMatrixAt(crowns,dummy.matrix);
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
  // Kept as a compatibility hook for older map loaders. The world has no slab.
 }
 buildUnderRoots(){
  for(let i=0;i<22;i++){const x=this.rng.range(-this.map.size.width*.48,this.map.size.width*.48),z=this.rng.pick([-this.map.size.depth/2-.18,this.map.size.depth/2+.18]),len=this.rng.range(.8,2.7);const root=mesh(new THREE.CylinderGeometry(.025,.12,len,7),this.materials.bark,this.root,[x,-1.5,z]);root.rotation.z=this.rng.range(-.9,.9);root.rotation.x=this.rng.range(-.5,.5)}
 }
 buildTerrain(){
  const w=this.shellWidth,d=this.shellDepth,seg=Math.max(144,this.q.terrainSegments||112);
  const geo=new THREE.PlaneGeometry(w,d,seg,Math.max(80,Math.floor(seg*d/w)));geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,colors=new Float32Array(pos.count*3),color=new THREE.Color();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),height=this.heightAt(x,z);
   pos.setY(i,height);
   const patch=Math.sin(x*.11+z*.07+this.definition.seed*.0001)*.5+Math.cos(z*.16-x*.09)*.5;
   const playable=Math.max(Math.abs(x)/(this.map.size.width*.5),Math.abs(z)/(this.map.size.depth*.5));
   const forest=THREE.MathUtils.smoothstep(playable,.72,1.5);
   const meadow=new THREE.Color('#5f9a4e'),floor=new THREE.Color('#3e6644'),sunlit=new THREE.Color('#91b95f');
   color.copy(meadow).lerp(floor,forest*.62).lerp(sunlit,Math.max(0,patch)*.16);
   color.multiplyScalar(THREE.MathUtils.clamp(.94+height*.045+patch*.045,.78,1.12));
   colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
  const terrainMat=this.materials.grass.clone();terrainMat.color.set(0xffffff);terrainMat.vertexColors=true;terrainMat.roughness=.96;terrainMat.side=THREE.DoubleSide;
  const top=new THREE.Mesh(geo,terrainMat);top.name='ContinuousMeadowHeightfield';top.receiveShadow=true;top.castShadow=false;top.frustumCulled=false;this.root.add(top);
 }
 pathPoint(x,z){return V(x,this.heightAt(x,z)+.08,z)}
 buildPaths(){
  this.pathCurves=this.definition.paths.map(path=>({id:path.id,lane:path.lane,height:path.height||0,curve:path.curve,definition:path}));
  const roadMaterial=this.materials.dirt.clone();roadMaterial.color.set(0xffffff);roadMaterial.vertexColors=true;roadMaterial.roughness=.96;roadMaterial.side=THREE.DoubleSide;
  const airMaterial=new THREE.MeshPhysicalMaterial({color:0x9b8bf0,emissive:0x6650ba,emissiveIntensity:.42,transparent:true,opacity:.54,roughness:.24,metalness:.18,clearcoat:1,side:THREE.DoubleSide,depthWrite:false});
  const across=[-.5,-.38,-.23,0,.23,.38,.5],roadColours=['#8b6946','#b28d5c','#d4b782','#c6a477','#d4b782','#b28d5c','#8b6946'];
  const addRibbon=(curve,width,lane,height=0,name='Route')=>{
   const samples=curve.getSpacedPoints(260),positions=[],uv=[],colors=[],indices=[];
   for(let i=0;i<samples.length;i++){
    const p=samples[i],t=curve.getTangentAt(i/260),side=V(-t.z,0,t.x).normalize();
    for(let j=0;j<across.length;j++){
     const f=across[j],q=p.clone().addScaledVector(side,f*width);
     let y=this.heightAt(q.x,q.z)+height;
     if(lane==='ground')y+=Math.abs(f)>.42?.105:Math.abs(f)>.28?.045:-.026;
     positions.push(q.x,y,q.z);uv.push(i/9,j/(across.length-1));
     const c=new THREE.Color(lane==='air'?'#9d8bea':roadColours[j]);colors.push(c.r,c.g,c.b);
    }
   }
   for(let i=0;i<samples.length-1;i++)for(let j=0;j<across.length-1;j++){
    const a=i*across.length+j,b=a+across.length;indices.push(a,b,a+1,b,b+1,a+1);
   }
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
   geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
   geometry.setIndex(indices);geometry.computeVertexNormals();
   const material=lane==='air'?airMaterial:roadMaterial;
   const ribbon=new THREE.Mesh(geometry,material);ribbon.name=name;ribbon.receiveShadow=true;ribbon.castShadow=false;ribbon.frustumCulled=false;ribbon.renderOrder=lane==='air'?5:2;this.groups.paths.add(ribbon);
   if(lane==='air'){
    const glow=new THREE.Mesh(new THREE.TubeGeometry(curve,220,.025,5,false),new THREE.MeshBasicMaterial({color:0xd7c8ff,transparent:true,opacity:.8}));
    glow.position.y=.025;glow.renderOrder=6;this.groups.paths.add(glow);
    for(const t of [.05,.25,.5,.75,.95]){
     const p=curve.getPointAt(t);p.y=this.heightAt(p.x,p.z)+height;
     const marker=mesh(new THREE.OctahedronGeometry(.17,1),new THREE.MeshStandardMaterial({color:0xe3d7ff,emissive:0x8c72e8,emissiveIntensity:1.05}),this.groups.paths,[p.x,p.y,p.z]);
     this.animated.push({object:marker,kind:'beacon',phase:t*6});
    }
   }
   return ribbon;
  };
  // Each route has its own branch. A shared junction/merge tail is drawn once.
  for(const segment of this.definition.roadSegments){
   addRibbon(segment.curve,segment.width||SCALE.pathWidth,segment.lane,segment.height||0,segment.id);
  }
  for(const junction of this.definition.junctions){
   const p=junction.points[junction.points.length-1],y=this.heightAt(p[0],p[1]);
   const marker=mesh(new THREE.DodecahedronGeometry(.48,1),this.materials.stone,this.groups.paths,[p[0],y+.25,p[1]]);
   marker.name='Junction marker '+junction.id;
   const glyph=mesh(new THREE.OctahedronGeometry(.2,1),this.glowMaterial(0xe4d49c,0x94732f),this.groups.paths,[p[0],y+.85,p[1]]);
   this.animated.push({object:glyph,kind:'beacon',phase:1.3});
  }
  // Small, seeded edge stones keep the road grounded without creating another lane.
  const stoneGeo=new THREE.DodecahedronGeometry(.14,0),stones=new THREE.InstancedMesh(stoneGeo,this.materials.stone,360),dummy=new THREE.Object3D();let n=0;
  for(const path of this.pathCurves.filter(p=>p.lane==='ground'))for(let i=0;i<60;i++){
   const t=this.rng.range(.03,.97),q=path.curve.getPointAt(t),tan=path.curve.getTangentAt(t),side=V(-tan.z,0,tan.x).normalize();
   const sign=this.rng.pick([-1,1]);dummy.position.copy(q).addScaledVector(side,sign*this.rng.range(1.7,2.35));
   dummy.position.y=this.heightAt(dummy.position.x,dummy.position.z)+.035;
   const scale=this.rng.range(.45,.95);dummy.scale.set(scale,this.rng.range(.35,.72),scale);dummy.rotation.set(0,this.rng.range(0,6),0);dummy.updateMatrix();stones.setMatrixAt(n++,dummy.matrix);
  }
  stones.count=n;stones.instanceMatrix.needsUpdate=true;stones.frustumCulled=false;this.groups.paths.add(stones);
 }
 buildWater(){
  const river=this.definition.river;if(!river)return;
  const samples=river.curve.getSpacedPoints(300),half=river.width*.5,positions=[],uv=[],colors=[],indices=[];
  const waterMaterial=new THREE.MeshPhysicalMaterial({color:0xffffff,vertexColors:true,roughness:.19,metalness:.12,clearcoat:1,clearcoatRoughness:.12,side:THREE.DoubleSide});
  for(let i=0;i<samples.length;i++){
   const p=samples[i],t=river.curve.getTangentAt(i/300),side=V(-t.z,0,t.x).normalize();
   for(const f of [-1,0,1]){
    const x=p.x+side.x*half*f,z=p.z+side.z*half*f,y=this.heightAt(x,z)-.24+Math.abs(f)*.08;
    positions.push(x,y,z);uv.push(i/18,(f+1)*.5);
    const c=new THREE.Color(f===0?'#246d78':f<0?'#4d9e9a':'#398b8d');colors.push(c.r,c.g,c.b);
   }
  }
  for(let i=0;i<samples.length-1;i++)for(let j=0;j<2;j++){const a=i*3+j,b=a+3;indices.push(a,b,a+1,b,b+1,a+1)}
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const water=new THREE.Mesh(geometry,waterMaterial);water.name='River · '+river.id;water.frustumCulled=false;water.receiveShadow=false;water.renderOrder=1;this.groups.paths.add(water);this.water.push(water);
  const bankMaterial=new THREE.MeshStandardMaterial({color:0x887b58,roughness:.92});
  for(const sign of [-1,1]){
   const points=samples.map((p,i)=>{const tangent=river.curve.getTangentAt(i/300),side=V(-tangent.z,0,tangent.x).normalize();return V(p.x+side.x*(half+.16)*sign,this.heightAt(p.x+side.x*(half+.16)*sign,p.z+side.z*(half+.16)*sign)+.02,p.z+side.z*(half+.16)*sign)});
   const bankCurve=new THREE.CatmullRomCurve3(points,false,'centripetal',.5);
   const bank=mesh(new THREE.TubeGeometry(bankCurve,220,.18,8,false),bankMaterial,this.groups.paths,[0,0,0]);bank.renderOrder=2;
   const foam=mesh(new THREE.TubeGeometry(bankCurve,220,.035,6,false),new THREE.MeshBasicMaterial({color:0xbfe4d3,transparent:true,opacity:.42}),this.groups.paths,[0,.06,0]);foam.renderOrder=3;
  }
  this.riverCurve=river.curve;
  for(const bridge of river.bridges||[])this.buildBridge(bridge);
  // Seeded lily pads are positioned on the bank water margin, not floating in the meadow.
  const padGeo=new THREE.CircleGeometry(.24,14),padMat=new THREE.MeshStandardMaterial({color:0x6eaa80,roughness:.75,side:THREE.DoubleSide}),pads=new THREE.InstancedMesh(padGeo,padMat,14),dummy=new THREE.Object3D();
  for(let i=0;i<14;i++){
   const p=river.curve.getPointAt(.07+i*.064),t=river.curve.getTangentAt(.07+i*.064),side=V(-t.z,0,t.x).normalize(),sign=i%2?1:-1;
   dummy.position.set(p.x+side.x*sign*(half-.4),this.heightAt(p.x,p.z)-.18,p.z+side.z*sign*(half-.4));dummy.rotation.x=-Math.PI/2;dummy.rotation.z=this.rng.range(0,6);dummy.scale.setScalar(this.rng.range(.65,1.35));dummy.updateMatrix();pads.setMatrixAt(i,dummy.matrix);
  }
  pads.instanceMatrix.needsUpdate=true;pads.frustumCulled=false;this.groups.paths.add(pads);
 }
 buildBridge(bridge){
  const route=this.definition.paths.find(p=>p.id===bridge.route);if(!route)return;
  const position=bridge.position||route.curve.getPointAt(.5).toArray().filter((_,i)=>i!==1),x=position[0],z=position[1];
  const tangent=route.curve.getTangentAt(.82),angle=-Math.atan2(tangent.z,tangent.x),group=new THREE.Group();
  group.position.set(x,this.heightAt(x,z)+.16,z);group.rotation.y=angle;this.groups.paths.add(group);
  const length=(this.definition.river?.width||4.8)+1.0,width=bridge.width||SCALE.bridgeWidth;
  mesh(new THREE.BoxGeometry(length,.24,width),this.materials.bark,group,[0,0,0]);
  const plankGeo=new THREE.BoxGeometry(length/12,.1,width*.94),planks=new THREE.InstancedMesh(plankGeo,this.materials.bark,12),dummy=new THREE.Object3D();
  for(let i=0;i<12;i++){dummy.position.set(-length*.46+i*length*.92/11,.17,0);dummy.scale.set(.94,1,1);dummy.updateMatrix();planks.setMatrixAt(i,dummy.matrix)}
  planks.instanceMatrix.needsUpdate=true;group.add(planks);
  const railMaterial=this.materials.stone,railY=.75;
  for(const side of [-1,1]){
   mesh(new THREE.BoxGeometry(length,.16,.16),railMaterial,group,[0,railY,side*width*.47]);
   for(let i=0;i<6;i++){mesh(new THREE.BoxGeometry(.14,.72,.14),railMaterial,group,[-length*.45+i*length*.18,.38,side*width*.47])}
  }
 }
 buildTerrain(){
  const w=this.shellWidth,d=this.shellDepth,seg=Math.max(144,this.q.terrainSegments||112);
  const geo=new THREE.PlaneGeometry(w,d,seg,Math.max(80,Math.floor(seg*d/w)));geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position,colors=new Float32Array(pos.count*3),color=new THREE.Color();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),height=this.heightAt(x,z);
   pos.setY(i,height);
   const patch=Math.sin(x*.11+z*.07+this.definition.seed*.0001)*.5+Math.cos(z*.16-x*.09)*.5;
   const playable=Math.max(Math.abs(x)/(this.map.size.width*.5),Math.abs(z)/(this.map.size.depth*.5));
   const forest=THREE.MathUtils.smoothstep(playable,.72,1.5);
   const meadow=new THREE.Color('#5f9a4e'),floor=new THREE.Color('#3e6644'),sunlit=new THREE.Color('#91b95f');
   color.copy(meadow).lerp(floor,forest*.62).lerp(sunlit,Math.max(0,patch)*.16);
   color.multiplyScalar(THREE.MathUtils.clamp(.94+height*.045+patch*.045,.78,1.12));
   colors[i*3]=color.r;colors[i*3+1]=color.g;colors[i*3+2]=color.b;
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
 }
 buildSlots(){
  this.map.buildSlots.forEach((data,index)=>{
   const [x,,z]=data.position,h=this.heightAt(x,z),group=new THREE.Group();group.position.set(x,h+.08,z);this.groups.slots.add(group);
   const base=mesh(new THREE.CylinderGeometry(1.04,1.2,.28,12),this.materials.stone,group,[0,0,0]);base.castShadow=true;base.receiveShadow=true;
   const outer=new THREE.Mesh(new THREE.TorusGeometry(.98,.075,10,64),this.glowMaterial(data.bonus==='sacred-stone'?0xf2d38b:0xa5dfad,data.bonus==='sacred-stone'?0x9c7533:0x367b4c));
   outer.rotation.x=Math.PI/2;outer.position.y=.17;group.add(outer);
   const inner=new THREE.Mesh(new THREE.TorusGeometry(.69,.025,8,64),new THREE.MeshStandardMaterial({color:0xdec98c,metalness:.7,roughness:.32}));
   inner.rotation.x=Math.PI/2;inner.position.y=.19;group.add(inner);
   const crystal=mesh(new THREE.OctahedronGeometry(.18,1),new THREE.MeshPhysicalMaterial({color:0xc4edce,emissive:0x69bb89,emissiveIntensity:.7,transparent:true,opacity:.88}),group,[0,.36,0]);
   group.userData={kind:'build-slot',slot:index,data,occupied:false,bonus:data.bonus,crystal,ring:outer};
   base.userData.slotGroup=group;outer.userData.slotGroup=group;inner.userData.slotGroup=group;crystal.userData.slotGroup=group;
   this.slotHitObjects.push(base,outer,inner,crystal);this.slots.push(group);
   this.animated.push({object:crystal,kind:'slot-crystal',phase:index});
  });
 }
 buildSpawnPortal(){
  const data=this.definition.spawnPortal,[x,,z]=data.position,h=this.heightAt(x,z),group=this.groups.portal;
  group.position.set(x,h,z);group.rotation.y=data.rotation||0;
  const stone=this.materials.stone,arch=new THREE.Group();group.add(arch);
  mesh(new THREE.BoxGeometry(.56,data.height*.74,.72),stone,arch,[-data.width*.42,data.height*.37,0]);
  mesh(new THREE.BoxGeometry(.56,data.height*.74,.72),stone,arch,[data.width*.42,data.height*.37,0]);
  mesh(new THREE.BoxGeometry(data.width+.8,.62,.85),stone,arch,[0,data.height*.78,0]);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(data.height*.34,.22,14,64),new THREE.MeshPhysicalMaterial({color:0x8bdcc0,emissive:0x347d73,emissiveIntensity:1.45,roughness:.18,metalness:.1,transmission:.25,thickness:.6}));
  ring.position.y=data.height*.39;arch.add(ring);ring.rotation.y=Math.PI/2;this.animated.push({object:ring,kind:'portal',phase:0});
  const glyph=mesh(new THREE.TorusGeometry(data.height*.27,.035,8,56),this.glowMaterial(0xe2d19b,0xb18a42),group,[0,data.height*.39,.08]);glyph.rotation.y=Math.PI/2;
  for(const side of [-1,1]){
   const banner=mesh(new THREE.BoxGeometry(.035,2.1,.9),new THREE.MeshStandardMaterial({color:side<0?0x4c8a69:0x9976bd,roughness:.8,side:THREE.DoubleSide}),group,[side*data.width*.57,data.height*.52,0]);
   this.animated.push({object:banner,kind:'sway',phase:side*.7,base:0});
  }
  this.portalPosition={x,y:h,z};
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
  const trunkGeo=new THREE.CylinderGeometry(.36,.62,5.2,12,3);
  const branchGeo=new THREE.CylinderGeometry(.1,.22,2.15,8,2);
  const canopyGeo=new THREE.IcosahedronGeometry(1.22,2);
  const trunks=new THREE.InstancedMesh(trunkGeo,this.materials.bark,count);
  const branches=new THREE.InstancedMesh(branchGeo,this.materials.bark,count*3);
  const crowns=new THREE.InstancedMesh(canopyGeo,this.materials.canopy,count*9);
  const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  let trunkIndex=0,branchIndex=0,crownIndex=0,tries=0;
  while(trunkIndex<count&&tries<count*12){
   tries++;
   const x=this.rng.range(-this.map.size.width*.5+1.2,this.map.size.width*.5-1.2),z=this.rng.range(-this.map.size.depth*.5+1.2,this.map.size.depth*.5-1.2);
   if(this.nearAnyPath(x,z,2.2)||this.nearSlot(x,z,1.6))continue;
   const y=this.heightAt(x,z),scale=this.rng.range(.92,1.4),yaw=this.rng.range(0,Math.PI*2);
   dummy.position.set(x,y+2.6*scale,z);dummy.rotation.set(0,yaw,0);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();trunks.setMatrixAt(trunkIndex++,dummy.matrix);
   const trunkColor=new THREE.Color().setHSL(.075+this.rng.range(-.018,.018),.28+this.rng.range(0,.1),.27+this.rng.range(0,.1));trunks.setColorAt(trunkIndex-1,trunkColor);
   for(let b=0;b<3;b++){
    const a=yaw+b*Math.PI*2/3,dir=new THREE.Vector3(Math.cos(a)*.62,.78,Math.sin(a)*.62).normalize();
    dummy.position.set(x+Math.cos(a)*.38*scale,y+3.55*scale,z+Math.sin(a)*.38*scale);
    dummy.quaternion.setFromUnitVectors(up,dir);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();branches.setMatrixAt(branchIndex++,dummy.matrix);
   }
   for(let leaf=0;leaf<9;leaf++){
    const a=yaw+leaf*2.399963,ring=this.rng.range(.22,1.0),height=this.rng.range(4.25,6.2);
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
   else if(a.kind==='portal')o.rotation.z+=dt*.28;
   else if(a.kind==='slot-crystal'){o.position.y=.36+Math.sin(time*.002+a.phase)*.035;o.rotation.y+=dt*.4}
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