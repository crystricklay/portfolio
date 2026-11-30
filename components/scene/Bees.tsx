'use client';

import { Html } from '@react-three/drei';
import type { CalculatePosition } from '@react-three/drei/web/Html';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import {
  BufferAttribute,
  CapsuleGeometry,
  Color,
  DoubleSide,
  Matrix4,
  Object3D,
  PlaneGeometry,
  QuadraticBezierCurve3,
  Sphere,
  Vector3,
  type InstancedMesh,
  type Intersection,
  type Raycaster,
} from 'three';
import { beeVerses } from '@/content/beeVerses';
import { mulberry32, type FlowerModel, type HiveModel } from '@/lib/apiary';
import { DECOR_LAYER } from './layers';
import { flowerHead } from './Meadow';
import styles from './scene.module.css';

interface BeesProps {
  hives: HiveModel[];
  flowers: FlowerModel[];
  count: number;
  /** Shot mode and reduced motion render each bee at a fixed point in its flight. */
  frozenTime?: number;
  view: string;
}

interface BeeReply {
  beeIndex: number;
  verse: string;
  position: [number, number, number];
  tailOffset: number;
  below: boolean;
  view: string;
  utterance: SpeechSynthesisUtterance | null;
}

const BODY_LENGTH = 0.075;
const hitSphere = new Sphere(new Vector3(), 0.16);
const instanceMatrix = new Matrix4();
const hitPoint = new Vector3();

/** Generous pointer targets without drawing any extra meshes or recalculating instance bounds. */
function raycastBees(this: InstancedMesh, raycaster: Raycaster, intersections: Intersection[]) {
  for (let instanceId = 0; instanceId < this.count; instanceId++) {
    this.getMatrixAt(instanceId, instanceMatrix);
    hitSphere.center.setFromMatrixPosition(instanceMatrix).applyMatrix4(this.matrixWorld);
    if (!raycaster.ray.intersectSphere(hitSphere, hitPoint)) continue;
    const distance = raycaster.ray.origin.distanceTo(hitPoint);
    if (distance < raycaster.near || distance > raycaster.far) continue;
    intersections.push({ distance, point: hitPoint.clone(), object: this, instanceId });
  }
}

const projected = new Vector3();
function clampReplyX(x: number, width: number) {
  const gutter = Math.min(172, width / 2);
  return Math.max(gutter, Math.min(width - gutter, x));
}

const positionReply: CalculatePosition = (anchor, camera, { width, height }) => {
  projected.setFromMatrixPosition(anchor.matrixWorld).project(camera);
  const x = (projected.x + 1) * width / 2;
  const y = (1 - projected.y) * height / 2;
  return [clampReplyX(x, width), Math.max(72, Math.min(height - 16, y))];
};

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
 * Bodies and wings are two InstancedMeshes; wings flap every frame on the decorative layer.
 */
