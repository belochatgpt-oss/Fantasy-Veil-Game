# Fantasy Veil — Performance Audit & Android Benchmark Plan

**Milestone:** 0.51 — Camera & Performance Overhaul  
**Renderer:** Three.js 0.180.0 / WebGL2  
**Target device class:** modern Android phone, landscape  
**Important:** this document separates source-code facts from device measurements. CI cannot measure this game on the player's physical Android GPU.

## 1. Audit method and baseline caveat

The pre-0.51 code was inspected at source level. It contained expensive patterns that can be counted from the implementation, but there was no controlled Android benchmark capture for that revision. Therefore the original FPS, frame time, GPU time, heap growth, and load time are **unknown**, not invented.

The rankings below are by expected impact from the code structure, not a measured profiler ranking. The 0.51 implementation adds an in-game profiler and CI source-architecture checks. A true before/after comparison still requires the same phone, same browser, same map, same wave, same quality setting, and same camera framing.

## 2. Ranked bottlenecks and fixes

| Rank | Pre-0.51 source finding | 0.51 change | Remaining caveat |
|---:|---|---|---|
| 1 | Every enemy had a separate core/armor/eye/wing/halo/shard/fin mesh set. Large waves multiplied draw calls by enemies × parts. | Enemy bodies are rendered through per-family core InstancedMeshes plus shared instanced eyes, armor, wings, halos, shards, fins, and two health-bar batches. Enemy simulation handles have no child meshes. | A core batch is created per encountered enemy family. The total scene still includes Wards, terrain, and VFX draws. |
| 2 | Every enemy health bar was a Sprite with its own CanvasTexture, redrawn while taking damage. | Two InstancedMeshes draw all health-bar backgrounds and fills. Colour changes are uploaded only when a health bar crosses a health-colour band. | The current health-bar batch capacity is 256; increase the content config capacity if chapters need more simultaneous enemies. |
| 3 | Every active spell projectile was an individual Mesh draw. | Active projectiles are logical pooled records rendered through one InstancedMesh batch. | The configured projectile batch capacity is 256. |
| 4 | Ultra used a 4096 × 4096 directional shadow map. | Ultra now uses 2048 × 2048. This is one quarter of the shadow-map texel count (75% fewer texels), not a claim of a 4× frame-rate improvement. | Shadow quality still needs inspection on the target phone; High and Medium have smaller maps. |
| 5 | The EffectComposer and renderer did not share one explicit pixel ratio; SSAO was full output resolution. | Renderer and composer now receive the same pixel ratio. Ultra SSAO is rendered at 62% width × 62% height (about 38% of full-resolution pixels). High/Medium disable SSAO. | Exact GPU cost depends on the phone GPU, browser, and post-processing implementation. |
| 6 | A common mesh helper enabled castShadow and receiveShadow on almost every environment object. | Meshes no longer cast/receive shadows by default. Cliff bands and selected hero structures cast; terrain receives but does not cast its own shadow. | Shadow-caster selection needs visual review for every map. |
| 7 | Many lanterns each created their own point light. | Dynamic local lights are capped by the map quality config (two on Ultra/High, one on Medium); other accents use emissive materials. | A future light-probe/baked-light pass could improve the result further. |
| 8 | Water foam and light shafts were many separate transparent meshes. | Foam is one InstancedMesh; light shafts are one InstancedMesh. The outer sea is opaque rather than a large transparent double-sided surface. | The airborne lane ribbon and some spell effects still use transparency. |
| 9 | The battle update cloned enemy/projectile/effect/damage arrays and rebuilt arrays using filter. | The hot simulation loop iterates stable arrays backwards. Battle actors and renderer handles carry active indices and use constant-time swap-remove; expiry paths do not build replacement arrays. | Events, status-map iteration, and occasional spawn/death work can still allocate. This is not a claim of globally zero JavaScript allocations. |
| 10 | Enemy movement and projectile movement created temporary Vector3 objects per tick. | Curve samples write into each enemy's existing position vector; projectiles use scalar x/y/z integration. | Path spawning and UI ray-picking can still allocate on user actions, not on every simulation tick. |
| 11 | Target selection built and sorted a new candidate array. | Target selection scans once, checks lane/stealth/range, and tracks the best valid target without filter/sort allocation. | It remains O(towers × enemies) on a target retest. A spatial grid is a future step if the profiler shows this scan is still significant. |
| 12 | Damage numbers created a Canvas, CanvasTexture, Sprite, and material for every hit, then disposed them. | Damage-number canvases/textures/sprites are pooled and capped by config. | Up to 48 independent text sprites can still create draw calls. A glyph-atlas or single-batch text renderer is a future optimization. |
| 13 | Support auras repeatedly recomputed every simulation tick. | Aura membership is refreshed at 5 Hz rather than 60 Hz. The wave director and enemy renderer also use indexed scans instead of per-tick callbacks, `find`/`every`, Map iterators, or temporary batch arrays. | Status-effect Map iteration remains; a spatial grid can further reduce support-range checks if profiling justifies it. |
| 14 | The camera pan used unstable screen-axis movement and fixed narrow clamps; the island had no surrounding scene. | One-finger pan unprojects the pointer onto the ground plane. Two-finger pinch is continuous; twist adjusts yaw; vertical centroid movement adjusts pitch. Camera target clamps to map dimensions. A large sea plane and distant islets provide visual continuation. | The exact feel of gestures needs the player's real touchscreen; pitch/zoom bounds may need tuning after device feedback. |
| 15 | There was no built-in profiler or dynamic render-resolution control. | Profiler overlay reports FPS, frame interval, render CPU time, GPU timer where supported, draw calls, triangles, geometry/texture counts, estimated generated-texture memory, JS heap where exposed, and entity counts. Config-driven DRS adjusts 3D render-buffer resolution between its configured floor and native quality scale. | GPU timer and JS heap may show n/a in browsers that do not expose those APIs. DRS must be tested in long sessions for thermal behavior. |

