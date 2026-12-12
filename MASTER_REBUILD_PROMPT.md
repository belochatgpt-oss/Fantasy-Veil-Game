# FANTASY VEIL — MASTER REBUILD PROMPT
## Senior game engineering, technical art, rendering, gameplay, and mobile UI/UX

You are the lead game engineer, technical artist, rendering engineer, gameplay designer, and mobile UI/UX designer for **Fantasy Veil: The Game**. You have direct access to the GitHub repository and are expected to inspect, implement, test, commit, and deploy the game yourself. The player should not need to copy code, operate a game-engine editor, or manually assemble project files.

This is a real production-minded rebuild—not a written proposal, isolated demo, visual mockup, or superficial reskin.

---

# 0. NON-NEGOTIABLE PROJECT CONTEXT

- Project: Fantasy Veil: The Game
- Primary platform: Android phones and tablets, landscape orientation
- Delivery: browser-playable PWA hosted on GitHub Pages
- Repository: https://github.com/belochatgpt-oss/Fantasy-Veil-Game
- Current rendering stack: Three.js 0.180.0, WebGL2, ES modules, HTML/CSS, JSON content definitions
- Core theme: a living enchanted grove, ancient sanctuaries, the Veil, luminous nature magic, mysterious ruins, and an expanding fantasy world
- Preserve these terms: Heartroot, Essence, Guardian Wards, Expedition, Veilbound Grove
- Visual target: a polished 2.5D fantasy diorama with real 3D geometry, convincing depth, handcrafted materials, strong silhouettes, layered lighting, and crisp mobile UI.

Do not replace Three.js with Phaser, Canvas-only rendering, a flat sprite map, or another engine without first demonstrating a concrete technical reason. Three.js is appropriate for the requested diorama.

The repository already contains an early modular foundation: renderer, PBR texture factory, diorama builder, Ward and enemy factories, JSON content, map loader, event bus, state machine, fixed loop, object pools, battle systems, progression, saves, story dialogue, audio, UI, and a PWA shell. **Inspect the actual current files and main branch before editing.** Do not assume previous release notes perfectly describe current code.

A reported defect is that the deployed menu displays unstyled HTML: menu brand text runs together and buttons look like browser defaults even though the 3D scene is visible behind it. Diagnose and repair the live delivery path first. Do not claim the stylesheet is fixed merely because a CSS file exists in GitHub.

The original private development repository must remain private and untouched:
https://github.com/belochatgpt-oss/Fantasy-Veil-Degense

## Working rules

1. Inspect the live repository, branch head, recent commits, file tree, Pages workflow, and service worker before changing anything.
2. Reproduce the reported issue from evidence. Separate source-code bugs, build-artifact bugs, deployment issues, browser-cache issues, and mobile-browser compatibility issues.
3. Preserve existing systems unless a deliberate migration is justified. Do not replace functioning systems with a second incompatible implementation.
4. Make real code changes. Do not return only advice or code snippets for the player to paste.
5. Make reviewable commits grouped by subsystem. Batch related edits and deploy once; avoid rapid chains of competing GitHub Actions runs.
6. Never report a feature as complete merely because its file exists. Trace its call path and verify its interaction.
7. Separate source syntax checks, data validation, automated runtime tests, deployed-site checks, and actual Android device testing. Never claim physical-device testing unless it happened.
8. No dead buttons, placeholder menus, fake progress bars, decorative controls with no function, or TODO implementations presented as finished.
9. Do not delete progress, saves, maps, story data, or existing user content without a migration or preservation plan.
10. The public repository is intentionally public; do not place secrets, tokens, personal information, or credentials in it.

---

# 1. PRIORITIES

Implement in this order:

1. **Visual quality and 3D world presentation.** The game must immediately read as a premium, hand-crafted 2.5D fantasy diorama, not a plain map with a few low-detail models.
2. **Reliable boot, asset loading, deployment, and cache system.** The game must open consistently on Android.
3. **Future-proof modular, data-driven content architecture.** New units, Wards, maps, story chapters, abilities, status effects, and mechanics should be addable without rewriting engine systems.
4. **Sharp, readable, responsive landscape UI.** No stretching, blurry text, overlapping controls, or central-map obstruction.
5. **Deeper, balanced, satisfying tower-defense gameplay.**
6. Audio, haptics, story, progression, accessibility, and polish.

Aim for high visual quality on capable phones. Do not interpret “prioritize visuals” as “ignore device constraints”: provide Ultra, High, and Medium settings, measure real frame time, avoid thermal runaway, and explain adaptive quality reductions. Avoid uncontrolled memory use or excessive transparency overdraw.

---

# 2. VISUAL DIRECTION — TRUE 2.5D DIORAMA

## 2.1 Camera and composition

