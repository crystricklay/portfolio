import { describe, expect, it } from 'vitest';
import { scatterGrass, type GrassClearing } from './grass';

const clearings: GrassClearing[] = [
  { x: 0, z: 0, radius: 1, fade: 1.5 },
  { x: 6, z: 2, radius: 0.3, fade: 0.4 },
];

describe('scatterGrass', () => {
  const blades = scatterGrass({ count: 4000, radius: 20, clearings, seed: 11 });

  it('is deterministic for a seed', () => {
    expect(scatterGrass({ count: 300, radius: 20, clearings, seed: 11 })).toEqual(scatterGrass({ count: 300, radius: 20, clearings, seed: 11 }));
    expect(scatterGrass({ count: 300, radius: 20, clearings, seed: 12 })).not.toEqual(scatterGrass({ count: 300, radius: 20, clearings, seed: 11 }));
  });

  it('stays inside the meadow radius', () => {
    expect(blades.every((b) => Math.hypot(b.x, b.z) <= 20)).toBe(true);
  });

  it('keeps clearings free and shortens grass at their edge', () => {
    for (const c of clearings) {
      const near = blades.filter((b) => Math.hypot(b.x - c.x, b.z - c.z) < c.radius);
      expect(near).toHaveLength(0);
    }
    const edge = blades.filter((b) => {
      const d = Math.hypot(b.x, b.z);
      return d > 1 && d < 1.4;
    });
    const open = blades.filter((b) => Math.hypot(b.x, b.z) > 4);
    const mean = (xs: number[]) => xs.reduce((a, v) => a + v, 0) / xs.length;
    expect(edge.length).toBeGreaterThan(0);
    expect(mean(edge.map((b) => b.height))).toBeLessThan(mean(open.map((b) => b.height)) * 0.7);
  });

  it('keeps blade sizes and tints in range', () => {
    for (const b of blades) {
      expect(b.height).toBeGreaterThan(0);
      expect(b.height).toBeLessThanOrEqual(0.17);
      expect(b.width).toBeGreaterThan(0);
      expect(b.tint).toBeGreaterThanOrEqual(0);
      expect(b.tint).toBeLessThanOrEqual(1);
    }
  });

  it('returns at most the requested count', () => {
    expect(blades.length).toBeLessThanOrEqual(4000);
    expect(blades.length).toBeGreaterThan(2500);
  });

  it('thins out towards the rim instead of ending in a hard edge', () => {
    const density = (from: number, to: number) =>
      blades.filter((b) => {
        const d = Math.hypot(b.x, b.z);
        return d >= from && d < to;
      }).length / (Math.PI * (to * to - from * from));
    expect(density(18, 20)).toBeLessThan(density(6, 10) * 0.2);
    expect(density(12, 14)).toBeGreaterThan(density(18, 20));
  });
});
