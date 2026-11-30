'use client';

import { QuadraticBezierLine } from '@react-three/drei';
import type { FlowerModel, HiveModel } from '@/lib/apiary';
import { tokens } from '@/lib/tokens';
import { hiveCapHeight, hiveTop } from './layout';
import { flowerHead } from './Meadow';

interface Link {
  key: string;
  start: [number, number, number];
  end: [number, number, number];
  mid: [number, number, number];
}

/** Continuous arcs between flowers and the lids of hives that share a skill. */
export function SkillLinks({ pairs }: { pairs: { hive: HiveModel; flower: FlowerModel }[] }) {
  const links: Link[] = pairs.map(({ hive, flower }) => {
    const start = flowerHead(flower);
    const end: [number, number, number] = [hive.position[0], hiveTop(hive.tierHeights) + hiveCapHeight(hive.hive.type), hive.position[2]];
    const mid: [number, number, number] = [(start[0] + end[0]) / 2, Math.max(start[1], end[1]) + 1.25, (start[2] + end[2]) / 2];
    return { key: `${hive.hive.slug}:${flower.skill.id}`, start, end, mid };
  });
  return (
    <group name="skill-links">
      {links.map((l) => (
        <QuadraticBezierLine
          key={l.key}
          start={l.start}
          end={l.end}
          mid={l.mid}
          color={tokens.accentInk}
          lineWidth={2.4}
          transparent
          opacity={0.9}
          depthWrite={false}
          toneMapped={false}
        />
      ))}
    </group>
  );
}
