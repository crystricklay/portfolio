'use client';

import { QuadraticBezierLine } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { FlowerModel, HiveModel } from '@/lib/apiary';
import { tokens } from '@/lib/tokens';
import { flowerHead } from './Meadow';

interface Link {
  key: string;
  start: [number, number, number];
  end: [number, number, number];
  mid: [number, number, number];
}

/** Dashed "bee trails" between flowers and hives that share a skill. */
export function SkillLinks({ pairs, animate }: { pairs: { hive: HiveModel; flower: FlowerModel }[]; animate: boolean }) {
  const links: Link[] = pairs.map(({ hive, flower }) => {
    const start = flowerHead(flower);
    const end: [number, number, number] = [hive.position[0], hive.height + 0.3, hive.position[2]];
    const mid: [number, number, number] = [(start[0] + end[0]) / 2, Math.max(start[1], end[1]) + 1.6, (start[2] + end[2]) / 2];
    return { key: `${hive.hive.slug}:${flower.skill.id}`, start, end, mid };
  });
  const refs = useRef<Record<string, { material: { dashOffset: number } } | null>>({});

  useFrame((_, delta) => {
    if (!animate) return;
    for (const l of Object.values(refs.current)) if (l) l.material.dashOffset -= delta * 0.6;
  });

  return (
    <group name="skill-links">
      {links.map((l) => (
        <QuadraticBezierLine
          key={l.key}
          ref={(r) => {
            refs.current[l.key] = r as never;
          }}
          start={l.start}
          end={l.end}
          mid={l.mid}
          color={tokens.accent}
          lineWidth={1.6}
          dashed
          dashSize={0.18}
          gapSize={0.12}
          transparent
          opacity={0.9}
          toneMapped={false}
        />
      ))}
    </group>
  );
}