Use a real Three.js 3D scene with:
- Orthographic or carefully tuned perspective camera; prefer orthographic for a readable diorama.
- Fixed elevated camera, about 45–55 degrees pitch with subtle yaw.
- Clear separation of foreground, playable route, build platforms, landmarks, canopy layer, and distant scenery.
- Gentle idle camera motion, smooth drag-pan, pinch zoom, safe zoom limits, and a cinematic first-entry fly-over.
- Camera framing that adapts to 16:9, 19.5:9, 20:9, and 4:3 landscape ratios without stretching geometry.
- Important gameplay objects kept within a safe play region; HUD controls must not cover build slots, enemies, or the Heartroot.

Preserve actual world proportions. Do not scale the scene in CSS to fake a landscape fit.

## 2.2 Raised floating-island terrain

Build the grove as a substantial raised diorama:
- Uneven grassland with actual vertex height variation and smooth terrain normals.
- Visible side cross-section with geological layers, chipped rock faces, roots, earth, moss, hanging vines, and a strong lower silhouette.
- Sunken dirt roads with dark compacted edges, raised stone lips, path wear, pebbles, cracks, tiny grass tufts, and worn stepping stones.
- Small streams and pools with depth tint, moving ripples, foam, reflections, and riverbank vegetation.
- Natural cliffs, ledges, small hills, terraces, root bridges, stepping-stone crossings, and elevation changes that affect the camera silhouette.
- Clear ground routes, branching lanes, merging routes, and an aerial path where the chapter map specifies one.
- Build slots physically rise from terrain as carved sacred stones, root platforms, or rune pedestals—not flat circles pasted onto the ground.

## 2.3 Environment prop library

Every visible prop must have actual dimensions, volume, shading, and a readable silhouette. Build reusable model factories and data-driven scatter definitions for:
- Trees with tapered trunks, roots, branch forks, layered canopy clusters, leaf color variation, bark ridges, knots, and lichen.
- Bushes with overlapping leaf clusters.
- Ferns with multiple fronds.
- Rocks with chipped silhouettes, layered facets, and moss.
- Mushrooms with caps, stems, and restrained bioluminescence.
- Ancient ruins, broken columns, carved archways, stair fragments, broken statues, and mossy walls.
- Fences, bridges, lanterns, banners, runestones, flowers, clover, grasses, and small ground clutter.
- Rare hero props: ancient gates, Heartroot shrines, giant roots, waterfalls, and chapter-specific landmarks.

Use deterministic seeded randomness for placement, scale, rotation, variation, and color. Avoid repeated obvious copies. Use InstancedMesh or merged geometry for repeated pieces; keep unique hero props as individual meshes.

Do not randomly place props over paths, build slots, exits, UI-critical zones, or camera landmarks. Use map-authored exclusion zones.

## 2.4 Distinctive Guardian Ward models

A Guardian Ward should look like an elaborate little fantasy monument with a strong silhouette and several layers—not a small colored crystal on a cylinder.

Build each Ward from:
- Carved, physically grounded stone base with bevelled edges and material breakup.
- Main sculptural form with model-specific geometry.
- Runes, grooves, metal bands, vines, trim, and selective emissive accents.
- Floating ring, orbiting fragments, or crystal core where appropriate.
- Ambient ground glow, subtle particles, and a placement/attack radius indicator.
- Tier I, II, and III models that visibly evolve: larger silhouettes, new geometry, more complex runes, new ornaments, stronger but controlled glow, and distinct animation.
- Tier III A/B branches with unique visual and gameplay signatures, not only stat multipliers.

Starter identities:
- **Verdant:** living wood, braided roots, vines, leaf canopy, green crystal, small leaf motes, organic motion.
- **Sunwell:** gilded stone, radiant brazier, sun disc, engraved solar rays, warm gold light, controlled ember particles.
- **Aether:** violet obelisk, suspended amethyst, orbiting angular shards, arcane rings, soft violet energy.
- Additional Wards should expand into support, control, damage-over-time, and other roles without compromising unique silhouettes.

## 2.5 Enemy model quality

Each enemy family needs a distinct read from the fixed camera:
- Use custom multi-part procedural models, not the same primitive with a different material.
- Add model-specific scale, proportions, armor, appendages, glow, and idle movement.
- Animate idle bob, travel, anticipation, hit reaction, support action, and death/dispel.
- Health bars must billboard to the camera and remain legible at mobile resolution.
- Show status-effect badges or small VFX clearly without visual clutter.
- Use consistent palette logic for enemy factions and boss tiers.

Example silhouette directions:
- Swarmer: tiny, quick, clustered luminous motes with a clear group read.
- Armored brute: wide, heavy, low silhouette with layered shell plates.
- Runner: narrow and forward-leaning with a clear speed trail.
- Flyer: floating body, readable wing or fin movement, distinct height above ground.
- Healer: pale support form with a visible restorative halo.
- Shielder: bulky protective shell with an aura marker.
- Splitter: unstable layered body with orbiting fragments.
- Veiled stealth unit: partially concealed until revealed by an appropriate detection aura.
- Mini-boss and chapter boss: large, memorable silhouettes with multiple visual phases.

