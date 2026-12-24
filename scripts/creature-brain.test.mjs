import test from "node:test";
import assert from "node:assert/strict";
import { CreatureBrain } from "../src/entities/CreatureBrain.js";

const point = { x: 3, z: 4 };

test("creature observes a distant visible player before stalking", () => {
  const brain = new CreatureBrain();
  const first = brain.update(0.1, {
    visible: true, heard: false, playerPosition: point, distance: 12, sprinting: false
  });
  assert.equal(first.state, "observe");
  assert.equal(first.speed, 0);
  const second = brain.update(1.3, {
    visible: true, heard: false, playerPosition: point, distance: 12, sprinting: false
  });
  assert.equal(second.state, "stalk");
  assert.ok(second.speed > 0);
});

test("creature pursues when the player gets close", () => {
  const brain = new CreatureBrain();
  const intent = brain.update(0.1, {
    visible: true, heard: false, playerPosition: point, distance: 4, sprinting: false
  });
  assert.equal(intent.state, "pursue");
  assert.equal(intent.animation, "run");
});

test("creature investigates sound without requiring line of sight", () => {
  const brain = new CreatureBrain();
  const intent = brain.update(0.1, {
    visible: false, heard: true, playerPosition: point, distance: 9, sprinting: false
  });
  assert.equal(intent.state, "investigate");
  assert.deepEqual(intent.target, point);
});

test("creature searches the last known position after losing contact", () => {
  const brain = new CreatureBrain();
  brain.update(0.1, {
    visible: true, heard: false, playerPosition: point, distance: 4, sprinting: false
  });
  const intent = brain.update(1, {
    visible: false, heard: false, playerPosition: { x: 0, z: 0 }, distance: 10, sprinting: false
  });
  assert.equal(intent.state, "search");
  assert.deepEqual(intent.target, point);
});

test("creature returns to idle after its memory expires", () => {
  const brain = new CreatureBrain();
  brain.update(0.1, {
    visible: false, heard: true, playerPosition: point, distance: 9, sprinting: false
  });
  const intent = brain.update(6, {
    visible: false, heard: false, playerPosition: { x: 0, z: 0 }, distance: 20, sprinting: false
  });
  assert.equal(intent.state, "idle");
  assert.equal(intent.target, null);
});
