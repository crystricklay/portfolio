import { mulberry32 } from './apiary';

export interface GroundTrailOptions {
  /** Height above the ground, enough to avoid z-fighting. */
  height?: number;
  /** Maximum sideways offset from the straight path. */
  amplitude?: number;
  /** Distance between two crests on the same side. */
  wavelength?: number;
  /** Sampling distance between points. */
  step?: number;
  /** Selects the phase and wavelength jitter, so neighbouring trails do not wave in lockstep. */
  seed?: number;
}

/**
 * A meandering path lying on the ground from `from` to `to` (both `[x, z]`). The sideways offset is a
 * sine wave tapered to zero at both ends, so the trail leaves the hive and reaches the flower head-on.
 */
export function groundTrail(
  from: readonly [number, number],
  to: readonly [number, number],
  { height = 0.02, amplitude = 0.16, wavelength = 1.6, step = 0.08, seed = 1 }: GroundTrailOptions = {},
): [number, number, number][] {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const length = Math.hypot(dx, dz);
  if (length === 0) return [[from[0], height, from[1]], [to[0], height, to[1]]];

  const rand = mulberry32(seed);
  const phase = rand() * Math.PI * 2;
  const waves = length / (wavelength * (0.85 + rand() * 0.3));
  // Unit normal on the ground plane, to the left of the direction of travel.
  const nx = -dz / length;
  const nz = dx / length;
  const segments = Math.max(1, Math.ceil(length / step));

  return Array.from({ length: segments + 1 }, (_, i) => {
    const t = i / segments;
    if (i === 0) return [from[0], height, from[1]];
    if (i === segments) return [to[0], height, to[1]];
    const offset = amplitude * Math.sin(t * Math.PI) * Math.sin(phase + t * waves * Math.PI * 2);
    return [from[0] + dx * t + nx * offset, height, from[1] + dz * t + nz * offset];
  });
}
