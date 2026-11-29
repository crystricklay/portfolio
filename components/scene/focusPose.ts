import { Vector3 } from 'three';
import type { HiveModel } from '@/lib/apiary';

/**
 * Hive close-up framing the hive plus its fanned-out frames.
 * On wide screens the group sits in the left part of the view (the panel covers the right);
 * on narrow screens it sits in the upper part (the panel is a bottom sheet).
 */
export function focusPose(model: HiveModel, frameCount: number, viewport: { width: number; height: number }, fovDeg: number) {
  const narrow = viewport.width < 720;
  const aspect = viewport.width / viewport.height;
  const front = new Vector3(Math.sin(model.facing), 0, Math.cos(model.facing));
  const right = new Vector3(Math.cos(model.facing), 0, -Math.sin(model.facing));

  // Horizontal extent of hive + fan in the hive's local X (see frameFanOffset in Hive.tsx).
  const frameWidth = 2 * model.radius * Math.cos(Math.PI / 6) * 0.8;
  const fanEnd = frameCount > 0 ? model.radius + 0.35 + frameWidth / 2 + (frameCount - 1) * frameWidth * 0.66 + frameWidth / 2 : model.radius;
  const left = -model.radius;
  const groupWidth = fanEnd - left;
  const groupCenter = (fanEnd + left) / 2;

  // Fraction of the viewport the group may occupy, and where its centre should land (NDC x).
  const usable = narrow ? 0.8 : 0.5;
  const ndcX = narrow ? 0 : -0.32;
  const vFov = (fovDeg * Math.PI) / 180;
  const hHalf = Math.atan(Math.tan(vFov / 2) * aspect);
  const byWidth = groupWidth / usable / (2 * Math.tan(hHalf));
  const byHeight = (model.height + 0.6) / (narrow ? 0.4 : 0.75) / (2 * Math.tan(vFov / 2));
  const distance = Math.max(byWidth, byHeight, 4);

  // Shift the look-at point so the group centre projects to ndcX (and upwards on narrow screens).
  const shiftX = -ndcX * distance * Math.tan(hHalf);
  const target = new Vector3(model.position[0], model.height * 0.5, model.position[2]).addScaledVector(right, groupCenter + shiftX);
  if (narrow) target.y -= distance * Math.tan(vFov / 2) * 0.45;
  const position = target.clone().addScaledVector(front, distance).add(new Vector3(0, distance * 0.22, 0));
  return { position, target };
}
