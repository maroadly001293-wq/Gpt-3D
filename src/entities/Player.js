import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Player {
  constructor(camera, collision, spawn) {
    this.camera = camera;
    this.collision = collision;
    this.position = { x: spawn.x, z: spawn.z };
    this.radius = 0.34;
    this.yaw = 0;
    this.pitch = 0;
    this.speed = 3.1;
    this.sprintSpeed = 4.6;
    this.keys = new Set();
    this.moveTouch = { x: 0, y: 0 };
    this.lookTouch = null;
    this.enabled = false;
    this.camera.position.set(this.position.x, 1.68, this.position.z);
    this.camera.rotation.set(0, this.yaw, 0, "YXZ");
    this.bind();
  }

  bind() {
    window.addEventListener("keydown", e => this.keys.add(e.code));
    window.addEventListener("keyup", e => this.keys.delete(e.code));
    document.addEventListener("mousemove", e => {
      if (!this.enabled || document.pointerLockElement !== this.camera.userData.canvas) return;
      this.yaw -= e.movementX * 0.0022;
      this.pitch = THREE.MathUtils.clamp(this.pitch - e.movementY * 0.0018, -1.2, 1.2);
    });
  }

  enable() { this.enabled = true; }
  disable() { this.enabled = false; this.moveTouch.x = this.moveTouch.y = 0; }

  look(dx, dy, sensitivity = 0.004) {
    this.yaw -= dx * sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sensitivity, -1.2, 1.2);
  }

  setMoveTouch(x, y) { this.moveTouch.x = x; this.moveTouch.y = y; }

  update(dt) {
    if (!this.enabled) return;
    let forward = (this.keys.has("KeyW") || this.keys.has("ArrowUp") ? 1 : 0)
      - (this.keys.has("KeyS") || this.keys.has("ArrowDown") ? 1 : 0) + this.moveTouch.y;
    let side = (this.keys.has("KeyD") || this.keys.has("ArrowRight") ? 1 : 0)
      - (this.keys.has("KeyA") || this.keys.has("ArrowLeft") ? 1 : 0) + this.moveTouch.x;
    const length = Math.hypot(forward, side);
    if (length > 1) { forward /= length; side /= length; }
    const speed = this.keys.has("ShiftLeft") || this.keys.has("ShiftRight") ? this.sprintSpeed : this.speed;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const dx = (fx * forward + rx * side) * speed * dt;
    const dz = (fz * forward + rz * side) * speed * dt;
    const next = this.collision.moveCircle(this.position, dx, dz, this.radius);
    this.position.x = next.x;
    this.position.z = next.z;
    this.camera.position.set(this.position.x, 1.68, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }

  get moving() {
    return this.keys.has("KeyW") || this.keys.has("KeyA") || this.keys.has("KeyS") || this.keys.has("KeyD") ||
      Math.abs(this.moveTouch.x) > 0.1 || Math.abs(this.moveTouch.y) > 0.1;
  }
}
