const ROOT=new URL('../../content/',import.meta.url);
const FILES={
  config:'config.json',
  towers:'towers.json',
  enemies:'enemies.json',
  statuses:'status-effects.json',
  abilities:'abilities.json',
  mapIndex:'maps/index.json',
  locale:'localization/en.json',
  chapter1:'story/chapter-01.json',
  chapter2:'story/chapter-02.json',
  projectiles:'projectiles.json',
  items:'items.json',
  chapters:'chapters.json'
};

async function fetchJSON(file){
 const response=await fetch(new URL(file,ROOT),{cache:'no-cache'});
 if(!response.ok)throw new Error('Could not load content/'+file+' ('+response.status+')');
 return response.json();
}

export class ContentRegistry{
 constructor(){this.data={}}
 async load(onProgress=()=>{}){
  const entries=Object.entries(FILES);let complete=0,total=entries.length;
  await Promise.all(entries.map(async([key,file])=>{
   this.data[key]=await fetchJSON(file);complete++;onProgress(complete/total,key);
  }));
  const files=this.data.mapIndex?.maps;
  if(!Array.isArray(files)||!files.length)throw new Error('content/maps/index.json must list at least one map JSON file.');
  total+=files.length;
  const maps=await Promise.all(files.map(async file=>{
   if(typeof file!=='string'||!file.endsWith('.json')||file.includes('..')||file.includes('/'))
    throw new Error('Invalid map manifest entry: '+String(file));
   const map=await fetchJSON('maps/'+file);complete++;onProgress(complete/total,'map:'+map.id);
   if(!map.id)throw new Error('Map file has no id: '+file);
   return map;
  }));
  const ids=new Set();
  for(const map of maps){if(ids.has(map.id))throw new Error('Duplicate map id: '+map.id);ids.add(map.id);this.data[map.id]=map}
  this.data.maps=maps;
  this.data.grove=maps.find(map=>map.id==='veiled-grove')||maps[0];
  this.data.skywater=maps.find(map=>map.id==='skywater-ruins')||null;
  this.validate();return this;
 }
 validate(){
  for(const id of Object.keys(this.data.towers||{})){
   const tower=this.data.towers[id];
   if(tower.id!==id||!Array.isArray(tower.behaviors))throw new Error('Invalid tower definition: '+id);
  }
  if(!Array.isArray(this.data.maps)||!this.data.maps.length)throw new Error('At least one map is required.');
  for(const map of this.data.maps){
   if(!map?.id||!Array.isArray(map.paths)||!Array.isArray(map.buildSlots))throw new Error('Invalid map content: '+map?.id);
  }
  for(const key of ['chapter1','chapter2']){
   if(!this.data[key]?.scenes||!this.data[key]?.id)throw new Error('Invalid story content: '+key);
  }
  if(!this.data.projectiles||!this.data.items||!this.data.chapters)throw new Error('Projectiles, items, and chapters are required content registries');
 }
 tower(id){return this.data.towers[id]}
 enemy(id){return this.data.enemies[id]}
 map(id){return this.data.maps?.find(map=>map.id===id)||null}
}
