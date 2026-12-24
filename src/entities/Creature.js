import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Creature {
  constructor(scene, collision, start = { x: 0, z: -8 }) {
    this.scene = scene;
    this.collision = collision;
    this.position = { x: start.x, z: start.z };
    this.speed = 1.05;
    this.active = false;
    this.repathTimer = 0;
    this.path = [];
    this.pathIndex = 0;
    this.group = this.createPlaceholder();
    this.group.position.set(this.position.x, 0, this.position.z);
    this.group.visible = false;
  }

  createPlaceholder() {
    const group = new THREE.Group();
    const material = new THREE.MeshStandardMaterial({ color: 0x090c0d, roughness: 1 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.25, 5, 8), material);
    body.position.y = 1.15;
    body.scale.set(0.72, 1.05, 0.58);
    body.castShadow = true;
    group.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 10), material);
    head.position.set(0, 2.18, -0.04);
    group.add(head);
    const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0x9e3932 });
    for (const x of [-0.12, 0.12]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMaterial);
      eye.position.set(x, 2.22, -0.3);
      group.add(eye);
    }
    this.scene.add(group);
    return group;
  }

  awaken() { this.active = true; this.group.visible = true; }

  update(dt, target) {
    if (!this.active) return;
    this.repathTimer -= dt;
    if (this.repathTimer <= 0) {
      this.path = this.collision.findPath(this.position, target);
      this.pathIndex = Math.min(1, this.path.length - 1);
      this.repathTimer = 1.1;
    }
    if (!this.path.length) return;
    const waypoint = this.path[this.pathIndex];
    if (!waypoint) return;
    const dx = waypoint.x - this.position.x, dz = waypoint.z - this.position.z;
    const distance = Math.hypot(dx, dz);
    if (distance < 0.55) {
      if (this.pathIndex < this.path.length - 1) this.pathIndex++;
      return;
    }
    const step = Math.min(distance, this.speed * dt);
    const next = this.collision.moveCircle(this.position, dx / distance * step, dz / distance * step, 0.38);
    this.position.x = next.x;
    this.position.z = next.z;
    this.group.position.set(this.position.x, 0, this.position.z);
    this.group.rotation.y = Math.atan2(dx, dz);
  }

  distanceTo(target) {
    return Math.hypot(target.x - this.position.x, target.z - this.position.z);
  }
}
