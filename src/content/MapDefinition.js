import * as THREE from 'three';

/**
 * World-space dimensions are metres. These are authoring constraints used by
 * all environment, tower and enemy builders.
 */
export const SCALE = Object.freeze({
  unitMetres: 1,
  pathWidth: 3.0,
  airLaneWidth: 1.15,
  enemyWidth: Object.freeze({ min: 0.8, max: 1.4, boss: 3.0 }),
  towerFootprint: 2.2,
  towerHeight: Object.freeze({ min: 4.0, max: 6.0 }),
  bushHeight: Object.freeze({ min: 0.6, max: 1.5 }),
  treeHeight: Object.freeze({ min: 7.0, max: 14.0 }),
  boulderDiameter: Object.freeze({ min: 0.5, max: 3.0 }),
  riverWidth: Object.freeze({ min: 4.0, max: 6.0 }),
  bridgeWidth: 4.0
});

const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const smoothstep=(a,b,value)=>{const t=clamp((value-a)/(b-a),0,1);return t*t*(3-2*t)};
const point3=point=>new THREE.Vector3(Number(point[0])||0,Number(point[1])||0,Number(point[2])||0);
const point2=point=>[Number(point[0])||0,Number(point[1])||0];

function makeCurve(points,closed=false,map=null,heightOffset=0){
  if(!Array.isArray(points)||points.length<2)throw new Error('A map path or river requires at least two control points.');
  const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(p[0],map?terrainHeightAt(map,p[0],p[1])+heightOffset:heightOffset,p[1])),closed,'centripetal',0.5);
  curve.arcLengthDivisions=512;
  curve.updateArcLengths();
  return curve;
}

function sampleCurve(curve,steps=240){
  const count=Math.max(16,Math.floor(steps));
  const vectors=curve.getSpacedPoints(count);
  let length=0,previous=vectors[0];
  const samples=vectors.map((point,index)=>{
    if(index){length+=point.distanceTo(previous);previous=point}
    return [point.x,point.z,length];
  });
  return samples;
}

function indexById(items=[]){return new Map(items.map(item=>[item.id,item]))}

export function terrainHeightAt(map,x,z){
  const width=Math.max(1,map.size.width),depth=Math.max(1,map.size.depth);
  const amplitude=Math.max(0.1,map.terrain?.heightAmplitude??0.8);
  const nx=Math.abs(x)/(width*.5),nz=Math.abs(z)/(depth*.5);
  const edge=Math.max(nx,nz);
  const fade=smoothstep(.82,1.46,edge);
  const seed=(map.seed??map.chapter*9017)>>>0;
  const phase=(seed%997)*.001;
  const broad=
    Math.sin(x*.16+phase)*.31+
    Math.cos(z*.19-phase*.7)*.24+
    Math.sin((x+z)*.105+phase)*.20+
    Math.cos((x-z)*.071-phase)*.15;
  const ridge=Math.pow(Math.max(0,Math.sin((x*.082+z*.061)+phase)),2)*.24;
  const detail=Math.sin(x*.57+z*.39+phase)*Math.cos(z*.43-x*.25)*.045;
  // The meadow is the flattest part of the same continuous heightfield.
  // Its transition to rolling forest ground is a smoothstep, never a hard edge.
  const meadowFactor=.12+.88*fade;
  return .025+(broad+ridge)*amplitude*meadowFactor+detail*amplitude*(.12+.88*fade);
}

