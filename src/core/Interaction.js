import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";

export class Interaction {
  constructor(camera, onPrompt = () => {}) {
    this.camera = camera;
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
    this.current = value;
    this.onPrompt(value ? value.data.label : "");
  }

  update() {
    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    const hit = this.raycaster.intersectObjects(this.targets, false).find(result => {
      const data = result.object.userData.interaction;
      return data && result.distance <= data.range;
    });
    this.setCurrent(hit ? { object: hit.object, data: hit.object.userData.interaction } : null);
  }

  use() {
    if (!this.current) return false;
    this.current.data.action();
    return true;
  }
}
