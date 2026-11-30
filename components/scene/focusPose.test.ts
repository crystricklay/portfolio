import { describe, expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { apiary } from '@/lib/content';
import { focusPose, type HiveView } from './focusPose';
import { FRAME_BAR, FRAME_LUG_WIDTH, PLINTH_SCALE, frameInscriptionSize, hiveCapHeight, hiveTop, presentedFrame } from './layout';

function project(viewport: { width: number; height: number }, slug: string, view: HiveView) {
  const model = apiary.find((h) => h.hive.slug === slug)!;
  const frame = presentedFrame(model.radius, model.tierHeights, model.tierHeights.length - 1);
  const pose = focusPose(model, frame, viewport, 30, view);
  const cam = new PerspectiveCamera(30, viewport.width / viewport.height, 0.1, 200);
  cam.position.copy(pose.position);
  cam.lookAt(pose.target);
  cam.updateMatrixWorld();

  const right = new Vector3(Math.cos(model.facing), 0, -Math.sin(model.facing));
  const front = new Vector3(Math.sin(model.facing), 0, Math.cos(model.facing));
  const base = new Vector3(...model.position);
  const projectPoint = (x: number, y: number, z: number) =>
    base.clone().addScaledVector(right, x).addScaledVector(front, z).setY(y).project(cam);
  const radius = model.radius * PLINTH_SCALE;
  const lidRadius = model.radius * 1.13;
  const top = hiveTop(model.tierHeights) + hiveCapHeight(model.hive.type);
  const hive = Array.from({ length: 6 }, (_, i) => {
    const angle = i * Math.PI / 3;
    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    return {
      base: projectPoint(x, 0, z),
      lid: projectPoint(lidRadius * Math.cos(angle), top, lidRadius * Math.sin(angle)),
    };
  });
  const p = frame.position;
  const halfWidth = (frame.size.width + FRAME_LUG_WIDTH) / 2;
  const halfHeight = frame.size.height / 2 + FRAME_BAR;
  const corners = (w: number, h: number) =>
    [-w / 2, w / 2].flatMap((x) => [-h / 2, h / 2].map((y) => projectPoint(p.x + x, p.y + y, p.z)));
  const comb = corners(halfWidth * 2, halfHeight * 2);
  const insert = frameInscriptionSize(frame.size);
  return { hive, comb, inscription: corners(insert.width, insert.height), distance: pose.position.distanceTo(pose.target) };
}

const SLUGS = apiary.map(({ hive }) => hive.slug);
const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
  { width: 320, height: 568 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 640 },
];

describe('focusPose', () => {
  it.each(VIEWPORTS)('keeps the frame beside the lid at $width × $height', (viewport) => {
    const { width, height } = viewport;
    const narrow = width <= 720;
    const right = narrow ? 1 : 2 * (width - 456) / width - 1;
    const bottom = narrow ? 1 - 2 * (height * 0.45 - 16) / height : -1;

    for (const slug of SLUGS) {
      const { hive, comb, distance } = project(viewport, slug, 'hive');
      const frameRight = Math.max(...comb.map((p) => p.x));
      const frameTop = Math.max(...comb.map((p) => p.y));
      const lidLeft = Math.min(...hive.map((p) => p.lid.x));
      const lidBottom = Math.min(...hive.map((p) => p.lid.y));
      expect(frameRight < lidLeft || frameTop < lidBottom, slug).toBe(true);
      expect(distance).toBeGreaterThanOrEqual(5);
      for (const point of [...hive.flatMap(({ base, lid }) => [base, lid]), ...comb]) {
        expect(point.x).toBeGreaterThan(-1);
        expect(point.x).toBeLessThan(right);
        expect(point.y).toBeGreaterThan(bottom);
        expect(point.y).toBeLessThan(1);
      }
    }
  });

  it.each(VIEWPORTS)('enlarges the frame and keeps the inscription in view at $width × $height', (viewport) => {
    const span = (points: Vector3[]) => Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x));
    const { width, height } = viewport;
    const narrow = width <= 720;
    const right = narrow ? 1 : 2 * (width - 456) / width - 1;
    const bottom = narrow ? 1 - 2 * (height * 0.55 - 16) / height : -1;

    for (const slug of SLUGS) {
      const preview = project(viewport, slug, 'hive');
      const close = project(viewport, slug, 'frame');
      expect(span(close.comb)).toBeGreaterThan(span(preview.comb) * 1.2);
      for (const point of close.inscription) {
        expect(point.x).toBeGreaterThan(-1);
        expect(point.x).toBeLessThan(right);
        expect(point.y).toBeGreaterThan(bottom);
        expect(point.y).toBeLessThan(1);
      }
    }
  });
});
