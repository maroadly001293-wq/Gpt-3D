# Gpt-3D — Rebuild Plan
## Working title: THE QUIET BELOW

This branch is the isolated rebuild workspace. The default `main` branch is not modified.

## Product target
A complete, short first-person 3D horror-exploration vertical slice that can be completed on desktop and touch devices. The priority is a coherent playable space, reliable controls, readable objectives, believable navigation, and a distinct atmosphere—not a large but hollow map.

## Non-negotiable quality gates
1. Every required room is physically reachable through a visible opening.
2. Player collision uses the same authored world geometry as the level; no invisible room-blocking walls.
3. The creature cannot pass through solid geometry and must navigate connected corridors.
4. Every objective item and control has a generous, tested interaction volume.
5. The full objective chain can be completed in either sensible item-collection order.
6. Touch controls remain usable without covering essential HUD information.
7. A clean browser load, resize, pause/resume, restart, and ending are tested.
8. No claim of browser playtesting unless a real browser playtest was performed.

## Planned module layout
- `src/main.js` — boot, lifecycle, render loop, error surface.
- `src/core/Game.js` — game state and scene orchestration.
- `src/core/Input.js` — keyboard, pointer-lock, touch controls.
- `src/core/Audio.js` — ambience, positional cues, interaction sounds, mute/resume.
- `src/core/Interaction.js` — focus selection and interaction dispatch.
- `src/world/Facility.js` — authored room and corridor layout.
- `src/world/CollisionWorld.js` — shared collision queries and navigation graph.
- `src/world/Props.js` — reusable environmental prop factories.
- `src/entities/Player.js` — first-person movement and collision.
- `src/entities/Creature.js` — creature presentation, awareness and navigation.
- `src/ui/HUD.js` — objectives, inventory, prompts, notes, pause and endings.
- `src/config/level.js` — dimensions, spawn, objectives and route data.
- `assets/models/` — user-provided reusable GLB/GLTF blueprints.
- `assets/audio/` — replaceable sound assets with procedural fallback.

## Level layout
The facility will be built as a connected route, not overlapping room boxes:
- Entry checkpoint and central service corridor.
- Maintenance workshop with the ceramic fuse and relay-order clue.
- Archive room with the access card and shift note.
- Generator chamber connected through an actual doorway.
- Observation room with optional recovered recording.
- Powered exit vestibule and final passage.

Doorways are openings in the wall geometry, not visual gaps hidden behind full-length collision walls. The floor plan will be validated as a connected graph before gameplay is added.

## Gameplay sequence
1. Explore and find the access card and ceramic fuse in either order.
2. Read the maintenance clue and install the fuse.
3. Operate the three relays in the documented sequence.
4. Power restoration changes the facility state and awakens the creature.
5. Reach and unlock the exit using the access card.
6. Optional recording changes the ending text and context.

## Creature design
The first rebuild uses a placeholder silhouette only. Its movement is constrained to the facility navigation graph; it may pursue only through connected passages. A user-provided creature blueprint can replace the placeholder without changing its navigation logic.

## Blueprint intake contract
Reusable assets should preferably be supplied as GLB/GLTF. A blueprint can also be a folder/archive containing the model and its textures. The integration pass will inspect scale, forward axis, origin, materials, texture paths, animation clips, and license/attribution notes before it is added. No asset will be assumed compatible before inspection.

## Delivery stages
- Stage A — architecture, reachable blockout, shared collision and input.
- Stage B — objective chain, interactions, HUD and save/restart behavior.
- Stage C — creature navigation and encounter pacing.
- Stage D — art pass, lighting, material pass, sound and atmosphere.
- Stage E — automated checks, route validation, deployment preview and final review.

## Current audit findings
The previous single-file prototype contains central corridor side walls that block access to the side rooms, despite the room geometry appearing connected. The creature pursues in a straight line and can cross walls. Interaction selection depends on a narrow center ray. The previous geometry and state logic are too tightly coupled for reliable expansion. These are rebuild targets, not issues to conceal with cosmetic changes.

## Rebuild status
- Implemented: modular boot, player/input separation, reusable interaction layer, procedural audio fallback, shared collision world, connected facility blockout, graph-based creature navigation, state-based creature decision logic, directional vision, and objective flow.
- Automated checks: JavaScript syntax, local import resolution, doorway geometry cuts on both connected room boundaries, navigation graph connectivity, creature decision transitions, and directional vision.
- Not yet claimed: a real browser playtest, final art quality, final creature model, or device performance sign-off.
- Next: inspect the running build in a browser, tune movement/interactions and encounter pacing, then integrate supplied blueprints and perform the art/audio pass.

## Creature blueprint integration
The creature keeps a procedural fallback and can optionally load `assets/models/creature.glb`. The loader normalizes the model to a 2.2 m standing height, grounds its feet, and maps available animation clips with safe fallbacks. Decision-making is isolated in `CreatureBrain.js`: the creature can observe, stalk, pursue, investigate sounds, search a remembered position, and return to idle. Vision uses a 110-degree forward field of view plus collision-based line of sight; movement and sprinting produce different hearing ranges. The brain receives sensory facts and returns an intent, while `Creature.js` handles navigation and presentation. This separation allows the creature model to change without rewriting its behavior.
