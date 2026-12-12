import * as THREE from 'three';
import {ObjectPool} from '../core/ObjectPool.js';

export class EnemyFactory{
 constructor(scene,textureFactory,camera){
  this.scene=scene;this.tx=textureFactory;this.camera=camera;this.pools=new Map();this.active=[];
  this.materials={
   armor:this.tx.material('stone',{metalness:.35,roughness:.5}),
   wing:this.tx.material('leaves',{roughness:.26,clearcoat:.8})
  };
  this.healthGeometry=new THREE.PlaneGeometry(1,.13);
  this.healthBackMaterial=new THREE.MeshBasicMaterial({color:0x09120d,depthTest:false,depthWrite:false});
  this.healthFillMaterial=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,depthTest:false,depthWrite:false});
  this.healthBack=new THREE.InstancedMesh(this.healthGeometry,this.healthBackMaterial,256);
  this.healthFill=new THREE.InstancedMesh(this.healthGeometry,this.healthFillMaterial,256);
  this.healthBack.frustumCulled=false;this.healthFill.frustumCulled=false;
  this.healthBack.renderOrder=80;this.healthFill.renderOrder=81;
  this.scene.add(this.healthBack,this.healthFill);
  this.healthDummy=new THREE.Object3D();this.healthRight=new THREE.Vector3();this.healthColor=new THREE.Color();
 }
 create(def,scale=1){
  let pool=this.pools.get(def.id);
  if(!pool){pool=new ObjectPool(()=>this.buildModel(def,1),(group,data)=>{group.visible=true;group.scale.setScalar(data.scale||1);group.userData.elapsed=0;group.userData.healthRatio=1;group.userData.healthColorBand=-1},8);this.pools.set(def.id,pool)}
  const group=pool.acquire({scale});this.active.push(group);return group;
 }
 buildModel(def,scale=1){
  const g=new THREE.Group();g.userData={kind:'enemy',enemyId:def.id,elapsed:0,def,healthRatio:1,healthColorBand:-1};
  const c=def.id==='brute'||def.id==='miniBoss'||def.id==='boss'?0x71658b:def.id==='flyer'?0x8cc7c0:def.id==='healer'?0xc9d4c5:def.id==='shielder'?0x728795:def.id==='veiled'?0x4c3d68:0x8e75b7;
  const skin=this.tx.material(def.id==='veiled'||def.id==='boss'?'crystal':'leaves',{color:c,roughness:.5,metalness:.12,clearcoat:.4,emissive:def.id==='veiled'?0x3b2b69:0x17112b,emissiveIntensity:.45});
  const size=def.id==='boss'?1.6:def.id==='miniBoss'?1.3:def.id==='brute'?1.15:def.id==='swarmer'?.55:1;
  const core=new THREE.Mesh(def.id==='brute'||def.id==='boss'?new THREE.DodecahedronGeometry(.53,1):new THREE.IcosahedronGeometry(.4,1),skin);core.scale.set(.85,1.12,.8);core.position.y=.72*size;core.castShadow=true;g.add(core);g.userData.core=core;
  const eyes=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xffe6b6}));eyes.position.set(-.15,.8*size,.32);g.add(eyes);const eye2=eyes.clone();eye2.position.x=.15;g.add(eye2);
  if(['brute','shielder','miniBoss','boss'].includes(def.id)){const armor=new THREE.Mesh(new THREE.IcosahedronGeometry(.48*size,0),this.materials.armor);armor.scale.set(1.1,.52,.95);armor.position.y=.98*size;g.add(armor);g.userData.armor=armor}
  if(def.id==='flyer'||def.id==='boss'){
   g.userData.wings=[];
   for(const side of [-1,1]){const wing=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape().moveTo(0,0).lineTo(side*.95,.1).lineTo(side*.72,.62).lineTo(side*.18,.35).lineTo(0,0)),this.materials.wing);wing.position.set(side*.2,.65,0);wing.rotation.y=side*.28;g.add(wing);g.userData.wings.push(wing)}
  }
  if(def.id==='healer'){const halo=new THREE.Mesh(new THREE.TorusGeometry(.55,.035,8,32),new THREE.MeshBasicMaterial({color:0xc6efdb}));halo.position.y=1.3;halo.rotation.x=Math.PI/2;g.add(halo);g.userData.halo=halo}
  if(def.id==='splitter'){for(let i=0;i<4;i++){const shard=new THREE.Mesh(new THREE.TetrahedronGeometry(.17),skin);shard.position.set(Math.cos(i*1.57)*.5,.5,Math.sin(i*1.57)*.5);g.add(shard)}}
  if(def.id==='runner'){const fin=new THREE.Mesh(new THREE.ConeGeometry(.24,.65,5),skin);fin.position.set(0,1.05,-.35);fin.rotation.x=-.8;g.add(fin)}
  g.userData.healthOffset=1.95*size;g.scale.setScalar(scale*size);return g;
 }
 setHealth(group,ratio){group.userData.healthRatio=THREE.MathUtils.clamp(ratio,0,1)}
 updateHealthBars(){
  const count=Math.min(this.active.length,256),camera=this.camera,dummy=this.healthDummy;
  this.healthRight.set(1,0,0).applyQuaternion(camera.quaternion);
  let colorDirty=false;
  for(let i=0;i<count;i++){
   const group=this.active[i],u=group.userData,ratio=u.healthRatio??1;
   dummy.position.copy(group.position);dummy.position.y+=u.healthOffset*(group.scale.y||1)+.08;
   dummy.quaternion.copy(camera.quaternion);dummy.scale.set(group.visible?1.2:.0001,group.visible?.15:.0001,1);dummy.updateMatrix();this.healthBack.setMatrixAt(i,dummy.matrix);
   dummy.position.addScaledVector(this.healthRight,(ratio-1)*.6);
   dummy.scale.x=group.visible?1.14*Math.max(.001,ratio):.0001;dummy.updateMatrix();this.healthFill.setMatrixAt(i,dummy.matrix);
   const band=ratio>.55?2:ratio>.25?1:0;
   if(band!==u.healthColorBand){
    if(band===2)this.healthColor.setHex(0x8fdfa0);else if(band===1)this.healthColor.setHex(0xe7c87e);else this.healthColor.setHex(0xdd8b78);
    this.healthFill.setColorAt(i,this.healthColor);u.healthColorBand=band;colorDirty=true;
   }
  }
  this.healthBack.count=count;this.healthFill.count=count;
  if(count){this.healthBack.instanceMatrix.needsUpdate=true;this.healthFill.instanceMatrix.needsUpdate=true;if(colorDirty&&this.healthFill.instanceColor)this.healthFill.instanceColor.needsUpdate=true}
 }
 update(group,dt,time,walking=true){
  const u=group.userData;u.elapsed+=dt;const bob=Math.sin(time*.008+group.id)*.045;u.core.position.y=.72+bob;
  if(u.armor)u.armor.rotation.y+=dt*.25;if(u.halo)u.halo.rotation.z+=dt*.5;
  if(u.wings){for(let i=0;i<u.wings.length;i++)u.wings[i].rotation.z=Math.sin(time*.018+i)*.45}
 }
 dispose(group){
  const activeIndex=this.active.indexOf(group);if(activeIndex>=0)this.active.splice(activeIndex,1);
  const pool=this.pools.get(group.userData.enemyId);if(pool)pool.release(group);else group.visible=false;
 }
 clear(){
  for(const pool of this.pools.values()){
   pool.releaseAll();
   for(const group of pool.free){
    this.scene.remove(group);
    group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==this.materials.armor&&o.material!==this.materials.wing){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});
   }
   pool.free.length=0;
  }
  this.pools.clear();this.active.length=0;
  this.scene.remove(this.healthBack,this.healthFill);this.healthGeometry.dispose();this.healthBackMaterial.dispose();this.healthFillMaterial.dispose();
  this.materials.armor.dispose();this.materials.wing.dispose();
 }
}
