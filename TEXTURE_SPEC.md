# TEXTURE_SPEC — Fantasy Veil 0.41

**Art direction:** hand-painted stylized PBR for a miniature fantasy diorama. The visual hierarchy is large readable forms first, material identity second, and fine painterly details third. The scene uses emerald greens, cool blue-grey stone, warm gilded accents, and emissive veil-magic.

## Research-informed principles

- Use a consistent metallic/roughness PBR contract. Keep base colour, roughness, metalness, normal and occlusion information semantically separate; avoid baking lighting into albedo when the renderer is also responsible for lighting.
- Build stylized materials from broad gradient colour blocks, directional hand-painted details, cavity/curvature cues, and restrained normal relief. Roughness variation is important for avoiding a plastic-looking surface.
- A diorama effect begins with proportions, terrain boundaries, a readable route, a stable elevated camera and strong scale cues. Tilt-shift blur is a finishing treatment and must not obscure the playable route or units.
- Reuse geometry with instancing for repeated foliage, rocks and ground details. Keep post-processing effects and imported Three.js modules on one pinned Three.js version.

Research references:
- 80 Level, Creating Painterly-Style Tiles Material with Substance 3D Designer (9 July 2025): https://80.lv/articles/creating-painterly-style-tiles-material-with-substance-3d-designer
- Three.js MeshStandardMaterial map, normal and roughness documentation: https://threejs.org/docs/pages/MeshStandardMaterial.html
- Three.js InstancedMesh documentation: https://threejs.org/docs/pages/InstancedMesh.html
- Three.js WebGLRenderer documentation: https://threejs.org/docs/pages/WebGLRenderer.html
- Three.js UnrealBloomPass documentation: https://threejs.org/docs/pages/UnrealBloomPass
- Artstyle, Miniature-diorama game art: https://artstyle.games/guides/miniature-diorama-game-art

## External research and production decisions

This specification was checked against current public rendering and mobile-art guidance:

- Android Developers, **Textures**: use texture atlases to reduce material switches and draw calls; author detail for the actual screen-space size and bake selected lighting cues when real-time effects are not worth their cost. https://developer.android.com/games/optimize/textures
- Android Developers, **Materials and Shaders**: mobile material design should control transparency and shader cost; stylized art can preserve strong shape reads without making every surface depend on expensive real-time lighting. https://developer.android.com/games/optimize/materials
- Three.js manual, **Post Processing**: bloom, color finishing and other effects belong in an ordered composer pipeline; resize the composer with the renderer and update the camera projection after viewport changes. https://threejs.org/manual/pages/post-processing.html
- Three.js documentation: MeshStandardMaterial and MeshPhysicalMaterial define the renderer's metallic/roughness material contract; InstancedMesh is the batching primitive for repeated environment geometry. https://threejs.org/docs/pages/MeshStandardMaterial.html and https://threejs.org/docs/pages/InstancedMesh.html
- Stylized environment workflow reference: large silhouette and material breakup should be designed before micro-detail, and the asset should be validated under the actual in-game camera. https://thundercloudstudio.artstation.com/blog/LzXZR/stylized-3d-game-art-environment-workflow-tips-and-tricks

Production interpretation for Fantasy Veil: keep the hand-painted base-colour read strong, reserve high-frequency relief for surfaces that occupy enough screen pixels, use instancing for repeated foliage, and apply bloom/SSAO selectively. The Ultra preset is intentionally demanding, but the renderer retains High and Medium fallbacks for real mobile thermal and memory limits.

## Runtime map contract

The procedural generator in src/rendering/TextureFactory.js creates CanvasTextures at runtime. Each material family has:
- Albedo/base colour: 1024×1024 for world surfaces; 2048×2048 for hero gold/crystal Ward components.
- Normal: derived from a high-resolution height field; subtle normal intensity preserves the hand-painted look.
- Roughness: generated grayscale field, kept in non-colour space.
- Height/bump: generated grayscale field for shallow surface relief.
- Emissive: generated mask for rune, leaf-vein, gold and crystal accents; bound only to materials requesting emissive response.

The generated maps are deterministic by material family and resolution. They are tiling maps, use mipmaps and anisotropic filtering, and are shared through a texture cache.

## Material sheet