## 2.6 Lighting, atmosphere, and post-processing

Aim for an illustrated fantasy miniature:
- Warm directional sunlight with soft PCF shadows.
- Hemisphere or environment ambient light.
- Localized colored lights on Heartroot, important runestones, Wards, and landmarks.
- Fog with deliberate depth layering.
- Subtle god-ray shafts through canopy gaps; keep them restrained so they do not obscure combat.
- Bloom restricted to emissive and bright magic.
- SSAO used selectively for grounding contact areas.
- Rich emerald, warm gold, blue-grey stone, and violet Veil accents.
- Vignette and gentle tilt-shift only as finishing touches; the entire route, Wards, and enemies must stay crisp.
- Screen shake only for significant impacts and with an accessibility setting to reduce motion.

Use a post-processing composer with explicit pass ordering, resize handling, and resource disposal. Do not add expensive effects indiscriminately. Measure draw calls, frame time, render-target memory, and shader compilation cost.

---

# 3. TEXTURE PRODUCTION SPECIFICATION

Create and maintain a durable TEXTURE_SPEC.md and implement its specifications. Do not write vague phrases like “high quality texture.” Specify map channels, resolution, palette, surface scale, intended camera distance, roughness behavior, normal strength, and usage.

Use a hand-painted stylized PBR art style:
- Broad painterly color variation first.
- Medium-scale forms and material breakup second.
- Fine micro-detail only where it survives the game camera.
- Soft gradients, selective rim highlights, readable bevels, slightly exaggerated shapes.
- Do not bake strong cast shadows or final lighting into albedo maps if the surface will also receive dynamic light.
- Keep data textures (normal, roughness, metallic, AO, height) in correct non-color data spaces; base color and color emissive maps use the appropriate color space.
- Avoid extreme normal strength, random high-frequency noise, and uniform noisy surfaces.

## 3.1 Material table

| Surface | Minimum target | Required channels | Palette and design |
|---|---:|---|---|
| Grass | 2048² hero terrain; 1024² minimum tiling | Base color, normal, roughness, height/bump, optional AO | Deep emerald #123B2B, grove green #28623F, moss #5D874B, sunlit chartreuse #B7C56A, flower accents #E6D59B |
| Dirt path | 2048² hero path; 1024² minimum | Base color, normal, roughness, height, optional AO | Deep packed umber #3D3026, warm earth #70543A, ochre tan #A57B50, sunlit dust #D2B486 |
| Ancient stone | 2048² hero ruins; 1024² environment | Base color, normal, roughness, height, AO, emissive rune mask | Blue-grey shadow #293A42, slate #50636A, weathered grey #89928A, chipped warm edge #C0B28E, moss #456B48 |
| Cliff/earth layers | 1024² per material family | Base color, normal, roughness, height | Dark shale #26383A, olive earth #554C35, root-brown #64442F, moss seam #526E49 |
| Bark | 2048² hero trunks; 1024² environment | Base color, normal, roughness, height | Dark bark #2E2119, warm bark #573A27, ridge #89613E, sunlit grain #B38A5A, lichen #A9A579 |
| Leaves | 2048² hero canopy atlas; 1024² general | Base color, normal, roughness, optional opacity/alpha, emissive vein mask | Shadow leaf #123E2A, mid green #287346, leaf green #58A05A, sunlit tip #B5D477, pale vein #D0E49B |
| Water | 1024² tiling; 2048² hero waterfall | Base color, animated normal, roughness, depth tint, foam mask | Deep teal #123943, river teal #1E6B70, reflection green #4C9A8A, foam #C1E3D0 |
| Aged gold | 2048² Ward hero | Base color, normal, roughness, metallic, emissive accent | Shadow bronze #68431F, aged gold #A87532, rich gold #D9B25F, highlight #FFF0B8 |
| Veil crystal | 2048² Ward/boss hero | Base color, normal, roughness, metallic where appropriate, emissive, optional thickness/transmission | Deep violet #30224F, amethyst #6953A5, lavender #B5A4E6, inner light #F0E4FF |
| UI wood | 1024² atlas or vector texture | Base color, normal, roughness, height | Walnut #33251A, carved wood #60442B, worn edge #9B754B, warm gold #D5B66F |
| UI parchment | 1024² tiling plus vector overlays | Base color, roughness, subtle height | Warm paper #E7D8B6, aged edge #B99B6D, ink #29362D |
| UI glass/crystal | SVG/vector plus shader material | Vector frame, roughness/metallic, emissive accent | Deep forest glass #0C231A, translucent jade #3E8060, gold #E7C981, pale crystal #D8EBCF |

## 3.2 Specific texture construction requirements

### Grass
- Blend at least three tones through broad noise and terrain vertex color.
- Include tapered grass blade clusters, micro-clover, sparse tiny flowers, occasional leaf litter, and varied sunlit tips.
- Generate a subtle tangent-space normal from height information. Keep small detail subtle at the actual camera distance.
- Provide terrain slope variation and darker damp areas near water and roots.

