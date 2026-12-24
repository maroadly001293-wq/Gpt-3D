import { LEVEL } from "../src/config/level.js";

const byId = new Map(LEVEL.rooms.map(room => [room.id, room]));
const near = (a, b) => Math.abs(a - b) < 0.02;
const failures = [];

for (const door of LEVEL.doors) {
  const [aId, bId] = door.rooms;
  const a = byId.get(aId), b = byId.get(bId);
  if (!a || !b) {
    failures.push(door.id + ": references an unknown room");
    continue;
  }
  if (door.axis === "x") {
    const aTouches = near(a.x - a.width / 2, door.fixed) || near(a.x + a.width / 2, door.fixed);
    const bTouches = near(b.x - b.width / 2, door.fixed) || near(b.x + b.width / 2, door.fixed);
    const overlapMin = Math.max(a.z - a.depth / 2, b.z - b.depth / 2);
    const overlapMax = Math.min(a.z + a.depth / 2, b.z + b.depth / 2);
    if (!aTouches || !bTouches || door.at - door.width / 2 < overlapMin || door.at + door.width / 2 > overlapMax) {
      failures.push(door.id + ": rooms do not share a valid side doorway");
    }
  } else {
    const aTouches = near(a.z - a.depth / 2, door.fixed) || near(a.z + a.depth / 2, door.fixed);
    const bTouches = near(b.z - b.depth / 2, door.fixed) || near(b.z + b.depth / 2, door.fixed);
    const overlapMin = Math.max(a.x - a.width / 2, b.x - b.width / 2);
    const overlapMax = Math.min(a.x + a.width / 2, b.x + b.width / 2);
    if (!aTouches || !bTouches || door.at - door.width / 2 < overlapMin || door.at + door.width / 2 > overlapMax) {
      failures.push(door.id + ": rooms do not share a valid end doorway");
    }
  }
}

const nodes = new Set(LEVEL.navigation.nodes.map(([id]) => id));
const graph = new Map([...nodes].map(id => [id, []]));
for (const [a, b] of LEVEL.navigation.edges) {
  if (!nodes.has(a) || !nodes.has(b)) failures.push("Navigation edge references an unknown node: " + a + " / " + b);
  else { graph.get(a).push(b); graph.get(b).push(a); }
}
const first = nodes.values().next().value;
const visited = new Set(first ? [first] : []);
const queue = first ? [first] : [];
while (queue.length) {
  for (const next of graph.get(queue.shift()) || []) {
    if (!visited.has(next)) { visited.add(next); queue.push(next); }
  }
}
if (visited.size !== nodes.size) failures.push("Navigation graph is disconnected: reached " + visited.size + " of " + nodes.size + " nodes.");

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
console.log("Level validation passed: " + LEVEL.doors.length + " connected doorways and " + nodes.size + " connected navigation nodes.");
