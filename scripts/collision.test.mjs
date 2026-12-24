import test from "node:test";
import assert from "node:assert/strict";
import { CollisionWorld } from "../src/world/CollisionWorld.js";

test("movement stops at solid geometry", () => {
  const world = new CollisionWorld({ minX: -10, maxX: 10, minZ: -10, maxZ: 10 });
  world.addBox(0, 0, 0.4, 8, "wall");
  const result = world.moveCircle({ x: -1, z: 0 }, 1.5, 0, 0.3);
  assert.ok(result.x < -0.5 && result.x > -0.7, "player should stop just before the wall");
  assert.equal(result.z, 0);
});

test("movement slides along a wall instead of freezing", () => {
  const world = new CollisionWorld({ minX: -10, maxX: 10, minZ: -10, maxZ: 10 });
  world.addBox(0, 0, 0.4, 8, "wall");
  const result = world.moveCircle({ x: -1, z: 0 }, 1.5, 1, 0.3);
  assert.ok(result.x < -0.5 && result.x > -0.7, "player should stop just before the wall");
  assert.ok(Math.abs(result.z - 1) < 1e-9);
});

test("removed doors stop blocking the player", () => {
  const world = new CollisionWorld({ minX: -10, maxX: 10, minZ: -10, maxZ: 10 });
  world.addBox(0, 0, 2, 0.3, "exit-door");
  assert.equal(world.collidesCircle(0, 0, 0.2), true);
  assert.equal(world.removeTag("exit-door"), 1);
  assert.equal(world.collidesCircle(0, 0, 0.2), false);
});

test("creature navigation returns a connected route and target position", () => {
  const world = new CollisionWorld({ minX: -10, maxX: 10, minZ: -10, maxZ: 10 });
  world.setNavigation(
    [["A", -5, 0], ["B", 0, 0], ["C", 5, 0]],
    [["A", "B"], ["B", "C"]]
  );
  const path = world.findPath({ x: -5, z: 0 }, { x: 4, z: 1 });
  assert.deepEqual(path, [
    { x: -5, z: 0 },
    { x: 0, z: 0 },
    { x: 5, z: 0 },
    { x: 4, z: 1 }
  ]);
});

test("navigation fails safely when target graph is disconnected", () => {
  const world = new CollisionWorld({ minX: -10, maxX: 10, minZ: -10, maxZ: 10 });
  world.setNavigation([["A", -5, 0], ["B", 5, 0]], []);
  assert.deepEqual(world.findPath({ x: -5, z: 0 }, { x: 5, z: 0 }), []);
});

test("line of sight is blocked by walls", () => {
  const world = new CollisionWorld({ minX: -10, maxX: 10, minZ: -10, maxZ: 10 });
  world.addBox(0, 0, 0.4, 4, "wall");
  assert.equal(world.hasLineOfSight({ x: -2, z: 0 }, { x: 2, z: 0 }), false);
});

test("interaction visibility can ignore furniture while keeping walls solid", () => {
  const world = new CollisionWorld({ minX: -10, maxX: 10, minZ: -10, maxZ: 10 });
  world.addBox(0, 0, 1, 1, "prop");
  assert.equal(world.hasLineOfSight({ x: -2, z: 0 }, { x: 2, z: 0 }, 0.1, ["prop"]), true);
  world.addBox(0, 2, 0.4, 4, "wall");
  assert.equal(world.hasLineOfSight({ x: -2, z: 2 }, { x: 2, z: 2 }, 0.1, ["prop"]), false);
});
