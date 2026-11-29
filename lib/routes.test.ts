import { describe, expect, it } from 'vitest';
import { hiveSlugFromPath, isListPath, routes } from './routes';

describe('routes', () => {
  it('round-trips hive slugs', () => {
    expect(hiveSlugFromPath(routes.hive('veni'))).toBe('veni');
    expect(hiveSlugFromPath('/hives/veni')).toBe('veni');
    expect(hiveSlugFromPath('/')).toBeNull();
    expect(hiveSlugFromPath('/hives/')).toBeNull();
    expect(hiveSlugFromPath(null)).toBeNull();
  });

  it('detects the list route', () => {
    expect(isListPath('/list/')).toBe(true);
    expect(isListPath('/')).toBe(false);
  });
});
