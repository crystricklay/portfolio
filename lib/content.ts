import { hives } from '@/content/hives';
import { profile } from '@/content/profile';
import { skills } from '@/content/skills';
import type { Hive, Skill } from '@/content/types';
import { buildApiary, buildMeadow } from './apiary';
import { toYearMonth } from './dates';

/**
 * Month used to resolve "Present" for ongoing entries. Inlined at build time (next.config `env`),
 * so server HTML and client bundles agree; the deploy workflow rebuilds monthly to keep it fresh.
 */
export const BUILD_MONTH = process.env.NEXT_PUBLIC_BUILD_MONTH ?? toYearMonth(new Date());

export { hives, profile, skills };

export const apiary = buildApiary(hives, BUILD_MONTH);
export const meadow = buildMeadow(skills, hives);

const hiveMap = new Map(hives.map((h) => [h.slug, h]));
const skillMap = new Map(skills.map((s) => [s.id, s]));

export function getHive(slug: string): Hive | undefined {
  return hiveMap.get(slug);
}

export function getSkill(id: string): Skill | undefined {
  return skillMap.get(id);
}

export function neighbours(slug: string): { prev: Hive | null; next: Hive | null } {
  const i = hives.findIndex((h) => h.slug === slug);
  return { prev: i > 0 ? hives[i - 1] : null, next: i >= 0 && i < hives.length - 1 ? hives[i + 1] : null };
}

export const HIVE_TYPE_LABEL: Record<Hive['type'], string> = {
  company: 'Company',
  university: 'University',
  project: 'Project',
};
