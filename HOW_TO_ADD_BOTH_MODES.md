# Add a Map or Unit for Both Camera Modes

Fantasy Veil 0.60 has one shared content registry and one shared simulation. Both render backends consume the same map and unit definitions.

## 1. Add a map

### Step 1 — Create the map JSON

Create a file under `content/maps/`, for example `moonlit-marsh.json`.

A map needs these fields:
- `id`, `name`, `chapter`, `subtitle`, `lore`
- `size`: width, depth and height
- `terrain`: preset, heightAmplitude, cliffLayers and waterEdges
- `camera`: pitch, yaw, target and zoom
- `lighting`: sky, fog, sun, sunIntensity, ambient and ambientIntensity
- `paths`: one or more ground/air lanes, each with id, lane and at least two [x,z] points
- `buildSlots`: at least four [x,y,z] positions with optional high-ground/sacred-stone bonuses
- `decor`: tree, rock, fern, mushroom, flower, ruin, lantern and runestone counts
- `spawn`, `exit`, `waves`, `music` and `portrait`

The existing `content/maps/veiled-grove.json` and `content/maps/skywater-ruins.json` are complete examples. A compact path section looks like this:

```json
{
  "id": "moonlit-marsh",
  "name": "The Moonlit Marsh",
  "chapter": 3,
  "subtitle": "Lights Beneath Still Water",
  "lore": "Old lights answer beneath the reeds.",
  "size": {"width": 36, "depth": 24, "height": 3.6},
  "terrain": {
    "preset": "mist-isles",
    "heightAmplitude": 0.9,
    "cliffLayers": ["#40594b", "#594936", "#2d443b"],
    "waterEdges": ["north", "east"]
  },
  "camera": {"pitch": 50, "yaw": -8, "target": [0, 0, 0], "zoom": 1},
  "lighting": {
    "sky": "#9fc6b7",
    "fog": "#879f98",
    "sun": "#ffe0a0",
    "sunIntensity": 3,
    "ambient": "#b9d4c8",
    "ambientIntensity": 1.5
  },
  "paths": [
    {"id": "marsh-road", "lane": "ground", "points": [[-18, 0], [-8, -3], [0, 2], [9, 2], [18, 0]]},
    {"id": "marsh-sky", "lane": "air", "points": [[-18, 5], [-6, 7], [6, 6], [18, 0]]}
  ],
  "buildSlots": [
    {"id": "marsh-01", "position": [-11, 0, 4], "bonus": "high-ground", "bonusValue": 0.18},
    {"id": "marsh-02", "position": [-5, 0, -5], "bonus": "sacred-stone", "bonusValue": 0.15},
    {"id": "marsh-03", "position": [2, 0, 5], "bonus": "high-ground", "bonusValue": 0.18},
    {"id": "marsh-04", "position": [9, 0, -4], "bonus": "sacred-stone", "bonusValue": 0.15}
  ],
  "decor": {
    "trees": 55, "rocks": 75, "ferns": 80, "mushrooms": 28,
    "flowers": 140, "ruins": 8, "lanterns": 10, "runestones": 8, "bridgeCount": 1
  },
  "spawn": {"marsh-road": "west", "marsh-sky": "west"},
  "exit": {"position": [18, 0, 0]},
  "waves": [
    {"groups": [{"enemy": "wisp", "count": 8, "interval": 1.1}]}
  ],
  "music": "moonlit-marsh",
  "portrait": "chapter-03"
}
```

The wave list above is intentionally a small example. Add the rest of the Expedition waves you intend to ship; each group must reference an existing enemy id.

### Step 2 — Register its filename

Add the filename to `content/maps/index.json`:

```json
{
  "maps": [
    "veiled-grove.json",
    "skywater-ruins.json",
    "moonlit-marsh.json"
  ]
}
```

That is the only map registry change. The registry fetches all listed JSON files dynamically. The Realm Atlas reads the resulting map list.

### Step 3 — Both modes derive from the same map data

