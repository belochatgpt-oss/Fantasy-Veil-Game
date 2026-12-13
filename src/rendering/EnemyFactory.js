import * as THREE from 'three';
import {ObjectPool} from '../core/ObjectPool.js';

/**
 * Enemy simulation handles are lightweight Groups with no child meshes.
 * Visual parts are submitted through shared InstancedMesh batches, so the
 * draw-call count scales with enemy families and part types, not enemy count.
 */
export class EnemyFactory{
 constructor(scene,textureFactory,camera,options={}){
  this.scene=scene;this.tx=textureFactory;this.camera=camera;
  this.capacity=options.capacity||256;this.pools=new Map();this.active=[];
  this.typeConfigs=new Map();this.typeConfigList=[];this.batchMeshes=[];this.coreBatches=new Map();
  this.dummy=new THREE.Object3D();this.healthRight=new THREE.Vector3();this.healthColor=new THREE.Color();
  this.healthColorAtIndex=new Int8Array(this.capacity);this.healthColorAtIndex.fill(-1);

  this.materials={
   armor:this.tx.material('stone',{metalness:.35,roughness:.5}),
   wing:this.tx.material('leaves',{roughness:.26,clearcoat:.8,side:THREE.DoubleSide}),
   eye:new THREE.MeshBasicMaterial({color:0xffe6b6}),
   halo:new THREE.MeshBasicMaterial({color:0xc6efdb}),
   shard:this.tx.material('crystal',{roughness:.22,metalness:.12,emissive:0x513d8a,emissiveIntensity:.65}),
   fin:this.tx.material('crystal',{roughness:.35,metalness:.12,emissive:0x241642,emissiveIntensity:.2})
  };

  this.eyeGeometry=new THREE.SphereGeometry(.07,8,6);
  this.armorGeometry=new THREE.IcosahedronGeometry(.48,0);
  this.wingGeometry=new THREE.ShapeGeometry(new THREE.Shape().moveTo(0,0).lineTo(.95,.1).lineTo(.72,.62).lineTo(.18,.35).lineTo(0,0));
  this.haloGeometry=new THREE.TorusGeometry(.55,.035,7,24);
  this.shardGeometry=new THREE.TetrahedronGeometry(.17);
  this.finGeometry=new THREE.ConeGeometry(.24,.65,5);

  this.eyeBatch=this.makeBatch(this.eyeGeometry,this.materials.eye,this.capacity*2,'EnemyEyes');
  this.armorBatch=this.makeBatch(this.armorGeometry,this.materials.armor,this.capacity,'EnemyArmor');
  this.wingBatch=this.makeBatch(this.wingGeometry,this.materials.wing,this.capacity*2,'EnemyWings');
  this.haloBatch=this.makeBatch(this.haloGeometry,this.materials.halo,this.capacity,'EnemyHealerHalos');
  this.shardBatch=this.makeBatch(this.shardGeometry,this.materials.shard,this.capacity*4,'EnemySplitterShards');
  this.finBatch=this.makeBatch(this.finGeometry,this.materials.fin,this.capacity,'EnemyRunnerFins');
  this.spineGeometry=new THREE.ConeGeometry(.19,.72,6,1);
  this.spineBatch=this.makeBatch(this.spineGeometry,this.materials.armor,this.capacity*3,'EnemyDorsalSpines');

  this.healthGeometry=new THREE.PlaneGeometry(1,.13);
  this.healthBackMaterial=new THREE.MeshBasicMaterial({color:0x09120d,depthTest:false,depthWrite:false});
  this.healthFillMaterial=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,depthTest:false,depthWrite:false});
  this.healthBack=this.makeBatch(this.healthGeometry,this.healthBackMaterial,this.capacity,'EnemyHealthBack');
  this.healthFill=this.makeBatch(this.healthGeometry,this.healthFillMaterial,this.capacity,'EnemyHealthFill');
  this.healthBack.renderOrder=80;this.healthFill.renderOrder=81;
 }

 makeBatch(geometry,material,capacity,name){
  const mesh=new THREE.InstancedMesh(geometry,material,capacity);
  mesh.name=name;mesh.count=0;mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  this.scene.add(mesh);this.batchMeshes.push(mesh);return mesh;
 }

 ensureType(def){
  if(this.typeConfigs.has(def.id))return this.typeConfigs.get(def.id);
  const id=def.id;
  const size=id==='boss'?1.6:id==='miniBoss'?1.3:id==='brute'?1.15:id==='swarmer'?.55:1;
  const palette={
   wisp:{color:0xb8ead2,emissive:0x2a8c6b,glow:.62},
   swarmer:{color:0xb9e5a0,emissive:0x3c9b58,glow:.38},
   runner:{color:0xa88acb,emissive:0x53358b,glow:.42},
   brute:{color:0x82976b,emissive:0x314f32,glow:.34},
   flyer:{color:0x8ed8d0,emissive:0x277e89,glow:.5},
   healer:{color:0xe0e8b8,emissive:0x9b9b45,glow:.52},
   shielder:{color:0x96b8c6,emissive:0x426b83,glow:.42},
   splitter:{color:0xd4b4f0,emissive:0x7050a5,glow:.58},
   veiled:{color:0xa58ad6,emissive:0x5b3c99,glow:.72},
   miniBoss:{color:0x9986b8,emissive:0x62428d,glow:.52},
   boss:{color:0xc4a4d1,emissive:0x70408f,glow:.74}
  };
  const look=palette[id]||{color:0x9bcfa9,emissive:0x2d7550,glow:.35};
  const color=look.color;
  let geometry;
  if(id==='brute'||id==='boss'||id==='miniBoss')geometry=new THREE.DodecahedronGeometry(.53,1);
  else if(id==='swarmer')geometry=new THREE.OctahedronGeometry(.32,1);
  else if(id==='healer')geometry=new THREE.SphereGeometry(.39,10,8);
  else if(id==='runner')geometry=new THREE.TetrahedronGeometry(.42,1);
  else if(id==='shielder')geometry=new THREE.IcosahedronGeometry(.48,1);
  else if(id==='flyer')geometry=new THREE.OctahedronGeometry(.48,1);
  else geometry=new THREE.IcosahedronGeometry(.4,id==='veiled'?2:1);
  const material=new THREE.MeshPhysicalMaterial({
   color,roughness:id==='boss'||id==='veiled'?.28:.43,metalness:id==='boss'||id==='splitter'?.18:.06,
   clearcoat:.72,clearcoatRoughness:.28,emissive:look.emissive,emissiveIntensity:look.glow,
   sheen:.35,sheenColor:new THREE.Color(color).multiplyScalar(1.35),flatShading:false
  });
  const core=this.makeBatch(geometry,material,this.capacity,'EnemyCore_'+id);
  const config={
   id,size,core,
   armored:['brute','shielder','miniBoss','boss'].includes(id),
   flying:id==='flyer'||id==='boss',
   healer:id==='healer',
   splitter:id==='splitter',
   runner:id==='runner',
   count:0
  };
  this.typeConfigs.set(id,config);this.typeConfigList.push(config);this.coreBatches.set(id,core);return config;
 }

 buildHandle(def){
  const config=this.ensureType(def);
  const group=new THREE.Group();
  group.userData={
   kind:'enemy',enemyId:def.id,def,size:config.size,
   elapsed:0,bob:0,wingAngle:0,healthRatio:1
  };
  return group;
 }

 create(def,scale=1){
  const config=this.ensureType(def);
  let pool=this.pools.get(def.id);
  if(!pool){
   pool=new ObjectPool(
    ()=>this.buildHandle(def),
    (group,data)=>{
     group.visible=true;group.position.set(0,0,0);group.scale.setScalar(data.scale||1);
     const u=group.userData;u.elapsed=0;u.bob=0;u.wingAngle=0;u.healthRatio=1;
    },
    12
   );
   this.pools.set(def.id,pool);
  }
  const group=pool.acquire({scale});group.userData.activeIndex=this.active.length;this.active.push(group);return group;
 }

 setHealth(group,ratio){group.userData.healthRatio=THREE.MathUtils.clamp(ratio,0,1)}

 update(group,dt,time){
  const u=group.userData;u.elapsed+=dt;
  u.bob=Math.sin(time*.008+group.id*.37)*.045;
  u.wingAngle=Math.sin(time*.018+group.id*.71)*.45;
 }

 updateHealthBars(){
  const dummy=this.dummy,camera=this.camera;
  let eyeCount=0,armorCount=0,wingCount=0,haloCount=0,shardCount=0,finCount=0,spineCount=0,barCount=0,colorDirty=false;
  for(let typeIndex=0;typeIndex<this.typeConfigList.length;typeIndex++)this.typeConfigList[typeIndex].count=0;
  this.healthRight.set(1,0,0).applyQuaternion(camera.quaternion);

  for(let i=0;i<this.active.length&&i<this.capacity;i++){
   const group=this.active[i];if(!group.visible)continue;
   const u=group.userData,config=this.typeConfigs.get(u.enemyId);
   if(!config)continue;
   const position=group.position,scale=config.size*(group.scale.x||1),bob=u.bob||0;

   let index=config.count++;
   dummy.position.set(position.x,position.y+.72*scale+bob,position.z);
   dummy.rotation.set(Math.sin(u.elapsed*.7)*.025,u.elapsed*.22+group.id*.01,0);
   dummy.scale.set(.85*scale,1.12*scale,.8*scale);dummy.updateMatrix();
   config.core.setMatrixAt(index,dummy.matrix);

   for(let side=-1;side<=1;side+=2){
    dummy.position.set(position.x+side*.15*scale,position.y+.8*scale+bob,position.z+.32*scale);
    dummy.rotation.set(0,0,0);dummy.scale.setScalar(.07*scale);dummy.updateMatrix();
    this.eyeBatch.setMatrixAt(eyeCount++,dummy.matrix);
   }

   if(config.armored){
    dummy.position.set(position.x,position.y+.98*scale+bob,position.z);
    dummy.rotation.set(0,u.elapsed*.25,0);dummy.scale.set(1.1*scale,.52*scale,.95*scale);dummy.updateMatrix();
    this.armorBatch.setMatrixAt(armorCount++,dummy.matrix);
    for(let spine=0;spine<3;spine++){
     dummy.position.set(position.x+(spine-1)*.27*scale,position.y+1.25*scale+bob,position.z-.24*scale);
     dummy.rotation.set(-.16,0,(spine-1)*-.12);dummy.scale.set(.72*scale,.82*scale,.72*scale);dummy.updateMatrix();
     this.spineBatch.setMatrixAt(spineCount++,dummy.matrix);
    }
   }
   if(config.flying){
    for(let side=-1;side<=1;side+=2){
     dummy.position.set(position.x+side*.2*scale,position.y+.65*scale+bob,position.z);
     dummy.rotation.set(0,side*.28,side*u.wingAngle);
     dummy.scale.set(side*.95*scale,.62*scale,1);dummy.updateMatrix();
     this.wingBatch.setMatrixAt(wingCount++,dummy.matrix);
    }
   }
   if(config.healer){
    dummy.position.set(position.x,position.y+1.3*scale+bob,position.z);
    dummy.rotation.set(Math.PI/2,0,u.elapsed*.5);dummy.scale.setScalar(1);dummy.updateMatrix();
    this.haloBatch.setMatrixAt(haloCount++,dummy.matrix);
   }
   if(config.splitter){
    for(let shard=0;shard<4;shard++){
     const angle=u.elapsed*1.35+shard*Math.PI*.5;
     dummy.position.set(position.x+Math.cos(angle)*.5*scale,position.y+.5*scale+bob,position.z+Math.sin(angle)*.5*scale);
     dummy.rotation.set(angle*.4,angle,angle*.6);dummy.scale.setScalar(scale);dummy.updateMatrix();
     this.shardBatch.setMatrixAt(shardCount++,dummy.matrix);
    }
   }
   if(config.runner){
    dummy.position.set(position.x,position.y+1.05*scale+bob,position.z-.35*scale);
    dummy.rotation.set(-.8,0,0);dummy.scale.set(scale,scale,scale);dummy.updateMatrix();
    this.finBatch.setMatrixAt(finCount++,dummy.matrix);
   }

   const ratio=u.healthRatio??1;
   dummy.position.set(position.x,position.y+1.95*scale+.08,position.z);
   dummy.quaternion.copy(camera.quaternion);dummy.scale.set(1.2,.15,1);dummy.updateMatrix();
   this.healthBack.setMatrixAt(barCount,dummy.matrix);
   dummy.position.addScaledVector(this.healthRight,(ratio-1)*.6);
   dummy.scale.x=1.14*Math.max(.001,ratio);dummy.updateMatrix();
   this.healthFill.setMatrixAt(barCount,dummy.matrix);
   const band=ratio>.55?2:ratio>.25?1:0;
   if(this.healthColorAtIndex[barCount]!==band){
    if(band===2)this.healthColor.setHex(0x8fdfa0);
    else if(band===1)this.healthColor.setHex(0xe7c87e);
    else this.healthColor.setHex(0xdd8b78);
    this.healthFill.setColorAt(barCount,this.healthColor);
    this.healthColorAtIndex[barCount]=band;colorDirty=true;
   }
   barCount++;
  }

  for(let typeIndex=0;typeIndex<this.typeConfigList.length;typeIndex++){
   const config=this.typeConfigList[typeIndex];config.core.count=config.count;
   if(config.count)config.core.instanceMatrix.needsUpdate=true;
  }
  this.eyeBatch.count=eyeCount;if(eyeCount)this.eyeBatch.instanceMatrix.needsUpdate=true;
  this.armorBatch.count=armorCount;if(armorCount)this.armorBatch.instanceMatrix.needsUpdate=true;
  this.wingBatch.count=wingCount;if(wingCount)this.wingBatch.instanceMatrix.needsUpdate=true;
  this.haloBatch.count=haloCount;if(haloCount)this.haloBatch.instanceMatrix.needsUpdate=true;
  this.shardBatch.count=shardCount;if(shardCount)this.shardBatch.instanceMatrix.needsUpdate=true;
  this.finBatch.count=finCount;if(finCount)this.finBatch.instanceMatrix.needsUpdate=true;
  this.spineBatch.count=spineCount;if(spineCount)this.spineBatch.instanceMatrix.needsUpdate=true;
  this.healthBack.count=barCount;if(barCount)this.healthBack.instanceMatrix.needsUpdate=true;
  this.healthFill.count=barCount;if(barCount)this.healthFill.instanceMatrix.needsUpdate=true;
  if(colorDirty&&this.healthFill.instanceColor)this.healthFill.instanceColor.needsUpdate=true;
 }

 dispose(group){
  const index=group.userData.activeIndex,last=this.active.length-1;
  if(index>=0&&index<=last&&this.active[index]===group){
   if(index!==last){const moved=this.active[last];this.active[index]=moved;moved.userData.activeIndex=index}
   this.active.pop();
  }
  group.userData.activeIndex=-1;group.visible=false;
  const pool=this.pools.get(group.userData.enemyId);if(pool)pool.release(group);
 }

 clear(){
  for(const pool of this.pools.values())pool.releaseAll();
  this.pools.clear();this.active.length=0;
  const geometries=new Set(),materials=new Set();
  for(const mesh of this.batchMeshes){
   this.scene.remove(mesh);geometries.add(mesh.geometry);
   if(Array.isArray(mesh.material))for(const material of mesh.material)materials.add(material);
   else materials.add(mesh.material);
  }
  for(const geometry of geometries)geometry.dispose();
  for(const material of materials)material.dispose();
  this.batchMeshes.length=0;this.coreBatches.clear();this.typeConfigs.clear();this.typeConfigList.length=0;
 }
}
