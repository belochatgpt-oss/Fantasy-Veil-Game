export class StatusSystem{
 constructor(definitions,events){this.defs=definitions;this.events=events}
 apply(target,id,source={}){
  const def=this.defs[id];if(!def)return;
  target.statuses ||= new Map();const existing=target.statuses.get(id);
  if(existing){if(def.stacking==='refresh')existing.remaining=def.duration;if(def.stacking==='max')existing.remaining=Math.max(existing.remaining,def.duration);if(def.stacking==='replace')target.statuses.set(id,{id,remaining:def.duration,source});return}
  target.statuses.set(id,{id,remaining:def.duration,source,tick:0});
  this.events.emit('onStatusApplied',{target,status:id});
 }
 update(target,dt,damage){
  if(!target.statuses)return;
  for(const [id,s] of target.statuses){const def=this.defs[id];s.remaining-=dt;
   if(def.damagePerSecond){s.tick+=dt;while(s.tick>=.5){s.tick-=.5;damage(target,def.damagePerSecond*.5,'status-'+id)}}
   if(s.remaining<=0)target.statuses.delete(id);
  }
 }
 multiplier(target){let speed=1;for(const [id] of target.statuses||[]){const d=this.defs[id];if(d.speedMultiplier)speed=Math.min(speed,d.speedMultiplier)}return speed}
 prevented(target){return target.statuses?.has('stun')||false}
 damageMultiplier(target){let m=1;if(target.statuses?.has('weakness'))m*=this.defs.weakness.damageTakenMultiplier||1;if(target.statuses?.has('armor'))m*=1-(this.defs.armor.damageReduction||0);return m}
}