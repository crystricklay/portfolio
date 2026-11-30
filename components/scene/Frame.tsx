'use client';

import { forwardRef } from 'react';
import { BoxGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Group } from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { Comb } from './Comb';
import { FrameInscription } from './FrameInscription';
import { FRAME_BAR as BAR, FRAME_DEPTH as DEPTH, FRAME_LUG_WIDTH, frameInscriptionSize, type FrameSize } from './layout';
import { frameMetal } from './materials';

interface FrameProps {
  size: FrameSize;
  /** Parked position inside the tier; GSAP moves the group from there. */
  initial: [number, number, number];
  extended: boolean;
  inscription?: string;
  onClick?: (e: ThreeEvent<MouseEvent>) => void;
}

const borders = new Map<string, BufferGeometry>();

/**
 * The four bars of a frame (top bar with lugs, bottom bar, two sides) merged into one geometry,
 * so each frame border is a single draw call. Memoised by size.
 */
function frameBorder(w: number, h: number): BufferGeometry {
  const key = `${w.toFixed(4)}:${h.toFixed(4)}`;
  const cached = borders.get(key);
  if (cached) return cached;
  const bar = (sx: number, sy: number, sz: number, x: number, y: number) => new BoxGeometry(sx, sy, sz).translate(x, y, 0);
  const parts = [
    bar(w + FRAME_LUG_WIDTH, BAR * 1.3, DEPTH, 0, h / 2 + BAR / 2),
    bar(w, BAR, DEPTH * 0.8, 0, -h / 2 - BAR / 2),
    bar(BAR, h + BAR * 2, DEPTH * 0.8, -(w + BAR) / 2, 0),
    bar(BAR, h + BAR * 2, DEPTH * 0.8, (w + BAR) / 2, 0),
  ];
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((p) => p.dispose());
  borders.set(key, merged);
  return merged;
}

/**
 * A comb frame: brushed-metal border with a longer top bar (the lugs a beekeeper grips)
 * around real comb geometry. Its origin is the frame centre.
 */
export const Frame = forwardRef<Group, FrameProps>(function Frame({ size, initial, extended, inscription, onClick }, ref) {
  const { width: w, height: h } = size;
  return (
    <group ref={ref} position={initial} onClick={onClick}>
      <mesh geometry={frameBorder(w, h)} material={frameMetal} dispose={null} />
      <Comb width={w} height={h} detailed={extended} />
      {inscription && <FrameInscription size={frameInscriptionSize(size)} text={inscription} />}
    </group>
  );
});
