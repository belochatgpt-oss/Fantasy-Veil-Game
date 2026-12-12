import * as THREE from 'three';
import {ObjectPool} from '../core/ObjectPool.js';
export class EnemyFactory{
 constructor(scene,textureFactory){this.scene=scene;this.tx=textureFactory;this.pools=new Map();this.materials={armor:this.tx.material('stone',{metalness:.35,roughness:.5}),wing:this.tx.material('leaves',{roughness:.26,clearcoat:.8})}}
 create(def,scale=1){
  let pool=this.pools.get(def.id);
  if(!pool){pool=new ObjectPool(()=>this.buildModel(def,1),(group,data)=>{group.visible=true;group.scale.setScalar(data.scale||1);group.userData.elapsed=0;this.setHealth(group,1)},6);this.pools.set(def.id,pool)}
  return pool.acquire({scale});
 }
 buildModel(def,scale=1){
  const g=new THREE.Group();g.userData={kind:'enemy',enemyId:def.id,elapsed:0,def};const c=def.id==='brute'||def.id==='miniBoss'||def.id==='boss'?0x71658b:def.id==='flyer'?0x8cc7c0:def.id==='healer'?0xc9d4c5:def.id==='shielder'?0x728795:def.id==='veiled'?0x4c3d68:0x8e75b7;
  const skin=this.tx.material(def.id==='veiled'||def.id==='boss'?'crystal':'leaves',{color:c,roughness:.5,metalness:.12,clearcoat:.4,emissive:def.id==='veiled'?0x3b2b69:0x17112b,emissiveIntensity:.45});
  const size=def.id==='boss'?1.6:def.id==='miniBoss'?1.3:def.id==='brute'?1.15:def.id==='swarmer'?.55:1;
  const core=new THREE.Mesh(def.id==='brute'||def.id==='boss'?new THREE.DodecahedronGeometry(.53,1):new THREE.IcosahedronGeometry(.4,1),skin);core.scale.set(.85,1.12,.8);core.position.y=.72*size;core.castShadow=true;g.add(core);g.userData.core=core;
  const eyes=new THREE.Mesh(new THREE.SphereGeometry(.07,10,8),new THREE.MeshBasicMaterial({color:0xffe6b6}));eyes.position.set(-.15,.8*size,.32);g.add(eyes);const eye2=eyes.clone();eye2.position.x=.15;g.add(eye2);
  if(['brute','shielder','miniBoss','boss'].includes(def.id)){const armor=new THREE.Mesh(new THREE.IcosahedronGeometry(.48*size,0),this.materials.armor);armor.scale.set(1.1,.52,.95);armor.position.y=.98*size;g.add(armor);g.userData.armor=armor}
  if(def.id==='flyer'||def.id==='boss'){
    for(const side of [-1,1]){const wing=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape().moveTo(0,0).lineTo(side*.95,.1).lineTo(side*.72,.62).lineTo(side*.18,.35).lineTo(0,0)),this.materials.wing);wing.position.set(side*.2,.65,0);wing.rotation.y=side*.28;g.add(wing);(g.userData.wings||=[]).push(wing)}
  }
  if(def.id==='healer'){const halo=new THREE.Mesh(new THREE.TorusGeometry(.55,.035,8,32),new THREE.MeshBasicMaterial({color:0xc6efdb}));halo.position.y=1.3;halo.rotation.x=Math.PI/2;g.add(halo);g.userData.halo=halo}
  if(def.id==='splitter'){for(let i=0;i<4;i++){const shard=new THREE.Mesh(new THREE.TetrahedronGeometry(.17),skin);shard.position.set(Math.cos(i*1.57)*.5,.5,Math.sin(i*1.57)*.5);g.add(shard)}}
  if(def.id==='runner'){const fin=new THREE.Mesh(new THREE.ConeGeometry(.24,.65,5),skin);fin.position.set(0,1.05,-.35);fin.rotation.x=-.8;g.add(fin)}
  const barCanvas=document.createElement('canvas');barCanvas.width=128;barCanvas.height=24;const ctx=barCanvas.getContext('2d');ctx.fillStyle='#09120d';ctx.fillRect(0,0,128,24);ctx.fillStyle='#a7e3ac';ctx.fillRect(3,3,122,18);const tex=new THREE.CanvasTexture(barCanvas);const bar=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:false}));bar.scale.set(1.15,.22,1);bar.position.y=1.8*size;g.add(bar);g.userData.healthBar=bar;g.userData.healthCanvas=barCanvas;g.userData.healthTexture=tex;
  g.scale.setScalar(scale*size);return g;
 }
 setHealth(group,ratio){const c=group.userData.healthCanvas,ctx=c.getContext('2d');ctx.clearRect(0,0,128,24);ctx.fillStyle='#0b130f';ctx.fillRect(0,0,128,24);ctx.fillStyle=ratio>.55?'#8fdfa0':ratio>.25?'#e7c87e':'#dd8b78';ctx.fillRect(3,3,122*Math.max(0,ratio),18);ctx.strokeStyle='#f1e4c3';ctx.lineWidth=2;ctx.strokeRect(1,1,126,22);group.userData.healthTexture.needsUpdate=true}
 update(group,dt,time,walking=true){const u=group.userData;u.elapsed+=dt;const bob=Math.sin(time*.008+group.id)*.045;u.core.position.y=.72+bob;if(u.armor)u.armor.rotation.y+=dt*.25;if(u.halo)u.halo.rotation.z+=dt*.5;if(u.wings)u.wings.forEach((w,i)=>{w.rotation.z=Math.sin(time*.018+i)*.45});}
 dispose(group){const pool=this.pools.get(group.userData.enemyId);if(pool)pool.release(group);else group.visible=false}
 clear(){
  for(const pool of this.pools.values()){
   pool.releaseAll();
   for(const group of pool.free){
    this.scene.remove(group);group.userData.healthTexture?.dispose();
    group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material&&o.material!==this.materials.armor&&o.material!==this.materials.wing){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}});
   }
   pool.free.length=0;
  }
  this.pools.clear();
 }
}