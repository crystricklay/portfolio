import type { Hive } from '@/content/types';
import { monthIndex, monthsBetween } from './dates';

export const HIVE_HEIGHT = {
  min: 1.2,
  max: 3.5,
  /** Each active month after the first adds this much height, up to the maximum. */
  perMonth: 0.045,
} as const;

/** Minimum share of the tower a tier gets, so short tiers stay readable. */
export const MIN_TIER_SHARE = 0.22;

export function hiveStart(hive: Hive): string {
  return hive.tiers.reduce((min, t) => (monthIndex(t.start) < monthIndex(min) ? t.start : min), hive.tiers[0].start);
}

/** `undefined` when any tier is ongoing. */
export function hiveEnd(hive: Hive): string | undefined {
  let latest: string | undefined = hive.tiers[0].end;
  for (const t of hive.tiers) {
    if (!t.end) return undefined;
    if (!latest || monthIndex(t.end) > monthIndex(latest)) latest = t.end;
  }
  return latest;
}

export function isCurrent(hive: Hive): boolean {
  return hiveEnd(hive) === undefined;
}

export function isCurrentWorkplace(hive: Hive, now: string): boolean {
  if (hive.type !== 'company') return false;
  const month = monthIndex(now);
  return hive.tiers.some(({ start, end }) => end === undefined && monthIndex(start) <= month);
}

export function hiveMonths(hive: Hive, now: string): number {
  const periods = hive.tiers.map(({ start, end }) => {
    const first = monthIndex(start);
    return { first, last: Math.max(first, monthIndex(end ?? now)) };
  }).sort((a, b) => a.first - b.first);

  let months = 0;
  let coveredUntil = -Infinity;
  for (const { first, last } of periods) {
    months += Math.max(0, last - Math.max(first, coveredUntil + 1) + 1);
    coveredUntil = Math.max(coveredUntil, last);
  }
  return months;
}

export function hiveHeight(months: number): number {
  const h = HIVE_HEIGHT.min + Math.max(0, months - 1) * HIVE_HEIGHT.perMonth;
  return Math.min(HIVE_HEIGHT.max, h);
}

/**
 * Splits `total` height across tiers proportionally to tier duration, with a floor
 * of MIN_TIER_SHARE (renormalised so the shares still sum to `total`).
 */
export function tierHeights(hive: Hive, total: number, now: string): number[] {
  const months = hive.tiers.map((t) => monthsBetween(t.start, t.end, now));
  const sum = months.reduce((a, b) => a + b, 0);
  const raw = months.map((m) => Math.max(MIN_TIER_SHARE, m / sum));
  const rawSum = raw.reduce((a, b) => a + b, 0);
  return raw.map((share) => (share / rawSum) * total);
}

export function monogramFor(hive: Pick<Hive, 'name' | 'monogram'>): string {
  if (hive.monogram) return hive.monogram.slice(0, 3).toUpperCase();
  const words = hive.name.replace(/[^\p{L}\p{N}\s]/gu, ' ').split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}
