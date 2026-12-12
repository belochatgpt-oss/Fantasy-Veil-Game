export class ObjectPool {
  constructor(factory,reset,initial=0){this.factory=factory;this.reset=reset;this.free=[];this.active=new Set();for(let i=0;i<initial;i++)this.free.push(factory())}
  acquire(data){const item=this.free.pop()||this.factory();this.reset?.(item,data);this.active.add(item);return item}
  release(item){if(!this.active.delete(item))return;item.visible=false;if(item.mesh)item.mesh.visible=false;this.free.push(item)}
  releaseAll(){for(const item of this.active){item.visible=false;if(item.mesh)item.mesh.visible=false;this.free.push(item)}this.active.clear()}
  get size(){return this.active.size}
}