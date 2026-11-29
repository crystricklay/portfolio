import { describe, expect, it } from 'vitest';
import { HIVE_SPACING } from '@/lib/apiary';
import { CELL_RADIUS, combCells, frameLiftPose, frameSize, framesInZ, liftedBounds } from './layout';

describe('combCells', () => {
  it('keeps every cell inside the rectangle and never overlaps', () => {
    const cells = combCells(0.9, 0.6);
    expect(cells.length).toBeGreaterThan(40);
    const w = Math.sqrt(3) * CELL_RADIUS;
    for (const [x, y] of cells) {
      expect(Math.abs(x) + w / 2).toBeLessThanOrEqual(0.45 + 1e-9);
      expect(Math.abs(y) + CELL_RADIUS).toBeLessThanOrEqual(0.3 + 1e-9);
    }
    for (let a = 0; a < cells.length; a++)
      for (let b = a + 1; b < cells.length; b++)
        expect(Math.hypot(cells[a][0] - cells[b][0], cells[a][1] - cells[b][1])).toBeGreaterThan(w - 1e-6);
  });

  it('returns no cells when the rectangle is smaller than one cell', () => {
    expect(combCells(0.05, 0.05)).toEqual([]);
    expect(combCells(1, 0.04)).toEqual([]);
    expect(combCells(0.04, 1)).toEqual([]);
  });

  it('uses a fixed cell size, so larger frames get more cells instead of stretched ones', () => {
    expect(combCells(1.2, 0.8).length).toBeGreaterThan(combCells(0.6, 0.4).length * 3);
  });
});

describe('frames', () => {
  it('fit inside the hex tier', () => {
    const r = 0.7;
    const f = frameSize(r, 1);
    const z = framesInZ(5, r);
    // Half-width of a pointy-x hexagon at depth z is r - |z|/tan(60°).
    for (const zi of z) expect(f.width / 2).toBeLessThan(r - Math.abs(zi) / Math.tan(Math.PI / 3));
  });

  it('lift above the hive top and stay clear of neighbouring hives', () => {
    const r = 0.7;
    const f = frameSize(r, 1.2);
    const top = 2;
    for (const n of [1, 2, 4, 5, 8]) {
      for (let i = 0; i < n; i++) {
        const p = frameLiftPose(i, n, f, top);
        expect(p.y - f.height / 2).toBeGreaterThan(top);
      }
      const b = liftedBounds(n, f, r, top);
      // A neighbour's glass starts at HIVE_SPACING - radius from this hive's centre.
      expect(b.maxX).toBeLessThan(HIVE_SPACING - 0.8);
    }
  });

  it('has no lifted extent without frames', () => {
    const b = liftedBounds(0, frameSize(0.7, 1), 0.7, 2);
    expect(b).toEqual({ minX: -0.7, maxX: 0.7, minY: 0, maxY: 2 });
  });
});
