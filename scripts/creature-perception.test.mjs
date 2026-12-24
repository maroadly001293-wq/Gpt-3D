import test from "node:test";
import assert from "node:assert/strict";
import { isWithinFieldOfView } from "../src/entities/CreaturePerception.js";

const origin = { x: 0, z: 0 };
const facingNorth = { x: 0, z: -1 };

test("creature sees a target directly ahead", () => {
  assert.equal(isWithinFieldOfView(origin, facingNorth, { x: 0, z: -8 }), true);
});

test("creature does not see a target directly behind", () => {
  assert.equal(isWithinFieldOfView(origin, facingNorth, { x: 0, z: 8 }), false);
});

test("creature has a wide but limited peripheral field of view", () => {
  assert.equal(isWithinFieldOfView(origin, facingNorth, { x: 5, z: -5 }), true);
  assert.equal(isWithinFieldOfView(origin, facingNorth, { x: 8, z: 1 }), false);
});

test("field of view handles a zero-length facing vector safely", () => {
  assert.equal(isWithinFieldOfView(origin, { x: 0, z: 0 }, { x: 2, z: 0 }), true);
});
