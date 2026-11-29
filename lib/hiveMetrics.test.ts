import { describe, expect, it } from 'vitest';
import type { Hive } from '@/content/types';
import { HIVE_HEIGHT, MIN_TIER_SHARE, hiveEnd, hiveHeight, hiveMonths, hiveStart, isCurrent, monogramFor, tierHeights } from './hiveMetrics';

const hive = (tiers: Hive['tiers']): Hive => ({ slug: 'x', type: 'company', name: 'Example Corp', summary: '', tiers, skills: [] });

describe('hiveMetrics', () => {
  it('derives span and current status from tiers', () => {
    const h = hive([
      { title: 'a', start: '2018-09', end: '2022-07', frames: ['x'] },
      { title: 'b', start: '2021-09', end: '2022-01', frames: ['x'] },
    ]);
    expect(hiveStart(h)).toBe('2018-09');
    expect(hiveEnd(h)).toBe('2022-07');
    expect(isCurrent(h)).toBe(false);
    expect(hiveMonths(h, '2030-01')).toBe(47);
    expect(isCurrent(hive([{ title: 'a', start: '2026-09', frames: ['x'] }]))).toBe(true);
  });

  it('clamps height', () => {
    expect(hiveHeight(1)).toBe(HIVE_HEIGHT.min);
    expect(hiveHeight(1000)).toBe(HIVE_HEIGHT.max);
    expect(hiveHeight(20)).toBeGreaterThan(hiveHeight(10));
  });

  it('splits tier heights proportionally with a floor, summing to total', () => {
    const h = hive([
      { title: 'long', start: '2018-01', end: '2021-12', frames: ['x'] },
      { title: 'short', start: '2021-09', end: '2021-09', frames: ['x'] },
    ]);
    const parts = tierHeights(h, 4, '2030-01');
    expect(parts.reduce((a, b) => a + b, 0)).toBeCloseTo(4);
    expect(parts[1] / 4).toBeGreaterThanOrEqual(MIN_TIER_SHARE * 0.8);
    expect(parts[0]).toBeGreaterThan(parts[1]);
  });

  it('builds monograms', () => {
    expect(monogramFor({ name: 'Vanylven kommune' })).toBe('VK');
    expect(monogramFor({ name: 'OneReach.ai' })).toBe('OA');
    expect(monogramFor({ name: 'x', monogram: 'kpi' })).toBe('KPI');
  });
});
