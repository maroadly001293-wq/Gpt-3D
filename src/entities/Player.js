import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Player {
  constructor(camera, collision, spawn, input) {
    this.camera = camera;
    this.collision = collision;
    this.input = input;
    this.position = { x: spawn.x, z: spawn.z };
    this.radius = 0.34;
    this.eyeHeight = 1.68;
    this.yaw = 0;
    this.pitch = 0;
    this.speed = 3.1;
    this.sprintSpeed = 4.6;
    this.enabled = false;
    this.bobTime = 0;
    this.bobAmount = 0;
    this.movingNow = false;
    this.camera.position.set(this.position.x, this.eyeHeight, this.position.z);
    this.camera.rotation.set(0, this.yaw, 0, "YXZ");
  }

  enable() { this.enabled = true; }
  disable() {
    this.enabled = false;
    this.movingNow = false;
    this.bobAmount = 0;
    this.input.reset();
  }

  look(dx, dy, sensitivityX = 0.0045, sensitivityY = sensitivityX) {
    this.yaw -= dx * sensitivityX;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sensitivityY, -1.2, 1.2);
  }

  update(dt) {
    if (!this.enabled) return;
    const look = this.input.consumeLook();
    this.look(look.x, look.y, 0.0022, 0.0018);

    const keys = this.input.keys, touch = this.input.moveTouch;
    let forward = (keys.has("KeyW") || keys.has("ArrowUp") ? 1 : 0)
      - (keys.has("KeyS") || keys.has("ArrowDown") ? 1 : 0) + touch.y;
    let side = (keys.has("KeyD") || keys.has("ArrowRight") ? 1 : 0)
      - (keys.has("KeyA") || keys.has("ArrowLeft") ? 1 : 0) + touch.x;
    const length = Math.hypot(forward, side);
    if (length > 1) { forward /= length; side /= length; }
    const sprinting = this.sprinting;
    const speed = sprinting ? this.sprintSpeed : this.speed;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const dx = (fx * forward + rx * side) * speed * dt;
    const dz = (fz * forward + rz * side) * speed * dt;
    const next = this.collision.moveCircle(this.position, dx, dz, this.radius);
    const moved = Math.hypot(next.x - this.position.x, next.z - this.position.z);
    this.position.x = next.x;
    this.position.z = next.z;
    this.movingNow = moved > 0.001;

    if (this.movingNow) this.bobTime += dt * (sprinting ? 12 : 8);
    this.bobAmount = THREE.MathUtils.damp(this.bobAmount, this.movingNow ? 1 : 0, 11, dt);
    const bob = Math.sin(this.bobTime * 2) * 0.035 * this.bobAmount;
    const sway = Math.sin(this.bobTime) * 0.009 * this.bobAmount;
    this.camera.position.set(this.position.x + sway, this.eyeHeight + bob, this.position.z);
    this.camera.rotation.set(this.pitch, this.yaw, Math.sin(this.bobTime) * 0.006 * this.bobAmount, "YXZ");
  }

  get moving() { return this.movingNow; }
  get sprinting() {
    return this.input.sprintTouch || this.input.keys.has("ShiftLeft") || this.input.keys.has("ShiftRight");
  }
}