### Dirt and path
- Warm tan central wear, darker compacted edges, pebble clusters, small cracks, footprints or surface wear where appropriate, and small grass tufts at borders.
- Use separate geometry for road bevels and path edging so it has real depth.
- Keep the path center visually readable under enemies and effects.

### Stone and ruins
- Use staggered hand-painted block patterns with varied block sizes.
- Add chipped corners, bevel highlights, darker seams, moss in crevices, faint lichen, and selected rune engravings.
- Rune emissive must be a distinct mask/channel, not a full-surface glow.
- Wet stone near water should have locally reduced roughness and soft highlights.

### Bark and leaves
- Bark uses vertical flowing ridges, knot ovals, weathered cracks, lichen patches, and color shifts around roots.
- Leaves should be layered mesh clusters with visible lobes, veins, shape variation, warm edge tint, and restrained translucency.
- Use alpha-tested foliage where appropriate; avoid stacks of transparent quads that create excessive overdraw.

### Water
- Use a depth color gradient, animated normals, soft foam at shore edges, low-amplitude ripples, and environment reflections appropriate to the platform.
- Keep transparency and refraction controlled. Do not let water consume the whole GPU fill budget.

### Gold and crystal
- Build a strong value gradient, narrow highlights, edge glints, micro scratches, facets, and selective emissive interior.
- Gold should read as metal, not flat yellow paint.
- Crystal should read as a translucent/mineral object with internal color and clear facets, not a glowing opaque ball.

### UI materials
- Use sharp SVG/vector icons and scalable ornate frames.
- Panels should combine deep forest glass, parchment highlights, carved wood or stone rims, and restrained gilding.
- Use 9-slice/scalable framing so panels remain crisp at different landscape aspect ratios.
- Keep numeric UI in a highly legible sans-serif face and titles in a display serif.

## 3.3 Research basis and practical interpretation

Use these primary technical references when implementing materials and mobile rendering. Read the relevant sections rather than relying on image-style buzzwords:

1. **Android Developers — Textures:** https://developer.android.com/games/optimize/textures
   - Plan texture atlases with the mesh UV layout in mind.
   - Use resolution appropriate to the on-screen size; do not make every texture 4K by default.
   - Consider channel packing for grayscale data maps and use correct color-space handling.
   - Reuse atlas/material sets to reduce texture switches and draw-call overhead.

2. **Android Developers — Materials and Shaders:** https://developer.android.com/games/optimize/materials
   - Control texture sampler count and combine compatible data channels where appropriate.
   - Be deliberate with transparency and overdraw, especially in layered foliage and particles.
   - Prefer vertex-shader animation for suitable wind and deformation work.
   - Profile shader complexity on the target class of mobile device.

3. **Three.js — MeshStandardMaterial:** https://threejs.org/docs/pages/MeshStandardMaterial.html
   - Use the metallic/roughness PBR workflow consistently.
   - Base color maps use SRGBColorSpace; normal, roughness, AO, and other data maps must use the appropriate non-color space.
   - Normal and bump maps affect lighting differently from displacement; use actual geometry displacement for silhouettes and physical height.
   - Emissive maps must be authored as a separate signal, not confused with albedo.

4. **Three.js — EffectComposer:** https://threejs.org/docs/pages/EffectComposer.html
   - Treat post-processing as an ordered pass chain.
   - Resize the composer and its passes with the renderer.
   - Dispose GPU resources when a composer or render target is replaced.

5. **Three.js — WebGLRenderer:** https://threejs.org/docs/pages/WebGLRenderer.html
   - Set an explicit pixel ratio and update the renderer size without CSS stretching.
   - Distinguish logical viewport dimensions from physical drawing-buffer dimensions.

6. **Adobe Substance 3D — Material outputs:** https://helpx.adobe.com/substance-3d-community-assets/desktop/the-different-asset-types-on-substance-3d-community-assets/substance-materials.html
   - A reusable PBR material should have distinct Base Color, Normal, Roughness, and Height outputs; Metallic is useful where the material requires it.
   - Treat height as material relief/displacement input, not as another color image.

7. **Blender Manual — Principled BSDF:** https://docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html
   - Keep Base Color, Roughness, Metallic, Normal, IOR, transmission, and subsurface concepts semantically separate.
   - Use transmission/subsurface only for materials that need those optical properties, such as selected crystals or thin leaves.

**Required texture review loop:** inspect each surface in a neutral material preview, then inspect it on the actual in-game camera under daylight, shadow, and magic lighting. Check the material at normal play zoom and at the closest supported zoom. Remove micro-detail that aliases or becomes noise; increase silhouette, value grouping, bevel definition, and medium-scale material breakup before adding more tiny speckles. Maintain a consistent hand-painted style across all map families.

