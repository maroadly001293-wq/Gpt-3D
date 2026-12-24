import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Player {
  constructor(camera, collision, spawn, input) {
    this.camera = camera;
    this.collision = collision;
    this.input = input;
    this.position = { x: spawn.x, z: spawn.z };
    this.radius = 0.34;
    this.yaw = 0;
    this.pitch = 0;
    this.speed = 3.1;
    this.sprintSpeed = 4.6;
    this.enabled = false;
    this.camera.position.set(this.position.x, 1.68, this.position.z);
    this.camera.rotation.set(0, this.yaw, 0, "YXZ");
  }

  enable() { this.enabled = true; }
  disable() { this.enabled = false; this.input.reset(); }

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
    const speed = keys.has("ShiftLeft") || keys.has("ShiftRight") ? this.sprintSpeed : this.speed;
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
    const keys=this.input.keys,touch=this.input.moveTouch;
    return ["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].some(key=>keys.has(key)) ||
      Math.abs(touch.x)>0.1 || Math.abs(touch.y)>0.1;
  }
}
