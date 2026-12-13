# Fantasy Veil — The Game

**Version 0.70 — Map Art, Stability & Render Doctor Update**

A mobile-first fantasy tower-defense game set in a living enchanted grove. The Heartroot, Essence, Guardian Wards, and Expedition systems remain part of one shared simulation, now presented through two switchable rendering modes.

## Play

https://belochatgpt-oss.github.io/Fantasy-Veil-Game/

Open in Chrome on Android and choose **Begin Expedition**. Landscape orientation is recommended. The first visit needs an internet connection to load the pinned Three.js 0.180.0 modules; the service worker caches the application after successful loading.

## Choose your camera

**2.5D Free Camera** is the Three.js diorama view. Drag with one finger to pan, pinch to zoom, twist within the limited yaw range to rotate, and move the two-finger centroid vertically to tilt. The camera projects all four viewport corners onto the ground plane and clamps its target so the visible footprint stays inside the configured world-shell bounds. Double-tap recentres the view.

**2D Fixed Camera** is a dedicated Canvas2D view. The complete map fits into a fixed, non-panning layout. Static terrain, routes, forest detail, sockets and landmark artwork are baked into one map image and stored in IndexedDB. Enemy/Ward art is packed into a MaxRects sprite atlas and rendered from shared atlas frames. Both modes use the same BattleSession, wave director, cooldowns, targeting, health, Essence and abilities.

Switch modes from **Settings → Camera Mode**, or use the **2.5D / 2D** quick button in the battle HUD. The choice is saved in the profile and localStorage. Switching does not restart an Expedition.

## Version 0.70 highlights

- Fixed the root cause of 2D entity flicker: the active sprite atlas is retained until a replacement atlas and map image are ready, and mode switching waits for complete renderer readiness.
- Rebuilt the fixed-camera map from map-data splines and world coordinates, with matched viewport aspect, broad readable paths, grass texture passes, water, forest props, build stones and Heartroot landmark.
- Added a path-pixel and empty-region self-test before a map bake becomes active.
- Added atomic MaxRects atlas replacement, missing-frame magenta diagnostics, version/aspect/device-tier bake keys, IndexedDB caching and generation-token protection.
- Added Render Doctor, per-frame entity/pool accounting, map PNG export, side-by-side map preview, and Crisp/Balanced/Fast 2D quality.
- Repaired 2.5D terrain height, road elevation/width, tree canopies, map-driven curved water and enemy PBR palettes.
- Kept the shared simulation, camera toggle, mathematical camera limits, and active/inactive renderer architecture.

[Read the verified root-cause report and test boundaries](BUGFIX_REPORT_0_70.md).

## Version 0.60 highlights

- Two live rendering backends under a shared RenderBackend contract: Three.js 2.5D and Canvas2D fixed camera.
- Camera transition crossfade; mode selection persists between visits and can be changed during a wave.
- Independent simulation coordinates for enemies and Guardian Wards; rendering transforms are now presentation data rather than the source of truth for targeting and movement.
- A continuous 2.5D terrain shell extends beyond the playable routes. A config-driven forest wall, distant low-poly mountain ring, sea and terrain buffer replace the exposed floating slab edge.
- Camera pan limits derive from the ground-plane projection of all four screen corners. The minimum zoom is calculated from viewport aspect, pitch, frustum and shell extents.
- An optional browser QA sweep is available with `?cameraBoundsTest=1`; it checks actual projected corners at 16:9, 19.5:9, 21:9 and 4:3, at minimum/intermediate/maximum zoom and all feasible target corners.
- Static 2D map bake is keyed by map data, `WORLD_MARGIN` and the configured bake version, then cached in IndexedDB.
- Enemy and Ward 2D art is generated from registry IDs and packed into a reusable MaxRects atlas. The atlas is versioned and cached in IndexedDB.
- In fixed mode, enemy movement, tower targeting, cooldowns, projectiles, damage, status effects and wave timing remain in the shared simulation; 3D-only animation and health-bar batch updates are skipped.
- The original 2.5D world renderer, dynamic-resolution presets, instanced enemies/projectiles, audio, haptics, upgrades, talents, Field Codex, waves, story dialogue and save system remain available.

## Architecture

- `src/core/`: event bus, game state, fixed-step loop, behavior registry, seeded random and object pool.
- `src/app/GameApp.js`: lifecycle, map loading, live mode selection, save/load and shared simulation orchestration.
- `src/systems/BattleSession.js`: shared simulation. Enemy and Ward world positions are independent from their 3D model transforms.
- `src/rendering/RenderBackend.js`: presentation backend contract.
- `src/rendering/Render25D.js`: adapter for the existing Three.js diorama.
- `src/rendering/Render2DFixed.js`: cached Canvas2D static map, atlas-based dynamic art and fixed camera.
- `src/rendering/RenderModeManager.js`: resource ownership, mode switch, crossfade and active backend input routing.
- `src/rendering/CameraController.js`: projected-corner camera bounds, continuous zoom, inertia and limited orbit.
- `src/rendering/DioramaWorld.js`: generated continuous terrain and instanced world shell.
- `src/rendering/MapBakeCache.js`, `SpriteAtlas.js`: versioned IndexedDB caches and MaxRects packing.
- `src/content/`, `content/`: shared JSON content registry, balance, units, waves, maps, story and localization.
- `src/ui/`: shared DOM HUD and menus; independent from the active renderer.
- `src/persistence/`: IndexedDB profile storage with localStorage fallback.

## Documents

- [Architecture](ARCHITECTURE.md)
- [Texture specification and research notes](TEXTURE_SPEC.md)
- [How to add a Ward, enemy, map, ability or status](HOW_TO_ADD_CONTENT.md)
- [How to add maps and units for both camera modes](HOW_TO_ADD_BOTH_MODES.md)
- [Performance audit and Android benchmark guide](PERFORMANCE_AUDIT.md)

## Validation

GitHub Actions checks JavaScript syntax, service-worker syntax, content JSON, the PWA manifest, local imports, the existing performance invariants, and the dual-renderer/world-shell architecture before deploying GitHub Pages.

**Measured-performance note:** CI verifies code and architecture, not the GPU on a physical Android phone. The fixed renderer has its own FPS/frame-time/canvas-operation/sprite/atlas profiler. A 2–3× FPS gain is a target to verify on the same handset and same combat scenario, not a measured claim yet.

## Known technical boundaries

- The 2D map is baked once from shared map JSON and cached. The sprites in the current atlas are procedural 2D silhouettes generated from unit IDs; they are not yet captured from every 3D model through 8/16-direction walk/attack/hit/death animation render sheets.
- A custom unit added to the registry automatically gets a fixed-mode fallback sprite and atlas entry. For a distinctive appearance, extend the procedural sprite recipe or add a unit-specific sprite builder.
- The Three.js world is kept warm while fixed mode is active so returning to 2.5D does not reload the map. This makes switching faster but retains the inactive 3D GPU resources.
- Canvas2D reports canvas operations rather than WebGL draw calls. Use the 2D profiler for canvas workload and compare FPS/frame time on the actual phone; it is not appropriate to compare 2D canvas operations directly with Three.js draw calls.