**Important mobile distinction:** visual ambition does not mean blindly maximizing every map and shader. Use high-resolution hero maps where the player can see the detail, and atlas/reuse lower-frequency environment materials. Preserve the Ultra target but measure texture memory, bandwidth, transparency overdraw, draw calls, and thermal behavior on the actual phone. A stable rich scene is better than an Ultra preset that stutters or overheats.

## 3.4 Generation and validation

For procedural textures:
- Generate deterministic seeded maps.
- Produce independent albedo, normal, roughness, height, AO, metallic, and emissive maps where useful.
- Use mipmaps and anisotropic filtering where available.
- Use seamless edge-aware normal generation; test all maps in a repeated tiled preview.
- Cache material maps and dispose GPU resources when unused.
- Provide a texture inspection/debug view to preview each material channel.

For external texture generation:
- Supply exact prompts/specs per material family and separate output instructions per map channel.
- Never use one image as every PBR channel.
- Require seamless/tileable material sheets where tiling is intended.
- State texture resolution, UV scale, color palette, intended surface, and whether the map is data or color.

---

# 4. GAMEPLAY SYSTEMS

Build a fully playable, data-driven tower-defense loop around the Heartroot.

## 4.1 Routes and build geography

- Support multiple ground paths that branch and merge.
- Support air lanes with independent path progress.
- Buildable sacred stones have explicit IDs, position, height, slot class, and bonuses.
- High ground grants a configured range bonus.
- Sacred stone grants a configured damage or magic bonus.
- Some slots can support specialized Ward types or terrain interactions.
- The map loader must validate path references, route endpoints, build-slot placement, and spawn/exit positions.

## 4.2 Enemy families

Ship at least these data-defined families:
1. Swarmer
2. Armored brute
3. Fast runner
4. Flyer
5. Healer
6. Shielder
7. Splitter
8. Veiled stealth enemy
9. Mini-boss
10. Chapter boss with at least two phases

Each entry should define:
- ID, name, lore, portrait/icon, model builder key.
- Health, speed, scale, reward, armor, damage type/resistances.
- Route/lane capability, target rules, collision size.
- Composable behavior components.
- Status-effect immunities/resistances.
- Animation profile, sound profile, and VFX profile.
- Unlock/encounter metadata for the Field Codex.

Behavior examples: moves, flies, targets, armored, heals, shields, splits, stealth, summons, bossPhases, shockwave.

Do not make enemies generic recolors. Build their model silhouette and mechanics around their role.

## 4.3 Guardian Ward roles and progression

Support these roles:
- Single-target damage
- Splash/AoE damage
- Slow/control
- Damage-over-time
- Support/buff aura
- Anti-air

Every Ward has:
- Tier I, II, and III visual models and stat changes.
- Tier III A/B specialization with clear gameplay and model identity.
- Range, fire rate, damage, damage type, cost, upgrade costs, sell refund.
- Valid target lanes and target modes: First, Last, Strongest, Weakest, Closest.
- Behavior list, projectile type, hit VFX, sound, lore, unlock condition.
- Optional aura, projectile, splash, status, or support behavior.

Avoid hardcoding Ward IDs inside core battle logic. Use data definitions and a behavior registry.

## 4.4 Damage, resistance, and statuses

Damage types:
- Nature
- Radiant
- Arcane
- Physical

Define per-enemy resistance values as data. Clamp resistance and prevent accidental negative or infinite damage.

Status effects:
- Slow
- Poison
- Burn
- Stun
- Shield
- Armor
- Weakness

Every status entry needs duration, stacking rule, magnitude, icon, VFX, and optional damage-over-time or control behavior. Define exact stacking rules: refresh, replace, add-stacks, max-value, or immunity. Display active statuses using small readable badges above the enemy and in inspection panels.

## 4.5 Player abilities

Implement:
- **Root Snare:** binds or slows a configured set of ground enemies.
- **Sunburst:** a radiant area effect with a readable telegraph and impact.
- **Veil Shift:** temporarily changes Ward fire behavior or enemy interactions.

Each ability needs cooldown, Essence cost if used, duration, targeting rules, VFX, sound, UI cooldown display, haptic feedback, and data-driven balance.

## 4.6 Wave director and economy

- Wave preview panel accurately previews the actual next wave queue.
- Early wave call provides a configured Essence bonus.
- Speed controls: 1×, 2×, 3×.
- Pause/resume.
- Auto-start on/off.
- Wave-start banners, boss announcements, wave-clear feedback.
- Essence from kills, wave completion, interest, bonuses, and sell refunds.
- All economy values live in config or referenced content definitions.
- Add a simple balance report/test that estimates tower cost, damage per second, wave health, reward, and Heartroot damage.
- No impossible wave compositions or missing enemy definitions.

## 4.7 Progression and story

