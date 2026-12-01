import { describe, expect, it } from 'vitest';
import { groundTrail } from './trails';

const from: [number, number] = [0.9, 0.4];
const to: [number, number] = [-8.5, 6.2];

function lateral(points: [number, number, number][], a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  return points.map(([x, , z]) => ((x - a[0]) * -dz + (z - a[1]) * dx) / length);
}

describe('groundTrail', () => {
  it('starts and ends exactly at the given points, on the ground', () => {
    const points = groundTrail(from, to, { height: 0.02, seed: 3 });
    expect(points[0]).toEqual([from[0], 0.02, from[1]]);
    expect(points.at(-1)).toEqual([to[0], 0.02, to[1]]);
    expect(points.every(([, y]) => y === 0.02)).toBe(true);
  });

  it('meanders sideways within the amplitude and settles at both ends', () => {
    const amplitude = 0.18;
    const points = groundTrail(from, to, { amplitude, seed: 3 });
    const offsets = lateral(points, from, to);
    expect(Math.max(...offsets.map(Math.abs))).toBeLessThanOrEqual(amplitude + 1e-9);
    expect(Math.max(...offsets.map(Math.abs))).toBeGreaterThan(amplitude * 0.5);
    expect(Math.abs(offsets[1])).toBeLessThan(amplitude * 0.5);
    expect(Math.abs(offsets.at(-2)!)).toBeLessThan(amplitude * 0.5);
    // It actually waves: the offset changes sign along the way.
    expect(offsets.some((o) => o > 0.02) && offsets.some((o) => o < -0.02)).toBe(true);
  });

  it('samples densely enough for a smooth line', () => {
    const points = groundTrail(from, to, { step: 0.1 });
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    expect(points.length).toBeGreaterThanOrEqual(Math.ceil(length / 0.1) + 1);
  });

  it('is deterministic per seed and differs between seeds', () => {
    expect(groundTrail(from, to, { seed: 5 })).toEqual(groundTrail(from, to, { seed: 5 }));
    expect(groundTrail(from, to, { seed: 5 })).not.toEqual(groundTrail(from, to, { seed: 6 }));
  });

  it('handles coincident endpoints', () => {
    expect(groundTrail([1, 1], [1, 1])).toEqual([[1, 0.02, 1], [1, 0.02, 1]]);
  });
});