export function createMapDefinition(map,{pathSamples=240,riverSamples=320}={}){
  if(!map?.size||!Array.isArray(map.paths)||!map.paths.length)throw new Error('Invalid MapDefinition: size and paths are required.');
  const junctions=indexById(map.junctions||[]);
  const paths=[];
  const roadSegments=[];
  for(const entry of map.paths){
    const junction=entry.mergeInto?junctions.get(entry.mergeInto):null;
    if(entry.mergeInto&&!junction)throw new Error('Path '+entry.id+' references missing junction '+entry.mergeInto);
    const branchPoints=(entry.points||[]).map(point2);
    const fullPoints=junction?[...branchPoints,...junction.points.slice(1).map(point2)]:branchPoints;
    const lane=entry.lane||'ground',pathHeight=lane==='air'?(entry.height||4.2):0;
    const curve=makeCurve(fullPoints,false,map,pathHeight);
    const samples=sampleCurve(curve,pathSamples);
    const path={...entry,points:fullPoints,branchPoints,curve,samples,length:curve.getLength(),lane,height:pathHeight};
    paths.push(path);
    if(path.lane==='air'||!junction){
      roadSegments.push({id:path.id,lane:path.lane,width:path.width||(path.lane==='air'?SCALE.airLaneWidth:SCALE.pathWidth),height:path.height,curve:makeCurve(path.lane==='air'?fullPoints:branchPoints,false,map,path.lane==='air'?path.height:0),samples:sampleCurve(makeCurve(path.lane==='air'?fullPoints:branchPoints,false,map,path.lane==='air'?path.height:0),pathSamples),routeId:path.id});
    }else{
      const branchCurve=makeCurve(branchPoints);
      roadSegments.push({id:path.id+'-branch',lane:'ground',width:path.width||SCALE.pathWidth,height:0,curve:branchCurve,samples:sampleCurve(branchCurve,pathSamples),routeId:path.id,junction:junction.id});
    }
  }
  // A shared merge tail is drawn once; every simulation route still follows its
  // own full spline. This prevents two full-width road ribbons overlapping.
  for(const junction of map.junctions||[]){
    if(junction.kind==='merge'&&Array.isArray(junction.points)&&junction.points.length>=2){
      const curve=makeCurve(junction.points.map(point2),false,map,0);
      roadSegments.push({id:'junction:'+junction.id,lane:'ground',width:junction.width||SCALE.pathWidth,
        height:0,curve,samples:sampleCurve(curve,pathSamples),junction:junction.id,routeId:null});
    }
  }
  let river=null;
  if(map.river?.points?.length>=2){
    const points=map.river.points.map(point2),curve=makeCurve(points,false,map,-.24);
    river={...map.river,points,curve,samples:sampleCurve(curve,riverSamples),
      width:clamp(map.river.width||5,SCALE.riverWidth.min,SCALE.riverWidth.max)};
  }
  const spawn=map.spawnPortal||{position:[-map.size.width*.5-1,0,0],width:7,height:6.5,rotation:Math.PI*.5};
  const exit=map.exit||{position:[map.size.width*.5,0,0]};
  return Object.freeze({
    id:map.id,version:map.version||1,seed:(map.seed??map.chapter*9017)>>>0,
    size:Object.freeze({...map.size}),terrain:map.terrain||{},lighting:map.lighting||{},
    paths:Object.freeze(paths),roadSegments:Object.freeze(roadSegments),river,
    junctions:Object.freeze(map.junctions||[]),buildSlots:Object.freeze(map.buildSlots||[]),
    spawnPortal:Object.freeze({...spawn,position:[...spawn.position]}),
    exit:Object.freeze({...exit,position:[...exit.position]}),
    decor:Object.freeze({...map.decor}),map
  });
}

export function assertPathContinuity(definition,{sampleStep=1.0,boundsMargin=1}={}){
  const errors=[];
  const halfW=definition.size.width*.5,boundsD=definition.size.depth*.5;
  for(const path of definition.paths){
    const samples=path.samples;
    for(let i=0;i<samples.length;i++){
      const [x,z,distance]=samples[i];
      if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(distance))errors.push({path:path.id,index:i,reason:'non-finite'});
      if(Math.abs(x)>halfW+boundsMargin+18||Math.abs(z)>boundsD+boundsMargin+18)errors.push({path:path.id,index:i,reason:'outside-world',x,z});
      if(i&&distance-samples[i-1][2]>sampleStep*2.2)errors.push({path:path.id,index:i,reason:'sample-gap',gap:distance-samples[i-1][2]});
    }
  }
  if(definition.river)for(let i=1;i<definition.river.samples.length;i++){
    const gap=definition.river.samples[i][2]-definition.river.samples[i-1][2];
    if(!Number.isFinite(gap)||gap>sampleStep*2.2)errors.push({path:definition.river.id,index:i,reason:'river-gap',gap});
  }
  return {ok:errors.length===0,errors};
}
