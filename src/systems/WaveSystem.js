export class WaveSystem{
 constructor(map,enemyDefs,economy,difficulty,events){this.map=map;this.enemyDefs=enemyDefs;this.economy=economy;this.difficulty=difficulty;this.events=events;this.wave=0;this.queue=[];this.timer=0;this.active=0;this.running=false;this.total=0}
 makeWave(number){
  const source=this.map.waves?.[Math.min(number-1,(this.map.waves?.length||1)-1)];
  if(source&&number<=(this.map.waves?.length||0))return source.groups.map(g=>({...g,remaining:g.count}));
  const patterns=Object.keys(this.enemyDefs),groups=[];
  if(number%5===0)groups.push({enemy:'boss',count:1,interval:2,remaining:1});
  if(number%3===0)groups.push({enemy:'flyer',count:Math.ceil(number*.8),interval:.9,remaining:Math.ceil(number*.8)});
  groups.push({enemy:number%4===0?'brute':number%3===0?'runner':'wisp',count:6+number*2,interval:Math.max(.42,1.2-number*.018),remaining:6+number*2});
  if(number>4)groups.push({enemy:number%2?'swarmer':'healer',count:4+number,interval:.8,remaining:4+number});
  return groups;
 }
 start(early=false){
  if(this.running)return false;this.wave++;this.groups=this.makeWave(this.wave);this.queue=[...this.groups];this.timer=0;this.active=0;this.running=true;this.total=this.groups.reduce((n,g)=>n+g.count,0);this.events.emit('onWaveStart',{wave:this.wave,early,total:this.total});return true;
 }
 update(dt,spawn){
  if(!this.running)return;this.timer-=dt;
  if(this.queue.length&&this.timer<=0){let g=null;for(let i=0;i<this.queue.length;i++){if(this.queue[i].remaining>0){g=this.queue[i];break}}if(g){const def=this.enemyDefs[g.enemy];if(def){spawn(def,this.wave);g.remaining--;this.active++;this.timer=g.interval}if(g.remaining<=0){let exhausted=true;for(let i=0;i<this.queue.length;i++){if(this.queue[i].remaining>0){exhausted=false;break}}if(exhausted)this.queue.length=0}}else this.queue.length=0}
 }
 onEnemyRemoved(){this.active=Math.max(0,this.active-1)}
 checkClear(onClear){if(this.running&&!this.queue.length&&this.active<=0){this.running=false;onClear({wave:this.wave,reward:this.economy.waveClearBase+this.wave*this.economy.waveClearPerWave})}}
 get remainingToSpawn(){return this.queue.reduce((n,g)=>n+g.remaining,0)}
}