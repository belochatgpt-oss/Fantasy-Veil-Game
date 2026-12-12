import * as THREE from 'three';

/**
 * Camera movement is constrained by the ground-plane projection of all four
 * viewport corners. It does not clamp the camera target using guessed pixel
 * margins: the legal target interval is derived from the current orthographic
 * frustum, zoom, pitch, yaw, and viewport aspect.
 */
export class CameraController {
  constructor(renderer, canvas, options = {}) {
    this.renderer = renderer;
    this.camera = renderer.camera;
    this.target = renderer.target;
    this.canvas = canvas;
    this.options = {
      minZoomFloor: options.minZoomFloor ?? 0.48,
      maxZoom: options.maxZoom ?? 3.2,
      minPitch: THREE.MathUtils.degToRad(options.minPitchDegrees ?? 38),
      maxPitch: THREE.MathUtils.degToRad(options.maxPitchDegrees ?? 66),
      pitchSensitivity: options.pitchSensitivity ?? 0.002,
      yawLimit: THREE.MathUtils.degToRad(options.yawLimitDegrees ?? 25),
      doubleTapMs: options.doubleTapMs ?? 310,
      dragThreshold: options.dragThreshold ?? 5,
      inertiaFriction: options.inertiaFriction ?? 8.5
    };
    this.pitch = THREE.MathUtils.degToRad(options.pitchDegrees ?? 51);
    this.yaw = THREE.MathUtils.degToRad(options.yawDegrees ?? -8);
    this.baseYaw = this.yaw;
    this.radius = options.orbitRadius ?? 46;
    this.playableWidth = 30;
    this.playableDepth = 19;
    this.worldMargin = 34;
    this.bounds = { minX: -49, maxX: 49, minZ: -43.5, maxZ: 43.5 };
    this.targetLimits = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 };
    this.minZoom = this.options.minZoomFloor;
    this.maxZoom = this.options.maxZoom;
    this.velocityX = 0;
    this.velocityZ = 0;
    this.pointers = new Map();
    this.gestureMoved = false;
    this.gestureWasMulti = false;
    this.lastX = 0;
    this.lastY = 0;
    this.lastMoveAt = 0;
    this.startDistance = 0;
    this.startAngle = 0;
    this.startCentroidY = 0;
    this.startZoom = 1;
    this.startYaw = this.yaw;
    this.startPitch = this.pitch;
    this.lastTapAt = 0;
    this.lastTapX = 0;
    this.lastTapY = 0;

    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.pointerNdc = new THREE.Vector2();
    this.hitA = new THREE.Vector3();
    this.hitB = new THREE.Vector3();
    this.panDelta = new THREE.Vector3();
    this.raycaster = renderer.raycaster;
    this.cornerNdc = [
      new THREE.Vector2(-1, -1), new THREE.Vector2(1, -1),
      new THREE.Vector2(1, 1), new THREE.Vector2(-1, 1)
    ];
    this.cornerHits = [new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
    this.footprint = { minX:0,maxX:0,minZ:0,maxZ:0,width:0,depth:0 };

    this.onPointerDown = this.onPointerDown.bind(this);
    this.onPointerMove = this.onPointerMove.bind(this);
    this.onPointerUp = this.onPointerUp.bind(this);
    this.onWheel = this.onWheel.bind(this);
    this.canvas.style.touchAction = 'none';
    this.canvas.addEventListener('pointerdown', this.onPointerDown, { passive: true });
    this.canvas.addEventListener('pointermove', this.onPointerMove, { passive: true });
    this.canvas.addEventListener('pointerup', this.onPointerUp, { passive: true });
    this.canvas.addEventListener('pointercancel', this.onPointerUp, { passive: true });
    this.canvas.addEventListener('lostpointercapture', this.onPointerUp, { passive: true });
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.positionCamera();
  }

