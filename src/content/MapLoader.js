export class MapLoader{
 constructor(registry,worldFactory){this.registry=registry;this.worldFactory=worldFactory}
 async load(id,renderer,textures,quality,events){
  const map=this.registry.map(id);if(!map)throw new Error('Unknown map: '+id);
  const world=this.worldFactory(renderer.scene,map,textures,quality,events);world.build();return {map,world};
 }
}