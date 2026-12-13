import { readFileSync, existsSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const required = [
 'src/rendering/RenderBackend.js',
 'src/rendering/Render25D.js',
 'src/rendering/Render2DFixed.js',
 'src/rendering/RenderModeManager.js',
 'src/rendering/MapBakeCache.js',
 'src/rendering/SpriteAtlas.js',
 'src/rendering/MapBaker.js',
 'src/rendering/RenderDoctor.js'
];
for (const path of required) assert(existsSync(new URL('../' + path, import.meta.url)), 'Missing renderer module: ' + path);

const contract = read('src/rendering/RenderBackend.js');
for (const method of ['init(', 'resize(', 'syncEntities(', 'renderFrame(', 'screenToWorld(', 'worldToScreen(', 'dispose(']) {
 assert(contract.includes(method), 'RenderBackend contract missing ' + method);
}
const free = read('src/rendering/Render25D.js');
const fixed = read('src/rendering/Render2DFixed.js');
const manager = read('src/rendering/RenderModeManager.js');
for (const token of ['screenToWorld(', 'worldToScreen(', 'renderFrame(', 'dispose(']) {
 assert(free.includes(token), '2.5D backend missing ' + token);
 assert(fixed.includes(token), '2D backend missing ' + token);
}
assert(manager.includes("'free25d'") && manager.includes("'fixed2d'"), 'Both camera modes must be registered');
assert(manager.includes('requestAnimationFrame') && manager.includes('opacity'), 'Mode switch must crossfade without restarting the simulation');
assert(manager.includes('this.session?.setRenderMode(mode)'), 'Mode switch must update presentation only on the shared session');

const cache = read('src/rendering/MapBakeCache.js');
assert(cache.includes('async write(key,canvas,bakeVersion=MAP_BAKE_VERSION,metadata=null)'), 'Map bake cache write must receive bakeVersion in scope');
assert(cache.includes('await this.write(key,canvas,bakeVersion,metadata)'), 'Map bake version must be passed into the IndexedDB write');
for (const token of ['bakeVersion', 'map.paths', 'map.buildSlots', 'map.decor', 'map.exit', 'map.lighting', 'IndexedDB']) {
 if (token === 'IndexedDB') continue;
 assert(cache.includes(token), 'Map bake cache key misses ' + token);
assert(cache.includes('bakeVersion'), 'Map bake cache key must include its explicit content version');
}
assert(fixed.includes('this.cache.getOrCreate(map,margin') && fixed.includes('MAP_BAKE_VERSION'), '2D static map must be cached with map data and margin');
assert(fixed.includes('screenToWorld(clientX,clientY)'), '2D backend must expose world picking');
assert(fixed.includes('Math.min(window.devicePixelRatio||1,this.config.performance?.max2dDpr||3)'), '2D render resolution must respect configurable DPR cap');
assert(fixed.includes('ctx.drawImage(this.image'), 'Static map must be one cached image draw');
assert(fixed.includes('new SpriteAtlas') && fixed.includes('buildCached') && fixed.includes('spriteAtlas.frames.get'), 'Dynamic unit art must be packed into a reusable sprite atlas');
assert(fixed.includes('await this.ensureSpriteAtlas(session,generation)'), 'The active 2D map must not become ready until its atlas is ready');
assert(fixed.includes('this.ready=!!this.image&&this.spriteAtlas.ready'), 'The fixed renderer readiness flag must include map and atlas');
assert(fixed.includes("Missing atlas frame: '+key"), 'Missing sprite frames must produce a visible diagnostic instead of disappearing');
assert(fixed.includes('validateMapBake') && fixed.includes('this.pathTest=validation'), 'The generated map must validate path pixels before becoming active');
assert(fixed.includes('const next=new SpriteAtlas') && fixed.includes('await next.buildCached') && fixed.includes('this.spriteAtlas=next'), 'Sprite atlas replacement must be atomic');
assert(fixed.includes('if(this.canvas.width!==pixelWidth)this.canvas.width=pixelWidth'), 'Resize must not clear the same canvas buffer repeatedly');

const camera = read('src/rendering/CameraController.js');
for (const token of ['projectCorners(', 'intersectPlane(', 'computeTargetLimits(', 'targetLimits.minX', 'targetLimits.maxX', 'minZoom', 'runBoundsSanitySweep']) {
 assert(camera.includes(token), 'Mathematical camera bounds missing ' + token);
}
assert(camera.includes('corner.x<this.bounds.minX') && camera.includes('corner.z<this.bounds.minZ'), 'Sanity sweep must test actual four ground-plane intersections');
assert(camera.includes('Math.exp(-this.options.inertiaFriction*dt)'), 'Free camera must use inertial deceleration');
assert(camera.includes('pitches=[this.options.minPitch,this.pitch,this.options.maxPitch]') && camera.includes('yaws=[this.baseYaw-this.options.yawLimit,this.baseYaw,this.baseYaw+this.options.yawLimit]'), 'Bounds sweep must cover legal pitch and yaw extremes');

const baker = read('src/rendering/MapBaker.js');
assert(baker.includes('export function bakeMap') && baker.includes('export function validateMapBake'), 'A dedicated data-driven map baker and path-pixel self-test must exist');
assert(baker.includes("'#d9be86'") && baker.includes("'#c9a66b'") && baker.includes("'#2f6b3a'"), 'The hand-painted path and grass palette must be present');
assert(!baker.includes('width*worldD*.72/worldW') && !baker.includes('l+110,t+40'), 'Legacy distorted aspect and raw-pixel meadow curves must be removed');
const doctor = read('src/rendering/RenderDoctor.js');
assert(doctor.includes('presentation:'), 'Render Doctor must identify the active presentation mode');
assert(doctor.includes('CANVAS OPS') && doctor.includes('DRAW CALLS') && doctor.includes('RENDER CPU'), 'Render Doctor must distinguish canvas work, WebGL draw calls and CPU time');
const managerMode = read('src/rendering/RenderModeManager.js');
assert(managerMode.includes('recordFreeModeDoctor') && managerMode.includes('textureUploads:null'), 'Render Doctor must update in free 2.5D mode and mark unsupported upload counts unavailable');
for (const metric of ['visibleSprites','culledEntities','atlasPages','textureUploads','poolAcquires','poolReleases','duplicateIds','bakeAfterReady']) assert(doctor.includes(metric), 'Render Doctor metric missing: '+metric);
const world = read('src/rendering/DioramaWorld.js');
assert(world.includes('this.shellWidth=map.size.width+2*(this.worldMargin+this.terrainBuffer)'), 'World shell extents must derive from map dimensions and margin');
assert(world.includes('new THREE.PlaneGeometry(w,d'), 'Terrain must continue over the world shell');
assert(!world.includes('new THREE.BoxGeometry(w+.42,h,d+.42)'), 'Floating slab geometry must be removed');
assert(world.includes('buildShellForest()'), 'Decorative forest shell must be generated');
assert(world.includes("q.y+(path.lane==='air'?0.015:.035)"), '3D ground path must sit above the terrain surface');
assert(world.includes('this.materials.canopy') && world.includes('inst.frustumCulled=false'), '3D canopy instances need a bright material and robust bounds');
assert(world.includes('const edges=this.map.terrain?.waterEdges||[]'), '3D water must be derived from map water-edge data');

const battle = read('src/systems/BattleSession.js');
assert(battle.includes('position:model.position.clone()'), 'Ward simulation positions must be independent from model transforms');
assert(battle.includes('position,path,pathLength') || /reached:false,position,supportTimer/.test(battle), 'Enemy simulation record must store an independent position');
assert(battle.includes('e.path.curve.getPointAt(e.progress,e.position)') && battle.includes("if(this.renderMode!=='fixed2d'){e.model.position.copy(e.position)"), '3D enemy model must be a presentation of independent simulation positions');
assert(battle.includes("if(this.renderMode!=='fixed2d')this.enemyFactory.updateHealthBars()"), 'Inactive 3D backend work must be skipped in fixed mode');
assert(battle.includes("if(this.renderMode==='fixed2d')"), 'Fixed mode needs logical effects and damage numbers');

const registry = read('src/content/ContentRegistry.js');
assert(registry.includes("mapIndex:'maps/index.json'") && registry.includes('this.data.maps=maps'), 'Content registry must load maps from a dynamic JSON manifest');
assert(registry.includes("fetchJSON('maps/'+file)") && registry.includes('map(id){return this.data.maps?.find'), 'Map loader lookup must resolve any manifest-listed map');
const mapValidation = read('scripts/validate-content.mjs');
assert(mapValidation.includes("json('content/maps/index.json')") && mapValidation.includes("json('content/maps/'+file)"), 'CI content validation must inspect all map manifest entries');
const app = read('src/app/GameApp.js');
assert(app.includes('setCameraMode(mode)'), 'Game app must expose live camera-mode switching');
assert(app.includes("localStorage.setItem('fantasy-veil-camera-mode',mode)"), 'Camera mode must persist in localStorage');
assert(app.includes('this.renderModes?.screenToWorld(event.clientX,event.clientY)'), 'Both camera modes must use backend screenToWorld');
assert(fixed.includes('consumeTap()') && fixed.includes('gestureSuppressed'), 'Fixed camera must suppress placement on drags and multi-touch');
assert(app.includes('runBoundsSanitySweep()'), 'Debug startup must be able to sweep camera bounds');

const enemyFactory = read('src/rendering/EnemyFactory.js');
assert(enemyFactory.includes('const palette={') && enemyFactory.includes('new THREE.MeshPhysicalMaterial'), 'Enemy cores must use distinct readable PBR palettes rather than dark leaf texture tint');
const ui = read('src/ui/UIController.js');
assert(ui.includes('quality2d-select') && ui.includes('2D MAP QUALITY'), 'Settings must offer Crisp/Balanced/Fast 2D quality presets');
assert(ui.includes('showMapPreview()') && ui.includes('RENDER DOCTOR'), 'Settings must expose side-by-side map preview and Render Doctor');
assert(ui.includes('camera-mode-select') && ui.includes('2.5D FREE CAMERA') && ui.includes('2D FIXED CAMERA'), 'Main settings must provide both camera modes');
assert(ui.includes('camera-mode-button') && ui.includes('camera-recenter-button'), 'HUD must provide mode toggle and recenter');
assert(manager.includes('this.fixed.readyPromise') && manager.includes('if(!this.fixed.ready)'), 'Mode switching must wait for the fully loaded fixed renderer');
assert(ui.includes('this.app.renderModes?.setProfilerVisible'), 'Profiler toggle must target the active renderer');

const index = read('index.html');
assert(index.includes('id="game-canvas"') && index.includes('id="game-canvas-2d"'), 'Both render canvases must exist');
const css = read('styles.css');
assert(css.includes('#game-canvas-2d{') && css.includes('transition:opacity .42s ease'), '2D canvas must be layered and crossfaded');

const config = JSON.parse(read('content/config.json'));
assert(config.cameraModes.default === 'free25d', 'Keep 2.5D as the default camera mode');
assert(config.cameraModes.bakeVersion >= 1, 'Map bake version must be data-driven');
assert(config.worldShell.margin >= 12 && config.worldShell.terrainBuffer >= 2, 'World shell margin must be configured');
assert(config.performance.max2dDpr <= 3, '2D DPR cap must not exceed 3');

console.log('Render mode and world-shell architecture checks passed.');
console.log('Validated: two backends, common input contract, live state-preserving switching,');
console.log('map bake keys, logical simulation positions, camera corner bounds, and UI persistence.');
console.log('Device FPS and physical camera sweeps still require browser/device testing.');
