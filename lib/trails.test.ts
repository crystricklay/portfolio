import { describe, expect, it } from 'vitest';
import { groundTrail, type GroundTrailOptions } from './trails';

const from: [number, number] = [0.9, 0.4];
const to: [number, number] = [-8.5, 6.2];

function lateral(points: [number, number, number][], a: [number, number], b: [number, number]) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const length = Math.hypot(dx, dz);
  return points.map(([x, , z]) => ((x - a[0]) * -dz + (z - a[1]) * dx) / length);
}

/** Largest change of direction between two consecutive segments, in degrees. */
function sharpestTurn(points: [number, number, number][]) {
  let worst = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const a = Math.atan2(points[i][2] - points[i - 1][2], points[i][0] - points[i - 1][0]);
    const b = Math.atan2(points[i + 1][2] - points[i][2], points[i + 1][0] - points[i][0]);
    let d = Math.abs(b - a);
    if (d > Math.PI) d = 2 * Math.PI - d;
    worst = Math.max(worst, (d * 180) / Math.PI);
  }
  return worst;
}

const signChanges = (xs: number[]) => xs.slice(1).filter((x, i) => Math.sign(x) !== Math.sign(xs[i]) && Math.abs(x) > 1e-6 && Math.abs(xs[i]) > 1e-6).length;

describe('groundTrail', () => {
  it('starts and ends exactly at the given points, on the ground', () => {
    const points = groundTrail(from, to, { height: 0.02 });
    expect(points[0]).toEqual([from[0], 0.02, from[1]]);
    expect(points.at(-1)).toEqual([to[0], 0.02, to[1]]);
    expect(points.every(([, y]) => y === 0.02)).toBe(true);
  });

  it.each<GroundTrailOptions['shape']>(['s', 'c'])('bends up to, and not beyond, the requested offset (%s)', (shape) => {
    const offsets = lateral(groundTrail(from, to, { bend: 1.2, shape }), from, to).map(Math.abs);
    expect(Math.max(...offsets)).toBeLessThanOrEqual(1.2 + 1e-9);
    expect(Math.max(...offsets)).toBeGreaterThan(1.2 * 0.95);
  });

  it.each<GroundTrailOptions['shape']>(['s', 'c'])('turns in long, smooth sweeps, never in curls (%s)', (shape) => {
    expect(sharpestTurn(groundTrail(from, to, { bend: 1.2, shape, step: 0.08 }))).toBeLessThan(2.5);
  });

  it('draws an S-curve as one crossing and a C-curve as one arc', () => {
    expect(signChanges(lateral(groundTrail(from, to, { shape: 's' }), from, to))).toBe(1);
    expect(signChanges(lateral(groundTrail(from, to, { shape: 'c' }), from, to))).toBe(0);
  });

  it('bends towards the requested side', () => {
    const left = lateral(groundTrail(from, to, { shape: 'c', side: 1 }), from, to);
    const right = lateral(groundTrail(from, to, { shape: 'c', side: -1 }), from, to);
    expect(Math.max(...left)).toBeGreaterThan(0);
    expect(Math.min(...right)).toBeLessThan(0);
  });

  it('samples densely enough for a smooth line', () => {
    const points = groundTrail(from, to, { step: 0.1 });
    expect(points.length).toBeGreaterThanOrEqual(Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 0.1) + 1);
  });

  it('handles coincident endpoints', () => {
    expect(groundTrail([1, 1], [1, 1])).toEqual([[1, 0.02, 1], [1, 0.02, 1]]);
  });
});
