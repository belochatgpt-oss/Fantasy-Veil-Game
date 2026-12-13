# Fantasy Veil — Phase 0 Audit & Flicker Investigation

**Release target:** 0.80.0  
**Scope:** Audit and diagnostics only. No gameplay balance, unit stats, camera limits, or renderer ownership are changed in this phase.

## A. Why the current maps look disconnected and differ

### A1. The 2.5D world is assembled from separate surfaces

In `src/rendering/DioramaWorld.js`, `build()` calls `buildSurroundings()`, `buildIsland()`, `buildTerrain()`, `buildPaths()`, `buildWater()`, `buildSlots()`, `buildHeartroot()`, `buildRuins()`, `buildFlora()`, `buildLanterns()`, and `buildLightShafts()` as separate steps and groups.

- `buildSurroundings()` creates a sea plane and a separately generated forest shell.
- `buildIsland()` creates an underlay plane.
- `buildTerrain()` creates another plane with independently calculated height vertices.
- `buildPaths()` adds one separately generated ribbon mesh per path lane.
- `buildWater()` constructs separate water ribbons from directional edge labels.
- Decor, slots, ruins and the Heartroot are added as additional independently positioned meshes/groups.

This is a layered diorama, not the single continuous, shared heightfield and biome system described in the request. The playable-area surface and surrounding shell also do not share a chunked terrain mesh with shared border vertices.

### A2. The route fan/crossing is present in the source data

`content/maps/veiled-grove.json` defines `north-route` and `south-route` as two ground lanes. Their final control points are identical: `[2,0]`, `[7,0]`, `[11,3]`, and `[19,3]`. `DioramaWorld.buildPaths()` still builds a separate full-width ribbon for each path. Their overlapping surfaces at the converging segment explain the faceted/fan-shaped overlap. No overpass, underpass, or unioned junction mesh is defined.

### A3. Both renderers independently reconstruct the map

| Feature | 2.5D implementation | 2D implementation |
|---|---|---|
| Terrain | `DioramaWorld.heightAt()` and `buildTerrain()` | `MapBaker.drawGrass()` paints a Canvas2D image |
| Routes | `DioramaWorld.buildPaths()` uses Three.js Catmull-Rom curves and ribbon geometry | `MapBaker.sampleSpline()` independently samples points and `drawPath()` paints strokes |
| River | `DioramaWorld.buildWater()` builds directional control points and water meshes | `MapBaker.drawWaterEdge()` has its own control points and width |
| Bridge | No 3D route/water intersection bridge is generated from the shared crossing data | `MapBaker.drawBridge()` separately infers and paints a bridge |
| Heartroot | `DioramaWorld.buildHeartroot()` hardcodes world position `(12.8, 2.4)` | `MapBaker.bakeMap()` uses `map.exit.position` |
| Spawn | JSON stores route-to-direction strings such as `"west"`; no shared portal geometry is built | The bake paints route/terrain art but does not render a matching 3D portal |

The 2D Catmull-Rom sampler is a separate implementation from Three.js `CatmullRomCurve3`. Even when the control points match, the generated curves need not match exactly. The river and Heartroot positions demonstrably differ between the renderers. Therefore the current use of shared JSON is **not** a single source of truth for the rendered world.

## B. One-second flicker investigation

### B1. What the current source confirms

| Candidate | Evidence from current code | Finding |
|---|---|---|
| Recurring `setInterval(..., 1000)` | Audited app/render/UI/simulation modules contain no `setInterval()` | No one-second recurring interval found |
| Multiple continuous render loops | `src/core/FixedLoop.js` owns the continuous RAF. `RenderModeManager.renderFrame()` calls only the active backend | No second continuous game loop found |
| Mode-switch timer | `RenderModeManager.setVisible()` uses a one-shot RAF for crossfade and a one-shot 460ms timeout to hide the outgoing canvas | Not a recurring timer |
| Startup timer | `GameApp.boot()` hides the boot screen after one one-shot 220ms timeout | Not recurring |
| HUD refresh | `GameApp.update()` refreshes HUD state when `performance.now()-lastHud>300` | 300ms cadence; HUD elements are absolute overlays and the game root is fixed. No evidence that HUD text changes root dimensions |
| Toast timer | `UIController.toast()` uses a one-shot 2100ms hide timeout | Can be visually near one second only when new toasts repeatedly reset it; it does not itself remove battlefield units |
| Dynamic resolution | `Renderer3D.updateDynamicResolution()` counts consecutive frames: 75 slow frames to step down and 210 fast frames to step up, at 18.5ms/14ms thresholds | Not clocked by a 1-second interval. At 60FPS the sample windows are approximately 1.25s and 3.5s of qualifying frames. It can request a WebGL/composer resize in 2.5D; the fixed 2D backend does not call the 3D DRS governor |
| ResizeObserver | Both renderer roots are observed. The 2D canvas writes backing dimensions only when computed pixel dimensions differ | A real root/viewport size change clears a Canvas backing store; the detector now records observer callbacks and actual backing-store resizes |
| Map/atlas cache | `Render2DFixed.init()` calls map cache and sprite atlas preparation. `renderFrame()` samples the existing map image and atlas | No per-frame IndexedDB read/write or atlas bake found |
| Entity sprite pool | The 2D backend uses immediate Canvas2D drawing from simulation records; it does not allocate a persistent sprite object for every enemy | The suspected per-frame release/reacquire of 2D sprite objects does not match this implementation. The renderer rebuilds a temporary record list, but does not recreate sprite textures |
| Gameplay pools | `BattleSession` pools projectiles, effects and damage labels | These pools are not the 2D enemy/tower sprite layer. Their acquire/release deltas are instrumented |
| Stealth rule | `BattleSession.isRevealed()` reveals stealth enemies within Sunwell range; `Render2DFixed.drawEnemy()` intentionally hides them outside reveal range | These are expected gameplay hides, not evidence of flicker |
| Fixed-step interpolation | `FixedLoop` calculates alpha; `GameApp.draw()` does not interpolate entity transforms using it | No evidence of alternate-frame empty entity data from interpolation |
| Context loss | Three.js WebGL context lost/restored listeners and fixed Canvas2D context listeners exist | No context-loss event is established by the screenshots; the detector records such events if they happen |
| WebGL MAX_TEXTURE_SIZE / uploads | The fixed map is Canvas2D image baking, not a WebGL RenderTexture. Exact per-frame GPU upload counts are not exposed by this code | Not established as the 2D flicker cause; the detector reports upload count as unavailable where it cannot be measured |