export function Bees({ hives, flowers, count, frozenTime, view }: BeesProps) {
  const bodies = useRef<InstancedMesh>(null);
  const wings = useRef<InstancedMesh>(null);
  const bodyGeo = useMemo(() => beeBodyGeometry(), []);
  const wingGeo = useMemo(() => wingGeometry(), []);
  const size = useThree((state) => state.size);
  const [reply, setReply] = useState<BeeReply | null>(null);
  const activeReply = reply?.view === view && reply.beeIndex < count ? reply : null;
  const flightTimes = useRef<number[]>([]);
  const previousVerse = useRef<string>(null);
  const speaking = useRef<SpeechSynthesisUtterance>(null);

  const stopSpeaking = useCallback(() => {
    if (!speaking.current) return;
    speaking.current = null;
    window.speechSynthesis.cancel();
  }, []);
  const dismiss = useCallback(() => {
    stopSpeaking();
    setReply(null);
  }, [stopSpeaking]);

  useEffect(() => {
    if (!reply) return;
    const timer = window.setTimeout(dismiss, activeReply ? 18_000 : 0);
    const escape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      dismiss();
    };
    window.addEventListener('keydown', escape, true);
    window.addEventListener('pointerdown', dismiss);
    window.addEventListener('pagehide', dismiss);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', escape, true);
      window.removeEventListener('pointerdown', dismiss);
      window.removeEventListener('pagehide', dismiss);
      if (speaking.current === reply.utterance) stopSpeaking();
    };
  }, [reply, activeReply, dismiss, stopSpeaking]);

  function recite(event: ThreeEvent<MouseEvent>) {
    if (event.instanceId === undefined || event.delta > 3) return;
    event.stopPropagation();
    const choices = beeVerses.filter((verse) => verse !== previousVerse.current);
    const verse = choices[Math.floor(Math.random() * choices.length)];
    previousVerse.current = verse;
    stopSpeaking();

    let utterance: SpeechSynthesisUtterance | null = null;
    if (window.speechSynthesis && typeof SpeechSynthesisUtterance !== 'undefined') {
      utterance = new SpeechSynthesisUtterance(verse);
      utterance.lang = 'en-US';
      speaking.current = utterance;
      window.speechSynthesis.speak(utterance);
    }
    const x = event.nativeEvent.clientX - size.left;
    setReply({
      beeIndex: event.instanceId,
      verse,
      utterance,
      position: event.point.toArray(),
      tailOffset: x - clampReplyX(x, size.width),
      below: event.nativeEvent.clientY - size.top < 198,
      view,
    });
  }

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
  }, [count]);

  const tmp = useMemo(
    () => ({ o: new Object3D(), p: new Vector3(), ahead: new Vector3(), wing: new Matrix4(), local: new Object3D() }),
    [],
  );

  useFrame(({ clock }, delta) => {
    if (!bodies.current || !wings.current) return;
    const time = frozenTime ?? clock.elapsedTime;
    const { o, p, ahead, wing, local } = tmp;
    routes.forEach((r, i) => {
      // Pause the speaker's flight clock. Its wings still flap on the scene clock.
      const previousTime = flightTimes.current[i];
      const flightTime = activeReply?.beeIndex === i
        ? previousTime ?? time
        : frozenTime ?? (previousTime === undefined ? time : previousTime + delta);
      flightTimes.current[i] = flightTime;
      // Ping-pong along the route, easing in and out (bees hover at flowers and hive entrances).
      const raw = (flightTime * r.speed + r.phase) % 2;
      const t = raw < 1 ? raw : 2 - raw;
      const eased = 0.5 - Math.cos(t * Math.PI) / 2;
      r.curve.getPoint(eased, p);
      r.curve.getPoint(Math.min(1, Math.max(0, eased + (raw < 1 ? 0.01 : -0.01))), ahead);
      p.y += Math.sin(flightTime * 5 + r.wobble) * 0.025;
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
      <instancedMesh
        ref={bodies}
        args={[bodyGeo, undefined, count]}
        frustumCulled={false}
        raycast={raycastBees}
        onClick={recite}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => { document.body.style.cursor = ''; }}
      >
        <meshStandardMaterial vertexColors roughness={0.45} metalness={0.1} />
      </instancedMesh>
      <instancedMesh ref={wings} args={[wingGeo, undefined, count * 2]} frustumCulled={false}>
        <meshPhysicalMaterial color="#f4f8fb" transparent opacity={0.45} roughness={0.15} side={DoubleSide} depthWrite={false} />
      </instancedMesh>
      {activeReply && (
        <Html position={activeReply.position} calculatePosition={positionReply} zIndexRange={[3, 3]} style={{ pointerEvents: 'none' }}>
          <div className={styles.beeBubble} data-below={activeReply.below || undefined}
            style={{ '--bee-tail-offset': `${activeReply.tailOffset}px` } as CSSProperties}>
            <p data-testid="bee-verse" role="status">{activeReply.verse}</p>
            <button
              type="button"
              className={styles.beeClose}
              aria-label="Close bee message"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                dismiss();
              }}
            >
              ×
            </button>
          </div>
        </Html>
      )}
    </group>
  );
}
