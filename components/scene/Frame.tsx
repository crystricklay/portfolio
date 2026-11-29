'use client';

import { forwardRef } from 'react';
import { BoxGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Group } from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { Comb } from './Comb';
import type { FrameSize } from './layout';
import { accentEdge, anodised } from './materials';

interface FrameProps {
  size: FrameSize;
  /** Parked position inside the tier; GSAP moves the group from there. */
  initial: [number, number, number];
  highlighted: boolean;
  /** Use real comb geometry (frame is lifted and seen up close). */
  detailed: boolean;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
}

const BAR = 0.015;
const DEPTH = 0.03;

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
    bar(w + 0.1, BAR * 1.3, DEPTH, 0, h / 2 + BAR / 2),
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
 * A comb frame: brushed-metal border with a longer top bar (the "lugs" a beekeeper lifts it by)
 * around real comb geometry. Its origin is the frame centre.
 */
export const Frame = forwardRef<Group, FrameProps>(function Frame({ size, initial, highlighted, detailed, onPointerOver, onPointerOut }, ref) {
  const { width: w, height: h } = size;
  return (
    <group ref={ref} position={initial} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      <mesh geometry={frameBorder(w, h)} material={anodised} castShadow dispose={null} />
      <Comb width={w} height={h} detailed={detailed} />
      {highlighted && (
        <mesh position={[0, 0, -DEPTH / 2 - 0.004]} material={accentEdge}>
          <boxGeometry args={[w + BAR * 2 + 0.03, h + BAR * 2 + 0.03, 0.004]} />
        </mesh>
      )}
    </group>
  );
});
