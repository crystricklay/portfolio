'use client';

import { Html } from '@react-three/drei';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Object3D, Vector3, type InstancedMesh } from 'three';
import type { FlowerModel } from '@/lib/apiary';
import { getHive } from '@/lib/content';
import { contactShadowGeometry, flowerFootMaterial, glassMaterial, warmLight } from './materials';
import { DECOR_LAYER } from './layers';
import styles from './scene.module.css';

const PETALS = 5;
/** Flowers closer than NEAR to the camera shrink away, fully gone at NEAR - FADE (keeps close-ups clean). */
const NEAR = 5;
const FADE = 1.6;
/** Overall flower scale relative to the meadow model. */
const SCALE = 0.78;

interface MeadowProps {
  flowers: FlowerModel[];
  /** Skill ids to light up (active skill, or skills of the hovered/selected hive). */
  lit: ReadonlySet<string>;
  hoveredSkill: string | null;
  animate: boolean;
  onHoverSkill: (id: string | null) => void;
  onToggleSkill: (id: string) => void;
}

/** Skills as glass flowers: stems, petals, centres and hit spheres are each a single InstancedMesh. */
export function Meadow({ flowers, lit, hoveredSkill, animate, onHoverSkill, onToggleSkill }: MeadowProps) {
  const stems = useRef<InstancedMesh>(null);
  const petals = useRef<InstancedMesh>(null);
  const centers = useRef<InstancedMesh>(null);
  const feet = useRef<InstancedMesh>(null);
  const hits = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const color = useMemo(() => new Color(), []);
  const petalGlass = glassMaterial('project', false);
  const invalidate = useThree((s) => s.invalidate);
  const getThree = useThree((s) => s.get);
  const head = useMemo(() => new Vector3(), []);
  /** Per-flower 0..1 visibility after the near-camera fade, read by the skill name labels. */
  const nearness = useRef<number[]>([]);
  const nameTags = useRef<(HTMLDivElement | null)[]>([]);

  const write = (time: number) => {
    const camera = getThree().camera;
    flowers.forEach((f, i) => {
      const sway = animate ? Math.sin(time * 0.9 + i * 1.7) * 0.04 : 0;
      const [x, , z] = f.position;
      const headX = x + sway * f.height;
      const near = Math.min(1, Math.max(0, (camera.position.distanceTo(head.set(x, f.height, z)) - (NEAR - FADE)) / FADE));
      const k = SCALE * near + 1e-4;
      nearness.current[i] = near;

      dummy.position.set(x + (sway * f.height) / 2, f.height / 2, z);
      dummy.rotation.set(0, 0, -sway);
      dummy.scale.set(k, f.height * (near > 0 ? 1 : 1e-4), k);
      dummy.updateMatrix();
      stems.current!.setMatrixAt(i, dummy.matrix);

      for (let p = 0; p < PETALS; p++) {
        const a = (p / PETALS) * Math.PI * 2 + i;
        dummy.position.set(headX + Math.cos(a) * f.size * 0.7 * k, f.height + 0.015, z + Math.sin(a) * f.size * 0.7 * k);
        dummy.rotation.set(0, -a, 0.22);
        dummy.scale.set(f.size * 0.8 * k, 1, f.size * 0.36 * k);
        dummy.updateMatrix();
        petals.current!.setMatrixAt(i * PETALS + p, dummy.matrix);
      }

      dummy.position.set(headX, f.height + 0.04, z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(f.size * 0.36 * k);
      dummy.updateMatrix();
      centers.current!.setMatrixAt(i, dummy.matrix);
      dummy.scale.setScalar(Math.max(0.45, f.size * 1.6));
      dummy.updateMatrix();
      hits.current!.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 0.009, z);
      dummy.scale.setScalar(f.size * 2.9 * k);
      dummy.updateMatrix();
      feet.current!.setMatrixAt(i, dummy.matrix);
    });
    for (const m of [stems, petals, centers, hits, feet]) m.current!.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    for (const m of [stems, petals, centers, hits, feet]) m.current?.layers.set(DECOR_LAYER);
  }, []);

  useLayoutEffect(() => {
    write(0);
    flowers.forEach((f, i) => {
      const on = lit.has(f.skill.id) || hoveredSkill === f.skill.id;
      // Lit flowers burn brighter in the same warm light as their trails: a bright head (bloom on the
      // high tier) and a stronger light pool.
      centers.current!.setColorAt(i, color.set(on ? '#ffe3b8' : warmLight).multiplyScalar(on ? 3.2 : 1.45));
      feet.current!.setColorAt(i, color.set(warmLight).multiplyScalar(on ? 2.4 : 1.2));
    });
    centers.current!.instanceColor!.needsUpdate = true;
    feet.current!.instanceColor!.needsUpdate = true;
    invalidate();
    // `write` is a plain render-scoped helper; its inputs are listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flowers, lit, hoveredSkill, animate, invalidate]);

  // Runs every rendered frame: sway (when animated) and the near-camera fade both depend on it.
  useFrame(({ clock }) => {
    write(animate ? clock.elapsedTime : 0);
    // Names follow their flower's fade, so a label never floats where its flower has shrunk away.
    flowers.forEach((_, i) => {
      const tag = nameTags.current[i];
      if (tag) tag.style.opacity = String(nearness.current[i] ?? 1);
    });
  });

  const hovered = flowers.find((f) => f.skill.id === hoveredSkill);
  const pick = (e: ThreeEvent<PointerEvent | MouseEvent>) => (e.instanceId === undefined ? undefined : flowers[e.instanceId]);

  return (
    <group name="meadow">
      <instancedMesh ref={stems} args={[undefined, undefined, flowers.length]}>
        <cylinderGeometry args={[0.006, 0.009, 1, 6]} />
        <meshStandardMaterial color="#8d989f" roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={petals} args={[undefined, petalGlass, flowers.length * PETALS]}>
        <cylinderGeometry args={[1, 1, 0.01, 18]} />
      </instancedMesh>
      <instancedMesh ref={centers} args={[undefined, undefined, flowers.length]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <instancedMesh ref={feet} args={[contactShadowGeometry, flowerFootMaterial, flowers.length]} dispose={null} />
      <instancedMesh
        ref={hits}
        args={[undefined, undefined, flowers.length]}
        onPointerOver={(e) => {
          const f = pick(e);
          if (!f) return;
          e.stopPropagation();
          onHoverSkill(f.skill.id);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHoverSkill(null);
          document.body.style.cursor = '';
        }}
        onClick={(e) => {
          const f = pick(e);
          if (!f) return;
          e.stopPropagation();
          onToggleSkill(f.skill.id);
        }}
      >
        <sphereGeometry args={[1, 8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </instancedMesh>

      {flowers.map((f, i) =>
        lit.has(f.skill.id) && f.skill.id !== hoveredSkill ? (
          <Html
            key={f.skill.id}
            ref={(el) => { nameTags.current[i] = el; }}
            position={[f.position[0], f.height + 0.3, f.position[2]]}
            center
            className={styles.skillName}
            zIndexRange={[2, 0]}
            // Decorative echo of the hive's skills, which the panel and the list view expose as text.
            aria-hidden
          >
            {f.skill.name}
          </Html>
        ) : null,
      )}

      {hovered && (
        <Html position={[hovered.position[0], hovered.height + 0.45, hovered.position[2]]} center className={styles.label} zIndexRange={[3, 0]}>
          <strong>{hovered.skill.name}</strong>
          <span>{hovered.hiveSlugs.map((s) => getHive(s)?.name ?? s).join(' · ')}</span>
        </Html>
      )}
    </group>
  );
}
