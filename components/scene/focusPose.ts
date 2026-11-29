import { Vector3 } from 'three';
import type { HiveModel } from '@/lib/apiary';
import { hiveTop, liftedBounds, type FrameSize } from './layout';

/** Downward pitch of the close-up camera. */
export const FOCUS_PITCH = (22 * Math.PI) / 180;

/**
 * Close-up framing for an open hive: fits the hive plus its lifted frames (see liftedBounds).
 * Desktop: the group sits in the left part of the view (the panel covers the right).
 * Phone: the group sits in the upper band (the panel is a bottom sheet).
 */
export function focusPose(
  model: HiveModel,
  frames: { count: number; size: FrameSize },
  viewport: { width: number; height: number },
  fovDeg: number,
) {
  const narrow = viewport.width < 720;
  const aspect = viewport.width / viewport.height;
  const vHalf = (fovDeg * Math.PI) / 360;
  const hHalf = Math.atan(Math.tan(vHalf) * aspect);

  const b = liftedBounds(frames.count, frames.size, model.radius * 1.16, hiveTop(model.tierHeights));
  const width = b.maxX - b.minX;
  const height = b.maxY - b.minY;

  const usableW = narrow ? 0.82 : 0.48;
  const usableH = narrow ? 0.36 : 0.72;
  const ndcX = narrow ? 0 : -0.3;
  // Distance at which the group fits; extra margin because the camera looks down at it.
  const distance = Math.max(
    width / usableW / (2 * Math.tan(hHalf)),
    height / usableH / (2 * Math.tan(vHalf)),
    5,
  ) * 1.08;

  const front = new Vector3(Math.sin(model.facing), 0, Math.cos(model.facing));
  const right = new Vector3(Math.cos(model.facing), 0, -Math.sin(model.facing));
  const target = new Vector3(model.position[0], (b.minY + b.maxY) / 2, model.position[2]);
  target.addScaledVector(right, (b.minX + b.maxX) / 2 - ndcX * distance * Math.tan(hHalf));
  if (narrow) target.y -= distance * Math.tan(vHalf) * 0.4;

  const offset = front.clone().multiplyScalar(Math.cos(FOCUS_PITCH)).add(new Vector3(0, Math.sin(FOCUS_PITCH), 0));
  const position = target.clone().addScaledVector(offset, distance);
  return { position, target };
}
