const CACHE_NAME = 'fantasy-veil-v080-phase0-flicker-audit';
const THREE_CACHE = 'fantasy-veil-threejs-0180';

const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './src/main.js',
  './service-worker.js',
  './manifest.webmanifest'
];

const OPTIONAL_ASSETS = [
  './assets/veil-icon.svg',
  './assets/ui/fantasy-frame.svg',
  './src/app/GameApp.js',
  './src/core/EventBus.js',
  './src/core/GameState.js',
  './src/core/FixedLoop.js',
  './src/core/SeededRandom.js',
  './src/core/ObjectPool.js',
  './src/core/BehaviorRegistry.js',
  './src/rendering/CameraController.js',
  './src/rendering/RenderBackend.js',
  './src/rendering/Render25D.js',
  './src/rendering/Render2DFixed.js',
  './src/rendering/MapBaker.js',
  './src/rendering/RenderDoctor.js',
  './src/rendering/FlickerDetector.js',
  './src/rendering/RenderModeManager.js',
  './src/rendering/MapBakeCache.js',
  './src/rendering/SpriteAtlas.js',
  './src/content/ContentRegistry.js',
  './src/content/MapLoader.js',
  './src/rendering/TextureFactory.js',
  './src/rendering/Renderer3D.js',
  './src/rendering/DioramaWorld.js',
  './src/rendering/WardFactory.js',
  './src/rendering/EnemyFactory.js',
  './src/systems/StatusSystem.js',
  './src/systems/WaveSystem.js',
  './src/systems/AbilitySystem.js',
  './src/systems/BattleSession.js',
  './src/systems/ProgressionSystem.js',
  './src/systems/AudioSystem.js',
  './src/systems/StorySystem.js',
  './src/persistence/SaveManager.js',
  './src/ui/UIController.js',
  './content/config.json',
  './content/towers.json',
  './content/enemies.json',
  './content/status-effects.json',
  './content/abilities.json',
  './content/localization/en.json',
  './content/projectiles.json',
  './content/items.json',
  './content/chapters.json',
  './content/maps/index.json',
  './content/maps/veiled-grove.json',
  './content/maps/skywater-ruins.json',
  './content/story/chapter-01.json',
  './content/story/chapter-02.json'
];

const APP_CODE = /\.(?:html|css|js|json|webmanifest|svg)$/;

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // The core page must be available before activation. Optional data/model
    // modules are cached opportunistically so a non-critical 404 cannot block updates.
    await cache.addAll([...new Set(CORE_ASSETS)]);
    await Promise.allSettled([...new Set(OPTIONAL_ASSETS)].map((asset) => cache.add(asset)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith('fantasy-veil-v') && key !== CACHE_NAME)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) {
    if (url.hostname === 'cdn.jsdelivr.net' && url.pathname.includes('/three@0.180.0/')) {
      event.respondWith((async () => {
        const cache = await caches.open(THREE_CACHE);
        const cached = await cache.match(event.request);
        if (cached) return cached;
        const response = await fetch(event.request);
        if (response.ok && response.type === 'cors') await cache.put(event.request, response.clone());
        return response;
      })());
    }
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    if (event.request.mode === 'navigate' || APP_CODE.test(url.pathname)) {
      try {
        const fresh = await fetch(event.request, { cache: 'no-cache' });
        if (fresh.ok) await cache.put(event.request, fresh.clone());
        return fresh;
      } catch (error) {
        const cached = await cache.match(event.request) || await cache.match('./index.html');
        if (cached) return cached;
        throw error;
      }
    }

    const cached = await cache.match(event.request);
    if (cached) return cached;
    const response = await fetch(event.request);
    if (response.ok) await cache.put(event.request, response.clone());
    return response;
  })());
});