## 3. Before vs. after

### Source-verifiable changes

| Metric / subsystem | Before 0.51 | 0.51 implementation | Verification status |
|---|---|---|---|
| Ultra shadow map | 4096² = 16,777,216 texels | 2048² = 4,194,304 texels | Config/code verified |
| SSAO resolution | Full output | Ultra 0.62 × width and height; High/Medium off | Config/code verified |
| Enemy core/body calls | One draw per body part per enemy | One core draw per active enemy family, with shared role-part batches | Code verified |
| Enemy health bars | One Sprite/texture per enemy | Two instanced batches total | Code verified |
| Spell projectiles | One mesh draw per projectile | One instanced batch, up to configured capacity | Code verified |
| Water foam | 35 individual torus meshes | One instanced mesh | Code verified |
| Light shafts | 7 individual transparent cylinders | One instanced mesh | Code verified |
| Hot-loop array clones/filters/sorts | Present in enemy/projectile/effect/damage update paths | Removed from BattleSession.update | Static CI check |
| Enemy movement vector creation | Curve position result allocated each tick | Existing enemy position used as curve target | Code verified |
| Projectile movement vectors | Temporary clone/subtract vectors per tick | Scalar movement | Code verified |
| Render resolution control | Fixed DPR scale | Config-driven DRS, floor 0.68 by default | Code verified |
| Map camera | Unbounded/unstable screen-axis pan | Ground-plane pan and map bounds | Code verified |

### Phone measurements — intentionally not fabricated

| Metric | Requested goal | Before 0.51 | After 0.51 |
|---|---:|---:|---:|
| FPS on your phone | 60 FPS mid-range; higher refresh on capable phones | Not recorded | **Needs phone capture** |
| Frame time | Mostly ≤16.7 ms at 60 FPS | Not recorded | **Needs phone capture** |
| Worst frame / 1% low | No large spikes; <20 ms requested | Not recorded | **Needs phone capture** |
| Draw calls | <150 | Not recorded | Profiler now reports; **needs phone capture** |
| Triangles submitted | <500,000 | Not recorded | Profiler now reports; **needs phone capture** |
| GPU time | Stable within frame budget | Not recorded | Extension-dependent; may display n/a |
| JS heap | Stable over a long wave | Not recorded | Chrome-dependent; may display n/a |
| Load time | <5 seconds | Not recorded | **Needs phone capture** |

**No 10× or 60 FPS improvement is claimed yet.** Source changes remove specific costs, but an Android benchmark is required to quantify frame-time improvement. Also note that the profiler's “CPU render” is the synchronous render/composer call; it is not a complete measure of the browser's simulation, layout, and compositor CPU work.

## 4. Open the profiler on Android

Open the game with `?profile=1` appended to the project URL:

https://belochatgpt-oss.github.io/Fantasy-Veil-Game/?build=050&profile=1

Or enter the game, open **Settings → Performance Monitor**, and choose **SHOW**.