  setMapBounds(width, depth, camera = {}, margin = 34) {
    this.playableWidth = Math.max(4, width);
    this.playableDepth = Math.max(4, depth);
    this.worldMargin = Math.max(8, margin);
    const halfW = this.playableWidth * .5 + this.worldMargin;
    const halfD = this.playableDepth * .5 + this.worldMargin;
    this.bounds.minX = -halfW; this.bounds.maxX = halfW;
    this.bounds.minZ = -halfD; this.bounds.maxZ = halfD;
    if (Number.isFinite(camera.pitch)) this.pitch = THREE.MathUtils.clamp(
      THREE.MathUtils.degToRad(camera.pitch), this.options.minPitch, this.options.maxPitch
    );
    if (Number.isFinite(camera.yaw)) {
      this.yaw = THREE.MathUtils.degToRad(camera.yaw);
      this.baseYaw = this.yaw;
    }
    this.recomputeLimits();
    this.clampTarget();
    this.positionCamera();
  }

  positionCamera() {
    const cosPitch = Math.cos(this.pitch);
    const horizontal = this.radius * cosPitch;
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * horizontal,
      this.target.y + this.radius * Math.sin(this.pitch),
      this.target.z + Math.cos(this.yaw) * horizontal
    );
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld(true);
  }

  projectCorners(out = this.footprint) {
    this.camera.updateMatrixWorld(true);
    out.minX = Infinity; out.maxX = -Infinity;
    out.minZ = Infinity; out.maxZ = -Infinity;
    for (let i = 0; i < 4; i++) {
      this.raycaster.setFromCamera(this.cornerNdc[i], this.camera);
      const hit = this.raycaster.ray.intersectPlane(this.plane, this.cornerHits[i]);
      if (!hit) throw new Error('Camera ground-plane projection failed; adjust camera pitch.');
      const x = hit.x - this.target.x;
      const z = hit.z - this.target.z;
      if (x < out.minX) out.minX = x;
      if (x > out.maxX) out.maxX = x;
      if (z < out.minZ) out.minZ = z;
      if (z > out.maxZ) out.maxZ = z;
    }
    out.width = out.maxX - out.minX;
    out.depth = out.maxZ - out.minZ;
    return out;
  }

  recomputeLimits() {
    const oldZoom = this.camera.zoom;
    this.camera.zoom = 1;
    this.camera.updateProjectionMatrix();
    this.positionCamera();
    const unit = this.projectCorners({minX:0,maxX:0,minZ:0,maxZ:0,width:0,depth:0});
    const worldWidth = this.bounds.maxX - this.bounds.minX;
    const worldDepth = this.bounds.maxZ - this.bounds.minZ;
    const fitZoom = Math.max(unit.width / worldWidth, unit.depth / worldDepth) * 1.015;
    this.minZoom = Math.max(this.options.minZoomFloor, fitZoom);
    if (this.minZoom > this.maxZoom) this.maxZoom = this.minZoom + .25;
    this.camera.zoom = THREE.MathUtils.clamp(oldZoom, this.minZoom, this.maxZoom);
    this.camera.updateProjectionMatrix();
    this.positionCamera();
    this.computeTargetLimits();
  }

  computeTargetLimits() {
    this.positionCamera();
    const f = this.projectCorners({minX:0,maxX:0,minZ:0,maxZ:0,width:0,depth:0});
    this.targetLimits.minX = this.bounds.minX - f.minX;
    this.targetLimits.maxX = this.bounds.maxX - f.maxX;
    this.targetLimits.minZ = this.bounds.minZ - f.minZ;
    this.targetLimits.maxZ = this.bounds.maxZ - f.maxZ;
    if (this.targetLimits.minX > this.targetLimits.maxX) {
      const middle=(this.targetLimits.minX+this.targetLimits.maxX)*.5;
      this.targetLimits.minX=middle;this.targetLimits.maxX=middle;
    }
    if (this.targetLimits.minZ > this.targetLimits.maxZ) {
      const middle=(this.targetLimits.minZ+this.targetLimits.maxZ)*.5;
      this.targetLimits.minZ=middle;this.targetLimits.maxZ=middle;
    }
  }

  clampTarget() {
    this.computeTargetLimits();
    this.target.x = THREE.MathUtils.clamp(this.target.x,this.targetLimits.minX,this.targetLimits.maxX);
    this.target.z = THREE.MathUtils.clamp(this.target.z,this.targetLimits.minZ,this.targetLimits.maxZ);
    this.target.y = 0;
  }

  setZoom(value) {
    const next = THREE.MathUtils.clamp(value, this.minZoom, this.maxZoom);
    this.camera.zoom = next;
    this.camera.updateProjectionMatrix();
    this.computeTargetLimits();
    this.clampTarget();
    this.positionCamera();
  }

  onViewportChanged() {
    this.recomputeLimits();
    this.clampTarget();
    this.positionCamera();
  }

  worldPointAt(clientX, clientY, out) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.set(((clientX-rect.left)/rect.width)*2-1,-((clientY-rect.top)/rect.height)*2+1);
    this.raycaster.setFromCamera(this.pointerNdc,this.camera);
    return this.raycaster.ray.intersectPlane(this.plane,out);
  }

  setPan(dx,dz,elapsed) {
    const candidateX=this.target.x+dx,candidateZ=this.target.z+dz;
    const outsideX=candidateX<this.targetLimits.minX||candidateX>this.targetLimits.maxX;
    const outsideZ=candidateZ<this.targetLimits.minZ||candidateZ>this.targetLimits.maxZ;
    const resistance=(outsideX||outsideZ)?0.18:1;
    this.target.x=THREE.MathUtils.clamp(this.target.x+dx*resistance,this.targetLimits.minX,this.targetLimits.maxX);
    this.target.z=THREE.MathUtils.clamp(this.target.z+dz*resistance,this.targetLimits.minZ,this.targetLimits.maxZ);
    const safeDt=Math.max(.008,Math.min(.06,elapsed));
    this.velocityX=dx/safeDt;
    this.velocityZ=dz/safeDt;
    this.positionCamera();
  }

  onPointerDown(event) {
    if(event.pointerType==='mouse'&&event.button!==0)return;
    const point={x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY};
    this.pointers.set(event.pointerId,point);
    try{this.canvas.setPointerCapture(event.pointerId)}catch{}
    this.velocityX=0;this.velocityZ=0;
    if(this.pointers.size===1){
      this.lastX=event.clientX;this.lastY=event.clientY;
      this.lastMoveAt=performance.now();this.gestureMoved=false;this.gestureWasMulti=false;
      this.renderer.lastGestureMoved=false;
    }else if(this.pointers.size===2){
      this.gestureWasMulti=true;this.renderer.lastGestureMoved=true;
      const a=this.firstTwoPoints();
      const dx=a.b.x-a.a.x,dy=a.b.y-a.a.y;
      this.startDistance=Math.max(1,Math.hypot(dx,dy));
      this.startAngle=Math.atan2(dy,dx);
      this.startCentroidY=(a.a.y+a.b.y)*.5;
      this.startZoom=this.camera.zoom;this.startYaw=this.yaw;this.startPitch=this.pitch;
    }
  }

  firstTwoPoints() {
    let a=null,b=null;
    for(const point of this.pointers.values()){if(!a)a=point;else{b=point;break}}
    return {a,b};
  }

  onPointerMove(event) {
    const pointer=this.pointers.get(event.pointerId);if(!pointer)return;
    pointer.x=event.clientX;pointer.y=event.clientY;
    if(this.pointers.size>=2){
      const pair=this.firstTwoPoints(),dx=pair.b.x-pair.a.x,dy=pair.b.y-pair.a.y;
      const distance=Math.max(1,Math.hypot(dx,dy)),angle=Math.atan2(dy,dx);
      let angleDelta=angle-this.startAngle;
      if(angleDelta>Math.PI)angleDelta-=Math.PI*2;
      if(angleDelta<-Math.PI)angleDelta+=Math.PI*2;
      const centroidY=(pair.a.y+pair.b.y)*.5;
      this.camera.zoom=THREE.MathUtils.clamp(this.startZoom*(distance/this.startDistance),this.minZoom,this.maxZoom);
      this.yaw=THREE.MathUtils.clamp(this.startYaw+angleDelta,this.baseYaw-this.options.yawLimit,this.baseYaw+this.options.yawLimit);
      this.pitch=THREE.MathUtils.clamp(this.startPitch+(centroidY-this.startCentroidY)*this.options.pitchSensitivity,this.options.minPitch,this.options.maxPitch);
      this.camera.updateProjectionMatrix();this.recomputeLimits();this.clampTarget();this.positionCamera();
      this.gestureMoved=true;this.renderer.lastGestureMoved=true;return;
    }
    const dx=event.clientX-this.lastX,dy=event.clientY-this.lastY;
    if(!this.gestureMoved&&Math.hypot(event.clientX-pointer.startX,event.clientY-pointer.startY)>this.options.dragThreshold)this.gestureMoved=true;
    if(Math.abs(dx)+Math.abs(dy)<.25)return;
    const previous=this.worldPointAt(this.lastX,this.lastY,this.hitA);
    const current=this.worldPointAt(event.clientX,event.clientY,this.hitB);
    const now=performance.now(),elapsed=(now-this.lastMoveAt)/1000;
    if(previous&&current){
      this.panDelta.subVectors(previous,current);
      this.setPan(this.panDelta.x,this.panDelta.z,elapsed);
    }
    this.lastX=event.clientX;this.lastY=event.clientY;this.lastMoveAt=now;
  }

  onPointerUp(event) {
    if(!this.pointers.has(event.pointerId))return;
    const released=this.pointers.get(event.pointerId);
    this.pointers.delete(event.pointerId);
    if(this.pointers.size===1){
      const remaining=this.pointers.values().next().value;
      this.lastX=remaining.x;this.lastY=remaining.y;this.lastMoveAt=performance.now();
    }
    if(this.pointers.size===0){
      this.renderer.lastGestureMoved=this.gestureMoved||this.gestureWasMulti;
      if(!this.gestureMoved&&!this.gestureWasMulti){
        const now=performance.now(),distance=Math.hypot(released.x-this.lastTapX,released.y-this.lastTapY);
        if(now-this.lastTapAt<this.options.doubleTapMs&&distance<28){this.focusOverview();this.renderer.lastGestureMoved=true;}
        this.lastTapAt=now;this.lastTapX=released.x;this.lastTapY=released.y;
      }
      this.startDistance=0;
    }
  }

  onWheel(event) {
    event.preventDefault();
    this.setZoom(this.camera.zoom*Math.exp(-event.deltaY*.0012));
  }

  focusOverview() {
    this.target.set(0,0,0);
    this.velocityX=0;this.velocityZ=0;
    this.setZoom(Math.max(this.minZoom,1));
  }

  update(dt) {
    if(this.pointers.size||dt<=0)return;
    const speed=Math.hypot(this.velocityX,this.velocityZ);
    if(speed<.025){this.velocityX=0;this.velocityZ=0;return}
    const beforeX=this.target.x,beforeZ=this.target.z;
    this.target.x+=this.velocityX*dt;this.target.z+=this.velocityZ*dt;
    this.clampTarget();
    if(this.target.x===this.targetLimits.minX||this.target.x===this.targetLimits.maxX)this.velocityX=0;
    if(this.target.z===this.targetLimits.minZ||this.target.z===this.targetLimits.maxZ)this.velocityZ=0;
    const friction=Math.exp(-this.options.inertiaFriction*dt);
    this.velocityX*=friction;this.velocityZ*=friction;
    if(Math.abs(this.target.x-beforeX)+Math.abs(this.target.z-beforeZ)>0)this.positionCamera();
  }

  runBoundsSanitySweep(aspects=[16/9,19.5/9,21/9,4/3]) {
    const saved={left:this.camera.left,right:this.camera.right,top:this.camera.top,bottom:this.camera.bottom,
      zoom:this.camera.zoom,x:this.target.x,z:this.target.z,pitch:this.pitch,yaw:this.yaw};
    const results=[];
    try{
      const pitches=[this.options.minPitch,this.pitch,this.options.maxPitch];
      const yaws=[this.baseYaw-this.options.yawLimit,this.baseYaw,this.baseYaw+this.options.yawLimit];
      for(const aspect of aspects){
        const halfH=Math.max(9.4,15.2/aspect);
        this.camera.left=-halfH*aspect;this.camera.right=halfH*aspect;
        this.camera.top=halfH;this.camera.bottom=-halfH;
        for(let pi=0;pi<pitches.length;pi++)for(let yi=0;yi<yaws.length;yi++){
          this.pitch=pitches[pi];this.yaw=yaws[yi];
          this.camera.updateProjectionMatrix();this.positionCamera();this.recomputeLimits();
          const zooms=[this.minZoom,Math.min(this.maxZoom,this.minZoom*1.3),this.maxZoom];
          for(let zi=0;zi<zooms.length;zi++){
            const zoom=zooms[zi];this.camera.zoom=zoom;this.camera.updateProjectionMatrix();this.computeTargetLimits();
            const xs=[this.targetLimits.minX,this.targetLimits.maxX],zs=[this.targetLimits.minZ,this.targetLimits.maxZ];
            for(let xi=0;xi<2;xi++)for(let zi2=0;zi2<2;zi2++){
              this.target.set(xs[xi],0,zs[zi2]);this.positionCamera();
              this.projectCorners({minX:0,maxX:0,minZ:0,maxZ:0,width:0,depth:0});
              for(let cornerIndex=0;cornerIndex<4;cornerIndex++){
                const corner=this.cornerHits[cornerIndex];
                if(corner.x<this.bounds.minX-.02||corner.x>this.bounds.maxX+.02||
                   corner.z<this.bounds.minZ-.02||corner.z>this.bounds.maxZ+.02){
                  throw new Error('Camera world-shell bounds failed at aspect '+aspect+
                    ', pitch '+THREE.MathUtils.radToDeg(this.pitch)+
                    ', yaw '+THREE.MathUtils.radToDeg(this.yaw)+
                    ', zoom '+zoom+', target '+xs[xi]+','+zs[zi2]+', corner '+cornerIndex);
                }
              }
            }
          }
        }
        results.push({aspect,pitchSamples:pitches.length,yawSamples:yaws.length,
          worldWidth:this.bounds.maxX-this.bounds.minX,worldDepth:this.bounds.maxZ-this.bounds.minZ});
      }
      return results;
    }finally{
      this.camera.left=saved.left;this.camera.right=saved.right;
      this.camera.top=saved.top;this.camera.bottom=saved.bottom;
      this.camera.zoom=saved.zoom;this.pitch=saved.pitch;this.yaw=saved.yaw;
      this.target.set(saved.x,0,saved.z);this.camera.updateProjectionMatrix();
      this.clampTarget();this.positionCamera();
    }
  }
  dispose() {
    this.canvas.removeEventListener('pointerdown',this.onPointerDown);
    this.canvas.removeEventListener('pointermove',this.onPointerMove);
    this.canvas.removeEventListener('pointerup',this.onPointerUp);
    this.canvas.removeEventListener('pointercancel',this.onPointerUp);
    this.canvas.removeEventListener('lostpointercapture',this.onPointerUp);
    this.canvas.removeEventListener('wheel',this.onWheel);
    this.pointers.clear();
  }
}
