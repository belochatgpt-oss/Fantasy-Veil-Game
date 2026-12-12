# Fantasy Veil — The Game

**Version 0.51 — Camera & Performance Overhaul**

A mobile-first fantasy tower-defense game built as a true 2.5D Three.js diorama. The game preserves the living enchanted-grove theme and its Heartroot, Essence, Guardian Wards, and Expedition terminology while providing a reusable content-driven foundation for future story chapters, custom units, maps, and mechanics.

## Play

https://belochatgpt-oss.github.io/Fantasy-Veil-Game/

On Android, open the website in Chrome, choose **Begin Expedition**, and allow fullscreen/landscape when the browser offers it. Add the site to the home screen for an app-like launch. The first visit needs an internet connection to load the pinned Three.js 0.180.0 modules; the service worker caches the app shell and Three.js modules after they have loaded successfully once.

## Version 0.51 highlights

- Three.js 0.180.0 / WebGL2 rendering with an orthographic tilted diorama camera, ACES tone mapping, soft shadows, SSAO, bloom, vignette and subtle tilt-shift finishing.
- Raised floating-island map with height-varied terrain, visible layered cliffs and roots, curved inset roads, branching ground routes, an air lane, water edges, build-slot pedestals and a glowing Heartroot.
- Forest tree trunks, branch structures and multi-cluster canopies are now batched into instanced meshes with seeded size, hue and silhouette variation; the ancient road is recessed further into the terrain to strengthen the diorama depth read.\n- Procedural 1024px world PBR maps and 2048px hero gold/crystal maps, with albedo, normal, roughness, height/bump and emissive channels; foliage also has shader-driven wind motion.
- Procedural 3D trees, ruins, lanterns, flowers, rocks, ferns, mushrooms, runestones, Guardian Ward structures, and enemy models.
- Six data-defined Guardian Wards, eleven enemy families, three damage families, resistances, status effects, Tier I–III upgrades, Tier III A/B specializations, targeting modes and sell/refund.
- Ground and flying lanes, branching route selection, high-ground and sacred-stone bonuses, enemy healing/shields/splitting/stealth, and chapter bosses with phase changes.
- Root Snare, Sunburst and Veil Shift abilities, wave preview, early-call bonus, Essence rewards, wave interest, pause, 1×/2×/3× speed, auto-start, local saves, chapter stars, talent unlocks and a Field Codex.
- Event-triggered editable chapter dialogue, two sample maps, WebAudio ambience/effects, haptic hooks, debug panel, and a PWA shell.
- Ultra / High / Medium render-quality presets with configurable dynamic render resolution. The profiler reports frame time, FPS, render CPU time, GPU timer where available, draw calls, triangles, texture/geometry counts, estimated texture memory, and active entity counts.

- Bounded touch camera: one-finger ground-plane pan, continuous two-finger pinch zoom, twist-to-orbit yaw, vertical pitch adjustment, and map-aware clamping. Surrounding sea and distant islets prevent the playable island from ending in empty background.\n- Performance work: 2048 Ultra shadow map instead of 4096, lower-resolution SSAO, reduced dynamic lights, instanced foam/light shafts/health bars, pooled damage numbers, and scalar projectile movement.\n\nOpen the profiler from **Settings → Performance Monitor**, press **F3** on a keyboard, or add `?profile=1` to the game URL.\n\n## Architecture

- `src/core/`: event bus, state machine, seeded randomness, fixed-step loop, behavior registry and object pooling.
- `src/rendering/`: Three.js renderer, procedural PBR texture factory, diorama world builder, Ward and enemy model factories.
- `src/systems/`: battle session, waves, status effects, abilities, progression, story and audio.
- `src/content/`: content registry and map loader.
- `src/ui/`: landscape HUD, map atlas, codex, settings, dialogue, talents and result screens.
- `src/persistence/`: IndexedDB profile storage with localStorage fallback.
- `content/`: JSON definitions for balance, quality, towers, enemies, projectiles, status effects, abilities, items, chapters, maps, waves and story dialogue.

## Documents

- [Architecture](ARCHITECTURE.md)
- [Texture specification and research notes](TEXTURE_SPEC.md)
- [How to add a Ward, enemy, map, ability or status](HOW_TO_ADD_CONTENT.md)\n- [Performance audit and mobile test guide](PERFORMANCE_AUDIT.md)

## Development checks

GitHub Actions validates every JS module, the service worker, performance architecture invariants, all content JSON files, the web app manifest, relative module imports, and the self-contained stylesheet artifact before deploying GitHub Pages.

**Technical note:** the game is a growing foundation, not a final content-complete release. Future milestone work still includes richer custom hero art, more unit-specific animations, deeper behaviour plugins, additional cinematic story content, device-specific visual tuning and direct Android gameplay QA.
