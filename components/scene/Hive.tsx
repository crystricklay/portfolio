'use client';

import { useGSAP } from '@gsap/react';
import { Html } from '@react-three/drei';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import gsap from 'gsap';
import { useMemo, useRef } from 'react';
import type { Group, Mesh } from 'three';
import { HIVE_TYPE_LABEL } from '@/lib/content';
import type { HiveModel } from '@/lib/apiary';
import { formatPeriod } from '@/lib/dates';
import { hiveEnd, hiveStart, monogramFor } from '@/lib/hiveMetrics';
import { tokens } from '@/lib/tokens';
import { glassMaterial, metalMaterial, stoneMaterial } from './materials';
import { getHoneycombTexture, getMonogramTexture } from './textures';
import styles from './scene.module.css';

const HEX_TURN = Math.PI / 6; // turns a 6-segment cylinder so a flat face points to +Z
const COS30 = Math.cos(Math.PI / 6);
const BAND = 0.035;

export interface HiveState {
  selected: boolean;
  hovered: boolean;
  focused: boolean;
  /** Linked to the active skill. */
  highlighted: boolean;
  /** Another skill is active and this hive does not use it. */
  dimmed: boolean;
  selectedTier: number;
  hoveredFrame: number | null;
}

interface HiveProps extends HiveState {
  model: HiveModel;
  reducedMotion: boolean;
  onSelect: (slug: string) => void;
  onHover: (slug: string | null) => void;
  onHoverFrame: (index: number | null) => void;
}

/** Frame layout when pulled out: fanned to the hive's right (+X) like a row of cards. */
export function frameFanOffset(model: HiveModel, frameWidth: number, i: number): [number, number] {
  return [model.radius + 0.35 + frameWidth / 2 + i * frameWidth * 0.66, 0.12 + i * 0.05];
}

