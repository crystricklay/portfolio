import { describe, expect, it } from 'vitest';
import { formatDuration, formatPeriod, isYearMonth, monthsBetween, parseYearMonth, toYearMonth } from './dates';

describe('dates', () => {
  it('validates YYYY-MM', () => {
    expect(isYearMonth('2024-09')).toBe(true);
    expect(isYearMonth('2024-13')).toBe(false);
    expect(isYearMonth('2024-9')).toBe(false);
    expect(() => parseYearMonth('nope')).toThrow(/Invalid/);
  });

  it('counts months inclusively and resolves ongoing to now', () => {
    expect(monthsBetween('2023-09', '2023-09', '2030-01')).toBe(1);
    expect(monthsBetween('2023-09', '2024-09', '2030-01')).toBe(13);
    expect(monthsBetween('2026-09', undefined, '2026-11')).toBe(3);
  });

  it('formats periods and durations', () => {
    expect(formatPeriod('2022-06', '2023-06')).toBe('Jun 2022 – Jun 2023');
    expect(formatPeriod('2026-09')).toBe('Sep 2026 – Present');
    expect(formatDuration(1)).toBe('1 mo');
    expect(formatDuration(12)).toBe('1 yr');
    expect(formatDuration(19)).toBe('1 yr 7 mos');
    expect(formatDuration(26)).toBe('2 yrs 2 mos');
  });

  it('converts a Date to UTC year-month', () => {
    expect(toYearMonth(new Date(Date.UTC(2026, 10, 29)))).toBe('2026-11');
  });
});
