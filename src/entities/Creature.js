import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { CreatureBrain } from "./CreatureBrain.js";
import { isWithinFieldOfView } from "./CreaturePerception.js";

export class Creature {
  constructor(scene, collision, start = { x: 0, z: -8 }, assets = null) {
    this.scene = scene;
    this.collision = collision;
    this.assets = assets;
    this.position = { x: start.x, z: start.z };
    this.speed = 1.2;
    this.active = false;
    this.repathTimer = 0;
    this.path = [];
    this.pathIndex = 0;
    this.brain = new CreatureBrain();
    this.mixer = null;
    this.actions = {};
    this.currentAction = null;
    this.group = new THREE.Group();
    this.scene.add(this.group);
    this.placeholder = this.createPlaceholder();
    this.group.add(this.placeholder);
    this.group.position.set(this.position.x, 0, this.position.z);
    this.group.visible = false;
    if (this.assets) this.loadBlueprint();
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
    return group;
  }

  async loadBlueprint() {
    const gltf = await this.assets.loadOptionalGLB("./assets/models/creature.glb");
    if (!gltf || !gltf.scene) return;

    const model = gltf.scene;
    const bounds = new THREE.Box3().setFromObject(model);
    const size = bounds.getSize(new THREE.Vector3());
    if (size.y > 0) model.scale.setScalar(2.2 / size.y);
    bounds.setFromObject(model);
    const center = bounds.getCenter(new THREE.Vector3());
    model.position.x -= center.x;
    model.position.z -= center.z;
    model.position.y -= bounds.min.y;

    model.traverse(object => {
      if (!object.isMesh) return;
      object.castShadow = true;
      object.receiveShadow = true;
    });

    this.group.add(model);
    this.placeholder.traverse(object => {
      if (!object.isMesh) return;
      object.geometry.dispose();
      if (Array.isArray(object.material)) object.material.forEach(material => material.dispose());
      else object.material.dispose();
    });
    this.group.remove(this.placeholder);

    if (gltf.animations?.length) {
      this.mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) this.actions[clip.name.toLowerCase()] = this.mixer.clipAction(clip);
    }
  }

  playAnimation(state) {
    const names = Object.keys(this.actions);
    if (!names.length) return;
    const key = names.find(name => name.includes(state)) ||
      (state === "run" ? names.find(name => name.includes("prowl") || name.includes("walk")) : null) ||
      (state === "walk" ? names.find(name => name.includes("prowl") || name.includes("idle")) : null) ||
      (state === "idle" ? names.find(name => name.includes("prowl") || name.includes("walk")) : null);
    if (!key) return;
    const next = this.actions[key];
    if (this.currentAction === next) return;
    this.currentAction?.fadeOut(0.22);
    next.reset().fadeIn(0.22).play();
    this.currentAction = next;
  }

  awaken() {
    this.active = true;
    this.group.visible = true;
    this.playAnimation("idle");
  }

  update(dt, player) {
    if (!this.active) return;
    this.mixer?.update(dt);

    const target = player.position || player;
    const distance = this.distanceTo(target);
    const facing = { x: Math.sin(this.group.rotation.y), z: -Math.cos(this.group.rotation.y) };
    const visible = distance <= 18 &&
      isWithinFieldOfView(this.position, facing, target, 110) &&
      this.collision.hasLineOfSight(this.position, target);
    const soundRadius = player.sprinting ? 26 : 10;
    const heard = player.moving && distance <= soundRadius;
    const intent = this.brain.update(dt, {
      visible,
      heard,
      playerPosition: target,
      distance,
      sprinting: !!player.sprinting
    });

    this.playAnimation(intent.animation);
    if (!intent.target) return;
    this.faceTarget(intent.target, dt);
    if (intent.speed <= 0) return;

    this.repathTimer -= dt;
    if (this.repathTimer <= 0) {
      this.path = this.collision.findPath(this.position, intent.target);
      this.pathIndex = Math.min(1, this.path.length - 1);
      this.repathTimer = intent.state === "pursue" ? 0.35 : 0.8;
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

    const step = Math.min(distanceToWaypoint, intent.speed * dt);
    const next = this.collision.moveCircle(this.position, dx / distanceToWaypoint * step, dz / distanceToWaypoint * step, 0.38);
    this.position.x = next.x;
    this.position.z = next.z;
    this.group.position.set(this.position.x, 0, this.position.z);
  }

  faceTarget(target, dt) {
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    if (Math.hypot(dx, dz) < 1e-5) return;
    const desired = Math.atan2(-dx, -dz);
    const difference = Math.atan2(
      Math.sin(desired - this.group.rotation.y),
      Math.cos(desired - this.group.rotation.y)
    );
    this.group.rotation.y += difference * Math.min(1, dt * 5);
  }

  distanceTo(target) {
    const point = target.position || target;
    return Math.hypot(point.x - this.position.x, point.z - this.position.z);
  }
}
