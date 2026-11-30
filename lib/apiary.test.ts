import { describe, expect, it } from 'vitest';
import { hives } from '@/content/hives';
import { skills } from '@/content/skills';
import { HIVE_SPACING, MEADOW, buildApiary, buildMeadow } from './apiary';

describe('apiary model', () => {
  const apiary = buildApiary(hives, '2026-11');

  it('puts the oldest hive in the centre and keeps hives apart', () => {
    expect(apiary[0].position).toEqual([0, 0, 0]);
    for (const a of apiary)
      for (const b of apiary)
        if (a !== b) expect(Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2])).toBeGreaterThan(HIVE_SPACING * 0.99);
  });

  it('marks ongoing entries as current and makes tier heights add up', () => {
    expect(apiary.filter((h) => h.current).map((h) => h.hive.slug).sort()).toEqual(['kpi', 'veni']);
    expect(apiary.filter((h) => h.currentWorkplace).map((h) => h.hive.slug)).toEqual(['veni']);
    for (const h of apiary) expect(h.tierHeights.reduce((a, b) => a + b, 0)).toBeCloseTo(h.height);
  });

  it('places every skill on the meadow ring, deterministically', () => {
    const meadow = buildMeadow(skills, hives);
    expect(meadow).toHaveLength(skills.length);
    for (const f of meadow) {
      const r = Math.hypot(f.position[0], f.position[2]);
      expect(r).toBeGreaterThanOrEqual(MEADOW.innerRadius - 1e-9);
      expect(r).toBeLessThanOrEqual(MEADOW.outerRadius + 1e-9);
      expect(f.hiveSlugs.length).toBeGreaterThan(0);
    }
    expect(buildMeadow(skills, hives)).toEqual(meadow);
  });
});
