import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js";
import { LEVEL } from "../config/level.js";
import { CollisionWorld } from "../world/CollisionWorld.js";
import { Facility } from "../world/Facility.js";
import { Player } from "../entities/Player.js";
import { Input } from "./Input.js";
import { Creature } from "../entities/Creature.js";
import { Interaction } from "./Interaction.js";
import { AudioSystem } from "./Audio.js";
import { AssetLoader } from "./AssetLoader.js";

const el = id => document.getElementById(id);

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x090d11);
    this.scene.fog = new THREE.FogExp2(0x090d11, 0.022);
    this.camera = new THREE.PerspectiveCamera(74, innerWidth / innerHeight, 0.08, 110);
    this.camera.rotation.order = "YXZ";
    this.camera.userData.canvas = canvas;
    this.lowPowerDevice = matchMedia("(pointer: coarse)").matches;
    const lowPowerDevice = this.lowPowerDevice;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !lowPowerDevice,
      powerPreference: lowPowerDevice ? "low-power" : "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, lowPowerDevice ? 1 : 1.35));
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.shadowMap.enabled = !lowPowerDevice;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.collision = new CollisionWorld(LEVEL.bounds);
    this.facility = new Facility(this.scene, this.collision).build();
    this.input = new Input(canvas);
    this.player = new Player(this.camera, this.collision, LEVEL.playerSpawn, this.input);
    this.audio = new AudioSystem();
    this.assets = new AssetLoader();
    this.state = {
      started: false, paused: false, ended: false,
      card: false, fuse: false, fuseInstalled: false,
      relayStep: 0, power: false, doorOpen: false, recording: false,
      lampOn: true, messageTime: 0, stepTime: 0, elapsed: 0
    };
    this.interaction = new Interaction(this.camera, this.collision, label => { el("prompt").textContent = label ? "[ E ]  " + label : ""; });
    this.buildProps();
    this.creature = new Creature(this.scene, this.collision, { x: 0, z: -17 }, this.assets);
    this.buildLighting();
    this.bindUI();
    this.bindTouch();
    this.clock = new THREE.Clock();
    this.onResize = () => this.resize();
    window.addEventListener("resize", this.onResize);
    this.resize();
  }

  material(color, roughness = 0.8, metalness = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }

  prop(x, y, z, w, h, d, material, label = "", action = null, range = 2.7, solid = false) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    if (solid) this.collision.addBox(x, z, w, d, "prop");
    if (action) this.interaction.register(mesh, label, action, range);
    return mesh;
  }

  note(title, body) {
    el("note-title").textContent = title;
    el("note-body").textContent = body;
    el("note-modal").classList.remove("hidden");
    this.state.paused = true;
    this.player.disable();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  closeNote() {
    el("note-modal").classList.add("hidden");
    if (this.state.started && !this.state.ended) {
      this.state.paused = false;
      this.player.enable();
      this.requestPointer();
    }
  }

  notify(message) {
    const node = el("message");
    node.textContent = message;
    node.classList.add("show");
    this.state.messageTime = 3.2;
    this.audio.tone(520, 0.07, "triangle", 0.04);
  }

  buildProps() {
    const metal = this.material(0x515b5c, 0.42, 0.68);
    const dark = this.material(0x111719, 0.9);
    const rust = this.material(0x594238, 0.82, 0.2);
    const paper = this.material(0xc9c2ad, 0.96);
    const yellow = this.material(0xc39a4b, 0.52, 0.3);
    const blue = this.material(0x829b9b, 0.38, 0.25);
    const red = this.material(0x963c33, 0.65, 0.2);

    // Maintenance workshop.
    this.prop(-9.2, 0.95, 8, 2.7, 0.14, 1.15, rust, "", null, 2.7, true);
    for (const x of [-10.3, -8.1]) for (const z of [7.55, 8.45]) this.prop(x, 0.46, z, 0.12, 0.9, 0.12, metal, "", null, 2.7, true);
    this.prop(-11.2, 1.25, 11.1, 1, 2.5, 0.85, metal, "", null, 2.7, true);
    const fuse = this.prop(-9.1, 1.13, 7.65, 0.18, 0.18, 0.55, yellow, "TAKE CERAMIC FUSE", () => {
      if (this.state.fuse) return;
      this.state.fuse = true;
      this.interaction.unregister(fuse);
      this.scene.remove(fuse);
      this.updateInventory();
      this.updateObjective();
      this.notify("CERAMIC FUSE RECOVERED.");
    });
    const relayNote = this.prop(-10.7, 1.08, 8.7, 0.46, 0.025, 0.32, paper, "READ RELAY ORDER", () =>
      this.note("MAINTENANCE — RELAY ORDER", "AUXILIARY RELAY TEST\n\nBOTTOM  →  TOP  →  MIDDLE\n\nDo not bridge the contacts. The sequence must be entered cleanly."));
    
    // Archive.
    this.prop(9.2, 0.95, 8, 2.7, 0.14, 1.15, rust, "", null, 2.7, true);
    this.prop(11.4, 1.5, 10.8, 0.45, 3, 3.4, metal, "", null, 2.7, true);
    const card = this.prop(9.1, 1.1, 7.65, 0.38, 0.035, 0.56, blue, "TAKE ACCESS CARD", () => {
      if (this.state.card) return;
      this.state.card = true;
      this.interaction.unregister(card);
      this.scene.remove(card);
      this.updateInventory();
      this.updateObjective();
      this.notify("ACCESS CARD RECOVERED.");
    });
    this.prop(10.3, 1.08, 8.55, 0.5, 0.025, 0.34, paper, "READ SHIFT NOTE", () =>
      this.note("SHIFT NOTE — 02:14", "The auxiliary generator is in the west service room. It needs a ceramic fuse. The exit lock still accepts the old blue access cards.\n\nDo not follow the knocking. The pipes do not knock back."));

    // Generator chamber.
    this.prop(-9.5, 1.25, -9, 3.1, 2.5, 2.2, metal, "", null, 2.7, true);
    this.prop(-9.5, 2.56, -9, 1.35, 0.18, 1.2, rust, "", null, 2.7, true);
    const panel = this.prop(-4.55, 1.55, -9, 0.14, 1.45, 1.5, dark, "INSERT FUSE", () => this.useGenerator());
    const socket = this.prop(-4.42, 1.62, -9, 0.06, 0.28, 0.24, red);
    this.relayMeshes = ["bottom", "top", "middle"].map((name, index) =>
      this.prop(-4.35, 1.05 + index * 0.48, -9, 0.07, 0.22, 0.23, red, "SET " + name.toUpperCase() + " RELAY", () => this.setRelay(name))
    );
    this.generatorSocket = socket;
    this.generatorPanel = panel;

    // Observation room: optional recording.
    this.prop(9.4, 1, -11.3, 3.5, 0.12, 1.1, metal, "", null, 2.7, true);
    for (let i = 0; i < 3; i++) this.prop(8.4 + i * 1, 1.75, -11.5, 0.78, 0.62, 0.12, dark);
    const recorder = this.prop(10.9, 1.15, -10.9, 0.5, 0.18, 0.34, rust, "PLAY RECOVERED RECORDING", () => {
      this.state.recording = true;
      this.note("FIELD RECORDING — 07", "[A low electrical hum. Three knocks. A long pause.]\n\nVOICE: If this is playing, then the door opened. The thing in the corridor is not what kept us here. It was trying to keep something else inside.\n\nVOICE: When you reach the surface, do not answer if you hear your own voice coming from below.");
    });

    // Locked exit bulkhead and access panel.
    this.exitDoor = this.prop(0, 2.25, -23, 2.55, 4.5, 0.34, metal);
    this.exitStripe = this.prop(0, 2.25, -22.8, 2.1, 0.12, 0.025, yellow);
    this.collision.addBox(0, -23, 2.55, 0.34, "exit-door");
    const accessPanel = this.prop(2.25, 1.45, -22.15, 0.22, 1.15, 0.65, dark, "UNLOCK EXIT", () => this.unlockExit());
    this.exitPanel = accessPanel;
    this.exitTrigger = { x: 0, z: -36.2 };

    // Entry checkpoint: a strong first landmark, kept against the walls so it
    // never narrows the player's route through the opening corridor.
    const screen = this.material(0x172326, 0.36, 0.42);
    const warning = this.material(0xb58a45, 0.58, 0.28);
    const indicator = this.material(0x6b9b91, 0.32, 0.25);
    this.prop(-2.58, 1.48, 13.8, 0.22, 1.35, 1.65, metal);
    this.prop(-2.43, 1.7, 13.8, 0.045, 0.58, 1.18, screen);
    this.prop(-2.39, 1.48, 13.34, 0.035, 0.08, 0.16, indicator);
    this.prop(2.58, 1.48, 13.8, 0.22, 1.35, 1.65, metal);
    this.prop(2.43, 1.7, 13.8, 0.045, 0.58, 1.18, screen);
    this.prop(2.39, 1.48, 13.34, 0.035, 0.08, 0.16, warning);

    // Wall-mounted service signs and cable junctions make each branch legible.
    for (const [x,z,accent] of [[-2.57,7.1,warning],[2.57,7.1,indicator],[-2.57,-9,warning],[2.57,-9,indicator]]) {
      this.prop(x, 2.55, z, 0.07, 0.48, 1.25, dark);
      this.prop(x + (x < 0 ? 0.045 : -0.045), 2.55, z, 0.025, 0.07, 0.72, accent);
    }

    // A damaged service cart and stacked cases create a readable obstacle
    // silhouette inside the maintenance bay without blocking its entrance.
    this.prop(-10.25, 0.52, 4.7, 1.15, 0.78, 0.72, rust, "", null, 2.7, true);
    this.prop(-10.25, 1.08, 4.7, 1.02, 0.12, 0.66, metal);
    this.prop(-11.1, 0.38, 5.25, 0.42, 0.55, 0.42, dark, "", null, 2.7, true);
    this.prop(-9.35, 0.38, 5.15, 0.42, 0.55, 0.42, dark, "", null, 2.7, true);

    // Archive shelving gives the east room a different silhouette and depth.
    for (const z of [4.3, 7.1, 9.9]) {
      this.prop(11.15, 1.25, z, 0.32, 2.35, 1.85, dark, "", null, 2.7, true);
      for (const y of [0.62, 1.25, 1.88]) {
        this.prop(10.94, y, z, 0.18, 0.045, 1.62, metal);
      }
    }
  }

  buildLighting() {
    this.scene.add(new THREE.HemisphereLight(0x87939a, 0x191815, 0.42));
    const key = new THREE.DirectionalLight(0x9ba5a3, 0.32);
    key.position.set(-7, 13, 5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    this.scene.add(key);
    this.ceilingLights = [];
    for (const [x, z, color] of [[0,14,0xd1d8ca],[-7.5,8,0xc6cbb9],[7.5,8,0xb3c2c0],[-7.5,-9,0xb99d70],[7.5,-9,0xc2cec8],[0,-18,0xc6c8b9],[0,-33,0xd0d6cf]]) {
      const lamp = new THREE.PointLight(color, 1.15, 12, 2);
      lamp.position.set(x, 4.1, z);
      this.scene.add(lamp);
      this.ceilingLights.push(lamp);
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.24), new THREE.MeshBasicMaterial({ color }));
      fixture.position.set(x, 4.55, z);
      this.scene.add(fixture);
    }
    this.flashlight = new THREE.SpotLight(0xe1e8e1, 2.25, 20, Math.PI / 7, 0.42, 1.4);
    this.flashlight.castShadow = false;
    this.scene.add(this.flashlight, this.flashlight.target);
  }

  updateFlashlight() {
    this.flashlight.visible = this.state.lampOn;
    this.flashlight.position.copy(this.camera.position);
    const direction = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    this.flashlight.target.position.copy(this.camera.position).add(direction.multiplyScalar(8));
  }

  useGenerator() {
    if (!this.state.fuse) { this.notify("THE CERAMIC FUSE IS MISSING."); return; }
    if (!this.state.fuseInstalled) {
      this.state.fuseInstalled = true;
      this.generatorSocket.material = this.material(0xc39a4b, 0.5, 0.3);
      this.notify("FUSE SEATED. SET THE THREE RELAYS.");
      this.updateObjective();
      return;
    }
    this.notify(this.state.power ? "AUXILIARY POWER IS STABLE." : "SET THE RELAYS IN THE ORDER ON THE NOTE.");
  }

  setRelay(name) {
    if (!this.state.fuseInstalled) { this.notify("THE PANEL HAS NO POWER."); return; }
    if (this.state.power) { this.notify("AUXILIARY POWER IS STABLE."); return; }
    const sequence = ["bottom", "top", "middle"];
    if (name !== sequence[this.state.relayStep]) {
      this.state.relayStep = 0;
      for (const mesh of this.relayMeshes) mesh.material = this.material(0x963c33);
      this.audio.tone(88, 0.2, "square", 0.06);
      this.notify("WRONG RELAY. SEQUENCE RESET.");
      return;
    }
    this.relayMeshes[sequence.indexOf(name)].material = this.material(0xc39a4b, 0.5, 0.3);
    this.state.relayStep++;
    this.audio.tone(320 + this.state.relayStep * 80, 0.1, "sine", 0.06);
    if (this.state.relayStep === 3) {
      this.state.power = true;
      this.creature.awaken();
      this.ceilingLights.forEach(light => { light.intensity = 1.45; });
      this.notify("AUXILIARY POWER RESTORED. SOMETHING IS MOVING.");
    } else this.notify("RELAY ACCEPTED.");
    this.updateObjective();
  }

  unlockExit() {
    if (!this.state.card) { this.notify("ACCESS DENIED. CARD REQUIRED."); return; }
    if (!this.state.power) { this.notify("THE EXIT LOCK HAS NO POWER."); return; }
    this.state.doorOpen = true;
    this.scene.remove(this.exitDoor, this.exitStripe);
    this.collision.removeTag("exit-door");
    this.interaction.unregister(this.exitPanel);
    this.notify("BULKHEAD RELEASED. KEEP MOVING.");
    this.updateObjective();
  }

  updateInventory() {
    el("inventory").textContent = [this.state.fuse ? "FUSE" : "", this.state.card ? "ACCESS CARD" : ""].filter(Boolean).join(" / ") || "EMPTY";
  }

  updateObjective() {
    let objective = "SEARCH THE FACILITY";
    if (!this.state.card) objective = "FIND THE ACCESS CARD IN THE ARCHIVE";
    else if (!this.state.fuse) objective = "FIND THE CERAMIC FUSE IN MAINTENANCE";
    else if (!this.state.fuseInstalled) objective = "INSTALL THE FUSE IN THE GENERATOR ROOM";
    else if (!this.state.power) objective = "SET THE RELAYS — READ THE MAINTENANCE NOTE";
    else if (!this.state.doorOpen) objective = "UNLOCK THE EXIT BULKHEAD";
    else objective = "REACH THE SURFACE";
    el("objective").textContent = objective;
  }

  bindUI() {
    el("start-button").addEventListener("click", () => this.start());
    el("resume-button").addEventListener("click", () => this.resume());
    el("restart-button").addEventListener("click", () => location.reload());
    el("ending-restart").addEventListener("click", () => location.reload());
    el("close-note").addEventListener("click", () => this.closeNote());
    el("interact-mobile").addEventListener("click", () => this.interact());
    el("lamp-mobile").addEventListener("click", () => this.toggleLamp());
    window.addEventListener("keydown", e => {
      if (e.code === "KeyE" || e.code === "Enter") this.interact();
      if (e.code === "KeyF") this.toggleLamp();
      if (e.code === "Escape" && this.state.started && !this.state.ended && el("note-modal").classList.contains("hidden")) {
        this.state.paused ? this.resume() : this.pause();
      }
    });
    this.canvas.addEventListener("click", () => {
      if (this.state.started && !this.state.paused && !matchMedia("(pointer: coarse)").matches) this.requestPointer();
    });
    document.addEventListener("pointerlockchange", () => {
      if (this.state.started && !this.state.paused && !matchMedia("(pointer: coarse)").matches && !document.pointerLockElement) this.pause();
    });
  }

  bindTouch() {
    const pad = el("move-pad"), knob = pad.querySelector("span");
    let moveId = null;
    const move = e => {
      const r = pad.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const scale = Math.min(1, 44 / (Math.hypot(dx, dy) || 1));
      const x = dx * scale, y = dy * scale;
      knob.style.transform = "translate(" + x + "px," + y + "px)";
      this.input.setMoveTouch(x / 44, -y / 44);
    };
    pad.addEventListener("pointerdown", e => { moveId = e.pointerId; pad.setPointerCapture(moveId); move(e); });
    pad.addEventListener("pointermove", e => { if (e.pointerId === moveId) move(e); });
    const stop = () => { moveId = null; knob.style.transform = "translate(0,0)"; this.input.setMoveTouch(0,0); };
    pad.addEventListener("pointerup", stop); pad.addEventListener("pointercancel", stop);

    const sprint = el("sprint-mobile");
    const setSprint = active => this.input.setSprintTouch(active);
    sprint.addEventListener("pointerdown", event => {
      event.preventDefault();
      sprint.setPointerCapture(event.pointerId);
      setSprint(true);
    });
    for (const eventName of ["pointerup", "pointercancel", "lostpointercapture"]) {
      sprint.addEventListener(eventName, () => setSprint(false));
    }

    const look = el("look-pad");
    let lookId = null, lastX = 0, lastY = 0;
    look.addEventListener("pointerdown", e => { lookId=e.pointerId;lastX=e.clientX;lastY=e.clientY;look.setPointerCapture(lookId); });
    look.addEventListener("pointermove", e => {
      if (e.pointerId !== lookId || this.state.paused) return;
      this.input.addTouchLook(e.clientX-lastX,e.clientY-lastY);
      lastX=e.clientX;lastY=e.clientY;
    });
    look.addEventListener("pointerup", () => lookId=null);
    look.addEventListener("pointercancel", () => lookId=null);
  }

  requestPointer() {
    if (!matchMedia("(pointer: coarse)").matches) this.canvas.requestPointerLock?.();
  }

  start() {
    this.state.started = true;
    this.state.paused = false;
    this.player.enable();
    this.audio.unlock();
    el("title-screen").classList.add("hidden");
    el("hud").classList.remove("hidden");
    el("loading").classList.add("hidden");
    if (matchMedia("(pointer: coarse)").matches) el("mobile-controls").classList.remove("hidden");
    else this.requestPointer();
    this.updateObjective();
    this.updateInventory();
    this.notify("THE FACILITY IS QUIET. TOO QUIET.");
  }

  pause() {
    if (!this.state.started || this.state.ended) return;
    this.state.paused = true;
    this.player.disable();
    el("pause-screen").classList.remove("hidden");
    if (document.pointerLockElement) document.exitPointerLock();
  }

  resume() {
    this.state.paused = false;
    el("pause-screen").classList.add("hidden");
    this.player.enable();
    this.requestPointer();
  }

  interact() {
    if (!this.state.started || this.state.paused || this.state.ended || !el("note-modal").classList.contains("hidden")) return;
    if (this.interaction.use()) this.audio.tone(175, 0.08, "square", 0.05);
  }

  toggleLamp() {
    this.state.lampOn = !this.state.lampOn;
    this.flashlight.visible = this.state.lampOn;
    this.notify(this.state.lampOn ? "LAMP ON" : "LAMP OFF");
  }

  update(dt) {
    if (!this.state.started || this.state.paused || this.state.ended) return;
    this.player.update(dt);
    this.updateFlashlight();
    this.interaction.update();
    const creatureDistance = this.creature.distanceTo(this.player.position);
    // The creature can be encountered before the generator puzzle: approaching
    // the far end of the spine is enough to draw it out of the dark.
    if (this.state.power || creatureDistance < 16) {
      if (!this.creature.active) {
        this.creature.awaken();
        this.notify("MOVEMENT AT THE END OF THE CORRIDOR.");
      }
      this.creature.update(dt, {
        position: this.player.position,
        moving: this.player.moving,
        sprinting: this.player.sprinting
      });
      if (creatureDistance < 1.2 &&
          this.collision.hasLineOfSight(this.creature.position, this.player.position)) this.finish(false);
    }
    if (this.state.doorOpen && Math.abs(this.player.position.x) < 2.2 && this.player.position.z < -35.2) this.finish(true);
    if (this.state.messageTime > 0) {
      this.state.messageTime -= dt;
      if (this.state.messageTime <= 0) el("message").classList.remove("show");
    }
    this.state.stepTime -= dt;
    if (this.player.moving && this.state.stepTime <= 0) {
      this.audio.footstep(this.player.sprinting);
      this.state.stepTime = this.player.sprinting ? 0.28 : 0.43;
    }
    this.state.elapsed += dt;
  }

  finish(escaped) {
    if (this.state.ended) return;
    this.state.ended = true;
    this.state.paused = true;
    this.player.disable();
    el("hud").classList.add("hidden");
    el("ending-screen").classList.remove("hidden");
    el("ending-title").textContent = escaped ? "THE QUIET BELOW" : "THE RECORDING ENDS";
    el("ending-copy").textContent = escaped
      ? (this.state.recording
        ? "The surface is cold and empty. The recording follows you into the silence: the thing below was guarding something deeper. You leave the facility behind, but the knocking stays in your memory.\n\nFIELD RECORDING 07 — COMPLETE"
        : "The outer door opens onto a cold, empty morning. Somewhere beneath the concrete, the generator keeps running. You do not look back.\n\nFIELD RECORDING 07 — COMPLETE")
      : "The signal cuts out. The facility returns to its low electrical hum. Somewhere, far below, a door unlocks by itself.";
    this.audio.tone(escaped ? 440 : 72, 1.1, "sine", 0.08);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(innerWidth, innerHeight);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, this.lowPowerDevice ? 1 : 1.35));
  }

  run() {
    const frame = () => {
      requestAnimationFrame(frame);
      const dt = Math.min(this.clock.getDelta(), 0.04);
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    frame();
  }
}
