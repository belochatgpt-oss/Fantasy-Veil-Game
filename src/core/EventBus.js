export class EventBus {
  constructor(){ this.events = new Map(); }
  on(name, listener){
    if(!this.events.has(name)) this.events.set(name,new Set());
    this.events.get(name).add(listener);
    return ()=>this.off(name,listener);
  }
  once(name, listener){
    const remove=this.on(name,(payload)=>{remove();listener(payload)});
    return remove;
  }
  off(name,listener){this.events.get(name)?.delete(listener)}
  emit(name,payload={}){for(const listener of this.events.get(name)||[]) listener(payload)}
  clear(){this.events.clear()}
}