import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { apiary } from '@/lib/content';
import { fogRange, overviewPose, overviewStage } from './overviewPose';
import { PLINTH_SCALE, hiveCapHeight, hiveTop } from './layout';

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
  { width: 1024, height: 640 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
  { width: 844, height: 390 },
];

function projected(viewport: { width: number; height: number }) {
  const pose = overviewPose(apiary, viewport, 30);
  const cam = new PerspectiveCamera(30, viewport.width / viewport.height, 0.1, 200);
  cam.position.copy(pose.position);
  cam.lookAt(pose.target);
  cam.updateMatrixWorld();
  const points = apiary.flatMap((model) => {
    const radius = model.radius * PLINTH_SCALE;
    const top = hiveTop(model.tierHeights) + hiveCapHeight(model.hive.type);
    return Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3;
      const x = model.position[0] + radius * Math.cos(a);
      const z = model.position[2] + radius * Math.sin(a);
      return [new Vector3(x, 0, z), new Vector3(x, top, z)];
    }).flat();
  });
  // NDC → CSS pixels, y down.
  return { pose, pixels: points.map((p) => p.project(cam)).map((p) => ({ x: (p.x + 1) / 2 * viewport.width, y: (1 - p.y) / 2 * viewport.height })) };
}

describe('overviewPose', () => {
  it.each(VIEWPORTS)('fits every hive between the header and the dock at $width × $height', (viewport) => {
    const stage = overviewStage(viewport);
    const { pixels } = projected(viewport);
    for (const p of pixels) {
      expect(p.x).toBeGreaterThanOrEqual(stage.left - 0.5);
      expect(p.x).toBeLessThanOrEqual(stage.right + 0.5);
      expect(p.y).toBeGreaterThanOrEqual(stage.top - 0.5);
      expect(p.y).toBeLessThanOrEqual(stage.bottom + 0.5);
    }
  });

  it.each(VIEWPORTS)('fills the stage instead of leaving it empty at $width × $height', (viewport) => {
    const stage = overviewStage(viewport);
    const { pixels } = projected(viewport);
    const width = Math.max(...pixels.map((p) => p.x)) - Math.min(...pixels.map((p) => p.x));
    const height = Math.max(...pixels.map((p) => p.y)) - Math.min(...pixels.map((p) => p.y));
    // The cluster touches the stage on at least one axis (within 3%).
    const fill = Math.max(width / (stage.right - stage.left), height / (stage.bottom - stage.top));
    expect(fill).toBeGreaterThan(0.97);
  });

  it('looks at the apiary from the front, from above', () => {
    const pose = overviewPose(apiary, { width: 1440, height: 900 }, 30);
    expect(pose.position.z).toBeGreaterThan(pose.target.z);
    expect(Math.abs(pose.position.x - pose.target.x)).toBeLessThan(1e-9);
    expect(pose.position.y).toBeGreaterThan(pose.target.y);
  });

  it('looks down more steeply on portrait screens', () => {
    const pitch = (v: { width: number; height: number }) => {
      const p = overviewPose(apiary, v, 30);
      return Math.atan2(p.position.y - p.target.y, p.position.z - p.target.z);
    };
    expect(pitch({ width: 390, height: 844 })).toBeGreaterThan(pitch({ width: 1440, height: 900 }) + 0.1);
  });

  it('backs off further on a portrait phone than on a desktop', () => {
    const distance = (v: { width: number; height: number }) => {
      const p = overviewPose(apiary, v, 30);
      return p.position.distanceTo(p.target);
    };
    expect(distance({ width: 390, height: 844 })).toBeGreaterThan(distance({ width: 1440, height: 900 }));
  });
});

describe('fogRange', () => {
  it('starts behind the apiary at any distance', () => {
    for (const d of [12, 17, 39, 60]) expect(fogRange(d, 140).near).toBeGreaterThan(d);
  });

  it('ends before the far plane, so the ground never pops at the horizon', () => {
    expect(fogRange(17, 140).far).toBe(51);
    expect(fogRange(120, 140).far).toBeLessThanOrEqual(135);
    expect(fogRange(140, 140).far).toBeGreaterThan(fogRange(140, 140).near);
  });
});
