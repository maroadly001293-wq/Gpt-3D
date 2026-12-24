# GPT-3D — THE QUIET BELOW

A browser-based first-person atmospheric exploration game built with Three.js.

## Current rebuild branch

The active reconstruction is developed on `rebuild/real-vertical-slice`. The `main` branch is intentionally left untouched while the new playable slice is being assembled and validated.

### Planned structure

- `src/main.js` — application entry point
- `src/core/Game.js` — game state, systems and lifecycle
- `legacy/prototype-game.js` — archived original single-file prototype
- `src/core/Input.js` — keyboard, pointer and touch input
- `src/core/AssetLoader.js` — optional GLB model loading
- `src/core/Interaction.js` — raycast interaction
- `src/core/Audio.js` — procedural audio fallback
- `src/world/Facility.js` — room geometry and door openings
- `src/world/CollisionWorld.js` — collision and navigation graph
- `src/entities/Player.js` — first-person controller
- `src/entities/Creature.js` — sound-aware, line-of-sight creature AI with optional GLB animation
- `src/config/level.js` — level layout and objective data
- `assets/models/` — reusable GLB/GLTF blueprints (future integration)
- `assets/audio/` — replaceable sound assets (future integration)

### Controls

- Desktop: WASD to move, mouse to look, E to interact, F to toggle the lamp, Shift to run, Esc to pause.
- Touch: left pad to move, drag the right side to look, hold RUN to sprint, USE to interact, LAMP to toggle the flashlight.

### Gameplay route

Find the access card and ceramic fuse, install the fuse, solve the three-relay sequence, restore auxiliary power, unlock the exit, and reach the surface. The recovered field recording is optional and changes the ending context.

## Validation

Run `npm run check` to validate JavaScript syntax, facility doorway cuts, navigation graph connectivity, and local module paths. Every push to `rebuild/**` runs the same checks in GitHub Actions. These checks do not replace a real browser playtest.

## Asset intake

Preferred model format: GLB or GLTF. Before integration, inspect model scale, forward axis, origin, materials, textures, animation clips, and attribution/licensing notes.
