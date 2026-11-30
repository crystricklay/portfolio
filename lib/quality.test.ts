import { describe, expect, it } from 'vitest';
import { classifyRenderer, dprForFactor, initialDprGovernor, nextDprGovernor, parseQualityOverride, parseShotMode } from './quality';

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

  describe('dprForFactor', () => {
    it('uses the full tier ceiling with headroom', () => {
      expect(dprForFactor('high', 1, 2)).toBe(2);
      expect(dprForFactor('medium', 1, 3)).toBe(1.5);
    });

    it('never renders above the device pixel ratio', () => {
      expect(dprForFactor('high', 1, 1)).toBe(1);
      expect(dprForFactor('high', 1, 1.25)).toBe(1.25);
    });

    it('scales down towards 1 under load, in quarter steps', () => {
      expect(dprForFactor('high', 0, 2)).toBe(1);
      expect(dprForFactor('high', 0.5, 2)).toBe(1.5);
      expect(dprForFactor('high', 0.6, 2)).toBe(1.5);
      expect(dprForFactor('high', 0.9, 2)).toBe(2);
    });

    it('clamps out-of-range factors', () => {
      expect(dprForFactor('high', -1, 2)).toBe(1);
      expect(dprForFactor('high', 3, 2)).toBe(2);
    });
  });
});

describe('nextDprGovernor', () => {
  const start = initialDprGovernor();
  const window = (fps: number, longestFrameMs = 1000 / fps) => ({ fps, longestFrameMs });
  const run = (samples: { fps: number; longestFrameMs: number }[], from = start) => samples.reduce(nextDprGovernor, from);

  it('starts at full resolution', () => {
    expect(start.factor).toBe(1);
  });

  it('ignores a single slow window, such as a camera move', () => {
    expect(run([window(120), window(30), window(120)]).factor).toBe(1);
  });

  it('steps down after two slow windows in a row', () => {
    expect(run([window(120), window(30), window(30)]).factor).toBe(0.75);
    expect(run([window(60), window(25), window(25), window(25), window(25)]).factor).toBe(0.5);
  });

  it('ignores windows with a long stall (shader compile, tab switch)', () => {
    expect(run([window(120), window(20, 400), window(20, 400), window(20, 400)]).factor).toBe(1);
  });

  it('uses a higher bar on high refresh rate displays', () => {
    // 55 fps is fine on a 60 Hz panel but slow on a 120 Hz one.
    expect(run([window(60), window(55), window(55)]).factor).toBe(1);
    expect(run([window(120), window(45), window(45)]).factor).toBe(0.75);
  });

  it('recovers slowly, only after sustained headroom', () => {
    const low = run([window(120), window(30), window(30), window(30), window(30)]);
    expect(low.factor).toBe(0.5);
    expect(run([window(115), window(115), window(115)], low).factor).toBe(0.5);
    expect(run([window(115), window(115), window(115), window(115)], low).factor).toBe(0.75);
  });

  it('never leaves the 0..1 range', () => {
    const slow = Array.from({ length: 20 }, () => window(10));
    expect(run(slow).factor).toBe(0);
    expect(run(Array.from({ length: 20 }, () => window(120))).factor).toBe(1);
  });
});
