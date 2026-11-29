import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { apiary } from '@/lib/content';
import { focusPose } from './focusPose';
import { frameSize, hiveTop, liftedBounds } from './layout';

function project(viewport: { width: number; height: number }, slug: string) {
  const model = apiary.find((h) => h.hive.slug === slug)!;
  const tier = model.hive.tiers.length - 1;
  const frames = { count: model.hive.tiers[tier].frames.length, size: frameSize(model.radius, model.tierHeights[tier]) };
  const pose = focusPose(model, frames, viewport, 30);
  const cam = new PerspectiveCamera(30, viewport.width / viewport.height, 0.1, 200);
  cam.position.copy(pose.position);
  cam.lookAt(pose.target);
  cam.updateMatrixWorld();
  const b = liftedBounds(frames.count, frames.size, model.radius * 1.16, hiveTop(model.tierHeights));
  const right = new Vector3(Math.cos(model.facing), 0, -Math.sin(model.facing));
  const base = new Vector3(...model.position);
  const corners = [b.minX, b.maxX].flatMap((x) => [b.minY, b.maxY].map((y) => base.clone().addScaledVector(right, x).setY(y).project(cam)));
  return { corners, distance: pose.position.distanceTo(pose.target) };
}

const SLUGS = ['onereach', 'veni', 'khnure', 'vanylven'];

describe('focusPose', () => {
  it.each(SLUGS)('keeps %s and its lifted frames left of the desktop panel', (slug) => {
    const { corners } = project({ width: 1440, height: 900 }, slug);
    for (const p of corners) {
      expect(p.x).toBeGreaterThan(-0.95);
      expect(p.x).toBeLessThan(0.25);
      expect(Math.abs(p.y)).toBeLessThan(0.92);
    }
  });

  it.each(SLUGS)('keeps %s inside the upper band of a phone screen', (slug) => {
    const { corners } = project({ width: 390, height: 844 }, slug);
    for (const p of corners) {
      expect(Math.abs(p.x)).toBeLessThan(0.95);
      expect(p.y).toBeGreaterThan(0.05); // above the bottom sheet
      expect(p.y).toBeLessThan(0.92); // below the header
    }
  });

  it('never comes closer than 5 units', () => {
    for (const slug of SLUGS) expect(project({ width: 1440, height: 900 }, slug).distance).toBeGreaterThanOrEqual(5);
  });
});

describe('focusPose on other viewports', () => {
  it.each([
    ['landscape phone', { width: 844, height: 390 }],
    ['tablet portrait', { width: 768, height: 1024 }],
    ['small laptop', { width: 1024, height: 640 }],
  ])('keeps every hive inside the free area on a %s', (_, viewport) => {
    for (const slug of SLUGS) {
      for (const p of project(viewport, slug).corners) {
        expect(p.x).toBeGreaterThan(-1);
        expect(p.x).toBeLessThan(0.35); // the side panel covers the right of the view
        expect(Math.abs(p.y)).toBeLessThan(1);
      }
    }
  });
});
