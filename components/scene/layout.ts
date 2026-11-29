/** Pure layout maths for hive parts (no three.js objects), unit-tested in layout.test.ts. */

export const COS30 = Math.cos(Math.PI / 6);

/** Height of the gallery pedestal every hive stands on. */
export const PLINTH_HEIGHT = 0.22;

/** Top of the last tier (below the cap): frames lift from here. */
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

export interface LiftPose {
  x: number;
  y: number;
  z: number;
  rotY: number;
}

/** Gap between the hive top and the bottom of lifted frames. */
export const LIFT_GAP = 0.28;
/** Horizontal step between lifted frames, as a fraction of frame width (they overlap like cards). */
export const LIFT_STEP = 0.56;

/**
 * Pose of frame `i` of `n` once lifted out of the hive top: a shallow arc of overlapping cards,
 * centred over the hive and facing the front (+Z), never wider than ±(width/2 + (n-1)·step/2).
 */
export function frameLiftPose(i: number, n: number, frame: FrameSize, hiveTop: number): LiftPose {
  const mid = (n - 1) / 2;
  const t = i - mid;
  const x = t * frame.width * LIFT_STEP;
  return {
    x,
    y: hiveTop + LIFT_GAP + frame.height / 2,
    z: 0.18 - 0.16 * t * t * LIFT_STEP + i * 0.012,
    rotY: -t * 0.16,
  };
}

/** Local-space bounds (hive + lifted frames) used for camera framing. */
export function liftedBounds(n: number, frame: FrameSize, radius: number, hiveTop: number) {
  const fanHalf = n > 0 ? frame.width / 2 + ((n - 1) / 2) * frame.width * LIFT_STEP : 0;
  const halfWidth = Math.max(radius, fanHalf);
  const top = n > 0 ? hiveTop + LIFT_GAP + frame.height : hiveTop;
  return { minX: -halfWidth, maxX: halfWidth, minY: 0, maxY: top };
}
