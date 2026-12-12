const DB_NAME='fantasy-veil-map-bakes';
const STORE='bakes';
const MAP_BAKE_VERSION=3;

function hashText(value){
 let hash=2166136261;
 for(let i=0;i<value.length;i++){hash^=value.charCodeAt(i);hash=Math.imul(hash,16777619)}
 return (hash>>>0).toString(16);
}

export class MapBakeCache{
 constructor(){this.dbPromise=null}
 keyFor(map,margin=8){
  const stable={version:MAP_BAKE_VERSION,id:map.id,chapter:map.chapter,size:map.size,paths:map.paths,
   slots:map.buildSlots,decor:map.decor,terrain:map.terrain,margin};
  return 'map-bake-v'+MAP_BAKE_VERSION+'-'+map.id+'-'+hashText(JSON.stringify(stable));
 }
 open(){
  if(!('indexedDB'in window))return Promise.resolve(null);
  if(!this.dbPromise)this.dbPromise=new Promise(resolve=>{
   const request=indexedDB.open(DB_NAME,1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE)};
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>resolve(null);
  });
  return this.dbPromise;
 }
 async read(key){
  const db=await this.open();if(!db)return null;
  const record=await new Promise(resolve=>{
   const request=db.transaction(STORE,'readonly').objectStore(STORE).get(key);
   request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>resolve(null);
  });
  if(!record?.blob||typeof createImageBitmap!=='function')return null;
  try{return await createImageBitmap(record.blob)}catch{return null}
 }
 async write(key,canvas){
  const db=await this.open();if(!db||!canvas.toBlob)return false;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',.94));
  if(!blob)return false;
  return new Promise(resolve=>{
   const request=db.transaction(STORE,'readwrite').objectStore(STORE).put({blob,createdAt:Date.now(),version:MAP_BAKE_VERSION},key);
   request.onsuccess=()=>resolve(true);request.onerror=()=>resolve(false);
  });
 }
 async getOrCreate(map,margin,bake){
  const key=this.keyFor(map,margin),cached=await this.read(key);
  if(cached)return {image:cached,key,cached:true};
  const canvas=await bake();
  await this.write(key,canvas);
  if(typeof createImageBitmap==='function'){
   try{return {image:await createImageBitmap(canvas),key,cached:false}}catch{}
  }
  return {image:canvas,key,cached:false};
 }
 dispose(){this.dbPromise?.then(db=>db?.close());this.dbPromise=null}
}
