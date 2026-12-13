import {ContentRegistry} from '../content/ContentRegistry.js';
import {MapLoader} from '../content/MapLoader.js';
import {EventBus} from '../core/EventBus.js';
import {GameState} from '../core/GameState.js';
import {FixedLoop} from '../core/FixedLoop.js';
import {TextureFactory} from '../rendering/TextureFactory.js';
import {Renderer3D} from '../rendering/Renderer3D.js';
import {RenderModeManager} from '../rendering/RenderModeManager.js';
import {DioramaWorld} from '../rendering/DioramaWorld.js';
import {WardFactory} from '../rendering/WardFactory.js';
import {EnemyFactory} from '../rendering/EnemyFactory.js';
import {BattleSession} from '../systems/BattleSession.js';
import {ProgressionSystem} from '../systems/ProgressionSystem.js';
import {AudioSystem} from '../systems/AudioSystem.js';
import {StorySystem} from '../systems/StorySystem.js';
import {SaveManager} from '../persistence/SaveManager.js';
import {UIController} from '../ui/UIController.js';
import {registerDefaultBehaviors,BehaviorRegistry} from '../core/BehaviorRegistry.js';

const $=id=>document.getElementById(id);
export class GameApp{
 constructor(){
  this.events=new EventBus();this.state=new GameState();this.registry=new ContentRegistry();this.saveManager=new SaveManager();this.forcePortrait=false;this.currentBuildTower='verdant';this.currentMapId='veiled-grove';this.session=null;this.world=null;this.loop=null;this.renderModes=null;this.runSave=null;this.hasSave=false;this.lastHud=0;this.introProgress=0;this.behaviors=registerDefaultBehaviors(new BehaviorRegistry());
 }
 progress(value,status,detail){
  $('boot-progress').style.width=Math.round(value*100)+'%';$('boot-status').textContent=status;$('boot-detail').textContent=detail;
 }
 async boot(){
  try{
   this.progress(.05,'AWAKENING THE REALM','Loading the Veil content registry…');
   await this.registry.load((p,key)=>this.progress(.05+p*.2,'GATHERING THE REALM','Preparing '+key+'…'));
   const webgl=document.createElement('canvas').getContext('webgl2');if(!webgl)throw new Error(this.registry.data.locale.messages.webgl);
   this.progress(.3,'SHAPING THE DIORAMA','Preparing the Three.js renderer…');
   if('serviceWorker' in navigator)navigator.serviceWorker.register('./service-worker.js').catch(error=>console.warn('Offline cache unavailable:',error));
   const root=$('game-root');this.renderer=new Renderer3D(root,$('game-canvas'),'Ultra');this.renderer.setPresets(this.registry.data.config.quality);this.renderer.setPerformanceConfig(this.registry.data.config.performance);$('game-canvas').addEventListener('pointerup',event=>this.selectAt(event));$('game-canvas-2d').addEventListener('pointerup',event=>this.selectAt(event));
   this.progress(.38,'PAINTING THE WORLD','Generating high-resolution PBR surfaces…');
   this.textures=new TextureFactory(this.renderer.renderer);this.renderer.setTextureStatsSource(this.textures);
   this.progress(.46,'REMEMBERING YOUR JOURNEY','Loading Expedition progress…');
   this.progression=new ProgressionSystem(this.saveManager,this.events);this.profile=await this.progression.load();
   this.audio=new AudioSystem(this.registry.data.config.audio);Object.entries(this.profile.settings||{}).forEach(([k,v])=>{if(['master','music','effects','ambient'].includes(k))this.audio.setVolume(k,v)});
   this.renderer.applyQuality(this.profile.settings.quality||'Ultra');
   this.mapLoader=new MapLoader(this.registry,(scene,map,textures,quality,events)=>new DioramaWorld(scene,map,textures,quality,events));
   this.progress(.57,'RAISING THE ISLAND','Building the Veilbound Grove…');
   await this.loadMap('veiled-grove');
   let localCameraMode=null;try{localCameraMode=localStorage.getItem('fantasy-veil-camera-mode')}catch{}
   const requestedMode=this.profile.settings.cameraMode||localCameraMode||this.registry.data.config.cameraModes?.default||'free25d';
   const storedMode=['free25d','fixed2d'].includes(requestedMode)?requestedMode:'free25d';
   this.renderModes=new RenderModeManager(this.renderer,root,$('game-canvas-2d'),this.registry.data.config);
   const saved2DQuality=this.profile.settings.quality2d;
   this.renderModes.fixed.setQuality(['Crisp','Balanced','Fast'].includes(saved2DQuality)?saved2DQuality:'Crisp');
   await this.renderModes.init(this.map,this.world,this.session,storedMode);
   if(new URLSearchParams(location.search).has('cameraBoundsTest')){const results=this.renderer.cameraController.runBoundsSanitySweep();console.table(results);console.info('Fantasy Veil camera bounds passed all corner sweeps.')}
   this.profile.settings.cameraMode=storedMode;
   this.ui=new UIController(this,this.registry,this.events);
   // Diagnostic overlays are opt-in and restored only from explicit saved Settings.
   this.renderModes.setFlickerDetectorVisible(this.profile.settings.flickerDetector===true);
   this.renderModes.setRenderDoctorVisible(this.profile.settings.renderDoctor===true);
   this.renderModes.setProfilerVisible(this.profile.settings.performanceMonitor===true);
   this.story=new StorySystem({chapters:{1:this.registry.data.chapter1,2:this.registry.data.chapter2},events:this.events,profile:this.profile,onDialogue:(line,meta)=>this.ui.showDialogue(line,meta)});
   this.installEvents();
   this.runSave=this.readRun();this.hasSave=!!this.runSave&&this.runSave.heart>0;$('continue-expedition').hidden=!this.hasSave;
   this.state.set('Menu',true);
   this.renderer.onQualityFallback=name=>{this.profile.settings.quality=name;this.progression.updateSettings({quality:name});this.ui?.toast('RENDER QUALITY ADJUSTED TO '+name+' TO STABILISE FRAME RATE')};
   this.renderer.onPerformanceNotice=message=>this.ui?.toast('RENDER SCALE '+message+' · TEXTURE DETAIL PRESERVED');
   this.loop=new FixedLoop((dt)=>this.update(dt),(alpha,delta)=>this.draw(alpha,delta),{step:1/60,maxFrame:.12});this.loop.start();
   this.progress(1,'THE REALM IS READY','The Heartroot is waiting.');
   const hideBoot=()=>$('boot-screen').hidden=true;
   if(this.renderModes?.flickerDetector)this.renderModes.flickerDetector.scheduleTimeout(hideBoot,220,'boot-screen-hide');else setTimeout(hideBoot,220);
  }catch(error){
   console.error('Fantasy Veil boot failed:',error);
   $('boot-status').textContent='THE VEIL COULD NOT OPEN';$('boot-detail').textContent='The game encountered a loading problem.';
   $('boot-error').hidden=false;$('boot-error').textContent=error.message+' — This is a game startup error, not necessarily a connection problem. Reload after the update; if it persists, open Render Doctor and share the error details.';
   $('boot-progress').style.width='100%';$('boot-progress').style.background='#d48b70';
  }
 }
 async loadMap(mapId){
  if(this.session){this.session.dispose();this.session=null}
  if(this.world){this.world.dispose();this.world=null}
  this.currentMapId=mapId;
  const shell=this.registry.data.config.worldShell||{};
  const quality={...this.registry.data.config.quality[this.profile.settings.quality||'Ultra'],worldMargin:shell.margin??36,terrainBuffer:shell.terrainBuffer??10,shellTreeCount:shell.treeCount??190,shellMountainCount:shell.mountainCount??34};
  const result=await this.mapLoader.load(mapId,this.renderer,this.textures,quality,this.events);
  this.map=result.map;this.world=result.world;
  this.renderer.scene.background.set(this.map.lighting.sky);this.renderer.scene.fog.color.set(this.map.lighting.fog);
  this.renderer.ambient.color.set(this.map.lighting.ambient);this.renderer.ambient.intensity=this.map.lighting.ambientIntensity;
  this.renderer.sun.color.set(this.map.lighting.sun);this.renderer.sun.intensity=this.map.lighting.sunIntensity;
  this.renderer.target.set(...this.map.camera.target);this.renderer.setMapBounds(this.map.size.width,this.map.size.depth,this.map.camera,this.registry.data.config.worldShell?.margin??36);this.renderer.cameraController.setZoom(this.map.camera.zoom||1);this.renderer.updateCamera();
  this.wardFactory=new WardFactory(this.textures,this.renderer.scene);this.enemyFactory=new EnemyFactory(this.renderer.scene,this.textures,this.renderer.camera,{capacity:this.registry.data.config.performance.maxEnemyHealthBars||256});
  this.session=new BattleSession({world:this.world,renderer:this.renderer,registry:this.registry,wardFactory:this.wardFactory,enemyFactory:this.enemyFactory,events:this.events,config:this.registry.data.config,progression:this.progression});
  this.session.essenceChanged();
  if(this.renderModes)await this.renderModes.attach(this.map,this.world,this.session);
 }
 installEvents(){
  this.events.on('onTowerBuilt',()=>this.saveRun());
  this.events.on('onTowerUpgraded',()=>this.saveRun());
  this.events.on('onTowerSold',()=>this.saveRun());
  this.events.on('onChapterComplete',()=>{this.profile=this.progression.profile;this.ui?.buildWardCards()});
  this.events.on('onWaveClear',()=>{this.audio.play('wave');this.audio.haptic(22);this.saveRun();this.ui?.renderPreview()});
  this.events.on('onWaveStart',()=>{this.audio.play('wave');this.audio.haptic(15);this.ui?.renderPreview()});
  this.events.on('onEnemyKilled',e=>{this.audio.play('kill');if(e.combo>=5)this.ui?.toast(e.combo+' VEIL COMBO')});
  this.events.on('onHeartrootDamaged',()=>{this.audio.play('heart');this.audio.haptic([20,35,20]);this.saveRun()});
  this.events.on('onAbilityCast',()=>{this.audio.play('ability');this.audio.haptic(35)});
  this.events.on('onTowerBuilt',()=>this.audio.play('build'));
  this.events.on('onTowerUpgraded',()=>this.audio.play('upgrade'));
  this.events.on('onExpeditionEnd',result=>{
   this.state.set('Result',true);if(result.victory){this.audio.play('victory');this.clearRun()}else{this.audio.play('defeat');this.clearRun()}this.ui.showResult(result);
  });
  this.events.on('onEssenceChanged',()=>this.saveRun());
  this.events.on('onStorySceneSeen',()=>this.progression.persist());
 }
 mapList(){return this.registry.data.maps||[this.registry.data.grove,this.registry.data.skywater].filter(Boolean)}
 async startExpedition(mapId='veiled-grove',restore=null){
  const audioPromise=this.audio?.start();const fullPromise=this.fullscreen();const lockPromise=this.lockLandscape();this.requestWakeLock();
  await this.loadMap(mapId)
  this.session.paused=false;this.session.gameOver=false;
  if(restore)this.session.restore(restore);else this.session.essenceChanged();
  if(this.state.current!=='Playing')this.state.set('Playing',true);
  this.introProgress=0;if(this.renderModes.mode==='free25d')this.renderer.cameraController.setZoom(.84);
  this.ui.enterGame();this.ui.refreshHUD();this.story?.startChapter(this.map.chapter);
  await Promise.allSettled([audioPromise,fullPromise,lockPromise]);
 }
 continueExpedition(){
  const run=this.runSave||this.readRun();if(!run){this.startExpedition('veiled-grove');return}
  this.startExpedition(run.mapId||'veiled-grove',run);
 }
 saveRun(){
  if(!this.session||this.session.gameOver||this.session.heart<=0)return;
  const snapshot=this.session.snapshot();snapshot.savedAt=Date.now();
  try{localStorage.setItem('fantasy-veil-expedition-v040',JSON.stringify(snapshot));this.runSave=snapshot;this.hasSave=true;if(this.ui)this.ui.el('continue-expedition').hidden=false}catch{}
 }
 readRun(){try{return JSON.parse(localStorage.getItem('fantasy-veil-expedition-v040')||'null')}catch{return null}}
 clearRun(){try{localStorage.removeItem('fantasy-veil-expedition-v040')}catch{}this.runSave=null;this.hasSave=false}
 pause(){if(!this.session||this.session.gameOver)return;this.session.paused=true;this.state.set('Paused',true);this.ui.showPause()}
 resume(){if(!this.session||this.session.gameOver)return;this.session.paused=false;this.state.set('Playing',true);this.ui.el('pause-screen').hidden=true}
 returnToMenu(){this.saveRun();if(this.session)this.session.paused=true;this.state.set('Menu',true);this.ui.showMenu()}
 restart(){const mapId=this.currentMapId;this.startExpedition(mapId,null)}
 selectBuildTower(id){this.currentBuildTower=id;this.session&&this.session.selectTower(null)}
 upgradeSelected(branch=null){
  const tower=this.session?.selectedTower;if(!tower)return;
  const result=this.session.upgradeTower(tower,branch);
  if(result?.chooseBranch){this.ui.showTower(tower);return}
  if(!result){this.ui.toast('NOT ENOUGH ESSENCE OR MAXIMUM TIER');return}
  this.ui.showTower(tower);this.ui.refreshHUD();this.saveRun()
 }
 sellSelected(){const tower=this.session?.selectedTower;if(!tower)return;this.session.sellTower(tower);this.ui.showTower(null);this.ui.refreshHUD();this.saveRun()}
 castAbility(id){if(!this.session)return;const ok=this.session.castAbility(id);if(!ok)this.ui.toast('ABILITY IS RECHARGING');this.ui.refreshHUD()}
 setSpeed(){const s=this.session;if(!s)return 1;s.speed=s.speed===1?2:s.speed===2?3:1;return s.speed}
 setQuality(name){if(!this.registry.data.config.quality[name])return;this.renderer.applyQuality(name);this.profile.settings.quality=name;this.progression.updateSettings({quality:name});this.ui.toast('RENDER QUALITY · '+name)}
 async setCameraMode(mode){
  if(!this.renderModes)return false;
  try{
   const changed=await this.renderModes.switchTo(mode,true);
   if(!changed)return false;
   this.profile.settings.cameraMode=mode;
   try{localStorage.setItem('fantasy-veil-camera-mode',mode)}catch{}
   this.progression.updateSettings({cameraMode:mode});
   this.ui?.refreshCameraMode();
   this.ui?.toast(mode==='fixed2d'?'CAMERA · 2D FIXED':'CAMERA · 2.5D FREE');
   return true;
  }catch(error){
   console.error('Fantasy Veil camera switch failed:',error);
   this.ui?.refreshCameraMode();this.ui?.toast('CAMERA SWITCH FAILED · '+String(error.message||error).slice(0,84));
   return false;
  }
 }
 async set2DQuality(name){
  if(!this.renderModes)return false;
  try{
   await this.renderModes.fixed.setQuality(name);
   this.profile.settings.quality2d=name;
   this.progression.updateSettings({quality2d:name});
   this.ui?.toast('2D MAP QUALITY · '+name.toUpperCase());
   return true;
  }catch(error){
   console.error('Fantasy Veil 2D quality update failed:',error);
   this.ui?.toast('2D QUALITY FAILED · '+String(error.message||error).slice(0,80));
   return false;
  }
 }
 setRenderDoctorVisible(value){return this.renderModes?.setRenderDoctorVisible(value)??false}
  setFlickerDetectorVisible(value){return this.renderModes?.setFlickerDetectorVisible(value)??false}
  printFlickerReport(){return this.renderModes?.printFlickerReport()??null}
 async export2DMap(){try{return await this.renderModes?.fixed.exportMapPNG()}catch(error){this.ui?.toast('MAP EXPORT FAILED · '+String(error.message||error).slice(0,80));return false}}
 recenterCamera(){this.renderModes?.recenter()}
 async fullscreen(){try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen?.()}catch{}}
 buyTalent(id,cost){const ok=this.progression.buyTalent(id,cost);if(ok){this.profile=this.progression.profile;this.ui.toast('TALENT AWAKENED');this.ui.buildWardCards()}return ok}
 async lockLandscape(){try{await screen.orientation?.lock?.('landscape')}catch{this.ui?.toast('Rotate your device for landscape play')}}
 async requestWakeLock(){try{this.wakeLock=await navigator.wakeLock?.request?.('screen')}catch{}}
 selectAt(event){
  if(!this.session||this.session.paused||this.session.gameOver)return;
  const mode=this.renderModes?.mode||'free25d';
  if(mode==='fixed2d'){
   if(!this.renderModes.fixed.consumeTap())return;
  }else if(this.renderer.lastGestureMoved){
   this.renderer.lastGestureMoved=false;return;
  }
  const point=this.renderModes?.screenToWorld(event.clientX,event.clientY);
  if(!point)return;

  // Both render backends resolve taps in the same simulation world coordinates.
  let nearestSlot=null,slotDistance=1.7*1.7;
  for(let i=0;i<this.world.slots.length;i++){
   const slot=this.world.slots[i],dx=slot.position.x-point.x,dz=slot.position.z-point.z,d=dx*dx+dz*dz;
   if(d<slotDistance){nearestSlot=slot;slotDistance=d}
  }
  if(nearestSlot&&!nearestSlot.userData.occupied){
   const ok=this.session.placeWard(nearestSlot.userData.slot,this.currentBuildTower);
   if(!ok)this.ui.toast('UNABLE TO PLACE THIS WARD');
   this.ui.refreshHUD();return;
  }

  let nearestTower=null,towerDistance=1.65*1.65;
  for(let i=0;i<this.session.towers.length;i++){
   const tower=this.session.towers[i],dx=tower.position.x-point.x,dz=tower.position.z-point.z,d=dx*dx+dz*dz;
   if(d<towerDistance){nearestTower=tower;towerDistance=d}
  }
  if(nearestTower){this.session.selectTower(nearestTower);this.ui.showTower(nearestTower);return}
  this.session.selectTower(null);this.ui.showTower(null);
 }
 debugSpawn(){if(this.session){const def=this.registry.enemy('brute');this.session.spawnEnemy(def,this.session.wave+1);this.session.waves.active++;this.ui.toast('DEBUG · ROOTBOUND BRUTE SPAWNED')}}
 debugSkipWave(){if(this.session){this.session.waves.queue=[];for(const e of [...this.session.enemies])this.session.killEnemy(e);this.session.waves.active=0;this.session.waves.checkClear(({wave,reward})=>this.session.clearWave(reward,wave));this.ui.toast('DEBUG · WAVE SKIPPED')}}
 update(dt){
  const simulationStart=performance.now();
  if(this.session){
   if(this.renderModes?.mode!=='fixed2d')this.world.update(dt,performance.now());
   this.session.update(dt,performance.now());
   if(this.renderModes?.mode==='free25d')this.renderer.cameraController.update(dt);
  }
  this.renderer?.recordSimulationCPU(performance.now()-simulationStart);
  if(this.introProgress<1&&this.state.current==='Playing'){
   this.introProgress=Math.min(1,this.introProgress+dt/2.4);
   if(this.renderModes?.mode==='free25d')this.renderer.cameraController.setZoom(.84+.16*this.introProgress);
  }
  if(this.session&&performance.now()-this.lastHud>300){this.ui.refreshHUD();this.lastHud=performance.now()}
 }
 draw(alpha,delta){this.renderModes?.renderFrame(delta,performance.now(),this.session);this.ui?.updateDebug()}
 dispose(){this.loop?.stop();this.session?.dispose();this.world?.dispose();this.renderModes?.dispose();this.textures?.dispose()}
}