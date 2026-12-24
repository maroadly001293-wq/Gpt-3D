import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Interaction {
  constructor(camera, collision, onPrompt = () => {}) {
    this.camera = camera;
    this.collision = collision;
    this.raycaster = new THREE.Raycaster();
    this.targets = [];
    this.current = null;
    this.onPrompt = onPrompt;
  }

  register(object, label, action, range = 2.6) {
    object.userData.interaction = { label, action, range };
    this.targets.push(object);
    return object;
  }

  unregister(object) {
    this.targets = this.targets.filter(target => target !== object);
    if (this.current?.object === object) this.setCurrent(null);
  }

  setCurrent(value) {
    const previous = this.current?.data?.label || "";
    const next = value?.data?.label || "";
    this.current = value;
    if (previous !== next) this.onPrompt(next);
  }

  update() {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hits = this.raycaster.intersectObjects(this.targets, true);
    let selected = null;
    for (const hit of hits) {
      let root = hit.object;
      while (root && !root.userData.interaction) root = root.parent;
      if (!root) continue;
      const data = root.userData.interaction;
      if (hit.distance > data.range) continue;
      // Walls must block interaction; furniture is excluded because items can sit on it.
      if (!this.collision.hasLineOfSight(this.camera.position, hit.point, 0.16, ["prop"])) continue;
      selected = { object: root, data };
      break;
    }
    this.setCurrent(selected);
  }

  use() {
    if (!this.current) return false;
    this.current.data.action();
    return true;
  }
}
