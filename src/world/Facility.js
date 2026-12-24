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
    const spans = openingDoors
      .map(d => [Math.max(left, d.at - d.width / 2), Math.min(right, d.at + d.width / 2)])
      .filter(([a,b]) => b > a)
      .sort((a,b)=>a[0]-b[0]);
    let cursor = left;
    for (const [a,b] of spans) {
      if (a > cursor) this.box((cursor+a)/2,h/2,z,a-cursor,h,t,this.materials.wall,true);
      cursor = Math.max(cursor,b);
    }
    if (right > cursor) this.box((cursor+right)/2,h/2,z,right-cursor,h,t,this.materials.wall,true);
  }

  wallAlongZ(room, x, openingDoors) {
    const t = LEVEL.wallThickness, h = LEVEL.wallHeight;
    const top = room.z - room.depth / 2, bottom = room.z + room.depth / 2;
    const spans = openingDoors
      .map(d => [Math.max(top, d.at - d.width / 2), Math.min(bottom, d.at + d.width / 2)])
      .filter(([a,b]) => b > a)
      .sort((a,b)=>a[0]-b[0]);
    let cursor = top;
    for (const [a,b] of spans) {
      if (a > cursor) this.box(x,h/2,(cursor+a)/2,t,h,a-cursor,this.materials.wall,true);
      cursor = Math.max(cursor,b);
    }
    if (bottom > cursor) this.box(x,h/2,(cursor+bottom)/2,t,h,bottom-cursor,this.materials.wall,true);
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
    for (let z=-18; z<=14; z+=4) {
      this.box(0,4.45,z,5.5,0.12,0.18,this.materials.trim);
      const lamp=new THREE.Mesh(new THREE.BoxGeometry(1.15,0.045,0.22),new THREE.MeshBasicMaterial({color:z%8===0?0xc5c9b9:0x827f69}));
      lamp.position.set(0,4.25,z);
      this.scene.add(lamp);
    }
  }
}
