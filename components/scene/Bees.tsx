'use client';

import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, QuadraticBezierCurve3, Vector3, type InstancedMesh } from 'three';
import { mulberry32, type FlowerModel, type HiveModel } from '@/lib/apiary';
import { flowerHead } from './Meadow';

export const BEE_LAYER = 1;

interface BeesProps {
  hives: HiveModel[];
  flowers: FlowerModel[];
  count: number;
}

/** Small opaque bees commuting between flowers and the hives that use them. Current hives get more traffic. */
export function Bees({ hives, flowers, count }: BeesProps) {
  const mesh = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const routes = useMemo(() => {
    const rand = mulberry32(42);
    const weighted = hives.flatMap((h) => (h.current ? [h, h, h] : [h]));
    return Array.from({ length: count }, () => {
      const hive = weighted[Math.floor(rand() * weighted.length)];
      const candidates = flowers.filter((f) => f.hiveSlugs.includes(hive.hive.slug));
      const flower = candidates[Math.floor(rand() * candidates.length)] ?? flowers[0];
      const a = new Vector3(...flowerHead(flower));
      const b = new Vector3(hive.position[0], hive.height * 0.7, hive.position[2]);
      const mid = a.clone().lerp(b, 0.5).setY(Math.max(a.y, b.y) + 1.2 + rand() * 1.5);
      mid.x += (rand() - 0.5) * 2;
      mid.z += (rand() - 0.5) * 2;
      return { curve: new QuadraticBezierCurve3(a, mid, b), speed: 0.05 + rand() * 0.06, phase: rand(), wobble: rand() * 10 };
    });
  }, [hives, flowers, count]);

  const p = useMemo(() => new Vector3(), []);
  const ahead = useMemo(() => new Vector3(), []);

  // Bees live on their own layer: visible to the main camera, invisible to ContactShadows (no motion smears).
  useLayoutEffect(() => {
    mesh.current?.layers.set(BEE_LAYER);
  }, []);

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const time = clock.elapsedTime;
    routes.forEach((r, i) => {
      // Ping-pong along the route with ease at both ends (bees pause at flowers and hives).
      const raw = (time * r.speed + r.phase) % 2;
      const t = raw < 1 ? raw : 2 - raw;
      const eased = 0.5 - Math.cos(t * Math.PI) / 2;
      r.curve.getPoint(eased, p);
      r.curve.getPoint(Math.min(1, Math.max(0, eased + (raw < 1 ? 0.01 : -0.01))), ahead);
      p.y += Math.sin(time * 6 + r.wobble) * 0.04;
      dummy.position.copy(p);
      dummy.lookAt(ahead);
      dummy.updateMatrix();
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} name="bees">
      <capsuleGeometry args={[0.028, 0.06, 3, 6]} />
      <meshStandardMaterial color="#2b3137" roughness={0.5} metalness={0.2} />
    </instancedMesh>
  );
}
