import * as THREE from 'three';
import {RenderBackend} from './RenderBackend.js';

export class Render25D extends RenderBackend{
 constructor(renderer){super('free25d',renderer.canvas);this.renderer=renderer}
 async init(map,world,session){this.map=map;this.world=world;this.syncEntities(session)}
 resize(){this.renderer.resize()}
 syncEntities(session){super.syncEntities(session);if(session)this.renderer.setGameStats(session)}
 renderFrame(delta,time,session){this.syncEntities(session);this.renderer.render(delta,time,session)}
 screenToWorld(clientX,clientY){
  const point=this.renderer.groundPoint({clientX,clientY});
  return point?{x:point.x,z:point.z,y:point.y}:null;
 }
 worldToScreen(x,z,out={x:0,y:0}){
  const v=new THREE.Vector3(x,0,z).project(this.renderer.camera);
  const rect=this.canvas.getBoundingClientRect();
  out.x=rect.left+(v.x*.5+.5)*rect.width;
  out.y=rect.top+(-v.y*.5+.5)*rect.height;
  return out;
 }
 recenter(){this.renderer.cameraController.focusOverview()}
 setProfilerVisible(value){this.renderer.setProfilerVisible(value)}
 dispose(){}
}
