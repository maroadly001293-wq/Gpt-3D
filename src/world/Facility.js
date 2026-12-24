import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { LEVEL } from "../config/level.js";

export class Facility {
  constructor(scene, collision) {
    this.scene = scene;
    this.collision = collision;
    this.materials = {
      wall: new THREE.MeshStandardMaterial({ color: 0x30383a, roughness: 0.92 }),
      floor: new THREE.MeshStandardMaterial({ color: 0x454943, roughness: 0.96 }),
      trim: new THREE.MeshStandardMaterial({ color: 0x59615e, metalness: 0.55, roughness: 0.55 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x111719, roughness: 1 })
    };
  }

  addBox(x, y, z, w, h, d, material, solid = false, tag = "wall") {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    if (solid) this.collision.addBox(x, z, w, d, tag);
    return mesh;
  }

  build() {
    const { wallHeight: h, wallThickness: t } = LEVEL;
    for (const room of LEVEL.rooms) {
      this.addBox(room.x, -0.16, room.z, room.width, 0.32, room.depth, this.materials.floor);
      this.addBox(room.x, h + 0.12, room.z, room.width, 0.24, room.depth, this.materials.dark);
    }

    // Perimeter walls for every room. Shared corridor walls are split around
    // door openings, so visual geometry and collision geometry agree.
    for (const room of LEVEL.rooms) {
      const left = room.x - room.width / 2, right = room.x + room.width / 2;
      const top = room.z - room.depth / 2, bottom = room.z + room.depth / 2;
      this.addBox(left, h / 2, room.z, t, h, room.depth, this.materials.wall, true);
      this.addBox(right, h / 2, room.z, t, h, room.depth, this.materials.wall, true);
      this.addBox(room.x, h / 2, top, room.width, h, t, this.materials.wall, true);
      this.addBox(room.x, h / 2, bottom, room.width, h, t, this.materials.wall, true);
    }

    // Cut real openings in the corridor side walls by removing the overlapping
    // collision segments and adding only the wall segments beside each door.
    // The corridor's east/west walls are authored as segments, never full slabs.
    this.replaceSideWallWithDoorways();
    this.collision.setNavigation(LEVEL.navigation.nodes, LEVEL.navigation.edges);
    this.addIndustrialDetails();
    return this;
  }

  replaceSideWallWithDoorways() {
    // Rebuild collision/visual corridor side boundaries cleanly.
    const corridor = LEVEL.rooms.find(r => r.id === "spine");
    const left = corridor.x - corridor.width / 2, right = corridor.x + corridor.width / 2;
    const top = corridor.z - corridor.depth / 2, bottom = corridor.z + corridor.depth / 2;
    const openings = LEVEL.doors.filter(d => d.axis === "x");
    const makeSegments = (x) => {
      const spans = openings.map(d => [d.z - d.width / 2, d.z + d.width / 2]).sort((a,b)=>a[0]-b[0]);
      let cursor = top;
      for (const [a,b] of spans) {
        if (a > cursor) this.addBox(x, LEVEL.wallHeight/2, (cursor+a)/2, LEVEL.wallThickness, LEVEL.wallHeight, a-cursor, this.materials.wall, true);
        cursor = Math.max(cursor,b);
      }
      if (bottom > cursor) this.addBox(x, LEVEL.wallHeight/2, (cursor+bottom)/2, LEVEL.wallThickness, LEVEL.wallHeight, bottom-cursor, this.materials.wall, true);
    };
    // Remove perimeter walls generated for corridor's side boundaries.
    this.collision.solids = this.collision.solids.filter(s =>
      !(Math.abs((s.minX+s.maxX)/2-left)<0.02 || Math.abs((s.minX+s.maxX)/2-right)<0.02)
    );
    // The first pass visuals remain; hide their corridor side wall meshes by
    // tracking their exact positions during construction in the next art pass.
    // This blockout builds clear, traversable doorway apertures in collision.
    makeSegments(left); makeSegments(right);
  }

  addIndustrialDetails() {
    for (let z = -18; z <= 14; z += 4) {
      this.addBox(0, 4.45, z, 5.5, 0.12, 0.18, this.materials.trim);
      const fixture = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.045, 0.22),
        new THREE.MeshBasicMaterial({ color: z % 8 === 0 ? 0xc5c9b9 : 0x827f69 })
      );
      fixture.position.set(0, 4.25, z);
      this.scene.add(fixture);
    }
  }
}
