'use client';

import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import { Color } from 'three';
import type { FlowerModel, HiveModel } from '@/lib/apiary';
import { groundTrail } from '@/lib/trails';
import { PLINTH_SCALE } from './layout';

/** Lifted just above the short grass along the route, so the light reads as lying in the meadow. */
const TRAIL_HEIGHT = 0.07;
/** Brighter than white: on the high tier the bloom pass turns the core into an LED glow. */
const core = new Color('#ffffff').multiplyScalar(2.2);
const halo = new Color('#f4fbff');

interface Trail {
  key: string;
  points: [number, number, number][];
}

function stableSeed(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Glowing white trails meandering along the ground from each hive's plinth to the flowers of its skills. */
export function SkillLinks({ pairs }: { pairs: { hive: HiveModel; flower: FlowerModel }[] }) {
  const trails: Trail[] = useMemo(
    () =>
      pairs.map(({ hive, flower }) => {
        const [hx, , hz] = hive.position;
        const [fx, , fz] = flower.position;
        const length = Math.hypot(fx - hx, fz - hz) || 1;
        const ux = (fx - hx) / length;
        const uz = (fz - hz) / length;
        // Leave from the plinth's edge and stop at the flower's light pool, not at the centres.
        const plinth = hive.radius * PLINTH_SCALE + 0.12;
        const foot = 0.2;
        const key = `${hive.hive.slug}:${flower.skill.id}`;
        return {
          key,
          points: groundTrail([hx + ux * plinth, hz + uz * plinth], [fx - ux * foot, fz - uz * foot], { height: TRAIL_HEIGHT, seed: stableSeed(key) }),
        };
      }),
    [pairs],
  );

  return (
    <group name="skill-links">
      {trails.map((t) => (
        <group key={t.key}>
          <Line points={t.points} color={halo} lineWidth={7} transparent opacity={0.3} depthWrite={false} toneMapped={false} />
          <Line points={t.points} color={core} lineWidth={2} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
        </group>
      ))}
    </group>
  );
}
