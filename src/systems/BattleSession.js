import * as THREE from 'three';
import {WaveSystem} from './WaveSystem.js';
import {StatusSystem} from './StatusSystem.js';
import {AbilitySystem} from './AbilitySystem.js';
import {SeededRandom} from '../core/SeededRandom.js';
import {ObjectPool} from '../core/ObjectPool.js';

export class BattleSession{
 constructor({world,renderer,registry,wardFactory,enemyFactory,events,config,progression}){
  this.world=world;this.map=world.map;this.renderer=renderer;this.registry=registry;this.wardFactory=wardFactory;this.enemyFactory=enemyFactory;this.events=events;this.config=config;this.progression=progression;
  this.rng=new SeededRandom(this.map.chapter*1801+77);this.waves=new WaveSystem(this.map,registry.data.enemies,config.economy,config.difficulty,events);this.status=new StatusSystem(registry.data.statuses,events);this.abilities=new AbilitySystem(registry.data.abilities,this.status,events);
  this.enemies=[];this.towers=[];this.projectiles=[];this.effects=[];this.damageNumberPool=[];this.damageText=[];this.damageTextPool=[];this.effect2dPool=[];this.renderPoolAcquireCount=0;this.renderPoolReleaseCount=0;this.renderMode='free25d';this.maxDamageNumbers=config.performance?.maxDamageNumbers||48;
  this.groundPaths=world.pathCurves.filter(p=>p.lane!=='air');this.airPaths=world.pathCurves.filter(p=>p.lane==='air');
  this.statusDamageHandler=(target,damage)=>this.damage(target,damage,'nature','status');this.spawnFromWave=(def,wave)=>this.spawnEnemy(def,wave);this.waveClearHandler=result=>this.clearWave(result.reward,result.wave);this.projectileStart=new THREE.Vector3();this.auraUpdateTimer=0;
  this.projectileGeometry=new THREE.IcosahedronGeometry(.12,1);
  this.projectileMaterial=new THREE.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:.96,depthWrite:false});
  this.projectileBatch=new THREE.InstancedMesh(this.projectileGeometry,this.projectileMaterial,config.performance?.maxProjectiles||256);
  this.projectileBatch.name='FantasyVeilProjectileBatch';this.projectileBatch.frustumCulled=false;
  this.projectileBatch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);this.world.scene.add(this.projectileBatch);
  this.projectileDummy=new THREE.Object3D();this.projectileColor=new THREE.Color();
  this.projectileColorAtIndex=new Int32Array(config.performance?.maxProjectiles||256);this.projectileColorAtIndex.fill(-1);
  this.projectilePool=new ObjectPool(
   ()=>({position:new THREE.Vector3(),visible:false}),
   (p,data)=>{p.visible=true;p.position.copy(data.start);p.target=data.target;p.tower=data.tower;p.speed=data.speed;p.damage=data.damage;p.life=data.life;p.color=data.color;p.dead=false},
   64
  );
  this.effectGeometry=new THREE.TorusGeometry(.35,.035,6,24);
  this.effectPool=new ObjectPool(
   ()=>{const mesh=new THREE.Mesh(this.effectGeometry,new THREE.MeshBasicMaterial({color:0xa4e0b1,transparent:true,opacity:.75,side:THREE.DoubleSide,depthWrite:false}));mesh.visible=false;this.world.scene.add(mesh);return {visible:false,mesh}},
   (e,data)=>{e.visible=true;e.mesh.visible=true;e.mesh.material.color.setHex(data.color);e.mesh.material.opacity=.75;e.mesh.position.copy(data.position);e.mesh.position.y+=.15;e.mesh.rotation.x=Math.PI/2;e.mesh.scale.setScalar(1);e.life=.55;e.max=.55;e.scale=data.scale;e.dead=false},
   24
  );this.essence=config.economy.startingEssence+(progression?.profile.talents.essenceHarvest||0)*15;this.heart=config.difficulty.heartrootHealth+(progression?.profile.talents.heartrootMemory||0)*2;this.maxHeart=this.heart;this.talentDamage=1+(progression?.profile.talents.wardResonance||0)*.05;this.speed=1;this.paused=false;this.gameOver=false;this.targetMode='first';this.autoStart=false;this.selectedTower=null;this.abilityCast={};this.elapsed=0;this.lastClear=0;this.kills=0;this.combo=0;this.comboTime=0;this.damageNumbers=[];
 }
 get wave(){return this.waves.wave}
 startWave(early=false){
  if(this.gameOver||this.paused)return false;
  if(this.waves.running)return false;
  if(early)this.essence+=this.config.economy.earlyCallBonus;
  const ok=this.waves.start(early);if(ok){this.events.emit('expeditionBanner',{text:'WAVE '+this.wave+' · THE RIFT STIRS'});this.events.emit('wavePreview',{groups:[]})}return ok;
 }
 placeWard(slotIndex,towerId){
  const slot=this.world.slots[slotIndex],def=this.registry.tower(towerId);if(!slot||!def||slot.userData.occupied||this.essence<def.cost||this.gameOver)return false;
  this.essence-=def.cost;slot.userData.occupied=true;slot.visible=false;
  const pos=slot.position.clone();pos.y+=.08;const model=this.wardFactory.create(def,pos,slotIndex);
  const bonus=slot.userData.bonus;
  const behaviours=Object.fromEntries(def.behaviors.map(k=>[k,true]));
  const tower={id:'ward-'+(++this._towerId|| (this._towerId=1)),def,model,slot,slotIndex,level:1,branch:null,position:model.position.clone(),range:def.range*(bonus==='high-ground'?1+(slot.userData.data.bonusValue||0):1),damage:def.damage*this.talentDamage*(bonus==='sacred-stone'?1+(slot.userData.data.bonusValue||0):1),fireRate:def.fireRate,cooldown:.25,behaviours,bonus,cost:def.cost,selected:false,targetMode:this.targetMode};
  this.towers.push(tower);this.events.emit('onTowerBuilt',{tower,slot:slot.userData.data,towerId});this.essenceChanged();this.selectTower(tower);return true;
 }
 selectTower(tower){if(this.selectedTower)this.selectedTower.selected=false;this.selectedTower=tower||null;if(tower)tower.selected=true;this.events.emit('onTowerSelected',{tower});}
 upgradeTower(tower,branch=null){
  if(!tower||tower.level>=3)return false;
  const step=tower.def.upgrades[tower.level-1];
  if(tower.level===2){
   if(!branch)return {chooseBranch:true,branches:step.branches};
   if(this.essence<step.cost)return false;
   tower.branch=branch;tower.damage*=step.branches[branch].damage||1;tower.special=step.branches[branch].effect;tower.level=3;
  }else{
   if(this.essence<step.cost)return false;
   tower.level=2;tower.damage*=step.damage||1;tower.range*=step.range||1;tower.fireRate=tower.fireRate?Math.max(.28,tower.fireRate*.88):0;
  }
  this.essence-=step.cost;tower.invested+=step.cost;this.wardFactory.setTier(tower.model,tower.level,tower.branch);this.events.emit('onTowerUpgraded',{tower,level:tower.level,branch:tower.branch});this.essenceChanged();return true;
 }
 sellTower(tower){
  if(!tower)return false;const refund=Math.floor((tower.invested||tower.cost)*this.config.economy.sellRefund);this.essence+=refund;const towerIndex=this.towers.indexOf(tower);if(towerIndex>=0)this.towers.splice(towerIndex,1);tower.slot.userData.occupied=false;tower.slot.visible=true;this.wardFactory.remove(tower.model);this.selectTower(null);this.events.emit('onTowerSold',{tower,refund});this.essenceChanged();return true;
 }
 cycleTarget(){const modes=['first','last','strongest','weakest','closest'];this.targetMode=modes[(modes.indexOf(this.targetMode)+1)%modes.length];if(this.selectedTower)this.selectedTower.targetMode=this.targetMode;this.events.emit('onTargetMode',{mode:this.targetMode});return this.targetMode}
 castAbility(id){const ok=this.abilities.cast(id,this);if(ok)this.events.emit('onAbilityCooldown',{id,remaining:this.abilities.cooldowns[id]});return ok}
 damage(enemy,amount,type='nature',source='ward'){
  if(!enemy||enemy.dead)return 0;const resistance=enemy.def.resistances?.[type]||0;const armor=Math.max(0,enemy.def.armor||0);let adjusted=Math.max(0,amount*(1-resistance)-armor*.18);const shield=enemy.statuses?.get('shield');if(shield){const shieldDef=this.status.defs.shield;const remaining=shield.absorb??shieldDef.absorb??0;const blocked=Math.min(adjusted,remaining);adjusted-=blocked;shield.absorb=remaining-blocked;if(shield.absorb<=0)enemy.statuses.delete('shield')}if(adjusted<=0)return 0;const dealt=Math.max(1,adjusted)*this.status.damageMultiplier(enemy);enemy.hp-=dealt;enemy.lastSource=source;this.addDamageNumber(enemy.position,dealt);
  if(enemy.hp<=0)this.killEnemy(enemy);return dealt;
 }
 removeEnemy(enemy){
  const index=enemy.activeIndex,last=this.enemies.length-1;
  if(index>=0&&index<=last&&this.enemies[index]===enemy){
   if(index!==last){const moved=this.enemies[last];this.enemies[index]=moved;moved.activeIndex=index}
   this.enemies.pop();
  }
  enemy.activeIndex=-1;
 }
 killEnemy(enemy){
  if(enemy.dead)return;enemy.dead=true;this.essence+=enemy.def.reward||this.config.economy.killReward;this.kills++;this.combo++;this.comboTime=2.1;this.effect(enemy.position,enemy.def.id==='boss'?0xe7c785:0xa5e4bf,enemy.def.id==='boss'?2.5:1);
  this.events.emit('onEnemyKilled',{enemyId:enemy.def.id,enemy,combo:this.combo});this.progression?.encounter(enemy.def.id);
  if(enemy.def.splitInto){for(let i=0;i<3;i++){this.spawnEnemy(this.registry.enemy(enemy.def.splitInto),this.wave,enemy.path.id);this.waves.active++}}
  this.enemyFactory.dispose(enemy.model);this.removeEnemy(enemy);this.waves.onEnemyRemoved();this.essenceChanged();
 }
 spawnEnemy(def,wave,pathId=null){
  const candidates=def.lane==='air'?this.airPaths:this.groundPaths;let path=null;if(pathId){for(let i=0;i<candidates.length;i++)if(candidates[i].id===pathId){path=candidates[i];break}}if(!path)path=this.rng.pick(candidates.length?candidates:this.world.pathCurves);
  const difficulty=1+(wave-1)*this.config.difficulty.enemyHealthPerWave;
  const model=this.enemyFactory.create(def,def.id==='boss'?1.12:1),position=path.curve.getPointAt(0,new THREE.Vector3());position.y+=.08;model.position.copy(position);
  const enemy={id:Math.random().toString(36).slice(2),def,model,path,pathLength:path.curve.getLength(),progress:0,hp:def.health*difficulty,maxHp:def.health*difficulty,speed:(def.speed||1)*this.config.difficulty.enemySpeedPerWave*0+2.0*(def.speed||1)*(1+(wave-1)*this.config.difficulty.enemySpeedPerWave),air:def.lane==='air',statuses:new Map(),dead:false,reached:false,position,supportTimer:4,phase:1};
  enemy.activeIndex=this.enemies.length;this.enemies.push(enemy);this.events.emit('onEnemySpawned',{enemyId:def.id,enemy,wave});return enemy;
 }
 chooseTarget(tower){
  const canAir=tower.behaviours.antiAir||tower.def.damageType==='arcane',mode=tower.targetMode||this.targetMode;
  const tx=tower.position.x,ty=tower.position.y,tz=tower.position.z,rangeSq=tower.range*tower.range;
  let best=null,bestScore=mode==='last'?Infinity:-Infinity;
  for(let i=0;i<this.enemies.length;i++){
   const enemy=this.enemies[i];if(enemy.dead||enemy.reached||(!canAir&&enemy.air))continue;
   const dx=enemy.position.x-tx,dy=enemy.position.y-ty,dz=enemy.position.z-tz,distanceSq=dx*dx+dy*dy+dz*dz;
   if(distanceSq>rangeSq)continue;
   if(enemy.def.behaviors.includes('stealth')&&!this.isRevealed(enemy))continue;
   let score=0;
   if(mode==='first'||mode==='last')score=enemy.progress;
   else if(mode==='strongest')score=enemy.hp;
   else if(mode==='weakest')score=-enemy.hp;
   else score=-distanceSq;
   if(!best||(mode==='last'?score<bestScore:score>bestScore)){best=enemy;bestScore=score}
  }
  return best;
 }
 isRevealed(enemy){
  const x=enemy.position.x,y=enemy.position.y,z=enemy.position.z;
  for(let i=0;i<this.towers.length;i++){const tower=this.towers[i];if(tower.def.id!=='sunwell')continue;const dx=tower.position.x-x,dy=tower.position.y-y,dz=tower.position.z-z;if(dx*dx+dy*dy+dz*dz<(tower.range+2)*(tower.range+2))return true}
  return false;
 }
 fire(tower,target){
  const start=this.projectileStart.copy(tower.position);start.y+=1.7;
  const projectileId=tower.def.id==='sunwell'||tower.def.id==='emberbloom'?'sunwellFlare':tower.def.id==='aether'||tower.def.id==='moonwell'?'aetherShard':'verdantBolt';
  const definition=this.registry.data.projectiles[projectileId]||this.registry.data.projectiles.verdantBolt;
  const color=parseInt(definition.color.replace('#',''),16);
  const projectile=this.projectilePool.acquire({start,target,tower,speed:definition.speed,damage:tower.damage,life:2,color,definition});
  projectile.definition=definition;
  this.projectiles.push(projectile);this.events.emit('onProjectileFired',{tower,target,projectile,definition});
 }
 hit(projectile){
  const t=projectile.tower,enemy=projectile.target;if(!enemy||enemy.dead)return;
  this.damage(enemy,projectile.damage,t.def.damageType,t.def.id);
  if(t.def.status)this.status.apply(enemy,t.def.status);
  if(t.special==='burn')this.status.apply(enemy,'burn');
  if(t.special==='root-snare')this.status.apply(enemy,'slow');
  if(t.def.splash||t.special==='sunburst'){
   const radius=t.def.splash||2.3,radiusSq=radius*radius,ex=enemy.position.x,ey=enemy.position.y,ez=enemy.position.z;
   for(let i=this.enemies.length-1;i>=0;i--){const other=this.enemies[i];if(other===enemy||other.dead)continue;const dx=other.position.x-ex,dy=other.position.y-ey,dz=other.position.z-ez;if(dx*dx+dy*dy+dz*dz<radiusSq)this.damage(other,projectile.damage*.62,t.def.damageType,t.def.id+'-splash')}
   this.effect(enemy.position,projectile.color,1.4);
  }
  this.effect(enemy.position,projectile.color,.8);
  if(t.special==='chain'){for(let i=0;i<this.enemies.length;i++){const next=this.enemies[i];if(next===enemy||next.dead)continue;const dx=next.position.x-enemy.position.x,dy=next.position.y-enemy.position.y,dz=next.position.z-enemy.position.z;if(dx*dx+dy*dy+dz*dz<9){this.damage(next,projectile.damage*.55,t.def.damageType,'aether-chain');break}}}
 }
 setRenderMode(mode){this.renderMode=mode}
 effect(position,color=0xa4e0b1,scale=1){
  if(this.renderMode==='fixed2d'){
   const effect=this.effect2dPool.pop()||{position:new THREE.Vector3()};
   this.renderPoolAcquireCount++;effect.position.copy(position);effect.color=color;effect.scale=scale;effect.life=.55;effect.max=.55;effect.dead=false;effect.mesh=null;
   this.effects.push(effect);return;
  }
  const effect=this.effectPool.acquire({position,color,scale});this.effects.push(effect);
 }
 createDamageNumber(){
  const canvas=document.createElement('canvas');canvas.width=112;canvas.height=40;
  const ctx=canvas.getContext('2d'),texture=new THREE.CanvasTexture(canvas);
  const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthTest:false,depthWrite:false});
  const sprite=new THREE.Sprite(material);sprite.scale.set(.95,.34,1);sprite.visible=false;this.world.scene.add(sprite);
  return {canvas,ctx,texture,material,sprite,life:0,max:.68};
 }
 addDamageNumber(position,amount){
  if(this.renderMode==='fixed2d'){
   let label=this.damageTextPool.pop();
   if(!label)label={x:0,z:0,amount:0,life:0,max:.68};
   this.renderPoolAcquireCount++;
   label.x=position.x;label.z=position.z;label.amount=amount;label.life=label.max;
   this.damageText.push(label);return;
  }
  let item=this.damageNumberPool.pop();
  if(!item&&this.damageNumbers.length+this.damageNumberPool.length<this.maxDamageNumbers)item=this.createDamageNumber();
  if(!item)return;
  const c=item.ctx;c.clearRect(0,0,112,40);c.font='bold 25px system-ui';c.textAlign='center';c.textBaseline='middle';c.strokeStyle='#132018';c.lineWidth=5;c.strokeText(Math.round(amount),56,21);c.fillStyle='#fff1c5';c.fillText(Math.round(amount),56,21);
  item.texture.needsUpdate=true;item.sprite.position.copy(position);item.sprite.position.y+=1.5;item.material.opacity=1;item.sprite.visible=true;item.life=item.max;
  this.damageNumbers.push(item);
 }
 update(dt,time){
  if(this.paused||this.gameOver)return;
  dt*=this.speed||1;
  this.elapsed+=dt;this.abilities.update(dt);this.waves.update(dt,this.spawnFromWave);

  // Walk backwards so removals do not skip an adjacent entity.
  for(let i=this.enemies.length-1;i>=0;i--){
   const e=this.enemies[i];
   this.status.update(e,dt,this.statusDamageHandler);
   if(e.dead)continue;

   if(e.def.behaviors.includes('summons')){
    e.summonTimer=(e.summonTimer??7)-dt;
    if(e.summonTimer<=0){e.summonTimer=8;for(let n=0;n<3;n++){this.spawnEnemy(this.registry.enemy('swarmer'),this.wave,e.path.id);this.waves.active++}this.events.emit('onBossSummoned',{enemy:e,count:3})}
   }
   if(e.def.behaviors.includes('shockwave')){
    e.shockTimer=(e.shockTimer??6)-dt;
    if(e.shockTimer<=0){e.shockTimer=6;this.effect(e.position,0xe0b4ef,2.6);this.events.emit('onEnemyShockwave',{enemy:e})}
   }
   if(e.def.behaviors.includes('heals')){
    e.supportTimer-=dt;
    if(e.supportTimer<=0){e.supportTimer=4;for(let j=0;j<this.enemies.length;j++){const other=this.enemies[j];if(other===e||other.dead)continue;const dx=other.position.x-e.position.x,dy=other.position.y-e.position.y,dz=other.position.z-e.position.z;if(dx*dx+dy*dy+dz*dz<9)other.hp=Math.min(other.maxHp,other.hp+16)}}
   }
   if(e.def.behaviors.includes('shields')){
    e.supportTimer-=dt;
    if(e.supportTimer<=0){e.supportTimer=5;for(let j=0;j<this.enemies.length;j++){const other=this.enemies[j];if(other===e||other.dead)continue;const dx=other.position.x-e.position.x,dy=other.position.y-e.position.y,dz=other.position.z-e.position.z;if(dx*dx+dy*dy+dz*dz<6.25)this.status.apply(other,'shield')}}
   }

   const slow=this.status.multiplier(e),stunned=this.status.prevented(e);
   if(!stunned)e.progress=Math.min(1,e.progress+(e.speed*slow*dt)/Math.max(1,e.pathLength));
   e.path.curve.getPointAt(e.progress,e.position);e.position.y+=.08;
   if(this.renderMode!=='fixed2d'){e.model.position.copy(e.position);e.model.visible=!e.def.behaviors.includes('stealth')||this.isRevealed(e);}
   if(e.def.behaviors.includes('bossPhases')&&e.hp<e.maxHp*.5&&e.phase===1){e.phase=2;e.speed*=1.28;this.events.emit('onBossPhase',{phase:2,enemy:e});this.effect(e.position,0xe7c785,3)}
   if(this.renderMode!=='fixed2d'){this.enemyFactory.setHealth(e.model,e.hp/e.maxHp);this.enemyFactory.update(e.model,dt,time,true)}

   if(e.progress>=.999){
    e.reached=true;e.dead=true;const heartDamage=e.def.id==='boss'?6:e.def.id==='miniBoss'?3:1;
    this.heart=Math.max(0,this.heart-heartDamage);this.enemyFactory.dispose(e.model);this.removeEnemy(e);this.waves.onEnemyRemoved();
    this.effect(e.position,0xdd8b78,1.5);this.events.emit('onHeartrootDamaged',{amount:heartDamage,heart:this.heart});
    if(this.heart<=0)this.finish(false);
   }
  }
  if(this.renderMode!=='fixed2d')this.enemyFactory.updateHealthBars();

  // Recompute support auras at 5 Hz instead of on every simulation tick.
  this.auraUpdateTimer-=dt;
  if(this.auraUpdateTimer<=0){
   for(let i=0;i<this.towers.length;i++)this.towers[i].auraBoost=1;
   for(let i=0;i<this.towers.length;i++){
    const support=this.towers[i];if(!(support.behaviours.support||support.def.role==='support-buff'))continue;
    const sx=support.position.x,sy=support.position.y,sz=support.position.z,rangeSq=support.range*support.range;
    for(let j=0;j<this.towers.length;j++){const other=this.towers[j];if(other===support)continue;const dx=other.position.x-sx,dy=other.position.y-sy,dz=other.position.z-sz;if(dx*dx+dy*dy+dz*dz<rangeSq)other.auraBoost=Math.max(other.auraBoost,1.18)}
   }
   this.auraUpdateTimer=.2;
  }
  for(let i=0;i<this.towers.length;i++){
   const t=this.towers[i];
   if(t.behaviours.support||t.def.role==='support-buff'){if(this.renderMode!=='fixed2d')this.wardFactory.update(t.model,dt,time);continue}
   t.cooldown-=dt*(this.abilities.fireRateMultiplier()||1)*(t.auraBoost||1);
   if(t.cooldown<=0){const target=this.chooseTarget(t);if(target){this.fire(t,target);t.cooldown=t.fireRate||1}}
   if(this.renderMode!=='fixed2d')this.wardFactory.update(t.model,dt,time);
  }

  // Projectile integration uses scalar math; no temporary Vector3 instances.
  for(let i=this.projectiles.length-1;i>=0;i--){
   const p=this.projectiles[i],target=p.target;
   if(!target||target.dead||p.life<=0){this.projectilePool.release(p);p.dead=true;this.projectiles.splice(i,1);continue}
   const dx=target.position.x-p.position.x,dy=target.position.y+.6-p.position.y,dz=target.position.z-p.position.z;
   const distanceSq=dx*dx+dy*dy+dz*dz,step=p.speed*dt,stepLimit=step+.12;
   if(distanceSq<=stepLimit*stepLimit){this.hit(p);this.projectilePool.release(p);p.dead=true;this.projectiles.splice(i,1)}
   else{const inv=step/Math.sqrt(distanceSq);p.position.x+=dx*inv;p.position.y+=dy*inv;p.position.z+=dz*inv;p.life-=dt}
  }

  // One instanced draw call renders every active projectile.
  const projectileCount=this.renderMode==='fixed2d'?0:Math.min(this.projectiles.length,this.projectileBatch.instanceMatrix.count),projectileDummy=this.projectileDummy;
  let projectileColorsDirty=false;
  for(let i=0;i<projectileCount;i++){
   const projectile=this.projectiles[i];
   projectileDummy.position.copy(projectile.position);
   projectileDummy.rotation.set(time*.001+projectile.life,time*.0013,0);
   projectileDummy.scale.setScalar(.9);projectileDummy.updateMatrix();
   this.projectileBatch.setMatrixAt(i,projectileDummy.matrix);
   if(this.projectileColorAtIndex[i]!==projectile.color){
    this.projectileColor.setHex(projectile.color);this.projectileBatch.setColorAt(i,this.projectileColor);
    this.projectileColorAtIndex[i]=projectile.color;projectileColorsDirty=true;
   }
  }
  this.projectileBatch.count=projectileCount;
  if(projectileCount)this.projectileBatch.instanceMatrix.needsUpdate=true;
  if(projectileColorsDirty&&this.projectileBatch.instanceColor)this.projectileBatch.instanceColor.needsUpdate=true;

  for(let i=this.effects.length-1;i>=0;i--){
   const e=this.effects[i];e.life-=dt;if(e.mesh){e.mesh.scale.setScalar(1+(1-e.life/e.max)*e.scale*2);e.mesh.material.opacity=Math.max(0,e.life/e.max)*.75}
   if(e.life<=0){if(e.mesh)this.effectPool.release(e);else{this.effect2dPool.push(e);this.renderPoolReleaseCount++}e.dead=true;this.effects.splice(i,1)}
  }
  if(this.renderMode!=='fixed2d')for(let i=this.damageNumbers.length-1;i>=0;i--){
   const n=this.damageNumbers[i];n.life-=dt;n.sprite.position.y+=dt*.7;n.material.opacity=Math.max(0,n.life/n.max);
   if(n.life<=0){n.sprite.visible=false;this.damageNumberPool.push(n);this.damageNumbers.splice(i,1)}
  }
  for(let i=this.damageText.length-1;i>=0;i--){const label=this.damageText[i];label.life-=dt;if(label.life<=0){this.damageTextPool.push(label);this.renderPoolReleaseCount++;this.damageText.splice(i,1)}}

  this.waves.checkClear(this.waveClearHandler);
  this.comboTime-=dt;if(this.comboTime<=0)this.combo=0;
  if(this.autoStart&&!this.waves.running&&this.waves.wave>0)this.startWave(false);
 }
 clearWave(reward,wave){const interest=Math.min(this.config.economy.interestCap,Math.floor(this.essence*this.config.economy.interestRate));this.essence+=reward+interest;this.events.emit('onWaveClear',{wave,reward,interest,essence:this.essence});this.essenceChanged();if(wave>=20)this.finish(true)}
 finish(victory){if(this.gameOver)return;this.gameOver=true;this.paused=false;const stars=victory?this.progression?.complete(this.map.chapter,this.wave,this.heart)||3:Math.max(0,Math.ceil(this.heart/this.maxHeart*3));this.events.emit('onExpeditionEnd',{victory,stars,wave:this.wave,kills:this.kills,heart:this.heart,essence:this.essence})}
 essenceChanged(){this.events.emit('onEssenceChanged',{essence:this.essence,heart:this.heart,wave:this.wave})}
 snapshot(){return{mapId:this.map.id,wave:this.wave,heart:this.heart,essence:this.essence,kills:this.kills,towers:this.towers.map(t=>({towerId:t.def.id,slotIndex:t.slotIndex,level:t.level,branch:t.branch,damage:t.damage,range:t.range,fireRate:t.fireRate}))}}
 restore(data){if(!data)return;const savedEssence=data.essence??this.essence;this.heart=data.heart||this.heart;this.essence=999999;this.waves.wave=data.wave||0;this.kills=data.kills||0;for(const t of data.towers||[]){const ok=this.placeWard(t.slotIndex,t.towerId);if(ok){const ward=this.towers[this.towers.length-1];while(ward.level<t.level){const branch=t.level===3?(t.branch||'A'):null;const result=this.upgradeTower(ward,branch);if(result!==true)break}}}this.essence=savedEssence;this.essenceChanged()}
 setAutoStart(value){this.autoStart=value;this.events.emit('onAutoStart',{value})}
 dispose(){
  for(const e of this.enemies)this.enemyFactory.dispose(e.model);
  this.enemyFactory.clear?.();
  for(const t of this.towers)this.wardFactory.remove(t.model);
  this.projectilePool.releaseAll();this.effectPool.releaseAll();
  for(const item of this.effectPool.free){this.world.scene.remove(item.mesh);item.mesh.material.dispose()}
  this.world.scene.remove(this.projectileBatch);this.projectileGeometry.dispose();this.projectileMaterial.dispose();this.effectGeometry.dispose();this.projectilePool.free.length=0;this.effectPool.free.length=0;
  for(let i=0;i<this.damageNumbers.length;i++){const n=this.damageNumbers[i];this.world.scene.remove(n.sprite);n.texture.dispose();n.material.dispose()}
  for(let i=0;i<this.damageNumberPool.length;i++){const n=this.damageNumberPool[i];this.world.scene.remove(n.sprite);n.texture.dispose();n.material.dispose()}
  this.damageNumbers.length=0;this.damageNumberPool.length=0;
 }
}