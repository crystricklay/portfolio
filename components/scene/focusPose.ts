import { Box3, Vector3 } from 'three';
import type { HiveModel } from '@/lib/apiary';
import { FRAME_BAR, FRAME_DEPTH, FRAME_LUG_WIDTH, PLINTH_SCALE, frameInscriptionSize, hiveCapHeight, hiveTop, type PresentedFrame } from './layout';

interface Viewport {
  width: number;
  height: number;
}

export type HiveView = 'hive' | 'frame';

function detailArea({ width, height }: Viewport, view: HiveView) {
  const narrow = width <= 720;
  const close = view === 'frame';
  const stageWidth = narrow ? width : width - 456; // the 440px side sheet and its 16px margin
  const frameMargin = narrow ? 0.06 : 0.14;
  const marginX = stageWidth * (close ? frameMargin : 0.08);
  const header = narrow ? Math.min(106, height * 0.2) : Math.min(90, height * 0.21);
  // The mobile sheet takes up to 55% of the screen, or 45% while inspecting a frame.
  const dockHeight = close && height <= 500 ? 16 : Math.min(80, height * 0.17);
  const footer = narrow ? height * (close ? 0.55 : 0.45) - 16 : height - dockHeight;
  const stageHeight = Math.max(footer - header, 64);
  const marginY = Math.min(narrow ? 10 : 40, stageHeight * (close ? 0.07 : 0.12));
  const top = header + marginY;
  return {
    left: marginX,
    right: stageWidth - marginX,
    top,
    bottom: Math.max(top + 32, footer - marginY),
  };
}

/** Fits the hive and its side frame, or brings the frame's face close enough to read. */
export function focusPose(model: HiveModel, frame: PresentedFrame, viewport: Viewport, fovDeg: number, view: HiveView) {
  const p = frame.position;
  const halfWidth = (frame.size.width + FRAME_LUG_WIDTH) / 2;
  const fullHalfHeight = frame.size.height / 2 + FRAME_BAR;
  // Tight viewports may crop the ends of tall combs so the inscription has room to read.
  const smallStage = viewport.width <= 720 || viewport.height <= 560;
  const inscriptionHalfHeight = frameInscriptionSize(frame.size).height / 2 + frame.size.width * 0.12;
  const halfHeight = view === 'frame' && smallStage ? Math.min(fullHalfHeight, inscriptionHalfHeight) : fullHalfHeight;
  const bounds = new Box3(
    new Vector3(p.x - halfWidth, p.y - halfHeight, p.z - FRAME_DEPTH / 2),
    new Vector3(p.x + halfWidth, p.y + halfHeight, p.z + FRAME_DEPTH / 2),
  );
  if (view === 'hive') {
    const radius = model.radius * PLINTH_SCALE;
    bounds.expandByPoint(new Vector3(-radius, 0, -radius));
    bounds.expandByPoint(new Vector3(radius, hiveTop(model.tierHeights) + hiveCapHeight(model.hive.type), radius));
  }

  const area = detailArea(viewport, view);
  const ndcX = (area.left + area.right) / viewport.width - 1;
  const ndcY = 1 - (area.top + area.bottom) / viewport.height;
  const usableX = (area.right - area.left) / viewport.width;
  const usableY = (area.bottom - area.top) / viewport.height;
  const tanY = Math.tan((fovDeg * Math.PI) / 360);
  const tanX = tanY * viewport.width / viewport.height;
  const pitch = (view === 'frame' ? 13 : 32) * Math.PI / 180;
  const sin = Math.sin(pitch);
  const cos = Math.cos(pitch);

  const half = bounds.getSize(new Vector3()).multiplyScalar(0.5);
  const vertical = half.y * cos + half.z * sin;
  const depth = half.y * sin + half.z * cos;
  // Near corners project larger than far corners. Reserve their maximum depth so all stay in the usable area.
  const distance = Math.max(
    view === 'frame' ? 2.15 : 5,
    (half.x / tanX + Math.abs(ndcX) * depth) / usableX + depth,
    (vertical / tanY + Math.abs(ndcY) * depth) / usableY + depth,
  );

  const front = new Vector3(Math.sin(model.facing), 0, Math.cos(model.facing));
  const right = new Vector3(Math.cos(model.facing), 0, -Math.sin(model.facing));
  const up = new Vector3(-front.x * sin, cos, -front.z * sin);
  const center = bounds.getCenter(new Vector3());
  const target = new Vector3(model.position[0], center.y, model.position[2])
    .addScaledVector(right, center.x - ndcX * distance * tanX)
    .addScaledVector(front, center.z)
    .addScaledVector(up, -ndcY * distance * tanY);
  const position = target.clone().addScaledVector(front, cos * distance);
  position.y += sin * distance;
  return { position, target };
}