- Chapter stars and clear results.
- Tower unlocks and a talent/meta-upgrade screen.
- Persistent settings and progress through IndexedDB with resilient localStorage fallback.
- Migration/version field for save data. Do not wipe profiles during upgrades.
- Field Codex / bestiary fills when enemies, maps, and Wards are encountered.
- Dialogue and cinematic story event hooks.
- Chapter boss intro and defeat sequence hooks.
- Placeholder lore is clearly marked as editable data, never buried in core code.

## 4.8 Game feel and accessibility

- Damage numbers, hit flashes, projectile trails, impact bursts, kill particles, combo feedback, build rings, and Heartroot shockwave feedback.
- Procedural WebAudio sound layer for ambience and effects with master/music/ambient/effects sliders.
- Resume audio context after a user gesture; handle unavailable audio gracefully.
- Use navigator.vibrate only where supported and keep haptics optional.
- Reduced motion, reduced screen shake, readable text scale, and sound toggle.
- Every action must have visible feedback.

---

# 5. ARCHITECTURE — CONTENT FIRST

Keep strict boundaries between engine, renderer, gameplay, data, UI, and persistence.

Expected structure (adapt to the current repository rather than blindly duplicating it):

~~~text
src/
  main.js
  app/GameApp.js
  core/
    EventBus.js
    GameState.js
    FixedLoop.js
    ObjectPool.js
    SeededRandom.js
    BehaviorRegistry.js
  rendering/
    Renderer3D.js
    DioramaWorld.js
    TextureFactory.js
    WardFactory.js
    EnemyFactory.js
    VFX/
    CameraController.js
  systems/
    BattleSession.js
    WaveSystem.js
    StatusSystem.js
    AbilitySystem.js
    TargetingSystem.js
    ProgressionSystem.js
    StorySystem.js
    AudioSystem.js
  content/
    ContentRegistry.js
    MapLoader.js
    SchemaValidator.js
  ui/
    UIController.js
    LayoutScaler.js
    Components/
  persistence/
    SaveManager.js
content/
  config.json
  difficulty.json
  quality.json
  localization/en.json
  towers.json
  enemies.json
  projectiles.json
  status-effects.json
  abilities.json
  items.json
  chapters.json
  maps/
    veiled-grove.json
    skywater-ruins.json
  story/
    chapter-01.json
    chapter-02.json
assets/
  textures/
  models/
  ui/
  audio/
docs/
  ARCHITECTURE.md
  TEXTURE_SPEC.md
  HOW_TO_ADD_CONTENT.md
  PERFORMANCE_BUDGET.md
~~~

## 5.1 Content registry

All game content must be plain validated data:
- Wards, enemies, projectiles, effects, abilities, maps, chapters, waves, items, localization.
- Definitions refer to model-builder keys and registered behavior names.
- Unknown behavior/model keys must fail validation with a useful error, not silently crash during play.
- Data schema validation happens at boot and in CI.
- Avoid gameplay magic numbers in code.

Adding content should normally require one data entry and optionally a model or behavior plugin.

## 5.2 Behavior/plugin system

Implement composable behaviors such as:
- targets
- shoots
- splash
- aura
- support
- appliesStatus
- flies
- moves
- heals
- shields
- splits
- summons
- stealth
- bossPhases

The engine should execute registered behaviors in a predictable order. A new behavior should be registered without modifying unrelated enemy or Ward code.

## 5.3 Maps and map loader

Every map JSON must define:
- ID, name, chapter, lore, dimensions and terrain profile.
- Height function or terrain data reference.
- Ground paths and air paths.
- Spawn/exit positions and path branch/merge relationships.
- Build slots, heights, bonuses, exclusion zones.
- Decor zones, prop density, seeded variation.
- Water bodies, bridges, landmarks, ruins.
- Camera preset, sky/fog, lighting profile, audio theme.
- Wave schedule and boss metadata.

Ship the Veilbound Grove and Skywater Ruins as working examples. Switching maps must not require editing the engine.

## 5.4 Event-driven story and achievements

Provide documented events such as:
- onBootComplete
- onMapLoaded
- onWaveStart
- onWaveClear
- onEnemySpawned
- onEnemyKilled
- onTowerBuilt
- onTowerUpgraded
- onTowerSold
- onAbilityCast
- onHeartrootDamaged
- onBossPhase
- onChapterComplete

Story triggers, achievements, codex entries, and future quests subscribe to events instead of coupling directly to battle internals.

## 5.5 Game states and update loop

Support explicit states:
Boot → Menu → MapSelect → Loadout → Playing ↔ Paused → Result

Use a fixed timestep for simulation and interpolated rendering. Use pools for repeated projectiles, enemies, and particles. Ensure state transitions clean up event listeners, meshes, textures, animation callbacks, and audio nodes.

---

# 6. MOBILE LANDSCAPE UI

The UI must look like a premium mobile game interface and remain sharp on narrow phones, wide phones, and tablets.

## 6.1 Resolution and layout

