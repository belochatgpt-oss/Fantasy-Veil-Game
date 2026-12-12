export class AbilitySystem{
 constructor(definitions,statusSystem,events){this.defs=definitions;this.status=statusSystem;this.events=events;this.cooldowns={rootSnare:0,sunburst:0,veilShift:0};this.buffs={}}
 cast(id,session){
  const def=this.defs[id];if(!def||this.cooldowns[id]>0)return false;this.cooldowns[id]=def.cooldown;const enemies=session.enemies;
  if(id==='rootSnare')enemies.filter(e=>!e.air).forEach(e=>this.status.apply(e,'slow'));
  if(id==='sunburst')enemies.forEach(e=>{const d=session.damage(e,def.damage,def.damageType,'sunburst');session.effect(e.position,0xffd17b,1.4)});
  if(id==='veilShift')this.buffs.veilShift=def.duration;
  this.events.emit('onAbilityCast',{id,definition:def});return true;
 }
 update(dt){for(const id of Object.keys(this.cooldowns))this.cooldowns[id]=Math.max(0,this.cooldowns[id]-dt);this.buffs.veilShift=Math.max(0,(this.buffs.veilShift||0)-dt)}
 fireRateMultiplier(){return this.buffs.veilShift > 0 ? 1/0.55 : 1}
}