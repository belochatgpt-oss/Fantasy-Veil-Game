/** Stable MaxRects sprite atlas. The active atlas is never mutated during a build. */
export class SpriteAtlas{
 constructor({width=4096,height=4096,padding=4}={}){
  this.width=width;this.height=height;this.padding=padding;this.frames=new Map();this.canvas=null;
  this.cached=false;this.ready=false;this.pageCount=1;this.key='';
 }
 intersects(a,b){return !(b.x>=a.x+a.w||b.x+b.w<=a.x||b.y>=a.y+a.h||b.y+b.h<=a.y)}
 contains(a,b){return b.x>=a.x&&b.y>=a.y&&b.x+b.w<=a.x+a.w&&b.y+b.h<=a.y+a.h}
 splitFreeNode(free,used){
  const next=[];
  for(const node of free){
   if(!this.intersects(node,used)){next.push(node);continue}
   if(used.x<node.x+node.w&&used.x+used.w>node.x){
    if(used.y>node.y&&used.y<node.y+node.h)next.push({x:node.x,y:node.y,w:node.w,h:used.y-node.y});
    if(used.y+used.h<node.y+node.h)next.push({x:node.x,y:used.y+used.h,w:node.w,h:node.y+node.h-(used.y+used.h)});
   }
   if(used.y<node.y+node.h&&used.y+used.h>node.y){
    if(used.x>node.x&&used.x<node.x+node.w)next.push({x:node.x,y:node.y,w:used.x-node.x,h:node.h});
    if(used.x+used.w<node.x+node.w)next.push({x:used.x+used.w,y:node.y,w:node.x+node.w-(used.x+used.w),h:node.h});
   }
  }
  for(let i=0;i<next.length;i++)for(let j=i+1;j<next.length;j++){
   if(this.contains(next[i],next[j])){next.splice(j,1);j--}
   else if(this.contains(next[j],next[i])){next.splice(i,1);i--;break}
  }
  return next.filter(r=>r.w>0&&r.h>0);
 }
 findPosition(free,w,h){
  let best=null,bestShort=Infinity,bestLong=Infinity;
  for(const node of free){
   if(w>node.w||h>node.h)continue;
   const dw=Math.abs(node.w-w),dh=Math.abs(node.h-h),short=Math.min(dw,dh),long=Math.max(dw,dh);
   if(short<bestShort||(short===bestShort&&long<bestLong)){best={x:node.x,y:node.y,w,h};bestShort=short;bestLong=long}
  }
  return best;
 }
 openCache(){
  if(!('indexedDB'in window))return Promise.resolve(null);
  if(!this.dbPromise)this.dbPromise=new Promise(resolve=>{
   const request=indexedDB.open('fantasy-veil-sprite-atlases',1);
   request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('atlases'))request.result.createObjectStore('atlases')};
   request.onsuccess=()=>resolve(request.result);request.onerror=()=>resolve(null);
  });
  return this.dbPromise;
 }
 async readCache(key){
  const db=await this.openCache();if(!db)return null;
  return new Promise(resolve=>{
   const request=db.transaction('atlases','readonly').objectStore('atlases').get(key);
   request.onsuccess=()=>resolve(request.result||null);request.onerror=()=>resolve(null);
  });
 }
 async writeCache(key){
  const db=await this.openCache();if(!db||!this.canvas?.toBlob)return false;
  const blob=await new Promise(resolve=>this.canvas.toBlob(resolve,'image/webp',.96));if(!blob)return false;
  const record={blob,width:this.canvas.width,height:this.canvas.height,frames:Object.fromEntries(this.frames)};
  return new Promise(resolve=>{
   const request=db.transaction('atlases','readwrite').objectStore('atlases').put(record,key);
   request.onsuccess=()=>resolve(true);request.onerror=()=>resolve(false);
  });
 }
 async buildCached(key,entriesOrFactory){
  const cached=await this.readCache(key);
  if(cached?.blob&&typeof createImageBitmap==='function'){
   try{
    this.canvas=await createImageBitmap(cached.blob);this.frames=new Map(Object.entries(cached.frames||{}));
    this.width=cached.width;this.height=cached.height;this.cached=true;this.ready=this.frames.size>0;this.key=key;
    if(this.ready)return this;
   }catch{}
  }
  const entries=typeof entriesOrFactory==='function'?entriesOrFactory():entriesOrFactory;
  this.build(entries);this.cached=false;this.key=key;this.ready=this.frames.size>0;
  await this.writeCache(key);return this;
 }
 build(entries){
  this.frames.clear();
  const padding=this.padding,sorted=[...entries].sort((a,b)=>(b.image.height*b.image.width)-(a.image.height*a.image.width));
  let free=[{x:0,y:0,w:this.width,h:this.height}],placed=[];
  for(const entry of sorted){
   const w=entry.image.width+padding*2,h=entry.image.height+padding*2,pos=this.findPosition(free,w,h);
   if(!pos)throw new Error('Sprite atlas exceeds one 4096px page; lower sprite resolution or enable atlas paging.');
   free=this.splitFreeNode(free,pos);placed.push({entry,x:pos.x+padding,y:pos.y+padding,w:entry.image.width,h:entry.image.height});
  }
  const usedHeight=placed.reduce((max,item)=>Math.max(max,item.y+item.h+padding),1);
  const canvas=document.createElement('canvas');canvas.width=this.width;canvas.height=Math.min(this.height,2**Math.ceil(Math.log2(usedHeight)));
  const ctx=canvas.getContext('2d');
  for(const item of placed){
   // Two-pixel edge extrusion prevents transparent seams under linear filtering.
   const {x,y,w,h,entry}=item;ctx.drawImage(entry.image,x,y,w,h);
   ctx.drawImage(entry.image,0,0,w,1,x,y-padding,w,padding);
   ctx.drawImage(entry.image,0,h-1,w,1,x,y+h,w,padding);
   ctx.drawImage(entry.image,0,0,1,h,x-padding,y,padding,h);
   ctx.drawImage(entry.image,w-1,0,1,h,x+w,y,padding,h);
   this.frames.set(entry.key,{x,y,width:w,height:h});
  }
  this.canvas=canvas;this.height=canvas.height;this.ready=this.frames.size>0;return this;
 }
 draw(ctx,key,x,y,width,height){
  const frame=this.frames.get(key);if(!frame||!this.canvas)return false;
  ctx.drawImage(this.canvas,frame.x,frame.y,frame.width,frame.height,x,y,width,height);return true;
 }
 get estimatedBytes(){return this.canvas?this.canvas.width*this.canvas.height*4:0}
 dispose(){this.frames.clear();this.canvas?.close?.();this.canvas=null;this.ready=false;this.dbPromise?.then(db=>db?.close());this.dbPromise=null}
}
