import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { LEVEL } from "../config/level.js";
import { wallSegments } from "./layoutMath.js";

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

  box(x, y, z, w, h, d, material, solid = false, tag = "wall") {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    if (solid) this.collision.addBox(x, z, w, d, tag);
    return mesh;
  }

  wallAlongX(room, z, openingDoors) {
    const t = LEVEL.wallThickness, h = LEVEL.wallHeight;
    const left = room.x - room.width / 2, right = room.x + room.width / 2;
    const openings = openingDoors.map(d => [d.at - d.width / 2, d.at + d.width / 2]);
    for (const [a,b] of wallSegments(left, right, openings)) {
      this.box((a+b)/2,h/2,z,b-a,h,t,this.materials.wall,true);
    }
  }

  wallAlongZ(room, x, openingDoors) {
    const t = LEVEL.wallThickness, h = LEVEL.wallHeight;
    const top = room.z - room.depth / 2, bottom = room.z + room.depth / 2;
    const openings = openingDoors.map(d => [d.at - d.width / 2, d.at + d.width / 2]);
    for (const [a,b] of wallSegments(top, bottom, openings)) {
      this.box(x,h/2,(a+b)/2,t,h,b-a,this.materials.wall,true);
    }
  }

  build() {
    for (const room of LEVEL.rooms) {
      this.box(room.x,-0.16,room.z,room.width,0.32,room.depth,this.materials.floor);
      this.box(room.x,LEVEL.wallHeight+0.12,room.z,room.width,0.24,room.depth,this.materials.dark);
      const left=room.x-room.width/2, right=room.x+room.width/2;
      const top=room.z-room.depth/2, bottom=room.z+room.depth/2;
      const atSide=(x)=>LEVEL.doors.filter(d=>d.axis==="x"&&Math.abs(d.fixed-x)<0.01);
      const atEnd=(z)=>LEVEL.doors.filter(d=>d.axis==="z"&&Math.abs(d.fixed-z)<0.01);
      this.wallAlongZ(room,left,atSide(left));
      this.wallAlongZ(room,right,atSide(right));
      this.wallAlongX(room,top,atEnd(top));
      this.wallAlongX(room,bottom,atEnd(bottom));
    }
    this.collision.setNavigation(LEVEL.navigation.nodes,LEVEL.navigation.edges);
    this.addIndustrialDetails();
    return this;
  }

  addIndustrialDetails() {
    const pipeMaterial = new THREE.MeshStandardMaterial({ color: 0x66706c, metalness: 0.72, roughness: 0.48 });
    const darkPipe = new THREE.MeshStandardMaterial({ color: 0x252d2d, metalness: 0.62, roughness: 0.7 });
    const addPipe = (x, y, z, length, radius = 0.075, material = pipeMaterial) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, length, 10), material);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x, y, z);
      pipe.castShadow = true;
      this.scene.add(pipe);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.22, radius * 1.22, 0.1, 10), this.materials.trim);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(x, y, z);
      this.scene.add(collar);
    };

    // Repeating overhead braces and service conduits make the main spine readable.
    for (let z = 14; z >= -38; z -= 6) {
      this.box(0,4.38,z,5.55,0.13,0.2,this.materials.trim);
      const lamp = new THREE.Mesh(
        new THREE.BoxGeometry(1.15,0.045,0.22),
        new THREE.MeshBasicMaterial({ color: z % 12 === 0 ? 0xc5c9b9 : 0x827f69 })
      );
      lamp.position.set(0,4.25,z);
      this.scene.add(lamp);
    }
    for (const x of [-2.55, 2.55]) {
      for (let z = 12; z >= -36; z -= 8) {
        addPipe(x, 3.62, z, 7.6, 0.065, x < 0 ? pipeMaterial : darkPipe);
        this.box(x,3.25,z,0.08,0.08,0.16,this.materials.trim);
      }
    }

    // Floor service grates and drain channels.
    for (let z = 11; z >= -35; z -= 8) {
      this.box(0,-0.012,z,1.45,0.024,0.72,darkPipe);
      for (let x = -0.55; x <= 0.56; x += 0.22) {
        this.box(x,0.004,z,0.035,0.012,0.62,this.materials.trim);
      }
    }

    // Utility wall cabinets in side rooms; these remain visual dressing only.
    for (const [x,z] of [[-11.65,3.2],[-11.65,-11.8],[11.65,3.2],[11.65,-11.8]]) {
      this.box(x,1.75,z,0.28,1.35,0.72,darkPipe);
      this.box(x + (x < 0 ? 0.16 : -0.16),1.78,z,0.035,0.82,0.5,this.materials.trim);
    }

    // Distinct door frames turn the side rooms into readable destinations.
    const frame = new THREE.MeshStandardMaterial({ color: 0x87908a, metalness: 0.68, roughness: 0.42 });
    const amber = new THREE.MeshBasicMaterial({ color: 0xc08b43 });
    const cyan = new THREE.MeshBasicMaterial({ color: 0x668e91 });
    for (const door of LEVEL.doors) {
      const isSideDoor = door.axis === "x";
      const postMaterial = door.id.includes("generator") ? amber : frame;
      if (isSideDoor) {
        for (const offset of [-1, 1]) {
          this.box(door.fixed, 1.18, door.at + offset * (door.width / 2), 0.18, 2.36, 0.18, postMaterial);
        }
        this.box(door.fixed, 2.36, door.at, 0.18, 0.18, door.width + 0.18, frame);
        this.box(door.fixed + (door.fixed < 0 ? 0.105 : -0.105), 2.12, door.at, 0.025, 0.055, door.width - 0.24, amber);
      } else {
        for (const offset of [-1, 1]) {
          this.box(door.at + offset * (door.width / 2), 1.18, door.fixed, 0.18, 2.36, 0.18, postMaterial);
        }
        this.box(door.at, 2.36, door.fixed, door.width + 0.18, 0.18, 0.18, frame);
        this.box(door.at, 2.12, door.fixed + 0.105, door.width - 0.24, 0.055, 0.025, cyan);
      }
    }

    // A few high-contrast wayfinding marks break the repeating corridor rhythm.
    const floorMark = new THREE.MeshStandardMaterial({ color: 0x777466, roughness: 0.9 });
    for (const z of [13.2, 4.2, -5.2, -16.2, -25.5, -33.4]) {
      this.box(0, 0.012, z, 2.35, 0.018, 0.055, floorMark);
      this.box(-1.18, 0.014, z, 0.08, 0.022, 0.22, amber);
      this.box(1.18, 0.014, z, 0.08, 0.022, 0.22, amber);
    }

    // Reinforced bulkhead ribs and cable drops provide large-scale silhouettes.
    const ribMaterial = new THREE.MeshStandardMaterial({ color: 0x343d3d, metalness: 0.58, roughness: 0.72 });
    for (const z of [6, -3, -14, -21]) {
      this.box(-2.72, 2.28, z, 0.16, 4.42, 0.24, ribMaterial);
      this.box(2.72, 2.28, z, 0.16, 4.42, 0.24, ribMaterial);
      this.box(0, 4.42, z, 5.55, 0.16, 0.24, ribMaterial);
    }
  }
}
