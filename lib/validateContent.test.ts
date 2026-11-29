import { describe, expect, it } from 'vitest';
import { hives } from '@/content/hives';
import { skills } from '@/content/skills';
import { profile } from '@/content/profile';
import { validateContent } from './validateContent';
import { isYearMonth, monthIndex } from './dates';
import { hiveStart } from './hiveMetrics';

describe('content', () => {
  it('is valid', () => {
    expect(validateContent(hives, skills)).toEqual([]);
  });

  it('lists hives chronologically', () => {
    const starts = hives.map((h) => monthIndex(hiveStart(h)));
    expect([...starts].sort((a, b) => a - b)).toEqual(starts);
  });

  it('has a valid profile without private contact data', () => {
    expect(profile.certifications.every((c) => isYearMonth(c.date))).toBe(true);
    const serialized = JSON.stringify({ profile, hives });
    expect(serialized).not.toMatch(/\+47|Nordstranda|Telefon|phone/i);
  });

  it('detects broken content', () => {
    const errors = validateContent(
      [
        { slug: 'Bad Slug', type: 'company', name: 'A', summary: '', skills: ['ghost'], tiers: [{ title: 't', start: '2024-05', end: '2024-01', frames: [] }] },
        { slug: 'Bad Slug', type: 'company', name: 'B', summary: '', skills: [], tiers: [] },
      ],
      [{ id: 'unused', name: 'U', category: 'tool' }],
    );
    expect(errors.join('\n')).toMatch(/URL-safe/);
    expect(errors.join('\n')).toMatch(/duplicate slug/);
    expect(errors.join('\n')).toMatch(/unknown skill "ghost"/);
    expect(errors.join('\n')).toMatch(/ends before it starts/);
    expect(errors.join('\n')).toMatch(/at least one frame/);
    expect(errors.join('\n')).toMatch(/at least one tier/);
    expect(errors.join('\n')).toMatch(/"unused" is not used/);
  });
});
