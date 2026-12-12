# Architecture — Fantasy Veil 0.41

- src/main.js: module entry point and boot failure display.
- src/app/GameApp.js: lifecycle orchestration and integration.
- src/core/: event bus, finite state machine, seeded random, fixed-step loop, behavior registry and object pool.
- src/rendering/: Three.js renderer, procedural PBR map factory, raised diorama, and procedural ward/enemy model builders.
- src/systems/: wave director, battle simulation, status effects, abilities, progression and audio.
- src/content/: validated JSON registry and map loader.
- content/: balance, quality, units, ward definitions, statuses, abilities, map data, and localization.
- src/ui/: responsive menu, map atlas, codex, settings and battle HUD.
- src/persistence/: IndexedDB with localStorage fallback.

## Runtime flow

Boot → content validation → WebGL2 / Three.js renderer → procedural texture generation → map loader → Menu → Map Select → Loadout → Playing ↔ Paused → Result.

The simulation runs at a fixed 60 Hz with interpolated rendering. The camera is orthographic, fixed in yaw/pitch, and supports bounded pan and pinch zoom. The map is a raised floating island with height-varied terrain, multiple spline lanes, build-slot bonuses, and instanced detail.

## Renderer contract

Three.js is pinned to 0.180.0 through one import map, including its addons. The renderer uses WebGL2, ACES filmic tonemapping, PCF-soft shadows, SSAO, bloom, vignette, and subtle tilt-shift finish. It applies DPR and shadow settings from content/config.json.

The first launch needs a network connection to retrieve Three.js from jsDelivr. The service worker caches same-origin app modules and caches the pinned Three.js modules at runtime after a successful fetch. The game page reports a readable error if WebGL2 or Three.js cannot be loaded.

## Performance contract

Repeated environment objects use InstancedMesh; dynamic actors and projectiles are updated through the battle session. Quality presets trade draw resolution, shadow map size and flora density. An automatic Ultra → High fallback is triggered when measured rendering remains below 30 FPS for five seconds.