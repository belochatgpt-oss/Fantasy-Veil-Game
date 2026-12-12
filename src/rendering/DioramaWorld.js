import * as THREE from 'three';
import {SeededRandom} from '../core/SeededRandom.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function mesh(geo,mat,parent,pos){const m=new THREE.Mesh(geo,mat);m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
export class DioramaWorld{
 constructor(scene,map,textures,quality,events){this.scene=scene;this.root=new THREE.Group();this.root.name='DioramaWorldRoot';scene.add(this.root);this.map=map;this.tx=textures;this.q=quality;this.events=events;this.rng=new SeededRandom(map.id.length*812+map.chapter*93);this.slots=[];this.slotHitObjects=[];this.animated=[];this.lights=[];this.pathCurves=[];this.water=[];this.groups={decor:new THREE.Group(),paths:new THREE.Group(),slots:new THREE.Group(),heart:new THREE.Group()};Object.values(this.groups).forEach(g=>this.root.add(g));this.materials=this.makeMaterials()}
 makeMaterials(){return{
  grass:this.tx.material('grass',{roughness:.95}),
  dirt:this.tx.material('dirt',{roughness:.98}),
  stone:this.tx.material('stone',{roughness:.8,clearcoat:.15}),
  bark:this.tx.material('bark',{roughness:.88}),
  leaves:this.tx.material('leaves',{roughness:.72,clearcoat:.18,wind:true}),
  gold:this.tx.material('gold',{roughness:.24,metalness:.72,clearcoat:.8}),
  crystal:this.tx.material('crystal',{roughness:.16,metalness:.12,clearcoat:1,emissive:0x8b65dd,emissiveIntensity:.5}),
  water:this.tx.material('water',{roughness:.12,metalness:.2,clearcoat:1})
 }}
 heightAt(x,z){const a=Math.sin(x*.48+this.map.chapter)*.16,b=Math.cos(z*.58)*.13,c=Math.sin((x+z)*.31)*.12;const edge=Math.max(Math.abs(x)/(this.map.size.width*.5),Math.abs(z)/(this.map.size.depth*.5));return .15+a+b+c-Math.max(0,edge-.55)*.6}
 build(){
  this.buildIsland();this.buildTerrain();this.buildPaths();this.buildWater();this.buildSlots();this.buildHeartroot();this.buildRuins();this.buildFlora();this.buildLanterns();this.buildLightShafts();return this
 }
 buildIsland(){
  const w=this.map.size.width,d=this.map.size.depth,h=this.map.size.height;
  const base=mesh(new THREE.BoxGeometry(w+.42,h,d+.42),new THREE.MeshStandardMaterial({color:0x3b4d3d,roughness:1}),this.root,[0,-h*.5-.05,0]);
  base.receiveShadow=true;
  const bands=this.map.terrain.cliffLayers||['#425744','#594936','#34483c'];
  bands.forEach((color,i)=>{const bh=h/(bands.length+1),y=-h+bh*(i+.55);const mat=new THREE.MeshStandardMaterial({color,roughness:.95});for(const [x,z,sx,sz] of [[0,-d/2,w+.38,.28],[0,d/2,w+.38,.28],[-w/2,0,.28,d+.38],[w/2,0,.28,d+.38]]){let b=mesh(new THREE.BoxGeometry(sx,bh*.98,sz),mat,this.root,[x,y,z]);b.castShadow=true}});
  for(let i=0;i<40;i++){const x=this.rng.range(-w/2,w/2),z=this.rng.pick([-d/2-.06,d/2+.06]),r=this.rng.range(.2,.65),rock=mesh(new THREE.DodecahedronGeometry(r,0),this.materials.stone,this.root,[x,-h+this.rng.range(-.1,.8),z]);rock.rotation.set(this.rng.range(-.5,.5),this.rng.range(0,6),this.rng.range(-.5,.5))}
  const rim=mesh(new THREE.BoxGeometry(w+.6,.16,d+.6),this.materials.grass,this.root,[0,.02,0]);rim.receiveShadow=true;
  this.buildUnderRoots();
 }
 buildUnderRoots(){
  for(let i=0;i<22;i++){const x=this.rng.range(-this.map.size.width*.48,this.map.size.width*.48),z=this.rng.pick([-this.map.size.depth/2-.18,this.map.size.depth/2+.18]),len=this.rng.range(.8,2.7);const root=mesh(new THREE.CylinderGeometry(.025,.12,len,7),this.materials.bark,this.root,[x,-1.5,z]);root.rotation.z=this.rng.range(-.9,.9);root.rotation.x=this.rng.range(-.5,.5)}
 }
 buildTerrain(){
  const w=this.map.size.width,d=this.map.size.depth,seg=this.q.terrainSegments;
  const geo=new THREE.PlaneGeometry(w,d,seg,Math.max(32,Math.floor(seg*d/w)));geo.rotateX(-Math.PI/2);
  const pos=geo.attributes.position;for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,this.heightAt(x,z))}
  geo.computeVertexNormals();const top=new THREE.Mesh(geo,this.materials.grass);top.receiveShadow=true;top.castShadow=true;this.root.add(top);

  const soil=mesh(new THREE.BoxGeometry(w+.06,.18,d+.06),this.materials.dirt,this.root,[0,-.16,0]);soil.scale.y=.3;soil.visible=false;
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
   const width=path.lane==='air'?.48:1.55;
   for(let i=0;i<samples.length;i++){
    const p=samples[i],t=curve.getTangent(i/(samples.length-1)),side=V(-t.z,0,t.x).normalize();
    for(const sign of [-1,1]){const q=p.clone().addScaledVector(side,sign*width);positions.push(q.x,q.y-(path.lane==='air'?0.015:.13),q.z);uv.push(i/8,sign>0?1:0)}
   }
   for(let i=0;i<samples.length-1;i++){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2)}
   const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
   const road=new THREE.Mesh(geometry,path.lane==='air'?airMat:roadMat);road.receiveShadow=true;this.groups.paths.add(road);
   if(path.lane==='ground'){
    for(const sign of [-1,1]){
     const bankPoints=samples.map((p,i)=>{const t=curve.getTangent(i/(samples.length-1)),side=V(-t.z,0,t.x).normalize();return p.clone().addScaledVector(side,sign*width*1.04).add(V(0,.055,0))});
     const bankCurve=new THREE.CatmullRomCurve3(bankPoints,false,'catmullrom',.25);
     const bank=new THREE.TubeGeometry(bankCurve,150,.105,7,false);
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
  const mat=this.materials.water.clone();mat.transparent=true;mat.opacity=.86;mat.side=THREE.DoubleSide;
  const configs=[{x:this.map.size.width/2-.12,z:0,w:.6,d:this.map.size.depth*.98},{x:0,z:this.map.size.depth/2-.08,w:this.map.size.width*.9,d:.45}];
  configs.forEach(c=>{const g=new THREE.PlaneGeometry(c.w,c.d,28,28);g.rotateX(-Math.PI/2);const m=new THREE.Mesh(g,mat);m.position.set(c.x,-.06,c.z);m.receiveShadow=true;this.root.add(m);this.water.push(m)});
  const foam=new THREE.MeshStandardMaterial({color:0xc1e4ca,transparent:true,opacity:.22,roughness:.2});for(let i=0;i<35;i++){const x=this.rng.range(-13,13),z=this.rng.range(-8,8);if(Math.abs(x)>13||Math.abs(z)>8)continue;const f=mesh(new THREE.TorusGeometry(this.rng.range(.08,.22),.015,4,10),foam,this.root,[x,.03,z]);f.rotation.x=Math.PI/2;this.animated.push({object:f,kind:'foam',phase:this.rng.range(0,6)})}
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
  const trunk=mesh(new THREE.CylinderGeometry(.38,.9,2.3,10),this.materials.bark,group,[12.8,y+1,2.4]);trunk.rotation.z=-.18;
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9,root=mesh(new THREE.CylinderGeometry(.05,.2,1.8,7),this.materials.bark,group,[12.8+Math.cos(a)*.75,y+.2,2.4+Math.sin(a)*.75]);root.rotation.z=Math.cos(a)*.8;root.rotation.x=Math.sin(a)*.8}
  const coreMat=new THREE.MeshPhysicalMaterial({color:0x9de8ba,emissive:0x36c978,emissiveIntensity:2,roughness:.15,metalness:.1,transmission:.22,thickness:.6});
  const core=mesh(new THREE.IcosahedronGeometry(.75,2),coreMat,group,[12.8,y+2.55,2.4]);this.animated.push({object:core,kind:'heart',phase:0});
  for(let i=0;i<3;i++){const r=new THREE.Mesh(new THREE.TorusGeometry(1.05+i*.22,.025,8,64),new THREE.MeshStandardMaterial({color:0xe7ce8c,emissive:0xb98740,emissiveIntensity:.8,metalness:.75,roughness:.25}));r.position.set(12.8,y+2.55,2.4);r.rotation.set(.8+i*.3,.4+i,.5);group.add(r);this.animated.push({object:r,kind:'orbit',speed:.25+i*.12,phase:i})}
  const light=new THREE.PointLight(0x7ce0a4,12,12,2);light.position.set(12.8,y+3.1,2.4);group.add(light);this.lights.push(light);
 }
 buildRuins(){
  const count=this.map.decor.ruins||6;for(let i=0;i<count;i++){const x=this.rng.range(-13,13),z=this.rng.range(-8,8);if(this.nearAnyPath(x,z,2.5)||this.nearSlot(x,z,1.8))continue;const y=this.heightAt(x,z),g=new THREE.Group();g.position.set(x,y,z);this.groups.decor.add(g);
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
  this.makeInstancedDecor('rock',Math.floor(70*density));this.makeInstancedDecor('fern',Math.floor((this.map.decor.ferns||80)*density));this.makeInstancedDecor('mushroom',Math.floor((this.map.decor.mushrooms||30)*density));this.makeInstancedDecor('flower',Math.floor((this.map.decor.flowers||160)*density));
  // Clustered floating pollen motes
  const pollenGeo=new THREE.SphereGeometry(.025,6,6),pollenMat=new THREE.MeshBasicMaterial({color:0xe5e8a4,transparent:true,opacity:.7});const motes=new THREE.InstancedMesh(pollenGeo,pollenMat,150),dummy=new THREE.Object3D();this.pollen=motes;for(let i=0;i<150;i++){dummy.position.set(this.rng.range(-14,14),this.rng.range(.3,4),this.rng.range(-8,8));dummy.scale.setScalar(this.rng.range(.5,2));dummy.updateMatrix();motes.setMatrixAt(i,dummy.matrix)}this.groups.decor.add(motes);
 }
 makeInstancedTrees(count){
  if(!count)return;
  const trunkGeo=new THREE.CylinderGeometry(.18,.36,2.8,10,2);
  const branchGeo=new THREE.CylinderGeometry(.065,.16,1.55,8,2);
  const canopyGeo=new THREE.IcosahedronGeometry(.72,2);
  const trunks=new THREE.InstancedMesh(trunkGeo,this.materials.bark,count);
  const branches=new THREE.InstancedMesh(branchGeo,this.materials.bark,count*3);
  const crowns=new THREE.InstancedMesh(canopyGeo,this.materials.leaves,count*9);
  const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  let trunkIndex=0,branchIndex=0,crownIndex=0,tries=0;
  while(trunkIndex<count&&tries<count*12){
   tries++;
   const x=this.rng.range(-14,14),z=this.rng.range(-8.5,8.5);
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
    const a=yaw+leaf*2.399963,ring=this.rng.range(.22,1.0),height=this.rng.range(2.65,3.75);
    dummy.position.set(x+Math.cos(a)*ring*scale,y+height*scale,z+Math.sin(a)*ring*scale);
    dummy.rotation.set(this.rng.range(-.22,.22),a+this.rng.range(-.35,.35),this.rng.range(-.22,.22));
    const size=this.rng.range(.68,1.18)*scale;dummy.scale.set(size*1.15,size*.82,size*.96);dummy.updateMatrix();crowns.setMatrixAt(crownIndex,dummy.matrix);
    const tint=new THREE.Color().setHSL(.30+this.rng.range(-.035,.035),.34+this.rng.range(0,.18),.29+this.rng.range(0,.18));crowns.setColorAt(crownIndex++,tint);
   }
  }
  trunks.count=trunkIndex;branches.count=branchIndex;crowns.count=crownIndex;
  for(const inst of [trunks,branches,crowns]){inst.instanceMatrix.needsUpdate=true;if(inst.instanceColor)inst.instanceColor.needsUpdate=true;inst.castShadow=true;inst.receiveShadow=true;this.groups.decor.add(inst)}
 }
 makeTree(x,z,s){
  const y=this.heightAt(x,z),tree=new THREE.Group();tree.position.set(x,y,z);tree.scale.setScalar(s);this.groups.decor.add(tree);
  const trunk=mesh(new THREE.CylinderGeometry(.18,.36,2.8,9),this.materials.bark,tree,[0,1.35,0]);trunk.rotation.z=this.rng.range(-.1,.1);
  for(let b=0;b<3;b++){let a=b*Math.PI*2/3,branch=mesh(new THREE.CylinderGeometry(.07,.16,1.5,7),this.materials.bark,tree,[Math.cos(a)*.42,2.05,Math.sin(a)*.42]);branch.rotation.z=Math.cos(a)*-.65;branch.rotation.x=Math.sin(a)*.65}
  const canopy=new THREE.Group();canopy.position.y=3.05;tree.add(canopy);
  for(let i=0;i<9;i++){let a=i*2.4,r=this.rng.range(.25,1.05),leaf=mesh(new THREE.IcosahedronGeometry(this.rng.range(.55,.9),1),this.materials.leaves,canopy,[Math.cos(a)*r,this.rng.range(-.15,1.15),Math.sin(a)*r]);leaf.scale.set(1.15,.8,.95);leaf.rotation.set(this.rng.range(-.2,.2),a,this.rng.range(-.2,.2));this.animated.push({object:leaf,kind:'sway',phase:this.rng.range(0,6),base:leaf.rotation.z})}
  this.animated.push({object:canopy,kind:'canopy',phase:this.rng.range(0,6),base:canopy.rotation.z});
 }
 makeInstancedDecor(kind,count){
  if(!count)return;let geo,mat;
  if(kind==='rock'){geo=new THREE.DodecahedronGeometry(.3,0);mat=this.materials.stone}
  else if(kind==='fern'){geo=new THREE.ConeGeometry(.11,.85,5);mat=this.materials.leaves}
  else if(kind==='mushroom'){geo=new THREE.ConeGeometry(.22,.16,10);mat=this.glowMaterial(0xc47c87,0x713d50)}
  else{geo=new THREE.SphereGeometry(.055,7,6);mat=this.glowMaterial(0xe9d49b,0x8a6f28)}
  const inst=new THREE.InstancedMesh(geo,mat,count),dummy=new THREE.Object3D();let i=0,tries=0;
  while(i<count&&tries<count*8){tries++;const x=this.rng.range(-14,14),z=this.rng.range(-8.5,8.5);if(this.nearAnyPath(x,z,.8)||this.nearSlot(x,z,.7))continue;const y=this.heightAt(x,z),s=this.rng.range(.55,1.6);dummy.position.set(x,y+(kind==='fern'?.25:kind==='rock'?.1:kind==='mushroom'?.1:.06),z);dummy.rotation.set(this.rng.range(-.2,.2),this.rng.range(0,6),this.rng.range(-.2,.2));dummy.scale.set(s,kind==='fern'?s*1.6:s,s);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);if(kind==='flower'){const col=new THREE.Color(this.rng.pick([0xe8d18d,0xc9a7dd,0xb8dfae]));inst.setColorAt(i,col)}i++}
  inst.count=i;inst.instanceMatrix.needsUpdate=true;inst.castShadow=kind==='rock';inst.receiveShadow=true;this.groups.decor.add(inst)
 }
 buildLanterns(){
  for(let i=0;i<(this.map.decor.lanterns||8);i++){const x=this.rng.range(-13,13),z=this.rng.range(-8,8);if(!this.nearAnyPath(x,z,1.2))continue;const y=this.heightAt(x,z),g=new THREE.Group();g.position.set(x,y,z);this.groups.decor.add(g);mesh(new THREE.CylinderGeometry(.05,.1,1.15,7),this.materials.bark,g,[0,.57,0]);const orb=mesh(new THREE.IcosahedronGeometry(.16,1),this.glowMaterial(0xffdfa0,0xe6a84e),g,[0,1.3,0]);const l=new THREE.PointLight(0xffca79,2.4,4);l.position.copy(orb.position);g.add(l);this.lights.push(l)}
 }
 buildLightShafts(){
  for(let i=0;i<7;i++){let x=this.rng.range(-12,12),z=this.rng.range(-7,7);const beam=new THREE.Mesh(new THREE.CylinderGeometry(.45,1.15,10,12,1,true),new THREE.MeshBasicMaterial({color:0xe4e9ba,transparent:true,opacity:.055,depthWrite:false,side:THREE.DoubleSide}));beam.position.set(x,5,z);this.groups.decor.add(beam);this.animated.push({object:beam,kind:'beam',phase:this.rng.range(0,6)})}
 }
 update(dt,time){const wind=this.materials.leaves.userData.windShader;if(wind)wind.uniforms.uVeilWind.value=time*.001;this.animated.forEach(a=>{if(a.kind==='sway')a.object.rotation.z=a.base+Math.sin(time*.0007+a.phase)*.055;if(a.kind==='canopy')a.object.rotation.z=Math.sin(time*.00045+a.phase)*.025;if(a.kind==='heart')a.object.scale.setScalar(1+Math.sin(time*.002)*.045);if(a.kind==='orbit'){a.object.rotation.y+=dt*a.speed;a.object.rotation.x+=dt*a.speed*.3}if(a.kind==='foam')a.object.scale.setScalar(.8+Math.sin(time*.002+a.phase)*.2);if(a.kind==='beam')a.object.material.opacity=.035+Math.sin(time*.0005+a.phase)*.02;if(a.kind==='beacon')a.object.rotation.y+=dt*.7});
  this.water.forEach((m,i)=>{m.material.normalMap.offset.x=(time*.000025)*(i?1:-1);m.position.y=-.065+Math.sin(time*.001+i)*.025});
 }
 dispose(){this.scene.remove(this.root);this.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}})}
}