Profiler fields:
- **FPS / FRAME:** rendered frames per second and the smoothed interval between animation frames.
- **CPU render:** time spent inside the Three.js composer render call.
- **GPU:** WebGL timer query when the extension exists and the measurement is not disjoint; otherwise n/a.
- **CALLS / TRI:** Three.js renderer draw-call and submitted-triangle counters.
- **GEO / TEX:** Three.js geometry and texture object counts.
- **TEX MEM:** estimate for TextureFactory-generated CanvasTextures. This does not include GPU render targets, browser internals, external Three.js module copies, or driver allocations.
- **JS:** browser `performance.memory` when exposed; otherwise n/a.
- **ENEMY / WARD / SHOT / VFX:** active simulation counts.

## 5. Repeatable benchmark procedure

For comparable readings:
1. Use the same Android phone, browser version, display refresh setting, landscape orientation, and render-quality setting.
2. Open the game once after the latest deployment, then reload it so the current app shell is active.
3. Use the same map and camera framing each time. Start at Wave 0, and record after the scene has settled.
4. Record a second sample during a large wave with many enemies/projectiles and a third sample after 3–5 minutes.
5. Record FPS, frame ms, CPU render ms, GPU ms (if available), calls, triangles, geometry/texture count, texture-memory estimate, and enemy/tower counts.
6. Do not use Chrome's remote screencast while measuring; Chrome's Android remote-debugging documentation warns that screencasting negatively affects frame rate.
7. Repeat at Ultra, High, and Medium. Compare only runs with the same game state and camera framing.

For Chrome remote inspection from a computer, enable Android USB debugging, connect the phone, open `chrome://inspect/#devices` in desktop Chrome, and inspect the Fantasy Veil tab. Remote debugging is for inspection; use the phone's own profiler readings for the normal-play test.

## 6. Current limits and remaining optimization work

- Wards are still multi-part models and are not yet batched by Ward family. This may become the next major draw-call bottleneck once enemy bodies are batched.
- Floating damage numbers are pooled but still rendered as separate sprites.
- Impact ring VFX are pooled meshes rather than one GPU particle system.
- The current texture-memory number is an estimate for procedural CanvasTextures, not a complete GPU-memory query.
- ASTC/KTX2/Basis texture asset compression is not yet implemented. It needs a real texture asset pipeline and device-format selection; claiming it from the current runtime CanvasTextures would be incorrect.
- Spatial-grid targeting is not yet enabled. Current targeting avoids per-shot array sorting but still scans the active enemy list. Add a grid if profiler evidence shows target selection is CPU-bound.
- Web Workers / OffscreenCanvas simulation separation is not implemented; it should be considered only after measurements identify main-thread simulation as a limiting factor.
- Ultra is intentionally demanding. If sustained heat or frame-time problems remain, prefer reducing render-buffer scale and post-processing before lowering hero texture or model detail.

## 7. Research basis

- Android Developers, [CPU and GPU optimization tips](https://developer.android.com/games/optimize/optimization-tips): remove unused passes, inspect draw calls, optimize geometry, use LOD/culling and compressed textures.
- Android Developers, [Materials and shaders](https://developer.android.com/games/optimize/materials): opaque materials are cheaper than transparency-heavy overlapping layers on mobile.
- Android Developers, [Textures](https://developer.android.com/games/optimize/textures): ASTC/ETC2 compression and texture bandwidth considerations.
- Three.js, [EffectComposer](https://threejs.org/docs/pages/EffectComposer): post-processing chain, pixel ratio, and internal target resizing.
- Three.js, [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer): output sizing and renderer statistics.
- Chrome Developers, [Remote debug Android devices](https://developer.chrome.com/docs/devtools/remote-debugging/): inspect live pages and understand screencast measurement impact.


## 0.51 — Grove Expansion & Profiler Visibility

- The performance overlay now starts hidden even when the page URL contains the former `?profile=1` diagnostic query. It is opt-in through Settings → Performance Monitor → SHOW. WebGL context-loss diagnostics remain visible because they are error messages, not the normal profiler.
- Chapter I's authored playable diorama expands from 30 × 19 to 40 × 26 world units. Ground and air route endpoints extend to the new west/east edges, and the exit moves to the new eastern boundary.
- Grove decor placement now derives its scatter bounds from the map dimensions, so trees, ruins, ferns, lanterns, pollen and ground details occupy the added perimeter instead of leaving it empty.
- Armored enemies receive an additional instanced dorsal-spine silhouette detail. It is batched across enemies and does not add one draw call per spine.