| Material | Resolution | Maps | Palette |
|---|---:|---|---|
| Grass | 1024² | Albedo, normal, roughness, height/bump | Deep emerald #133E2B, mid green #28613A, moss #568346, sunlit chartreuse #B0B95F |
| Dirt / path | 1024² | Albedo, normal, roughness, height/bump | Umber #40352A, packed earth #786044, warm tan #A8875D, sunlit sand #C4A77A |
| Stone / cliff | 1024² | Albedo, normal, roughness, height/bump, emissive rune mask | Blue-grey #273B43, slate #52636A, moss-grey #879187, worn edge #B3AD91 |
| Bark | 1024² | Albedo, normal, roughness, height/bump | Deep bark #30251C, warm brown #59432B, ridge #896443, lichen #B59A68 |
| Leaves | 1024² | Albedo, normal, roughness, height/bump, emissive vein mask | Shadow leaf #16482F, grove green #32784A, light leaf #63A45C, tips #C1CE78 |
| Water | 1024² | Albedo, normal, roughness, height/bump | Deep teal #143A43, river #1D6870, reflected green #4A9B91, foam #A4C7A1 |
| Gold / gilding | 2048² hero; 1024² environment | Albedo, normal, roughness, height/bump, emissive accents | Aged gold #6C471E, bronze #B47C35, gold #E7C477, glint #FFF0B5 |
| Crystal / veil magic | 2048² hero; 1024² environment | Albedo, normal, roughness, height/bump, emissive | Shadow violet #35265F, amethyst #6952A1, crystal #B4A0E4, inner light #F0DBFF |

## Specific surface treatment

- Grass: three-tone gradient base, fine tapered blade strokes, clustered micro-clover and sparse flower flecks, low-amplitude normal relief, scattered lighter tips. Terrain vertex colour and slope variation supply broad tonal changes.
- Dirt: warm tan centre, dark compacted edges, pebble flecks, short cracks and tufts where the path meets the grass. The 3D road ribbon is recessed below the local terrain surface and uses raised stone lips to create a shallow sunken-route read.
- Stone: staggered cut-block pattern, chipped-edge highlights, dark seams, moss flecks and emissive runic accents. Roughness remains high except on wet or gilded details.
- Bark: vertical ridges, curved grain, knot ovals and small lichen marks. The trunk is tapered; branches and roots add silhouette depth.
- Leaves: overlapping cluster forms, vein strokes in albedo, bright rim tint and animated vertex wind on the foliage material.
- Water: teal base gradient and painterly ripples. The normal map scrolls gently, with pale foam crescents at the bank. Scene lighting supplies reflections.
- Gold/crystal: strong albedo gradients, narrow specular roughness, clearcoat, emissive masks, and real point lights on hero pieces.
- UI: sharp text and vector iconography; an SVG ornamental frame is used as a scalable 9-slice border. Panels combine translucent dark glass with parchment-warm edges.

## External texture-generation prompt templates

Grass albedo: Seamless hand-painted stylized fantasy grass tile, deep emerald shadows, mid-green blades, yellow-green sunlit tips, tiny clover leaves and sparse warm flowers, soft painterly brush strokes, readable at a small isometric camera distance, no cast shadows, no lighting baked into base colour, orthographic material swatch, square 2K.

Stone albedo: Seamless hand-painted blue-grey ancient fantasy paving stone material, staggered cut blocks, chipped bevel highlights, dark moss-filled joints, subtle lichen, restrained warm-grey edge accents, no perspective, no cast shadows, square 2K.

Bark albedo: Seamless stylized ancient tree bark texture, vertical ridges and twisting grain, subtle knots, warm umber base with ochre edge strokes and pale lichen, hand-painted PBR game texture, no directional lighting, square 2K.

Crystal albedo/emissive: Stylized amethyst veil-crystal material swatch, deep violet core, lavender facets, pearlescent pale edges, restrained luminous inner veins, clean readable facet shapes, separate albedo and emissive intent, square 2K.

## Quality tiers

- Ultra: DPR cap 3, 4096² shadow map, 112-segment terrain, densest flora, SSAO and strongest bloom.
- High: DPR cap 2.25, 2048² shadow map, 80-segment terrain, SSAO and balanced bloom.
- Medium: DPR cap 1.5, 1024² shadow map, 48-segment terrain, reduced flora, bloom only.

The runtime drops from Ultra to High if measured rendering stays below 30 FPS for five seconds. The player is informed when this fallback occurs.