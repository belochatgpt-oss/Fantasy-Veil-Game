import {readFile} from 'node:fs/promises';
import {strict as assert} from 'node:assert';
import {getMapBakeFrame} from '../src/rendering/MapBaker.js';

const json=async path=>JSON.parse(await readFile(path,'utf8'));
const config=await json('content/config.json');
const index=await json('content/maps/index.json');
const aspects=[16/9,19.5/9,21/9,4/3];
assert(config.cameraModes.bakeVersion>=4,'Map bake version must be incremented for the rebuilt painterly baker');
assert(config.cameraModes.twoDQuality?.Crisp===4096,'Crisp mode must use the maximum configured bake resolution');
assert(config.cameraModes.twoDQuality?.Balanced===3072,'Balanced mode must use a reduced bake resolution');
assert(config.cameraModes.twoDQuality?.Fast===2048,'Fast mode must use the smallest bake resolution');

const maps=[];
for(const filename of index.maps){
 const map=await json('content/maps/'+filename);
 assert(map.paths?.some(path=>path.lane==='ground'),'Map has no ground paths: '+map.id);
 assert(map.paths?.some(path=>path.lane==='air'),'Map has no air lane: '+map.id);
 assert(map.buildSlots?.length>=4,'Map has insufficient build slots: '+map.id);
 maps.push(map);
 for(const aspect of aspects){
  const frame=getMapBakeFrame(map,config.cameraModes.twoDFrameMargin,aspect);
  const actual=frame.worldW/frame.worldD;
  assert(Math.abs(actual-aspect)<.002,'Map bake frame does not match aspect '+aspect+' for '+map.id);
  assert(frame.worldW>=map.size.width+16,'Map bake has insufficient horizontal world shell: '+map.id);
  assert(frame.worldD>=map.size.depth+5.6,'Map bake has insufficient vertical world shell: '+map.id);
  for(const route of map.paths)for(const point of route.points){
   assert(point[0]>=-frame.worldW*.5&&point[0]<=frame.worldW*.5,'Path X outside baked world: '+map.id+'/'+route.id);
   assert(point[1]>=-frame.worldD*.5&&point[1]<=frame.worldD*.5,'Path Z outside baked world: '+map.id+'/'+route.id);
  }
 }
}
const baker=await readFile('src/rendering/MapBaker.js','utf8');
assert(baker.includes("const base=air?scale*.8:scale*3.55"),'Ground path must be materially wider than air lanes');
assert(baker.includes("'#d9be86'")&&baker.includes("'#c9a66b'"),'Warm, readable path core colours must be present');
assert(baker.includes('drawTree(ctx')&&baker.includes("'#a7d67b'"),'Layered canopy tree stamps must be present');
assert(baker.includes('validateMapBake')&&baker.includes('getImageData'),'The path-pixel self-test must sample generated image pixels');
assert(!baker.includes('width*worldD*.72/worldW'),'Legacy aspect-ratio distortion must not return');
console.log('Map-bake structural checks passed for '+maps.length+' maps across '+aspects.length+' viewport ratios.');
console.log('Canvas pixel-path validation runs in the browser before each map bake becomes active.');
