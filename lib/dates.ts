import type { YearMonth } from '@/content/types';

const YM_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface ParsedYM {
  year: number;
  /** 1–12 */
  month: number;
}

export function isYearMonth(value: string): value is YearMonth {
  return YM_RE.test(value);
}

export function parseYearMonth(value: string): ParsedYM {
  const m = YM_RE.exec(value);
  if (!m) throw new Error(`Invalid YYYY-MM date: "${value}"`);
  return { year: Number(m[1]), month: Number(m[2]) };
}

/** Month index since year 0 — convenient for comparisons and differences. */
export function monthIndex(value: string): number {
  const { year, month } = parseYearMonth(value);
  return year * 12 + (month - 1);
}

export function toYearMonth(date: Date): YearMonth {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}` as YearMonth;
}

/**
 * Inclusive month count between two YYYY-MM values (Sep → Sep = 1 month).
 * `end` undefined means ongoing and resolves to `now`.
 */
export function monthsBetween(start: string, end: string | undefined, now: string): number {
  const s = monthIndex(start);
  const e = monthIndex(end ?? now);
  return Math.max(1, e - s + 1);
}

export function formatYearMonth(value: string): string {
  const { year, month } = parseYearMonth(value);
  return `${MONTHS[month - 1]} ${year}`;
}

export function formatPeriod(start: string, end?: string): string {
  return `${formatYearMonth(start)} – ${end ? formatYearMonth(end) : 'Present'}`;
}

export function formatDuration(months: number): string {
  const y = Math.floor(months / 12);
  const m = months % 12;
  const parts: string[] = [];
  if (y) parts.push(`${y} yr${y > 1 ? 's' : ''}`);
  if (m || !y) parts.push(`${m} mo${m === 1 ? '' : 's'}`);
  return parts.join(' ');
}
