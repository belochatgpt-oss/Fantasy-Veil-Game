const DB_NAME='fantasy-veil-map-bakes';
const STORE='bakes';
export const MAP_BAKE_VERSION=7;

function hashText(value){
 let hash=2166136261;
 for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619)}
 return (hash>>>0).toString(16);
}
export class MapBakeCache{
 constructor(){this.dbPromise=null;this.pending=new Map();this.reads=0;this.writes=0;this.hits=0;this.misses=0}
 keyFor(map,margin=8,bakeVersion=MAP_BAKE_VERSION,resolution=4096,aspect=1.78,deviceTier='high'){
  const stable={version:bakeVersion,mapVersion:map.version||1,seed:map.seed,id:map.id,chapter:map.chapter,size:map.size,paths:map.paths,junctions:map.junctions,river:map.river,slots:map.buildSlots,
   decor:map.decor,terrain:map.terrain,lighting:map.lighting,spawn:map.spawn,spawnPortal:map.spawnPortal,exit:map.exit,margin,resolution,aspect:Number(aspect.toFixed(3)),deviceTier};
  return 'map-bake-v'+bakeVersion+'-'+map.id+'-'+hashText(JSON.stringify(stable));
 }
 open(){
  if(!('indexedDB'in window))return Promise.resolve(null);
  if(!this.dbPromise)this.dbPromise=new Promise(resolve=>{
   const request=indexedDB.open(DB_NAME,1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE)};
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>resolve(null);
  });
  return this.dbPromise;
 }
 async read(key){
  this.reads++;
  const db=await this.open();if(!db)return null;
  const record=await new Promise(resolve=>{
   const request=db.transaction(STORE,'readonly').objectStore(STORE).get(key);
   request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>resolve(null);
  });
  if(!record?.blob||typeof createImageBitmap!=='function')return null;
  try{return {image:await createImageBitmap(record.blob),metadata:record.metadata||null}}catch{return null}
 }
 async write(key,canvas,bakeVersion=MAP_BAKE_VERSION,metadata=null){
  const db=await this.open();if(!db||!canvas.toBlob)return false;
  // Lossless PNG keeps the baked route colours stable for the pixel self-test.
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)return false;
  const ok=await new Promise(resolve=>{
   const request=db.transaction(STORE,'readwrite').objectStore(STORE).put({blob,createdAt:Date.now(),version:bakeVersion,metadata},key);
   request.onsuccess=()=>resolve(true);request.onerror=()=>resolve(false);
  });
  if(ok)this.writes++;return ok;
 }
 async getOrCreate(map,margin,bake,bakeVersion=MAP_BAKE_VERSION,options={}){
  const key=this.keyFor(map,margin,bakeVersion,options.resolution||4096,options.aspect||16/9,options.deviceTier||'high');
  let task=this.pending.get(key);
  if(!task){
   task=(async()=>{
    const cached=await this.read(key);
    if(cached){this.hits++;return {image:cached.image,metadata:cached.metadata,key,cached:true}}
    this.misses++;
    const generated=await bake(),canvas=generated.canvas||generated;
    const metadata=generated.canvas?{worldW:generated.worldW,worldD:generated.worldD,ppu:generated.ppu,aspect:generated.frame?.aspect||options.aspect,frame:generated.frame,paths:generated.paths}:null;
    await this.write(key,canvas,bakeVersion,metadata);
    if(typeof createImageBitmap==='function'){
     try{return {image:await createImageBitmap(canvas),metadata,key,cached:false}}catch{}
    }
    return {image:canvas,metadata,key,cached:false};
   })();
   this.pending.set(key,task);
  }
  try{
   const shared=await task;
   // Each renderer init owns its own ImageBitmap. A stale init can safely
   // dispose its copy without closing the image used by a newer init.
   const image=shared.image&&typeof createImageBitmap==='function'
    ?await createImageBitmap(shared.image):shared.image;
   return {...shared,image};
  }finally{
   if(this.pending.get(key)===task)this.pending.delete(key);
  }
 }
 dispose(){this.pending.clear();this.dbPromise?.then(db=>db?.close());this.dbPromise=null}
}
