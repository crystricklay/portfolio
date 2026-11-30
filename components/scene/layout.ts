/** Pure layout maths for hive parts (no three.js objects), unit-tested in layout.test.ts. */

import type { HiveType } from '@/content/types';

export const COS30 = Math.cos(Math.PI / 6);

/** Height of the gallery pedestal every hive stands on. */
export const PLINTH_HEIGHT = 0.22;
export const PLINTH_SCALE = 1.16;
export const CAP_COLLAR_HEIGHT = 0.24;
export const CAP_CROWN_HEIGHT: Record<HiveType, number> = { company: 0.06, university: 0.19, project: 0.06 };

export function hiveCapHeight(type: HiveType): number {
  return CAP_COLLAR_HEIGHT + CAP_CROWN_HEIGHT[type];
}

/** Top of the last tier, below the cap. */
export function hiveTop(tierHeights: readonly number[]): number {
  return PLINTH_HEIGHT + tierHeights.reduce((a, b) => a + b, 0);
}

/** Comb cell radius (centre → corner). Fixed, so comb never stretches with frame size. */
export const CELL_RADIUS = 0.042;

/**
 * Centres of pointy-top hex cells that fit completely inside a width × height rectangle
 * centred on the origin, in rows of alternating offset.
 */
export function combCells(width: number, height: number, r = CELL_RADIUS): [number, number][] {
  const w = Math.sqrt(3) * r; // horizontal distance between neighbours
  const v = 1.5 * r; // vertical distance between rows
  const halfW = width / 2;
  const halfH = height / 2;
  const rows = Math.floor((height - 2 * r) / v) + 1;
  if (rows <= 0) return [];
  // One global lattice (odd rows shifted by w/2), clipped to the rectangle, then recentred as a
  // whole so neighbouring rows keep their exact w/2 offset.
  const raw: [number, number][] = [];
  for (let row = 0; row < rows; row++) {
    const offset = row % 2 ? w / 2 : 0;
    for (let c = 0; offset + c * w + w <= width + 1e-9; c++) raw.push([offset + c * w + w / 2, row * v + r]);
  }
  if (raw.length === 0) return [];
  const xs = raw.map(([x]) => x);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = ((rows - 1) * v) / 2 + r;
  return raw
    .map(([x, y]): [number, number] => [x - cx, y - cy])
    .filter(([x, y]) => Math.abs(x) + w / 2 <= halfW + 1e-9 && Math.abs(y) + r <= halfH + 1e-9);
}

export interface FrameSize {
  width: number;
  height: number;
}

export const FRAME_BAR = 0.015;
export const FRAME_DEPTH = 0.03;
export const FRAME_LUG_WIDTH = 0.1;

export function frameInscriptionSize({ width, height }: FrameSize): FrameSize {
  return { width: width * 0.86, height: Math.min(height * 0.82, width) };
}

/** A frame fits inside the hex tier with clearance; height follows the tier window. */
export function frameSize(radius: number, tierHeight: number): FrameSize {
  return { width: 2 * radius * COS30 * 0.78, height: Math.max(0.28, tierHeight * 0.62) };
}

/** Frames parked inside a tier, evenly spread front-to-back (local Z). */
export function framesInZ(count: number, radius: number): number[] {
  const span = radius * 0.9;
  if (count <= 1) return [0];
  return Array.from({ length: count }, (_, i) => -span / 2 + (i * span) / (count - 1));
}

export interface PresentedFrame {
  size: FrameSize;
  position: { x: number; y: number; z: number };
}

/** The frame slides out to the hive's left without leaving the height of its tier. */
export function presentedFrame(radius: number, tierHeights: readonly number[], tier: number): PresentedFrame {
  const size = frameSize(radius, tierHeights[tier]);
  return {
    size,
    position: {
      x: -(radius * PLINTH_SCALE + (size.width + FRAME_LUG_WIDTH) / 2 + 0.28),
      y: hiveTop(tierHeights.slice(0, tier)) + tierHeights[tier] / 2,
      z: 0.08,
    },
  };
}
