import * as THREE from 'three';

/**
 * Touch-first diorama camera:
 * - one pointer pans in the camera's ground plane
 * - two pointers pinch to zoom, twist to orbit, and move vertically to tilt
 * - the camera target is clamped to the authored map envelope
 *
 * Pointer work is event-driven. No gesture objects are created in the frame loop.
 */
export class CameraController {
  constructor(renderer, canvas, options = {}) {
    this.renderer = renderer;
    this.camera = renderer.camera;
    this.target = renderer.target;
    this.canvas = canvas;
    this.options = {
      minZoom: options.minZoom ?? 0.68,
      maxZoom: options.maxZoom ?? 2.5,
      minPitch: THREE.MathUtils.degToRad(options.minPitchDegrees ?? 38),
      maxPitch: THREE.MathUtils.degToRad(options.maxPitchDegrees ?? 66),
      yawSensitivity: options.yawSensitivity ?? 1,
      pitchSensitivity: options.pitchSensitivity ?? 0.0022,
      edgeMarginX: options.edgeMarginX ?? 7,
      edgeMarginZ: options.edgeMarginZ ?? 6
    };

    this.pitch = THREE.MathUtils.degToRad(options.pitchDegrees ?? 51);
    this.yaw = THREE.MathUtils.degToRad(options.yawDegrees ?? -8);
    this.radius = options.orbitRadius ?? 46;
    this.halfWidth = 15;
    this.halfDepth = 9.5;

    this.pointers = new Map();
    this.gestureMoved = false;
    this.gestureWasMulti = false;
    this.dragThreshold = 5;
    this.lastX = 0;
    this.lastY = 0;
    this.startDistance = 0;
    this.startAngle = 0;
    this.startCentroidX = 0;
    this.startCentroidY = 0;
    this.startZoom = 1;
    this.startYaw = this.yaw;
    this.startPitch = this.pitch;

    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.pointerNdc = new THREE.Vector2();
    this.hitA = new THREE.Vector3();
    this.hitB = new THREE.Vector3();
    this.panDelta = new THREE.Vector3();
    this.raycaster = renderer.raycaster;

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
    this.updateCamera();
  }

  setMapBounds(width, depth, camera = {}) {
    this.halfWidth = Math.max(4, width * 0.5);
    this.halfDepth = Math.max(4, depth * 0.5);
    if (Number.isFinite(camera.pitch)) this.pitch = THREE.MathUtils.clamp(
      THREE.MathUtils.degToRad(camera.pitch), this.options.minPitch, this.options.maxPitch
    );
    if (Number.isFinite(camera.yaw)) this.yaw = THREE.MathUtils.degToRad(camera.yaw);
    this.clampTarget();
    this.updateCamera();
  }

  setZoom(value) {
    this.camera.zoom = THREE.MathUtils.clamp(value, this.options.minZoom, this.options.maxZoom);
    this.camera.updateProjectionMatrix();
  }

  clampTarget() {
    const maxX = this.halfWidth + this.options.edgeMarginX;
    const maxZ = this.halfDepth + this.options.edgeMarginZ;
    this.target.x = THREE.MathUtils.clamp(this.target.x, -maxX, maxX);
    this.target.z = THREE.MathUtils.clamp(this.target.z, -maxZ, maxZ);
    this.target.y = 0;
  }

  updateCamera() {
    const cosPitch = Math.cos(this.pitch);
    const horizontal = this.radius * cosPitch;
    this.camera.position.set(
      this.target.x + Math.sin(this.yaw) * horizontal,
      this.target.y + this.radius * Math.sin(this.pitch),
      this.target.z + Math.cos(this.yaw) * horizontal
    );
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }

  worldPointAt(clientX, clientY, out) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.pointerNdc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    return this.raycaster.ray.intersectPlane(this.plane, out);
  }

  onPointerDown(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY });
    try { this.canvas.setPointerCapture(event.pointerId); } catch (_) {}

    if (this.pointers.size === 1) {
      this.lastX = event.clientX;
      this.lastY = event.clientY;
      this.gestureMoved = false;
      this.gestureWasMulti = false;
      this.renderer.lastGestureMoved = false;
    } else if (this.pointers.size === 2) {
      this.gestureWasMulti = true;
      this.renderer.lastGestureMoved = true;
      const points = this.twoPoints();
      const dx = points.b.x - points.a.x;
      const dy = points.b.y - points.a.y;
      this.startDistance = Math.max(1, Math.hypot(dx, dy));
      this.startAngle = Math.atan2(dy, dx);
      this.startCentroidX = (points.a.x + points.b.x) * 0.5;
      this.startCentroidY = (points.a.y + points.b.y) * 0.5;
      this.startZoom = this.camera.zoom;
      this.startYaw = this.yaw;
      this.startPitch = this.pitch;
    }
  }

  twoPoints() {
    const iterator = this.pointers.values();
    return { a: iterator.next().value, b: iterator.next().value };
  }

  onPointerMove(event) {
    const pointer = this.pointers.get(event.pointerId);
    if (!pointer) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;

    if (this.pointers.size >= 2) {
      const points = this.twoPoints();
      const dx = points.b.x - points.a.x;
      const dy = points.b.y - points.a.y;
      const distance = Math.max(1, Math.hypot(dx, dy));
      const angle = Math.atan2(dy, dx);
      let angleDelta = angle - this.startAngle;
      if (angleDelta > Math.PI) angleDelta -= Math.PI * 2;
      if (angleDelta < -Math.PI) angleDelta += Math.PI * 2;

      const centroidY = (points.a.y + points.b.y) * 0.5;
      this.setZoom(this.startZoom * (distance / this.startDistance));
      this.yaw = this.startYaw + angleDelta * this.options.yawSensitivity;
      this.pitch = THREE.MathUtils.clamp(
        this.startPitch + (centroidY - this.startCentroidY) * this.options.pitchSensitivity,
        this.options.minPitch,
        this.options.maxPitch
      );
      this.updateCamera();
      this.gestureMoved = true;
      return;
    }

    const dx = event.clientX - this.lastX;
    const dy = event.clientY - this.lastY;
    if (!this.gestureMoved && Math.hypot(
      event.clientX - pointer.startX,
      event.clientY - pointer.startY
    ) > this.dragThreshold) this.gestureMoved = true;
    if (Math.abs(dx) + Math.abs(dy) < 0.25) return;

    const previous = this.worldPointAt(this.lastX, this.lastY, this.hitA);
    const current = this.worldPointAt(event.clientX, event.clientY, this.hitB);
    if (previous && current) {
      this.panDelta.subVectors(previous, current);
      this.target.add(this.panDelta);
      this.clampTarget();
      this.updateCamera();
    }
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    if (Math.abs(dx) + Math.abs(dy) > this.dragThreshold) this.gestureMoved = true;
  }

  onPointerUp(event) {
    if (!this.pointers.has(event.pointerId)) return;
    this.pointers.delete(event.pointerId);
    if (this.pointers.size === 1) {
      const remaining = this.pointers.values().next().value;
      this.lastX = remaining.x;
      this.lastY = remaining.y;
    }
    if (this.pointers.size === 0) {
      this.renderer.lastGestureMoved = this.gestureMoved || this.gestureWasMulti;
      this.startDistance = 0;
    }
  }

  onWheel(event) {
    event.preventDefault();
    this.setZoom(this.camera.zoom * Math.exp(-event.deltaY * 0.0012));
  }

  dispose() {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    this.canvas.removeEventListener('lostpointercapture', this.onPointerUp);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.pointers.clear();
  }
}
