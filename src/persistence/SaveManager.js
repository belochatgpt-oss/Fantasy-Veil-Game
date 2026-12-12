const DB='fantasy-veil-save',STORE='records',KEY='profile';
export class SaveManager {
  constructor(){this.dbPromise=null}
  async open(){
    if(!('indexedDB'in window))return null;
    if(!this.dbPromise)this.dbPromise=new Promise((resolve)=>{
      const req=indexedDB.open(DB,1);
      req.onupgradeneeded=()=>req.result.createObjectStore(STORE);
      req.onsuccess=()=>resolve(req.result);req.onerror=()=>resolve(null);
    });
    return this.dbPromise;
  }
  async read(){
    const db=await this.open();
    if(db){const value=await new Promise(resolve=>{const r=db.transaction(STORE,'readonly').objectStore(STORE).get(KEY);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>resolve(null)});if(value)return value}
    try{return JSON.parse(localStorage.getItem('fantasy-veil-profile')||'null')}catch{return null}
  }
  async write(value){
    const db=await this.open();
    if(db)await new Promise(resolve=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).put(value,KEY);r.onsuccess=r.onerror=()=>resolve()});
    try{localStorage.setItem('fantasy-veil-profile',JSON.stringify(value))}catch{}
  }
  async clear(){const db=await this.open();if(db)await new Promise(resolve=>{const r=db.transaction(STORE,'readwrite').objectStore(STORE).delete(KEY);r.onsuccess=r.onerror=()=>resolve()});try{localStorage.removeItem('fantasy-veil-profile')}catch{}}
}