- **2.5D Free Camera:** MapLoader passes the same map object to DioramaWorld. The terrain shell, low-poly forest ring and mountains are generated from map size and `worldShell` settings in `content/config.json`.
- **2D Fixed Camera:** Render2DFixed bakes terrain, routes, slots, forest framing, ruins, flowers and the Heartroot marker from that same map object. Its IndexedDB key includes map data, shell frame margin and `cameraModes.bakeVersion`; changing the map data automatically generates a fresh bake.

You do not need to edit either renderer when adding a normal map.

### Step 4 — Add a chapter reference if needed

`content/chapters.json` links chapter metadata, boss and map id. Story dialogue is currently loaded from `content/story/chapter-01.json` and `chapter-02.json`; a new chapter needs its own story file and a registered story entry before it can have chapter-specific dialogue. Maps without a story data file still load, but no custom dialogue is shown.

## 2. Add an enemy unit

Add a new entry to `content/enemies.json`. Example:

```json
"marshling": {
  "id": "marshling",
  "name": "Moonfen Marshling",
  "health": 72,
  "speed": 1.1,
  "armor": 1,
  "resistances": {"nature": 0.1, "radiant": 0, "arcane": 0.15, "physical": 0},
  "reward": 18,
  "lane": "ground",
  "behaviors": ["moves"],
  "lore": "A small spirit that gathers where moonlight touches water."
}
```

The registry ID is used by the shared combat session. Add `"marshling"` to one or more map wave groups to spawn it.

Both modes pick the unit up automatically:
- EnemyFactory creates a generic 3D fallback geometry for an unrecognised model family, while known enemy IDs receive their specialised 3D details.
- Render2DFixed includes every enemy registry ID in the MaxRects atlas. An unrecognised ID gets a generic procedural 2D fallback sprite, so it still appears in fixed mode.
- The sprite atlas is cached by the sprite bake version and the sorted list of unit/Ward IDs. A new unit ID produces a new atlas key and regenerates the atlas.

To give the new enemy a distinctive shape in 3D, extend the model-family recipe in `src/rendering/EnemyFactory.js`. To give it bespoke 2D art, add an ID-specific case to `makeEnemySprite(type)` in `src/rendering/Render2DFixed.js`.

## 3. Add a Guardian Ward

Add a data entry to `content/towers.json` with:
- unique `id`, name, role and damageType
- cost, range, fireRate and damage
- a 3D model key and lore
- behavior list and targeting modes
- Tier II and Tier III upgrade definitions, including A/B branches at Tier III

The 2D atlas automatically generates Tier I, II and III sprite frames for every registered Ward ID. A new Ward gets the generic crystal-style fallback in fixed mode. For a unique 3D Ward silhouette, extend the factory recipe in `src/rendering/WardFactory.js`; for unique 2D artwork, extend `makeWardSprite(type,tier)` in Render2DFixed.

## 4. Add mechanics and abilities

- New status definitions go in `content/status-effects.json`.
- New abilities go in `content/abilities.json`; the current ability effects are implemented in `src/systems/AbilitySystem.js`.
- New projectile definitions go in `content/projectiles.json`.
- Behaviors used by the shared simulation must be registered in `src/core/BehaviorRegistry.js` and implemented by the relevant simulation system. A JSON string alone does not create new behavior logic.

## 5. Validation and camera checks

GitHub Actions runs:
- `npm run check:content` to validate all map manifest entries, map paths/slots/waves, unit definitions and chapter references.
- `npm run check:render-modes` to validate that both renderers implement the backend contract, share input conversion and use the versioned caches.
- `npm run check:performance` for the existing performance regression checks.

For runtime camera boundary validation, open the game with `?cameraBoundsTest=1`. The browser console reports a sweep across 16:9, 19.5:9, 21:9 and 4:3 viewports, minimum/intermediate/maximum zoom, and the four legal target-corner combinations. If any projected screen corner leaves the built world shell, the debug boot check throws an explicit error.

## 6. Current 2D conversion boundary

The fixed-mode sprite atlas is real and MaxRects-packed, but its current art is procedurally generated 2D fallback illustration. It is not yet a render capture of the original 3D model builder with eight/sixteen viewing angles and idle/walk/attack/hit/death frames. A future ModelSpriteBaker can use a registered 3D model recipe to generate those animation sheets; that pipeline is not claimed as complete in 0.60.
