import {readFile} from 'node:fs/promises';

const json=async path=>JSON.parse(await readFile(path,'utf8'));
const [config,towers,enemies,projectiles,statuses,abilities,items,chapters,grove,skywater,chapter1,chapter2]=await Promise.all([
  json('content/config.json'),json('content/towers.json'),json('content/enemies.json'),
  json('content/projectiles.json'),json('content/status-effects.json'),json('content/abilities.json'),
  json('content/items.json'),json('content/chapters.json'),json('content/maps/veiled-grove.json'),
  json('content/maps/skywater-ruins.json'),json('content/story/chapter-01.json'),json('content/story/chapter-02.json')
]);
const failures=[];
const assert=(condition,message)=>{if(!condition)failures.push(message)};
const checkEntries=(entries,label)=>Object.entries(entries).forEach(([id,item])=>assert(item.id===id,label+' key/id mismatch: '+id));
checkEntries(towers,'Tower');checkEntries(enemies,'Enemy');checkEntries(projectiles,'Projectile');checkEntries(statuses,'Status');checkEntries(abilities,'Ability');checkEntries(items,'Item');
for(const [id,tower] of Object.entries(towers)){
  assert(Array.isArray(tower.behaviors)&&tower.behaviors.length>0,'Tower has no behaviors: '+id);
  assert(Array.isArray(tower.upgrades)&&tower.upgrades.length===2,'Tower must define Tier II and Tier III: '+id);
  assert(!!tower.upgrades[1]?.branches?.A&&!!tower.upgrades[1]?.branches?.B,'Tower requires Tier III A/B branches: '+id);
  assert(['single-target','splash','slow-control','damage-over-time','support-buff','anti-air'].includes(tower.role),'Unknown tower role: '+id);
}
for(const [id,enemy] of Object.entries(enemies)){
  assert(['ground','air'].includes(enemy.lane),'Enemy lane must be ground or air: '+id);
  assert(enemy.health>0&&enemy.speed>0,'Enemy health/speed must be positive: '+id);
  assert(Array.isArray(enemy.behaviors),'Enemy behaviors missing: '+id);
}
for(const [id,map] of [['veiled-grove',grove],['skywater-ruins',skywater]]){
  assert(map.id===id,'Map id mismatch: '+id);
  assert(map.paths?.length>=2,'Map needs multiple paths: '+id);
  assert(map.paths.some(p=>p.lane==='ground')&&map.paths.some(p=>p.lane==='air'),'Map needs ground and air paths: '+id);
  assert(map.buildSlots?.length>=4,'Map needs at least four build slots: '+id);
  for(const path of map.paths)assert(path.points?.length>=2,'Path has too few points: '+id+'/'+path.id);
  for(const wave of map.waves||[])for(const group of wave.groups||[])assert(!!enemies[group.enemy],'Unknown enemy in map wave: '+id+'/'+group.enemy);
}
for(const [n,chapter] of Object.entries(chapters)){
  assert(chapter.id===Number(n),'Chapter key/id mismatch: '+n);
  assert([grove.id,skywater.id].includes(chapter.map),'Chapter references missing map: '+n);
  assert(!!enemies[chapter.boss],'Chapter references missing boss: '+n);
}
for(const [name,story] of [['chapter1',chapter1],['chapter2',chapter2]]){
  assert(story.scenes?.intro?.length>0,'Story intro is required: '+name);
  for(const [scene,lines] of Object.entries(story.scenes||{}))for(const line of lines)assert(line.speaker&&line.text,'Story dialogue line needs speaker and text: '+name+'/'+scene);
}
assert(config.quality?.Ultra&&config.quality?.High&&config.quality?.Medium,'All three quality presets are required');
assert(config.economy?.startingEssence>0&&config.difficulty?.heartrootHealth>0,'Economy and Heartroot config are required');
if(failures.length){console.error('CONTENT VALIDATION FAILED');failures.forEach(x=>console.error(' - '+x));process.exit(1)}
console.log('Validated '+Object.keys(towers).length+' Wards, '+Object.keys(enemies).length+' enemies, '+Object.keys(projectiles).length+' projectiles, '+Object.keys(statuses).length+' statuses, '+Object.keys(abilities).length+' abilities, '+Object.keys(items).length+' items, '+Object.keys(chapters).length+' chapters, and 2 maps.');
