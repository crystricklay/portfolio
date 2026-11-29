import { describe, expect, it } from 'vitest';
import { axialToWorld, hexSpiral, layoutOnHexGrid } from './hexLayout';

const take = (n: number) => {
  const out = [];
  const it = hexSpiral();
  for (let i = 0; i < n; i++) out.push(it.next().value);
  return out;
};

describe('hexLayout', () => {
  it('spirals out from the center with unique cells, ring by ring', () => {
    const cells = take(19);
    expect(cells[0]).toEqual({ q: 0, r: 0 });
    expect(new Set(cells.map((c) => `${c!.q},${c!.r}`)).size).toBe(19);
    const dist = (c: { q: number; r: number }) => (Math.abs(c.q) + Math.abs(c.r) + Math.abs(-c.q - c.r)) / 2;
    expect(cells.slice(1, 7).every((c) => dist(c!) === 1)).toBe(true);
    expect(cells.slice(7, 19).every((c) => dist(c!) === 2)).toBe(true);
  });

  it('keeps overrides and fills the rest without collisions', () => {
    const cells = layoutOnHexGrid([{}, { position: { q: 0, r: 0 } }, {}]);
    expect(cells[1]).toEqual({ q: 0, r: 0 });
    expect(cells[0]).not.toEqual({ q: 0, r: 0 });
    expect(cells[2]).not.toEqual(cells[0]);
  });

  it('rejects duplicate overrides', () => {
    expect(() => layoutOnHexGrid([{ position: { q: 1, r: 0 } }, { position: { q: 1, r: 0 } }])).toThrow();
  });

  it('places neighbours exactly `spacing` apart', () => {
    const [x1, z1] = axialToWorld({ q: 0, r: 0 }, 3);
    for (const n of take(7).slice(1)) {
      const [x2, z2] = axialToWorld(n!, 3);
      expect(Math.hypot(x2 - x1, z2 - z1)).toBeCloseTo(3);
    }
  });
});
