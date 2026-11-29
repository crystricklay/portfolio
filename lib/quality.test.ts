import { describe, expect, it } from 'vitest';
import { classifyRenderer, downgrade, parseQualityOverride, parseShotMode } from './quality';

describe('quality', () => {
  it('parses overrides', () => {
    expect(parseQualityOverride('?quality=low')).toBe('low');
    expect(parseQualityOverride('?quality=ultra')).toBeNull();
    expect(parseQualityOverride('')).toBeNull();
  });

  it('parses shot mode', () => {
    expect(parseShotMode('?shot=1&quality=high')).toBe(true);
    expect(parseShotMode('?shot=0')).toBe(false);
    expect(parseShotMode('')).toBe(false);
  });

  it('classifies renderers', () => {
    expect(classifyRenderer('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))', false)).toBe('low');
    expect(classifyRenderer('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)', false)).toBe('high');
    expect(classifyRenderer('Apple GPU', true)).toBe('medium');
    expect(classifyRenderer(null, false)).toBe('high');
  });

  it('never downgrades below medium at runtime', () => {
    expect(downgrade('high')).toBe('medium');
    expect(downgrade('medium')).toBe('medium');
  });
});