- Use viewport-fit=cover, 100dvh, safe-area insets, ResizeObserver, and orientationchange.
- DevicePixelRatio cap configurable by quality: Ultra up to 3, High 2–2.25, Medium 1.5.
- Update renderer and camera projection on resize.
- Never stretch the canvas or UI.
- Use aspect-aware layout: preserve the game camera composition by extending view or controlled letterboxing, not distortion.
- Test landscape 16:9, 19.5:9, 20:9, and tablet 4:3.
- In portrait, show a readable rotate-device screen during gameplay. The title menu can remain usable in portrait.
- Prevent accidental scroll, bounce, double-tap zoom, and text selection during gameplay.
- Keep minimum interactive touch targets around 48 CSS pixels where practical.

## 6.2 HUD

Compact top rail:
- Heartroot health and health bar
- Essence
- Wave number/progress
- Speed control
- Pause
- Settings

Bottom Ward dock:
- Ward icon, name, role, cost
- Unaffordable state
- Selection state
- Touch-first placement
- Enough width for multiple Wards without overlapping controls

Contextual Ward panel:
- Name, tier, role, damage/range information
- Upgrade
- Tier III A/B specialization choices
- Sell/refund
- Targeting mode
- Status/effect summary

Additional controls:
- Wave preview
- Early-call wave
- Player abilities with cooldown rings/timers
- Auto-start control
- Debug panel hidden behind a deliberate debug gesture/key

Keep the battlefield center clear. Panels must never obscure the next enemy wave or a critical build slot.

## 6.3 Visual language

- Ornate wood/stone frame with fine gilded edges.
- Deep forest glass panels and selective parchment inserts.
- Sharp SVG icons and vector ornaments.
- Display serif for chapter and menu titles; clean sans for labels and numeric stats.
- Consistent spacing and hierarchy.
- Animated hover/press/focus states with subtle glow and ripple.
- Smooth panel transitions.
- No default browser gray buttons, broken flex layouts, merged labels, or fallback serif text caused by missing CSS.

---

# 7. BOOT, DEPLOYMENT, PWA, AND CACHE RELIABILITY

Treat the website delivery pipeline as part of the game.

- Add a loading screen with stages and progress: validate data, load renderer, load materials, build map, restore profile, enter menu.
- Display useful boot errors on screen. Never leave the user staring at an endless “Awakening…” state.
- Confirm WebGL2 availability and show a human-readable compatibility message if unavailable.
- Pin Three.js and addons to exactly one version.
- Preload or initialize important textures deliberately; do not block the main menu unnecessarily on optional assets.
- Build Pages from a deterministic artifact.
- CI must test every local module import and every referenced local asset.
- CI must verify the deployed HTML includes the stylesheet (or bundles/inlines it as part of the build). A source link existing in GitHub is not sufficient.
- Cache names must be versioned and old app-shell caches removed safely.
- Deduplicate service-worker precache URLs.
- Use network-first for navigations and app code with a working cache fallback; use cache-first for immutable hashed assets.
- Ensure the new service worker can install even if a non-critical optional asset fails. Critical assets must be checked separately and errors surfaced.
- Do not cache a failed HTML or 404 response as the app shell.
- Add a visible build/version label to the menu and a build ID in debug info.
- Provide a clear recovery instruction if WebGL or network dependencies fail.
- Test the exact project URL, including the repository path:
  https://belochatgpt-oss.github.io/Fantasy-Veil-Game/
- Never confuse the account root URL with the project Pages URL.
- Browser/device cache recovery must be documented.

---

# 8. PERFORMANCE AND QUALITY PRESETS

The game is visuals-first, but the target is a mobile phone, so visual cost must be controlled intentionally.

**Ultra**
- DPR cap 3 where supported.
- High-detail terrain and dense hero foliage.
- 4096 shadow map only when device supports it and performance remains stable.
- SSAO and stronger bloom.
- 2048 hero textures.
- Highest particle density and foliage density.

**High**
- DPR cap about 2–2.25.
- 2048 shadows.
- Reduced post-processing and moderate foliage.
- Keep hero materials high quality.

**Medium**
- DPR cap about 1.5.
- 1024 shadows.
- Reduced secondary particles and post-process cost.
- Preserve the art style and important silhouette details.

Measure FPS, frame time, draw calls, triangles, texture memory, and shader compilation. If frame rate remains below 30 FPS for a configured interval, notify the player before dropping Ultra → High. Do not silently change quality.

Use:
- InstancedMesh for repeated flora.
- Shared materials and texture atlases.
- Geometry reuse and static geometry merging where beneficial.
- Frustum culling and culling of offscreen particles.
- Object pools for enemies, projectiles, particles, and floating numbers.
- Avoid per-frame allocations in the hot update path.
- Dispose obsolete render targets, geometries, textures, materials, and event listeners.

Do not remove visual details indiscriminately. Optimize repeated forms and shader complexity first.

---

# 9. ACCEPTANCE TESTS — DEFINITION OF DONE

