import type { Hive, Skill } from '@/content/types';
import { isYearMonth, monthIndex } from './dates';

/** Returns a list of human-readable problems; empty means valid. */
export function validateContent(hives: readonly Hive[], skills: readonly Skill[]): string[] {
  const errors: string[] = [];
  const skillIds = new Set<string>();
  for (const s of skills) {
    if (skillIds.has(s.id)) errors.push(`Duplicate skill id "${s.id}"`);
    skillIds.add(s.id);
  }

  const slugs = new Set<string>();
  const usedSkills = new Set<string>();
  for (const h of hives) {
    const where = `hive "${h.slug}"`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(h.slug)) errors.push(`${where}: slug is not URL-safe`);
    if (slugs.has(h.slug)) errors.push(`${where}: duplicate slug`);
    slugs.add(h.slug);
    if (h.monogram !== undefined && (h.monogram.length < 1 || h.monogram.length > 3))
      errors.push(`${where}: monogram must be 1–3 characters`);
    if (h.tiers.length === 0) errors.push(`${where}: needs at least one tier`);

    let prevStart = -Infinity;
    h.tiers.forEach((t, i) => {
      const tw = `${where} tier ${i}`;
      if (!isYearMonth(t.start)) {
        errors.push(`${tw}: invalid start "${t.start}"`);
        return;
      }
      if (t.end !== undefined && !isYearMonth(t.end)) {
        errors.push(`${tw}: invalid end "${t.end}"`);
        return;
      }
      if (t.end && monthIndex(t.end) < monthIndex(t.start)) errors.push(`${tw}: ends before it starts`);
      if (monthIndex(t.start) < prevStart) errors.push(`${tw}: tiers must be chronological`);
      prevStart = monthIndex(t.start);
      if (t.frames.length === 0) errors.push(`${tw}: needs at least one frame`);
    });

    for (const id of h.skills) {
      if (!skillIds.has(id)) errors.push(`${where}: unknown skill "${id}"`);
      usedSkills.add(id);
    }
  }

  for (const id of skillIds) if (!usedSkills.has(id)) errors.push(`Skill "${id}" is not used by any hive`);
  return errors;
}
