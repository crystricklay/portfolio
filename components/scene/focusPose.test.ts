import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { apiary } from '@/lib/content';
import { focusPose } from './focusPose';

function project(viewport: { width: number; height: number }, slug: string) {
  const model = apiary.find((h) => h.hive.slug === slug)!;
  const frames = model.hive.tiers[model.hive.tiers.length - 1].frames.length;
  const pose = focusPose(model, frames, viewport, 38);
  const cam = new PerspectiveCamera(38, viewport.width / viewport.height, 0.1, 200);
  cam.position.copy(pose.position);
  cam.lookAt(pose.target);
  cam.updateMatrixWorld();
  const right = new Vector3(Math.cos(model.facing), 0, -Math.sin(model.facing));
  const base = new Vector3(...model.position);
  const frameWidth = 2 * model.radius * Math.cos(Math.PI / 6) * 0.8;
  const fanEnd = model.radius + 0.35 + frameWidth + (frames - 1) * frameWidth * 0.66;
  const pts = [-model.radius, fanEnd].flatMap((x) => [0, model.height].map((y) => base.clone().addScaledVector(right, x).setY(y).project(cam)));
  return pts;
}

describe('focusPose', () => {
  it.each(['onereach', 'veni', 'khnure'])('keeps %s and its frames left of the desktop panel', (slug) => {
    for (const p of project({ width: 1440, height: 900 }, slug)) {
      expect(p.x).toBeGreaterThan(-1);
      expect(p.x).toBeLessThan(0.3); // panel covers roughly the right third
      expect(Math.abs(p.y)).toBeLessThan(1);
    }
  });

  it.each(['onereach', 'veni', 'khnure'])('keeps %s inside the upper part of a phone screen', (slug) => {
    for (const p of project({ width: 390, height: 844 }, slug)) {
      expect(Math.abs(p.x)).toBeLessThan(1);
      expect(p.y).toBeGreaterThan(0); // above the bottom sheet
      expect(p.y).toBeLessThan(1);
    }
  });
});
