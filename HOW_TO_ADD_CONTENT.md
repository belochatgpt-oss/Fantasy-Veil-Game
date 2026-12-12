# HOW TO ADD CONTENT — Fantasy Veil

The engine is split into core, rendering, systems, content, UI, and persistence. Most new content should be JSON data. Add a model builder only when an item needs a silhouette that existing procedural builders cannot express.

## Add a Guardian Ward
1. Add one entry to content/towers.json.
2. Choose a unique ID, role, damage type, cost, range, fire rate, base damage, lore, and composable behavior names.
3. Add Tier II stats and Tier III branches.
4. Add a model key. For an existing silhouette family, map it in src/rendering/WardFactory.js; for a new silhouette, add a builder there.
5. Add the Ward ID to ProgressionSystem.profile.unlockedTowers when it should become available.

Example data entry:
~~~json
{
  "id": "moonwell",
  "name": "Moonwell Ward",
  "role": "support-buff",
  "damageType": "arcane",
  "cost": 125,
  "range": 4.0,
  "fireRate": 0,
  "damage": 0,
  "model": "moonwell",
  "behaviors": ["aura", "support"],
  "upgrades": [
    { "tier": 2, "cost": 145, "damage": 1, "range": 1.2, "visual": "moon-orbit" },
    { "tier": 3, "cost": 220, "branches": {
      "A": { "name": "Stillwater", "effect": "cooldown-aura", "damage": 1 },
      "B": { "name": "Silver Tide", "effect": "essence-aura", "damage": 1 }
    }}
  ]
}
~~~

New behavior names are registered in src/core/BehaviorRegistry.js. The battle system reads behavior flags rather than branching on every possible future ID.

## Add an enemy
1. Add an entry to content/enemies.json with health, speed, armour, reward, lane, resistances, behaviors, and lore.
2. Supported behavior components include moves, flies, heals, shields, splits, stealth, armored, bossPhases, summons, and shockwave.
3. For a new silhouette, extend src/rendering/EnemyFactory.js.
4. Add the ID to a map wave group in a map JSON file.

## Add a map
Create a new JSON file under content/maps/. Include a stable ID, chapter, size, terrain preset, lighting preset, spline paths, build slots, decor counts, spawn/exit definitions, and wave groups. Ground paths use lane: ground; flying paths use lane: air. Coordinates are [x,z] on the diorama plane; build slot positions are [x,y,z].

Register the file in src/content/ContentRegistry.js and expose the loaded map in GameApp.mapList(). The map loader creates a new DioramaWorld using the same render pipeline. A map does not need new engine code unless it introduces a new terrain or interaction type.

## Add an ability
1. Add the ability definition to content/abilities.json.
2. Include cooldown, description, duration, damage/status values and an effect type.
3. Add the effect implementation to src/systems/AbilitySystem.js.
4. Add its UI button and cooldown display in index.html and UIController.js.
5. Emit an event through the shared event bus so story triggers, quests and achievements can listen without changing the ability.

## Add a status effect
Add the data to content/status-effects.json: duration, stacking rule, numerical properties and icon. StatusSystem already handles refresh, max-duration, periodic damage, speed modifiers, stuns, weakness and shield placeholders. Add a new handler only when a status needs a new kind of runtime behavior.

## Hook story / achievements / UI into the game
Use the shared event bus. Current event names include onWaveStart, onEnemySpawned, onEnemyKilled, onTowerBuilt, onTowerUpgraded, onTowerSold, onStatusApplied, onAbilityCast, onHeartrootDamaged, onWaveClear, onBossPhase, onChapterComplete, and onExpeditionEnd.

Example:
~~~js
events.on('onEnemyKilled', ({ enemyId, combo }) => {
  if (enemyId === 'boss' && combo >= 5) {
    // Trigger a lore beat, achievement, or reward without editing combat.
  }
});
~~~

## Important rules
- Keep balance values in JSON, not in the simulation loop.
- Use a stable unique ID for every content item.
- Use existing behavior components before adding ID-specific conditionals.
- Keep visual builders in src/rendering/; never create Three.js meshes in JSON.
- Keep persistent progression in ProgressionSystem / SaveManager.
- Validate every JSON file and run node --check on all JavaScript modules before deploying.