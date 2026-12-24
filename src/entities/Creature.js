import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Creature {
  constructor(scene, collision, start = { x: 0, z: -8 }) {
    this.scene = scene;
    this.collision = collision;
    this.position = { x: start.x, z: start.z };
    this.speed = 1.2;
    this.active = false;
    this.repathTimer = 0;
    this.path = [];
    this.pathIndex = 0;
    this.lastKnownPosition = { ...start };
    this.memoryTimer = 0;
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

  awaken() {
    this.active = true;
    this.group.visible = true;
  }

  update(dt, player) {
    if (!this.active) return;
    const target = player.position || player;
    const distance = this.distanceTo(target);
    const visible = distance <= 18 && this.collision.hasLineOfSight(this.position, target);
    const soundRadius = player.sprinting ? 26 : 10;
    const heard = player.moving && distance <= soundRadius;

    if (visible || heard) {
      this.lastKnownPosition = { x: target.x, z: target.z };
      this.memoryTimer = 6;
    } else {
      this.memoryTimer = Math.max(0, this.memoryTimer - dt);
    }

    if (this.memoryTimer <= 0) {
      this.path = [];
      this.pathIndex = 0;
      return;
    }

    this.repathTimer -= dt;
    if (this.repathTimer <= 0) {
      this.path = this.collision.findPath(this.position, this.lastKnownPosition);
      this.pathIndex = Math.min(1, this.path.length - 1);
      this.repathTimer = 0.8;
    }
    if (!this.path.length) return;

    const waypoint = this.path[this.pathIndex];
    if (!waypoint) return;
    const dx = waypoint.x - this.position.x, dz = waypoint.z - this.position.z;
    const distanceToWaypoint = Math.hypot(dx, dz);
    if (distanceToWaypoint < 0.42) {
      if (this.pathIndex < this.path.length - 1) this.pathIndex++;
      else this.path = [];
      return;
    }

    const step = Math.min(distanceToWaypoint, this.speed * dt);
    const next = this.collision.moveCircle(this.position, dx / distanceToWaypoint * step, dz / distanceToWaypoint * step, 0.38);
    this.position.x = next.x;
    this.position.z = next.z;
    this.group.position.set(this.position.x, 0, this.position.z);
    this.group.rotation.y = Math.atan2(dx, dz);
  }

  distanceTo(target) {
    const point = target.position || target;
    return Math.hypot(point.x - this.position.x, point.z - this.position.z);
  }
}