A feature is complete only when it passes the appropriate checks.

## 9.1 Menu and boot
- Open the exact project Pages URL in a clean browser context.
- CSS is visibly applied: brand layout, title typography, buttons, panels, nav, footer.
- No text collision or default browser controls.
- Boot progress completes or shows a readable error.
- Main menu is usable on Android in both landscape and portrait.
- Version number matches the deployed commit.

## 9.2 Three-dimensional presentation
- Map is visibly 3D with depth, side cliffs, varied elevation, object volume, and contact shadows.
- Road and build platforms sit correctly on the terrain.
- Trees have trunk, branch, and multi-cluster canopy depth.
- Water and emissive elements animate.
- Wards are unique and visibly change at all three tiers.
- Enemy families have distinct silhouettes and visible movement.
- Lighting and post-processing improve readability rather than obscure it.

## 9.3 Gameplay
- Build, upgrade, specialize, target, sell, pause, resume, speed, wave preview, early-call bonus, abilities, and auto-start all work.
- Every enemy type spawns and uses its registered behaviors.
- Ground and air units use correct paths and targeting restrictions.
- Boss phases occur and can be defeated.
- Status stacking matches data definitions.
- Essence and rewards are correctly calculated.
- Heartroot damage and result screens report accurate stats.
- Saves survive reload and schema migrations.

## 9.4 Responsive UI
- No stretching or blur at all tested aspect ratios.
- Safe-area insets are respected.
- Buttons are touchable and separated.
- HUD panels avoid the central route and enemy lanes.
- Portrait rotation prompt behaves correctly.

## 9.5 Automated checks
- npm run check:js
- npm run check:content
- node --check service-worker.js
- Manifest JSON validation
- All local import and asset paths verified
- Build artifact contains bundled stylesheet and required app shell
- GitHub Pages deployment succeeds
- Test live URLs return expected content when external verification is available

Report exactly which tests ran, their outcomes, and which require a real Android test.

---

# 10. REQUIRED DOCUMENTATION

Maintain:
- README.md: how to play, version, platform, current known limitations.
- ARCHITECTURE.md: module boundaries and data flow.
- TEXTURE_SPEC.md: actual material resolutions, channels, palettes, and generation approach.
- HOW_TO_ADD_CONTENT.md: complete working examples for a new Ward, enemy, map, ability, status effect, and story beat.
- PERFORMANCE_BUDGET.md: quality tiers, texture memory, particle budget, draw-call budget, adaptive rules.
- Release notes for every milestone.

Use examples that match actual current schemas and code. Do not write documentation for imagined APIs.

---

# 11. IMPLEMENTATION PLAN

Work in durable milestones, each leaving the game deployable.

**Milestone A — Repair delivery and startup**
- Fix missing/unapplied stylesheet issue.
- Make deployed HTML self-contained or otherwise prove CSS loading.
- Fix service-worker versioning, precache deduplication, and update policy.
- Add automated deployment-artifact validation.
- Confirm main menu and loading experience on Android.

**Milestone B — Diorama art quality**
- Improve terrain height, island cross-section, path, water and cliffs.
- Replace generic trees and repeated primitive props with modular, varied meshes.
- Improve PBR texture detail and lighting.
- Add foliage wind and environmental animation.

**Milestone C — Ward and enemy identity**
- Build distinct model families.
- Add tier and branch model differences.
- Improve hit/death/support animation and VFX.

**Milestone D — Gameplay completeness**
- Audit every behavior, targeting rule, status, ability, map route, wave, economy value, and save path.
- Fix logic bugs and balance the first playable chapter.
- Ensure two example maps work from map selection.

**Milestone E — UI and usability**
- Rework menu, map selection, codex, talents, settings, HUD, tooltips, and tutorial.
- Test landscape ratios and portrait guidance.
- Refine touch placement, selection, upgrades, and ability feedback.

**Milestone F — Content expansion and quality**
- Add a coherent chapter boss encounter.
- Add one new map-specific mechanic.
- Add story and Field Codex progression.
- Profile Ultra/High/Medium and device fallback.

Do not label the entire game complete after one milestone.

---

# 12. FINAL RESPONSE FORMAT AFTER EACH DEVELOPMENT SESSION

Provide:
1. Short audit: actual problem found and affected files.
2. What changed in code and data.
3. What changed visually and in gameplay.
4. Exact commit(s) and repository links.
5. Automated tests that passed and failed.
6. Deployment run status and exact Pages URL.
7. What has not been verified on a real Android phone.
8. Next concrete milestone.

Never say “deployment successful” when the workflow is still running. Never say “the game works” based only on syntax checks. Never claim “stunning visuals” without showing or describing actual in-game differences that have been implemented.

**The goal is an unmistakably crafted Fantasy Veil experience: an enchanting, living, three-dimensional miniature world, satisfying tower-defense gameplay, and a mobile interface that feels like a real game—not a webpage wrapped around a canvas.**
