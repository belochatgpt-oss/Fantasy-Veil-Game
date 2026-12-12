const ROOT=new URL('../../content/',import.meta.url);
const FILES={
  config:'config.json',
  towers:'towers.json',
  enemies:'enemies.json',
  statuses:'status-effects.json',
  abilities:'abilities.json',
  grove:'maps/veiled-grove.json',
  skywater:'maps/skywater-ruins.json',
  locale:'localization/en.json',
  chapter1:'story/chapter-01.json',
  chapter2:'story/chapter-02.json',
  projectiles:'projectiles.json',
  items:'items.json',
  chapters:'chapters.json'
};
export class ContentRegistry{
  constructor(){this.data={}}
  async load(onProgress=()=>{}){
    const entries=Object.entries(FILES);let complete=0;
    await Promise.all(entries.map(async([key,file])=>{
      const response=await fetch(new URL(file,ROOT),{cache:'no-cache'});
      if(!response.ok)throw new Error('Could not load content/'+file+' ('+response.status+')');
      this.data[key]=await response.json();complete++;onProgress(complete/entries.length,key);
    }));
    this.validate();return this;
  }
  validate(){
    for(const id of Object.keys(this.data.towers||{})){
      const tower=this.data.towers[id];
      if(tower.id!==id||!Array.isArray(tower.behaviors))throw new Error('Invalid tower definition: '+id);
    }
    for(const [key,map] of Object.entries({grove:this.data.grove,skywater:this.data.skywater})){
      if(!map?.id||!Array.isArray(map.paths)||!Array.isArray(map.buildSlots))throw new Error('Invalid map content: '+key);
    }
    for(const key of ['chapter1','chapter2']){
      if(!this.data[key]?.scenes||!this.data[key]?.id)throw new Error('Invalid story content: '+key);
    }
    if(!this.data.projectiles||!this.data.items||!this.data.chapters)throw new Error('Projectiles, items, and chapters are required content registries');
  }
  tower(id){return this.data.towers[id]}
  enemy(id){return this.data.enemies[id]}
  map(id){if(this.data[id])return this.data[id];return [this.data.grove,this.data.skywater].find(m=>m?.id===id)||this.data.grove}
}