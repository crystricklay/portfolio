export interface GroundTrailOptions {
  /** Height above the ground, enough to avoid z-fighting. */
  height?: number;
  /** Largest sideways offset from the straight path. */
  bend?: number;
  /** `s`: one long S-sweep that crosses the straight line once. `c`: a single long arc. */
  shape?: 's' | 'c';
  /** Which side the trail swings to first: 1 = left of the direction of travel, -1 = right. */
  side?: 1 | -1;
  /** Sampling distance between points. */
  step?: number;
}

/**
 * A light trail inlaid in the ground from `from` to `to` (both `[x, z]`): a single long S-sweep or arc,
 * like LED strips set into paving, never a wiggle. The offset is zero at both ends.
 */
export function groundTrail(
  from: readonly [number, number],
  to: readonly [number, number],
  { height = 0.02, bend = 0.9, shape = 's', side = 1, step = 0.08 }: GroundTrailOptions = {},
): [number, number, number][] {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  if (length === 0) return [[from[0], height, from[1]], [to[0], height, to[1]]];

  // Unit normal on the ground plane, to the left of the direction of travel.
  const nx = -dz / length;
  const nz = dx / length;
  const segments = Math.max(1, Math.ceil(length / step));
  const wave = shape === 's' ? (t: number) => Math.sin(t * Math.PI * 2) : (t: number) => Math.sin(t * Math.PI);

  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    if (i === 0) return [from[0], height, from[1]];
    if (i === segments) return [to[0], height, to[1]];
    const offset = side * bend * wave(t);
    return [from[0] + dx * t + nx * offset, height, from[1] + dz * t + nz * offset];
  });
}
