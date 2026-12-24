# Model blueprints

Place inspected GLB/GLTF assets here.

## Creature blueprint

The optional creature model is loaded from:

`assets/models/creature.glb`

Recommended contract:
- GLB with embedded textures.
- Local forward direction: **-Z**.
- A standing humanoid or creature silhouette; the loader normalizes its height to about 2.2 metres and places its feet on the floor.
- Optional animation clips whose names contain `idle`, `walk`, and `run` (case-insensitive). A static model also works; the procedural placeholder remains available if the file is absent or invalid.
- Keep the model's rig and animation clips in the same GLB when animated.

The first-person player is not currently represented by a visible third-person body, so no player model is needed yet.

## General intake

Before integrating any other model, inspect its scale, forward axis, origin/pivot, material setup, texture paths, animation clips, and attribution/licensing notes.
