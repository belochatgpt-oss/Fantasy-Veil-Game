const CACHE_NAME = 'fantasy-veil-v041-shell';
const THREE_CACHE = 'fantasy-veil-threejs-0180';
const APP_SHELL = [
  './','./index.html','./styles.css','./src/main.js','./manifest.webmanifest',
  './assets/veil-icon.svg','./assets/ui/fantasy-frame.svg',
  './src/app/GameApp.js',
  './src/core/EventBus.js','./src/core/GameState.js','./src/core/FixedLoop.js','./src/core/SeededRandom.js','./src/core/ObjectPool.js','./src/core/BehaviorRegistry.js',
  './src/content/ContentRegistry.js','./src/content/MapLoader.js',
  './src/rendering/TextureFactory.js','./src/rendering/Renderer3D.js','./src/rendering/DioramaWorld.js','./src/rendering/WardFactory.js','./src/rendering/EnemyFactory.js',
  './src/systems/StatusSystem.js','./src/systems/WaveSystem.js','./src/systems/AbilitySystem.js','./src/systems/BattleSession.js','./src/systems/ProgressionSystem.js','./src/systems/AudioSystem.js','./src/systems/StorySystem.js',
  './src/persistence/SaveManager.js','./src/ui/UIController.js',
  './content/config.json','./content/towers.json','./content/enemies.json','./content/status-effects.json','./content/abilities.json','./content/localization/en.json','./content/projectiles.json','./content/items.json','./content/chapters.json','./content/items.json','./content/chapters.json',
  './content/maps/veiled-grove.json','./content/maps/skywater-ruins.json','./content/story/chapter-01.json','./content/story/chapter-02.json'
];
self.addEventListener('install',(event)=>{
  event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(APP_SHELL)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',(event)=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==CACHE_NAME&&key!==THREE_CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',(event)=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.origin!==self.location.origin){
    if(url.hostname==='cdn.jsdelivr.net'&&url.pathname.includes('/three@0.180.0/')){
      event.respondWith(caches.open(THREE_CACHE).then(async cache=>{
        const cached=await cache.match(event.request);if(cached)return cached;
        const response=await fetch(event.request);if(response.ok&&response.type==='cors')await cache.put(event.request,response.clone());return response;
      }));
    }
    return;
  }
  event.respondWith(caches.match(event.request).then(cached=>cached||fetch(event.request).then(response=>{
    if(response&&response.ok){const copy=response.clone();caches.open(CACHE_NAME).then(cache=>cache.put(event.request,copy))}
    return response;
  }).catch(()=>caches.match('./index.html'))));
});
