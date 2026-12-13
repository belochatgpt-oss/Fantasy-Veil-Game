# Fantasy Veil 0.70 — Renderer Bug Investigation & Visual Repair

**Repository:** `belochatgpt-oss/Fantasy-Veil-Game`  
**Build:** 0.70.0  
**Scope:** 2D Fixed map/atlas, entity visibility, 2.5D diorama clarity, diagnostics.

## Executive result

The supplied screenshots were consistent with several concrete code defects. The most important 2D defect was the map bake's coordinate and aspect-ratio mismatch. The most important intermittent entity defect was an asynchronous atlas lifecycle race: the renderer could dispose the active atlas before its replacement was ready, while the mode manager treated a loaded map bitmap as sufficient readiness.

Those paths have been rewritten. The new 2D backend builds a map from the map's world-space path splines, terrain, water-edge and build-slot data; validates the baked pixels; and swaps map/atlas resources only after the complete pair is ready. The 2.5D ground road now sits above the terrain, the terrain uses the configured height amplitude and vertex colour, and foliage/water/enemy materials have been improved.

**The code and deployment checks pass. Physical Android stress testing is still required before claiming a flicker-free 10-minute session or a particular FPS.**

## 1. Root-cause table

| Reported issue | Verified cause | Repair |
|---|---|---|
| 2D looked like oversized loops and rounded shapes | The old map bake used a fixed `.72` height multiplier rather than matching the viewport/world-frame aspect. The meadow Bézier control points were raw canvas-pixel offsets mixed with world-to-pixel coordinates. | Replaced with `MapBaker.js`: all authored geometry uses one world-to-pixel transform, exact aspect-derived world frame and a single consistent pixels-per-unit scale. |
| 2D paths were nearly invisible | The old ground route was drawn with a very thin stroke (about two pixels), not a path sized relative to units. | New continuous Catmull-Rom samples, packed dark shoulders, warm sand core, sun-facing highlight, wheel ruts, footprints and rounded end caps. Ground road width is intentionally broad; air lanes use a separate lavender treatment. |
| 2D map did not fill the game area | The old renderer fitted a bake whose aspect did not match the screen, with additional percentage padding. | Bake frame is generated from the actual game-root aspect. It is fitted edge-to-edge; any residual pixel-rounding is covered by a painted forest background, not flat black bars. |
| Towers/enemies disappeared during mode changes | The previous atlas builder disposed the active atlas before an asynchronous IndexedDB read/build completed. The mode manager checked only for a map image, not for a ready atlas. | Builds a separate MaxRects atlas, leaves the current atlas alive, swaps atomically when ready, and switches modes only after both map bitmap and atlas report ready. |
| Possible map bitmap disappearing during rapid map changes | Concurrent cache consumers could receive the same `ImageBitmap`; a stale init could close the bitmap still used by a newer init. | Deduplicated cache build remains shared, but each renderer init receives its own cloned `ImageBitmap`. Generation tokens reject stale asynchronous completions. |
| Missing sprites could silently disappear | Missing atlas frames previously had no prominent fallback. | Missing frames draw a magenta diagnostic box and record the exact missing key in Render Doctor. |
| Repeated resize could blank the fixed canvas | Canvas width/height assignments clear the backing buffer, even if assigned the same dimensions. | Only changes backing dimensions when the computed pixel width/height actually differs. |
| 2.5D route looked like a thin spaghetti line | Ground road vertices were offset `-0.13` below the terrain's `heightAt()` surface, so the terrain could cover the road; road width was also narrow. | Road vertices are raised above the terrain, width increased, and bevel-like edge tubes are wider/higher. |
| 2.5D trees looked like bare stumps | The canopy used the same dark leaf-textured material as other foliage; instanced canopy bounds also depended on automatic culling. | Introduced a dedicated bright leaf-canopy PBR material with sheen and larger layered canopy instances; foliage instances disable unreliable frustum culling. |
| 2.5D water looked like a flat strip | Water was hardcoded as two narrow rectangular planes, irrespective of `map.terrain.waterEdges`. | Rivers are generated from each map's water-edge configuration as curved ribbons with foam-edge tubes, ripple detail and instanced lily pads. |
| 2.5D terrain looked flat | `heightAt()` used only small fixed sine offsets and ignored the map's configured `heightAmplitude`. | New broad multi-frequency rolling terrain uses the map amplitude and per-vertex grass colour variation. |
| Enemies looked like dark blobs | Enemy cores used a dark generic leaf/crystal texture tint. | Distinct physical-material colour/emissive palettes per enemy class. Core shapes remain pooled/instanced. |
| Tiny rocks | The old instanced rocks used very small `DodecahedronGeometry(.3,0)` forms. | Larger multi-faceted rock geometry, randomized scale and per-instance moss/stone tints. |

## 2. Requested investigation categories

