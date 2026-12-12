import * as THREE from 'three';
const box=(g,m,p,s)=>{const o=new THREE.Mesh(g,m);o.position.set(...p);o.scale.set(...s);o.castShadow=true;o.receiveShadow=true;return o};
export class WardFactory{
 constructor(textures,scene){this.tx=textures;this.scene=scene;this.materials={stone:this.tx.material('stone'),bark:this.tx.material('bark'),leaf:this.tx.material('leaves'),gold:this.tx.material('gold',{resolution:2048,metalness:.8,roughness:.22}),crystal:this.tx.material('crystal',{resolution:2048,roughness:.14,metalness:.12,emissive:0x6d42b7,emissiveIntensity:.9})}}
 create(def,position,slot){
  const root=new THREE.Group();root.position.copy(position);root.userData={kind:'ward',towerId:def.id,slot,level:1,branch:null,model:def.model};this.scene.add(root);
  const base=new THREE.Mesh(new THREE.CylinderGeometry(.62,.72,.28,10),this.materials.stone);base.position.y=.14;base.castShadow=true;base.receiveShadow=true;root.add(base);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(.48,.045,8,40),new THREE.MeshStandardMaterial({color:0xdac78c,metalness:.78,roughness:.24,emissive:0x70542b,emissiveIntensity:.4}));ring.rotation.x=Math.PI/2;ring.position.y=.31;root.add(ring);
  const body=new THREE.Group();body.position.y=.3;root.add(body);
  const coreMat=new THREE.MeshPhysicalMaterial({color:def.id==='sunwell'?0xffda8a:def.id==='aether'?0xc2aaff:0x9fddb0,emissive:def.id==='sunwell'?0xffa62d:def.id==='aether'?0x7959e9:0x348b52,emissiveIntensity:1.3,roughness:.18,metalness:.18,clearcoat:1});
  if(def.id==='verdant'||def.id==='bramble'){
   const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.23,.38,1.35,9),this.materials.bark);trunk.position.y=.8;trunk.castShadow=true;body.add(trunk);
   for(let i=0;i<5;i++){const a=i*Math.PI*2/5,curve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.45,0),new THREE.Vector3(Math.cos(a)*.3,.9,Math.sin(a)*.3),new THREE.Vector3(Math.cos(a)*.65,1.48,Math.sin(a)*.65)]);body.add(new THREE.Mesh(new THREE.TubeGeometry(curve,14,.065,5,false),this.materials.bark))}
   const canopy=new THREE.Group();canopy.position.y=1.45;body.add(canopy);for(let i=0;i<8;i++){const a=i*Math.PI*.72,leaf=new THREE.Mesh(new THREE.IcosahedronGeometry(.34+Math.random()*.13,1),this.materials.leaf);leaf.position.set(Math.cos(a)*.38,.2+Math.random()*.28,Math.sin(a)*.38);leaf.scale.set(1.2,.56,.8);canopy.add(leaf)}
   const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.23,1),coreMat);crystal.position.y=2.0;body.add(crystal);root.userData.sway=canopy;root.userData.core=crystal;
  }else if(def.id==='sunwell'||def.id==='emberbloom'){
   const column=new THREE.Mesh(new THREE.CylinderGeometry(.35,.48,1.15,10),this.materials.gold);column.position.y=.68;body.add(column);
   const bowl=new THREE.Mesh(new THREE.CylinderGeometry(.5,.25,.32,12,1,true),this.materials.gold);bowl.position.y=1.42;body.add(bowl);
   const sun=new THREE.Mesh(new THREE.SphereGeometry(.38,24,18),coreMat);sun.position.y=1.75;sun.scale.set(1,.7,1);body.add(sun);
   const disc=new THREE.Mesh(new THREE.TorusGeometry(.65,.045,8,48),this.materials.gold);disc.position.y=1.75;disc.rotation.x=.22;body.add(disc);
   for(let i=0;i<12;i++){const a=i*Math.PI/6,ray=new THREE.Mesh(new THREE.ConeGeometry(.06,.42,5),this.materials.gold);ray.position.set(Math.cos(a)*.67,1.75+Math.sin(a)*.67,0);ray.rotation.z=-a;body.add(ray)}
   root.userData.orbit=disc;root.userData.core=sun;
  }else if(def.id==='aether'||def.id==='moonwell'){
   const pedestal=new THREE.Mesh(new THREE.CylinderGeometry(.38,.58,.3,9),this.materials.stone);pedestal.position.y=.42;body.add(pedestal);
   const orb=new THREE.Mesh(def.id==='moonwell'?new THREE.SphereGeometry(.35,24,20):new THREE.OctahedronGeometry(.55,1),coreMat);orb.position.y=1.45;body.add(orb);
   const halo=new THREE.Mesh(new THREE.TorusGeometry(.82,.035,8,64),this.materials.gold);halo.position.y=1.4;halo.rotation.set(.7,.2,.3);body.add(halo);
   for(let i=0;i<4;i++){const shard=new THREE.Mesh(new THREE.OctahedronGeometry(.22,0),coreMat);shard.position.set(Math.cos(i*Math.PI/2)*.75,1.4+Math.sin(i*2)*.22,Math.sin(i*Math.PI/2)*.75);body.add(shard)}
   root.userData.orbit=halo;root.userData.core=orb;
  }else{
   const pillar=new THREE.Mesh(new THREE.CylinderGeometry(.3,.55,1.2,8),this.materials.stone);pillar.position.y=.85;body.add(pillar);const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.48,1),coreMat);crystal.position.y=1.75;body.add(crystal);root.userData.core=crystal;
  }
  root.userData.parts={base,ring,body};this.setTier(root,1);return root;
 }
 setTier(root,tier,branch=null){
  root.userData.level=tier;root.userData.branch=branch;
  const scale=tier===1?1:tier===2?1.12:1.26;root.userData.parts.body.scale.setScalar(scale);root.userData.parts.ring.scale.setScalar(1+(tier-1)*.16);
  root.userData.parts.ring.material.emissiveIntensity=.4+(tier-1)*.55;
  if(root.userData.core){root.userData.core.scale.setScalar(1+(tier-1)*.18);root.userData.core.material.emissiveIntensity=1.3+(tier-1)*.55}
  if(tier>=2&&!root.userData.crown){const g=new THREE.TorusGeometry(.72,.035,8,48),m=this.materials.gold;const crown=new THREE.Mesh(g,m);crown.rotation.x=Math.PI/2;crown.position.y=2.1;root.userData.parts.body.add(crown);root.userData.crown=crown}
  if(tier>=3&&!root.userData.tierThree){const halo=new THREE.Mesh(new THREE.TorusGeometry(1.02,.025,8,64),this.materials.crystal);halo.position.y=1.55;halo.rotation.set(1,.4,.2);root.userData.parts.body.add(halo);root.userData.tierThree=halo}
  root.userData.parts.body.traverse(o=>{if(o.isMesh)o.castShadow=true});
 }
 update(root,dt,time){if(root.userData.orbit)root.userData.orbit.rotation.y+=dt*(.65+root.userData.level*.2);if(root.userData.sway)root.userData.sway.rotation.z=Math.sin(time*.0013+root.id)*.07;if(root.userData.core)root.userData.core.position.y=(root.userData.model==='verdant'?2:1.45)+Math.sin(time*.002+root.id)*.07}
 remove(root){root.traverse(o=>{if(o.geometry&&o.geometry!==root.geometry)o.geometry.dispose?.()});this.scene.remove(root)}
}