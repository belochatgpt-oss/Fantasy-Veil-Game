import { readFileSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const battle = read('src/systems/BattleSession.js');
const config = JSON.parse(read('content/config.json'));
const updateStart = battle.indexOf(' update(dt,time){');
const updateEnd = battle.indexOf('\n clearWave(reward,wave)', updateStart);
assert(updateStart >= 0 && updateEnd > updateStart, 'BattleSession.update block must exist');
const hotLoop = battle.slice(updateStart, updateEnd);

const hotLoopAntiPatterns = [
  ['spread-copy array', /\[\s*\.\.\./],
  ['filter allocation', /\.filter\s*\(/],
  ['sort allocation', /\.sort\s*\(/],
  ['Vector3 clone', /\.clone\s*\(/],
  ['per-tick Vector allocation', /new\s+THREE\.Vector3\s*\(/]
];
for (const [label, pattern] of hotLoopAntiPatterns) {
  assert(!pattern.test(hotLoop), 'Hot loop contains ' + label);
}
assert(!hotLoop.includes('=>'), 'BattleSession hot loop must not allocate inline callbacks');

const renderer = read('src/rendering/Renderer3D.js');
assert(renderer.includes('composer.setPixelRatio(this.pixelRatio)'), 'Composer must use the renderer pixel ratio');
assert(renderer.includes('setMapBounds(width,depth,camera='), 'Renderer must expose map-aware camera bounds');
assert(renderer.includes('updateDynamicResolution'), 'Dynamic resolution controller is missing');
assert(renderer.includes('renderer.info.render.calls'), 'Profiler must read Three.js draw-call statistics');
assert(renderer.includes('renderer.info.render.triangles'), 'Profiler must read triangle statistics');
assert(renderer.includes('recordSimulationCPU(milliseconds)'), 'Profiler must accept simulation CPU timings');
assert(renderer.includes('CPU sim '), 'Profiler must display simulation CPU separately from render CPU');
assert(renderer.includes('const frameMs=this.lastRenderTime?Math.max(0,wallTime-this.lastRenderTime)'), 'Profiler must use wall-clock frame intervals, not a capped simulation delta');

const camera = read('src/rendering/CameraController.js');
assert(camera.includes('worldPointAt'), 'Camera pan must be ground-plane unprojected');
assert(camera.includes('minZoom') && camera.includes('maxZoom'), 'Camera zoom must be bounded');
assert(camera.includes('minPitch') && camera.includes('maxPitch'), 'Camera pitch must be bounded');
assert(camera.includes('targetLimits.minX') && camera.includes('targetLimits.maxX') && camera.includes('targetLimits.minZ') && camera.includes('targetLimits.maxZ'), 'Camera pan must be clamped using projected world bounds');
assert(camera.includes('corner.x<this.bounds.minX') && camera.includes('corner.z<this.bounds.minZ'), 'Camera limits must validate all visible corners');

const enemies = read('src/rendering/EnemyFactory.js');
assert(enemies.includes('makeBatch(this.healthGeometry,this.healthBackMaterial') && enemies.includes('makeBatch(this.healthGeometry,this.healthFillMaterial'), 'Enemy health bars must be instanced');
assert(enemies.includes('coreBatches') && enemies.includes('new THREE.InstancedMesh(geometry,material,capacity)'), 'Enemy model parts must be batched by type');
assert(enemies.includes('updateHealthBars()'), 'Instanced health-bar updater is missing');
assert(enemies.includes('const index=group.userData.activeIndex,last=this.active.length-1') && enemies.includes('moved.userData.activeIndex=index') && enemies.includes('this.active.pop()'), 'Enemy handle removal must use constant-time swap-remove');
assert(battle.includes('removeEnemy(enemy)') && battle.includes('moved.activeIndex=index'), 'Battle enemy removals must use constant-time swap-remove');
assert(!enemies.includes('new THREE.CanvasTexture'), 'Enemy health bars must not create a canvas texture per enemy');
const enemyUpdateStart = enemies.indexOf(' updateHealthBars(){');
const enemyUpdateEnd = enemies.indexOf('\n dispose(group)', enemyUpdateStart);
const enemyUpdate = enemies.slice(enemyUpdateStart, enemyUpdateEnd);
assert(!enemyUpdate.includes('for(const '), 'Enemy instance updates must not allocate iterators');
assert(!enemyUpdate.includes('const batches=['), 'Enemy instance updates must not allocate batch arrays');
assert(enemies.includes('group.userData.activeIndex,last=this.active.length-1'), 'Enemy visual handles must use indexed swap-remove');

const world = read('src/rendering/DioramaWorld.js');
assert(world.includes('buildSurroundings()'), 'Finite surrounding environment is missing');
assert(world.includes('new THREE.TubeGeometry(foamCurve') && world.includes('const foamMat='), 'Water edges must use continuous foam ribbons');
assert(world.includes('new THREE.InstancedMesh(padGeo,padMat,8)'), 'Water lily pads must be instanced');
assert(world.includes('new THREE.InstancedMesh(geo,mat,count)'), 'Environment scatter must be instanced');
assert(battle.includes('new THREE.InstancedMesh(this.projectileGeometry'), 'Projectiles must render through an instanced batch');
assert(battle.includes('projectileBatch.count=projectileCount'), 'Projectile batch count must follow the active projectile pool');
assert(config.performance.maxProjectiles >= 100, 'Projectile instance capacity must support large encounters');

const waveSystem = read('src/systems/WaveSystem.js');
const waveUpdate = waveSystem.slice(waveSystem.indexOf(' update(dt,spawn){'), waveSystem.indexOf('\n onEnemyRemoved()', waveSystem.indexOf(' update(dt,spawn){')));
assert(!waveUpdate.includes('.find(') && !waveUpdate.includes('.every('), 'Wave update must use an indexed queue scan');
const loop = read('src/core/FixedLoop.js');
assert(loop.includes("document.addEventListener('visibilitychange'"), 'Fixed loop must handle tab visibility');
assert(loop.includes('maxCatchupSteps'), 'Fixed loop must cap catch-up work after stalls');

assert(config.performance.enableDynamicResolution === true, 'Dynamic resolution must be enabled in config');
assert(config.quality.Ultra.shadowMapSize <= 2048, 'Ultra shadow map must be limited to 2048 in this mobile profile');
assert(config.performance.maxDamageNumbers >= 1, 'Damage-number pool cap must be configured');

console.log('Performance architecture checks passed.');
console.log('Validated: hot-loop patterns, instanced enemy bars, map-bounded camera,');
console.log('dynamic resolution, render statistics, environment batching, visibility handling, and quality config.');
console.log('Note: these are static architecture checks, not a device FPS benchmark.');