export function Hive({ model, selected, hovered, focused, highlighted, dimmed, selectedTier, hoveredFrame, reducedMotion, onSelect, onHover, onHoverFrame }: HiveProps) {
  const { hive, radius, tierHeights, current, position, facing } = model;
  const invalidate = useThree((s) => s.invalidate);
  const root = useRef<Group>(null);
  const lift = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const frameRefs = useRef<(Mesh | null)[][]>([]);

  const honeycomb = useMemo(() => getHoneycombTexture(), []);
  const monogram = useMemo(() => getMonogramTexture(monogramFor(hive)), [hive]);
  const glass = glassMaterial(hive.type);
  const plinth = hive.type === 'university' ? { r: radius * 1.14, h: 0.22, mat: stoneMaterial } : { r: radius * 1.06, h: 0.1, mat: metalMaterial };
  const frameWidth = 2 * radius * COS30 * 0.8;

  // Stack tiers on the plinth.
  const tiers = useMemo(
    () =>
      tierHeights.map((h, i) => ({
        index: i,
        y: plinth.h + tierHeights.slice(0, i).reduce((a, b) => a + b, 0),
        h,
        frames: hive.tiers[i].frames,
      })),
    [tierHeights, hive.tiers, plinth.h],
  );
  const top = tiers[tiers.length - 1].y + tiers[tiers.length - 1].h;

  const duration = reducedMotion ? 0 : 1;
  // Invalidate on every step and at the end: with reduced motion the canvas renders on demand and tweens are instant.
  const tweenDefaults = { onUpdate: invalidate, onComplete: invalidate, overwrite: 'auto' as const };

  // Hover / focus lift.
  useGSAP(() => {
    if (!lift.current) return;
    gsap.to(lift.current.position, { y: hovered || focused ? 0.14 : 0, duration: 0.45 * duration, ease: 'power3.out', ...tweenDefaults });
  }, { dependencies: [hovered, focused, duration] });

  // Ground ring: selection, focus and skill highlight.
  useGSAP(() => {
    if (!ring.current) return;
    const on = selected || focused || hovered || highlighted;
    gsap.to(ring.current.scale, { x: on ? 1 : 0.6, y: on ? 1 : 0.6, z: on ? 1 : 0.6, duration: 0.4 * duration, ease: 'power2.out', ...tweenDefaults });
    gsap.to(ring.current.material, { opacity: on ? (selected ? 1 : 0.65) : 0, duration: 0.3 * duration, ...tweenDefaults });
  }, { dependencies: [selected, focused, hovered, highlighted, duration] });

  // Pull the selected tier's frames out of the hive; push everything else back in.
  useGSAP(() => {
    tiers.forEach((tier) => {
      const out = selected && tier.index === selectedTier;
      tier.frames.forEach((_, i) => {
        const mesh = frameRefs.current[tier.index]?.[i];
        if (!mesh) return;
        const inZ = framesInZ(tier.frames.length, radius)[i];
        const [fx, fz] = frameFanOffset(model, frameWidth, i);
        const lifted = out && hoveredFrame === i ? 0.12 : 0;
        gsap.to(mesh.position, {
          x: out ? fx : 0,
          y: tier.y + tier.h / 2 + lifted,
          z: out ? fz : inZ,
          duration: 0.8 * duration,
          delay: out ? i * 0.06 * duration : 0,
          ease: 'power3.inOut',
          ...tweenDefaults,
        });
      });
    });
  }, { dependencies: [selected, selectedTier, hoveredFrame, duration] });

  const stop = (e: ThreeEvent<PointerEvent | MouseEvent>) => e.stopPropagation();
  const combColor = dimmed ? '#9ea7af' : tokens.comb;

  return (
    <group ref={root} position={position} rotation-y={facing} name={`hive-${hive.slug}`}>
      {/* Ground ring */}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.012} scale={0.6}>
        <ringGeometry args={[radius * 1.28, radius * 1.4, 6, 1, HEX_TURN]} />
        <meshBasicMaterial color={tokens.accent} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>

      <group
        ref={lift}
        onClick={(e) => {
          stop(e);
          onSelect(hive.slug);
        }}
        onPointerOver={(e) => {
          stop(e);
          onHover(hive.slug);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = '';
        }}
      >
        {/* Plinth */}
        <mesh position-y={plinth.h / 2} rotation-y={HEX_TURN} material={plinth.mat} castShadow>
          <cylinderGeometry args={[plinth.r, plinth.r * 1.02, plinth.h, 6]} />
        </mesh>

        {tiers.map((tier) => (
          <group key={tier.index}>
            {/* Metal band between tiers */}
            <mesh position-y={tier.y + BAND / 2} rotation-y={HEX_TURN} material={metalMaterial}>
              <cylinderGeometry args={[radius * 1.025, radius * 1.025, BAND, 6]} />
            </mesh>
            {/* Frosted glass body */}
            <mesh position-y={tier.y + BAND + (tier.h - BAND) / 2} rotation-y={HEX_TURN} material={glass}>
              <cylinderGeometry args={[radius, radius, tier.h - BAND - 0.01, 6]} />
            </mesh>
            {/* Comb frames (opaque, visible through the glass) */}
            {tier.frames.map((frame, i) => (
              <mesh
                key={frame}
                ref={(m) => {
                  (frameRefs.current[tier.index] ??= [])[i] = m;
                }}
                position={[0, tier.y + tier.h / 2, framesInZ(tier.frames.length, radius)[i]]}
                onPointerOver={(e) => {
                  if (!selected || tier.index !== selectedTier) return;
                  stop(e);
                  onHoverFrame(i);
                }}
                onPointerOut={() => {
                  if (selected && tier.index === selectedTier) onHoverFrame(null);
                }}
              >
                <boxGeometry args={[frameWidth, Math.max(0.2, tier.h * 0.72), 0.028]} />
                <meshStandardMaterial
                  color={combColor}
                  map={honeycomb}
                  bumpMap={honeycomb}
                  bumpScale={1.5}
                  roughness={0.55}
                  emissive={tokens.accent}
                  emissiveIntensity={selected && tier.index === selectedTier && hoveredFrame === i ? 1.6 : current ? 0.22 : 0}
                  toneMapped={!(selected && hoveredFrame === i)}
                />
              </mesh>
            ))}
          </group>
        ))}

        {/* Etched monogram on the front face of the bottom tier */}
        <mesh position={[0, tiers[0].y + tiers[0].h / 2, radius * COS30 + 0.004]}>
          <planeGeometry args={[frameWidth * 0.78, frameWidth * 0.78]} />
          <meshStandardMaterial color="#ffffff" alphaMap={monogram} transparent opacity={dimmed ? 0.25 : 0.85} roughness={1} depthWrite={false} />
        </mesh>

        <Cap type={hive.type} radius={radius} y={top} />

        {current && <pointLight position-y={top * 0.55} color={tokens.accent} intensity={0.7} distance={2.4} decay={2} />}

        {hovered && !selected && (
          <Html position={[0, top + 0.55, 0]} center className={styles.label} zIndexRange={[3, 0]}>
            <strong>{hive.name}</strong>
            <span>
              {HIVE_TYPE_LABEL[hive.type]} · {formatPeriod(hiveStart(hive), hiveEnd(hive))}
            </span>
          </Html>
        )}
      </group>
    </group>
  );
}

function framesInZ(count: number, radius: number): number[] {
  const span = radius * 1.0;
  if (count === 1) return [0];
  return Array.from({ length: count }, (_, i) => -span / 2 + (i * span) / (count - 1));
}

function Cap({ type, radius, y }: { type: HiveModel['hive']['type']; radius: number; y: number }) {
  if (type === 'project') {
    // Open lattice: a hex rim and a few spokes.
    return (
      <group position-y={y + 0.03}>
        <mesh rotation-x={Math.PI / 2} rotation-z={HEX_TURN} material={metalMaterial}>
          <torusGeometry args={[radius, 0.03, 6, 6]} />
        </mesh>
        {[0, 1, 2].map((k) => (
          <mesh key={k} rotation-y={(k * Math.PI) / 3} material={metalMaterial}>
            <boxGeometry args={[radius * 2 * COS30, 0.025, 0.025]} />
          </mesh>
        ))}
      </group>
    );
  }
  if (type === 'university') {
    return (
      <mesh position-y={y + 0.16} rotation-y={HEX_TURN} material={stoneMaterial} castShadow>
        <cylinderGeometry args={[radius * 0.55, radius * 1.12, 0.32, 6]} />
      </mesh>
    );
  }
  return (
    <group position-y={y}>
      <mesh position-y={0.045} rotation-y={HEX_TURN} material={metalMaterial} castShadow>
        <cylinderGeometry args={[radius * 1.06, radius * 1.06, 0.09, 6]} />
      </mesh>
      <mesh position-y={0.13} rotation-y={HEX_TURN} material={metalMaterial}>
        <cylinderGeometry args={[radius * 0.18, radius * 0.22, 0.08, 6]} />
      </mesh>
    </group>
  );
}
