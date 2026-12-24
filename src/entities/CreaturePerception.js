export function isWithinFieldOfView(position, facing, target, fovDegrees = 110) {
  const dx = target.x - position.x;
  const dz = target.z - position.z;
  const distance = Math.hypot(dx, dz);
  if (distance < 1e-6) return true;

  const facingLength = Math.hypot(facing.x, facing.z);
  if (facingLength < 1e-6) return true;

  const dot = (dx / distance) * (facing.x / facingLength) +
    (dz / distance) * (facing.z / facingLength);
  return dot >= Math.cos((fovDegrees * Math.PI / 180) / 2);
}
