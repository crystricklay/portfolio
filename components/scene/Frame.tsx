'use client';

import { forwardRef } from 'react';
import type { Group } from 'three';
import type { ThreeEvent } from '@react-three/fiber';
import { Comb } from './Comb';
import type { FrameSize } from './layout';
import { accentEdge, brushedMetal } from './materials';

interface FrameProps {
  size: FrameSize;
  /** Parked position inside the tier; GSAP moves the group from there. */
  initial: [number, number, number];
  highlighted: boolean;
  onPointerOver?: (e: ThreeEvent<PointerEvent>) => void;
  onPointerOut?: (e: ThreeEvent<PointerEvent>) => void;
}

const BAR = 0.022;
const DEPTH = 0.03;

/**
 * A comb frame: brushed-metal border with a longer top bar (the "lugs" a beekeeper lifts it by)
 * around real comb geometry. Its origin is the frame centre.
 */
export const Frame = forwardRef<Group, FrameProps>(function Frame({ size, initial, highlighted, onPointerOver, onPointerOut }, ref) {
  const { width: w, height: h } = size;
  return (
    <group ref={ref} position={initial} onPointerOver={onPointerOver} onPointerOut={onPointerOut}>
      {/* top bar with lugs */}
      <mesh position={[0, h / 2 + BAR / 2, 0]} material={brushedMetal} castShadow>
        <boxGeometry args={[w + 0.1, BAR * 1.3, DEPTH]} />
      </mesh>
      {/* bottom bar */}
      <mesh position={[0, -h / 2 - BAR / 2, 0]} material={brushedMetal}>
        <boxGeometry args={[w, BAR, DEPTH * 0.8]} />
      </mesh>
      {/* side bars */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * (w + BAR)) / 2, 0, 0]} material={brushedMetal}>
          <boxGeometry args={[BAR, h + BAR * 2, DEPTH * 0.8]} />
        </mesh>
      ))}
      <Comb width={w} height={h} />
      {highlighted && (
        <mesh position={[0, 0, -DEPTH / 2 - 0.004]} material={accentEdge}>
          <boxGeometry args={[w + BAR * 2 + 0.03, h + BAR * 2 + 0.03, 0.004]} />
        </mesh>
      )}
    </group>
  );
});
