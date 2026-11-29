'use client';

import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferAttribute,
  CapsuleGeometry,
  Color,
  DoubleSide,
  Matrix4,
  Object3D,
  PlaneGeometry,
  QuadraticBezierCurve3,
  Vector3,
  type InstancedMesh,
} from 'three';
import { mulberry32, type FlowerModel, type HiveModel } from '@/lib/apiary';
import { DECOR_LAYER } from './layers';
import { flowerHead } from './Meadow';

interface BeesProps {
  hives: HiveModel[];
  flowers: FlowerModel[];
  count: number;
  /** Shot mode: render every bee at this fixed time instead of the clock. */
  frozenTime?: number;
}

const BODY_LENGTH = 0.075;

/** Graphite body with two soft light bands, lying along +Z (the direction it flies). */
function beeBodyGeometry() {
  const g = new CapsuleGeometry(0.02, BODY_LENGTH - 0.04, 4, 12);
  g.rotateX(Math.PI / 2);
  const pos = g.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  const dark = new Color('#3a4046');
  const band = new Color('#c9ced2');
  const c = new Color();
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i) / (BODY_LENGTH / 2); // -1 (tail) … 1 (head)
    const inBand = Math.abs(z + 0.15) < 0.12 || Math.abs(z + 0.55) < 0.1;
    c.copy(inBand ? band : dark);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new BufferAttribute(colors, 3));
  return g;
}

/** One wing: a small rounded quad hinged on its inner edge (x = 0). */
function wingGeometry() {
  const g = new PlaneGeometry(0.05, 0.026);
  g.translate(0.025, 0, 0);
  g.rotateX(-Math.PI / 2);
  return g;
}

/**
 * Bees commuting between flowers and the hives that use those skills, on gentle arcs.
 * Bodies and wings are two InstancedMeshes; wings flap every frame. They live on DECOR_LAYER, so
 * the baked ground shadows ignore them.
 */
export function Bees({ hives, flowers, count, frozenTime }: BeesProps) {
  const bodies = useRef<InstancedMesh>(null);
  const wings = useRef<InstancedMesh>(null);
  const bodyGeo = useMemo(() => beeBodyGeometry(), []);
  const wingGeo = useMemo(() => wingGeometry(), []);

  const routes = useMemo(() => {
    const rand = mulberry32(42);
    const weighted = hives.flatMap((h) => (h.current ? [h, h, h] : [h]));
    return Array.from({ length: count }, () => {
      const hive = weighted[Math.floor(rand() * weighted.length)];
      const candidates = flowers.filter((f) => f.hiveSlugs.includes(hive.hive.slug));
      const flower = candidates[Math.floor(rand() * candidates.length)] ?? flowers[0];
      const a = new Vector3(...flowerHead(flower)).add(new Vector3(0, 0.12, 0));
      const b = new Vector3(hive.position[0], hive.height * 0.85 + 0.3, hive.position[2]);
      const mid = a.clone().lerp(b, 0.5).setY(Math.max(a.y, b.y) + 0.8 + rand() * 1.2);
      mid.x += (rand() - 0.5) * 1.6;
      mid.z += (rand() - 0.5) * 1.6;
      return { curve: new QuadraticBezierCurve3(a, mid, b), speed: 0.025 + rand() * 0.035, phase: rand() * 2, wobble: rand() * 10 };
    });
  }, [hives, flowers, count]);

  useLayoutEffect(() => {
    bodies.current?.layers.set(DECOR_LAYER);
    wings.current?.layers.set(DECOR_LAYER);
  }, []);

  const tmp = useMemo(
    () => ({ o: new Object3D(), p: new Vector3(), ahead: new Vector3(), wing: new Matrix4(), local: new Object3D() }),
    [],
  );

  useFrame(({ clock }) => {
    if (!bodies.current || !wings.current) return;
    const time = frozenTime ?? clock.elapsedTime;
    const { o, p, ahead, wing, local } = tmp;
    routes.forEach((r, i) => {
      // Ping-pong along the route, easing in and out (bees hover at flowers and hive entrances).
      const raw = (time * r.speed + r.phase) % 2;
      const t = raw < 1 ? raw : 2 - raw;
      const eased = 0.5 - Math.cos(t * Math.PI) / 2;
      r.curve.getPoint(eased, p);
      r.curve.getPoint(Math.min(1, Math.max(0, eased + (raw < 1 ? 0.01 : -0.01))), ahead);
      p.y += Math.sin(time * 5 + r.wobble) * 0.025;
      o.position.copy(p);
      o.lookAt(ahead);
      o.updateMatrix();
      bodies.current!.setMatrixAt(i, o.matrix);

      const flap = Math.sin(time * 70 + r.wobble) * 0.55 + 0.25;
      for (const side of [-1, 1]) {
        local.position.set(side * 0.012, 0.015, 0.008);
        local.rotation.set(0, side < 0 ? Math.PI : 0, side * flap);
        local.updateMatrix();
        wing.multiplyMatrices(o.matrix, local.matrix);
        wings.current!.setMatrixAt(i * 2 + (side < 0 ? 0 : 1), wing);
      }
    });
    bodies.current.instanceMatrix.needsUpdate = true;
    wings.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="bees">
      <instancedMesh ref={bodies} args={[bodyGeo, undefined, count]} frustumCulled={false}>
        <meshStandardMaterial vertexColors roughness={0.45} metalness={0.1} />
      </instancedMesh>
      <instancedMesh ref={wings} args={[wingGeo, undefined, count * 2]} frustumCulled={false}>
        <meshPhysicalMaterial color="#f4f8fb" transparent opacity={0.45} roughness={0.15} side={DoubleSide} depthWrite={false} />
      </instancedMesh>
    </group>
  );
}