| Category | Finding |
|---|---|
| Texture/atlas lifecycle | **Confirmed contributor.** Active atlas was disposed before replacement completed. Fixed using atomic atlas swap and mode readiness gate. |
| IndexedDB repeated work | The map cache is only called on renderer initialization/map or quality changes, not the render loop. Pending builds are now deduplicated. Cache key includes map data, bake version, resolution, aspect and device tier. |
| Object pooling reset | Not the primary cause of the screenshot flicker. Fixed 2D effects/damage labels use logical pooled records; pool acquire/release counters are now reported as per-frame deltas. |
| Entity-to-sprite sync / duplicate IDs | The fixed Canvas2D renderer did not maintain a persistent sprite-object map that could be cleared/recreated every frame. It draws from current simulation records each frame. It now checks duplicate IDs and sim/render/visible/culled accounting. |
| Interpolation / accumulator | The fixed renderer does not use interpolation alpha for actor selection/drawing. No evidence this caused the reported blinking. |
| Culling coordinate space | The old fixed renderer's primary bug was the world-to-bake coordinate mismatch and image fit, not a WebGL frustum culler. The rebuilt renderer performs explicit world-to-screen bounds checks with a generous actor margin. |
| Render targets / framebuffer | The fixed mode is Canvas2D; it does not recreate a WebGL RenderTexture/Framebuffer every frame. Static map is one cached image; sprite art is one cached atlas page for the current roster. |
| Multiple render loops | No second continuous render loop was found. `GameApp` owns one FixedLoop. Mode transitions use a one-shot RAF for crossfade, not a second game loop. |
| WebGL shared context / MAX_TEXTURE_SIZE | Not the root cause of the 2D screenshot: Canvas2D is used, and map dimensions are capped at 4096. WebGL context/texture limits remain relevant only to the 2.5D backend. |
| Swallowed render exceptions | The prior manager did not have a frame-level visible error fallback. New mode manager logs frame exceptions to Render Doctor; fixed mode draws an explicit diagnostic error frame instead of silently disappearing. |

## 3. 2D map bake

`src/rendering/MapBaker.js` now performs layered passes:

1. Grass base with four green tones, low-frequency patches, broad subtle bands, grass blades and flowers.
2. Ground routes from spline samples: dark border, packed shoulder, warm sand gradient, top-light highlight, ruts, footprints and rounded caps. Air routes are visibly distinct.
3. Water-edge ribbons with depth gradient, foam/ripple accents; wooden bridge artwork is placed only where a ground route approaches/crosses the authored water corridor.
4. Forest props: layered 5–6-cluster canopies, trunk and root flare, rocks, flowers, mushrooms, ferns, shrubs, fallen logs, ruins, lanterns and runestones. Scatter avoids route and build-slot clearances.
5. Ornate build stones with mossy stone colour, carved outlines and bonus-colour rings.
6. Soft baked shadow pools, light grading, vignette and painted forest border.

The world frame is computed from the actual display aspect ratio. The bake key includes map data, `cameraModes.bakeVersion`, requested resolution, aspect and device tier. IndexedDB stores the compressed image and the world/pixels-per-unit/path-sample metadata.

### Path and empty-region self-test

Before activating a map bake, `validateMapBake()`:
- samples every fifth point along each ground-path spline;
- reads the baked pixel under each sample and checks that it matches the warm path palette;
- scans a 9 × 7 grid across the baked image for transparent or near-empty regions.

A failed cached bake is regenerated once and checked again. A second failure is surfaced as an explicit load error rather than silently showing a broken map.

## 4. Sprite stability and diagnostics

- Atlas is generated once from enemy IDs and Ward IDs/tiers; atlas key includes sprite bake version and sorted registry IDs.
- The active atlas remains in use while the replacement loads.
- A mode is not switched to 2D until the map and atlas are both ready.
- Missing sprite keys have a visible magenta fallback.
- No map/atlas work is done inside the normal render loop.
- Resize avoids resetting a same-size canvas.
- Render Doctor reports frame/FPS/frame time, simulation/tracked/visible/culled entity counts, duplicate IDs, atlas pages/frames, texture uploads, per-frame pool acquire/release counts, map/atlas bakes, post-ready re-bakes and render errors.

The fixed renderer is Canvas2D, so WebGL texture uploads are not applicable in that backend; its expected upload count is zero. The Doctor's map/atlas bake counters and path-test result are separate from that.

## 5. 2.5D quality repairs

- Ground roads are raised and widened; edge tubes are larger and sit above terrain.
- Trees use a dedicated light-green physical canopy material and bigger, layered instances with disabled erroneous bounds culling.
- Terrain height now varies at broad and medium scales based on `heightAmplitude`; grass vertex colours add natural patches.
- Water uses map-defined rivers, curved geometry, foam edges and lily pads instead of hardcoded narrow strips.
- Enemy core materials use individual colour and emissive profiles.
- Rocks are bigger and have instance colour variation.

## 6. Testing performed

GitHub Actions on the current release validates:
- all JavaScript syntax and local imports;
- service-worker syntax and PWA manifest;
- existing performance architecture checks;
- dual renderer contract and readiness/atomic-swap invariants;
- camera and world-shell limits;
- map-bake aspect-frame calculations for 16:9, 19.5:9, 21:9 and 4:3;
- current map JSON/content references;
- successful GitHub Pages upload and deployment.

**Not yet measured:** a physical Android 10-minute wave stress test with 200+ enemies, actual screen recordings of both modes, or measured FPS gains on the user's device. Static CI cannot prove those.

## 7. Remaining visual pipeline boundary

The new fixed-mode enemy/Ward artwork is a higher-detail procedural sprite set packed in a MaxRects atlas. It is not yet a true capture of every 3D model builder into 8/16 directional animation sheets with full idle/walk/attack/hit/death frames. The 2.5D models continue to be procedural 3D models rather than a new imported hero-asset set. Those are subsequent art-pipeline milestones, not claims made for this patch.
