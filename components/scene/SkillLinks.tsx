'use client';

import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import { Color } from 'three';
import type { FlowerModel, HiveModel } from '@/lib/apiary';
import { groundTrail, type GroundTrailOptions } from '@/lib/trails';
import { PLINTH_SCALE } from './layout';
import { warmLight } from './materials';

/** Lifted just above the short grass along the route, so the light reads as inlaid in the meadow. */
const TRAIL_HEIGHT = 0.06;
/** The same warm light as the hive bases; above 1 so the high-tier bloom gives the strip its glow. */
const core = new Color(warmLight).multiplyScalar(2.4);
const halo = new Color(warmLight);

interface Trail {
  key: string;
  points: [number, number, number][];
}

function hash(key: string) {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return h >>> 0;
}

/**
 * The flow of one hive's trails: every trail from a hive swings the same way, so they leave it as a
 * bundle and fan out to the flowers, like light strips set into paving.
 */
function hiveFlow(slug: string): Pick<GroundTrailOptions, 'shape' | 'side'> {
  const h = hash(slug);
  return { shape: h & 1 ? 's' : 'c', side: h & 2 ? 1 : -1 };
}

/** Thin warm light strips sweeping along the ground from each hive's plinth to the flowers of its skills. */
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
        const run = length - plinth - foot;
        const flow = hiveFlow(hive.hive.slug);
        // Short runs take the arc: an S-sweep that short would turn too tightly.
        const shape = run < 5 ? 'c' : flow.shape;
        return {
          key: `${hive.hive.slug}:${flower.skill.id}`,
          points: groundTrail([hx + ux * plinth, hz + uz * plinth], [fx - ux * foot, fz - uz * foot], {
            height: TRAIL_HEIGHT,
            bend: Math.min(1.3, run * (shape === 's' ? 0.1 : 0.14)),
            shape,
            side: flow.side,
          }),
        };
      }),
    [pairs],
  );

  return (
    <group name="skill-links">
      {trails.map((t) => (
        <group key={t.key}>
          <Line points={t.points} color={halo} lineWidth={4} transparent opacity={0.22} depthWrite={false} toneMapped={false} />
          <Line points={t.points} color={core} lineWidth={1.3} transparent opacity={0.95} depthWrite={false} toneMapped={false} />
        </group>
      ))}
    </group>
  );
}