### B2. Conclusion about the roughly one-second period

**The exact one-second flicker cause is not proven by the repository code alone.** No repeating one-second interval was found in the audited runtime modules. Resize events, 2.5D DRS resize requests, toast resets, context events and renderer exceptions are measurable candidates, but there is no device-side event log yet to correlate them with a missing unit.

This phase adds that missing evidence. It deliberately does not claim that a candidate is the cause without a recorded event at the time the unit disappears.

## C. Flicker Detector

New module: `src/rendering/FlickerDetector.js`.

- Records per-frame time, active mode, simulation and renderer entity counts, visible/culled/gameplay-hidden IDs, record additions/removals, sprite-object create/destroy counters, atlas pages, upload applicability, resize/target-resize requests, pool acquire/release deltas, tracked pending timers and tracked timers fired in the preceding 1000ms.
- Compares IDs visible in the previous frame with IDs still live in the current simulation. If one remains live but is not drawn and has no explicit cull/hide classification, it records an unexplained gap, logs preceding events from the prior second, and prints a stack trace.
- Expected offscreen culls and gameplay stealth hiding are classified separately to avoid false-positive flicker warnings.
- In fixed Canvas2D mode, entity sprite object creation/destruction is zero because this backend is immediate-mode; record additions/removals are measured separately.
- In 2.5D mode, the detector uses projected model visibility as a diagnostic proxy. JavaScript cannot prove final per-pixel GPU occlusion, so those are projection/model-visibility observations, not a GPU raster trace.
- Enable at startup with `?flicker=1`, or open the developer panel with F3 and press **SHOW FLICKER**. Press **PRINT FLICKER TABLE** to output recent frames, visibility gaps and correlated events in the browser console.
- Known one-shot timers, ResizeObserver callbacks, actual Canvas backing-store changes, WebGL resize requests, DRS changes and context-loss events are tagged. Browser-internal timers and exact GPU upload operations that the browser does not expose are not invented or reported as measured.

The new `scripts/check-phase0-audit.mjs` includes a synthetic previously-visible/live-but-not-drawn test, verifies expected culls and stealth hides do not trigger false positives, and statically verifies the timer/loop assumptions.

## D. Ranked changes for the next phases

1. Introduce a shared MapDefinition geometry layer for ground/air paths, river splines, bridge crossings, terrain parameters, spawn portal, Heartroot exit, decor zones and lighting. Both renderers consume the same sampled world-space data.
2. Replace overlapping full ribbons with a junction-aware road network. For Chapter I, render one shared merged segment or a real bridge/underpass with ramps and railings.
3. Replace separate island/shell ground planes with one deterministic continuous heightfield and smooth biome blend; use shared edge samples for any terrain chunks.
4. Make river and bridge positions data-driven instead of using separate directional control-point recipes.
5. Replace the hand-painted 2D map with a top-down bake of the same generated 3D DioramaWorld.
6. Use the detector during a real 5–10 minute Android run to identify the actual periodic event before changing the flicker code path.
7. Add the requested 300-enemy stress harness with mode changes, viewport changes and background/resume; fail when any previously visible live entity disappears without an explicit cull/hide reason.
8. Add HudRegistry-based independent HUD visibility, preserving fixed canvas layout.
9. Add a shared scale-enforced ModelLibrary with tree/undergrowth/rock/structure variants for both renderers.
10. Add procedural texture asset slots and replaceable CC0 materials after the new common surfaces exist.

## Phase 0 files

- Added `src/rendering/FlickerDetector.js`.
- Added `scripts/check-phase0-audit.mjs`.
- Added this report.
- Instrumented `Render2DFixed.js`, `Renderer3D.js`, `RenderModeManager.js`, `GameApp.js` and `UIController.js`.
- Added developer-panel controls in `index.html`.
- Added a CI test and versioned the app/service-worker to 0.80.0.

No gameplay values, unit stats, camera limits, active render-mode choice, or shared BattleSession behavior were changed in this phase.
