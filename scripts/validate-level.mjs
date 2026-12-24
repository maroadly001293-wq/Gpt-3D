import { LEVEL } from "../src/config/level.js";
import { wallSegments } from "../src/world/layoutMath.js";

const byId = new Map(LEVEL.rooms.map(room => [room.id, room]));
const near = (a, b) => Math.abs(a - b) < 0.02;
const failures = [];

for (const door of LEVEL.doors) {
  const [aId, bId] = door.rooms;
  const rooms = [byId.get(aId), byId.get(bId)];
  if (rooms.some(room => !room)) {
    failures.push(door.id + ": references an unknown room");
    continue;
  }
  const [a, b] = rooms;
  let overlapMin, overlapMax, touches;
  if (door.axis === "x") {
    touches = room => near(room.x-room.width/2,door.fixed) || near(room.x+room.width/2,door.fixed);
    overlapMin = Math.max(a.z-a.depth/2,b.z-b.depth/2);
    overlapMax = Math.min(a.z+a.depth/2,b.z+b.depth/2);
  } else {
    touches = room => near(room.z-room.depth/2,door.fixed) || near(room.z+room.depth/2,door.fixed);
    overlapMin = Math.max(a.x-a.width/2,b.x-b.width/2);
    overlapMax = Math.min(a.x+a.width/2,b.x+b.width/2);
  }
  const openStart=door.at-door.width/2, openEnd=door.at+door.width/2;
  if (!touches(a)||!touches(b)||openStart<overlapMin||openEnd>overlapMax) {
    failures.push(door.id + ": rooms do not share a valid doorway");
    continue;
  }

  // Confirm the wall generator actually leaves this doorway open on both sides.
  for (const room of rooms) {
    const start = door.axis === "x" ? room.z-room.depth/2 : room.x-room.width/2;
    const end = door.axis === "x" ? room.z+room.depth/2 : room.x+room.width/2;
    const openings = LEVEL.doors
      .filter(other => other.axis===door.axis && near(other.fixed,door.fixed))
      .map(other => [other.at-other.width/2,other.at+other.width/2]);
    const segments = wallSegments(start,end,openings);
    const clippedStart=Math.max(start,openStart), clippedEnd=Math.min(end,openEnd);
    if (segments.some(([s,e]) => Math.min(e,clippedEnd)-Math.max(s,clippedStart) > 0.001)) {
      failures.push(door.id + ": wall geometry blocks its opening in room " + room.id);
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
console.log("Level validation passed: " + LEVEL.doors.length + " open doorways and " + nodes.size + " connected navigation nodes.");
