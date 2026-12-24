export class CollisionWorld {
  constructor(bounds) {
    this.bounds = bounds;
    this.solids = [];
    this.graph = new Map();
    this.nodePositions = new Map();
  }

  addBox(x, z, width, depth, tag = "wall") {
    this.solids.push({
      minX: x - width / 2, maxX: x + width / 2,
      minZ: z - depth / 2, maxZ: z + depth / 2, tag
    });
  }

  removeTag(tag) {
    const before = this.solids.length;
    this.solids = this.solids.filter(solid => solid.tag !== tag);
    return before - this.solids.length;
  }

  collidesCircle(x, z, radius = 0.32) {
    const b = this.bounds;
    if (x - radius < b.minX || x + radius > b.maxX ||
        z - radius < b.minZ || z + radius > b.maxZ) return true;
    for (const s of this.solids) {
      const px = Math.max(s.minX, Math.min(x, s.maxX));
      const pz = Math.max(s.minZ, Math.min(z, s.maxZ));
      const dx = x - px, dz = z - pz;
      if (dx * dx + dz * dz < radius * radius) return true;
    }
    return false;
  }

  hasLineOfSight(from, to, sampleStep = 0.2, ignoredTags = []) {
    const distance = Math.hypot(to.x - from.x, to.z - from.z);
    const samples = Math.max(2, Math.ceil(distance / sampleStep));
    for (let i = 1; i < samples; i++) {
      const t = i / samples;
      const x = from.x + (to.x - from.x) * t;
      const z = from.z + (to.z - from.z) * t;
      const b = this.bounds;
      if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return false;
      for (const solid of this.solids) {
        if (ignoredTags.includes(solid.tag)) continue;
        const px = Math.max(solid.minX, Math.min(x, solid.maxX));
        const pz = Math.max(solid.minZ, Math.min(z, solid.maxZ));
        if ((x-px)**2 + (z-pz)**2 < 0.045**2) return false;
      }
    }
    return true;
  }

  moveCircle(position, dx, dz, radius = 0.32) {
    const next = { x: position.x, z: position.z };
    const maxStep = Math.max(0.05, radius * 0.4);
    const stepsX = Math.max(1, Math.ceil(Math.abs(dx) / maxStep));
    const stepX = dx / stepsX;
    for (let i = 0; i < stepsX; i++) {
      if (this.collidesCircle(next.x + stepX, next.z, radius)) break;
      next.x += stepX;
    }
    const stepsZ = Math.max(1, Math.ceil(Math.abs(dz) / maxStep));
    const stepZ = dz / stepsZ;
    for (let i = 0; i < stepsZ; i++) {
      if (this.collidesCircle(next.x, next.z + stepZ, radius)) break;
      next.z += stepZ;
    }
    return next;
  }

  setNavigation(nodes, edges) {
    this.graph.clear();
    this.nodePositions.clear();
    for (const [id, x, z] of nodes) {
      this.nodePositions.set(id, { x, z });
      this.graph.set(id, []);
    }
    for (const [a, b] of edges) {
      if (!this.graph.has(a) || !this.graph.has(b)) continue;
      this.graph.get(a).push(b);
      this.graph.get(b).push(a);
    }
  }

  nearestNode(position) {
    let best = null, bestDistance = Infinity;
    for (const [id, p] of this.nodePositions) {
      const d = (p.x - position.x) ** 2 + (p.z - position.z) ** 2;
      if (d < bestDistance) { best = id; bestDistance = d; }
    }
    return best;
  }

  findPath(fromPosition, toPosition) {
    const start = this.nearestNode(fromPosition);
    const goal = this.nearestNode(toPosition);
    if (!start || !goal) return [];
    const queue = [start], previous = new Map([[start, null]]);
    while (queue.length) {
      const current = queue.shift();
      if (current === goal) break;
      for (const next of this.graph.get(current) || []) {
        if (!previous.has(next)) { previous.set(next, current); queue.push(next); }
      }
    }
    if (!previous.has(goal)) return [];
    const path = [];
    for (let at = goal; at; at = previous.get(at)) path.push(this.nodePositions.get(at));
    path.reverse();
    path.push({ x: toPosition.x, z: toPosition.z });
    return path;
  }
}
