'use client';

import { useGSAP } from '@gsap/react';
import { Html } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import gsap from 'gsap';
import { Suspense, useMemo, useRef } from 'react';
import type { Group, Mesh } from 'three';
import type { HiveModel } from '@/lib/apiary';
import { withBase } from '@/lib/config';
import { HIVE_TYPE_LABEL } from '@/lib/content';
import { formatPeriod } from '@/lib/dates';
import { hiveEnd, hiveStart } from '@/lib/hiveMetrics';
import { tokens } from '@/lib/tokens';
import { Frame } from './Frame';
import { hexPrism } from './hexGeometry';
import { COS30, PLINTH_HEIGHT, frameLiftPose, frameSize, framesInZ, hiveTop } from './layout';
import { Logo } from './Logo';
import { accentGlow, anodised, brushedMetal, glassMaterial, pedestal, stone } from './materials';
import { Nameplate } from './Nameplate';
import styles from './scene.module.css';

const HEX_TURN = Math.PI / 6; // turns three's 6-segment cylinders to match hexPrism (vertices on ±X)
const BAND = 0.018;

export interface HiveState {
  selected: boolean;
  /** Another hive is open: this one sinks below the floor to leave a clean stage. */
  offstage: boolean;
  hovered: boolean;
  focused: boolean;
  /** Linked to the active skill. */
  highlighted: boolean;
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

interface TierLayout {
  index: number;
  /** Bottom of the tier (the metal band sits here). */
  y: number;
  height: number;
  frost: number;
  frames: string[];
}

function yearSpan(model: HiveModel) {
  const start = hiveStart(model.hive).slice(0, 4);
  const end = hiveEnd(model.hive)?.slice(0, 4);
  return end ? (end === start ? start : `${start} – ${end}`) : `${start} – now`;
}

export function Hive({ model, selected, offstage, hovered, focused, highlighted, selectedTier, hoveredFrame, reducedMotion, onSelect, onHover, onHoverFrame }: HiveProps) {
  const { hive, radius, tierHeights, current, position, facing } = model;
  const invalidate = useThree((s) => s.invalidate);
  const root = useRef<Group>(null);
  const lift = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const frameRefs = useRef<(Group | null)[][]>([]);

  const plinthR = radius * 1.16;
  const tiers = useMemo<TierLayout[]>(
    () =>
      tierHeights.map((h, i) => ({
        index: i,
        y: PLINTH_HEIGHT + tierHeights.slice(0, i).reduce((a, b) => a + b, 0),
        height: h,
        frost: Math.min(0.16, (h - BAND) * 0.16),
        frames: hive.tiers[i].frames,
      })),
    [tierHeights, hive.tiers],
  );
  const top = hiveTop(tierHeights);

  const duration = reducedMotion ? 0 : 1;
  // Invalidate on every step and at the end: with reduced motion the canvas renders on demand.
  const tween = { onUpdate: invalidate, onComplete: invalidate, overwrite: 'auto' as const };

  useGSAP(() => {
    const g = root.current;
    if (!g) return;
    // Offstage hives are hidden once they are below the floor, so they cost nothing while another
    // hive is open (they would still render, including in the transmission pass).
    if (!offstage) g.visible = true;
    gsap.to(g.position, {
      y: offstage ? -(top + 0.6) : 0,
      duration: 0.9 * duration,
      delay: offstage ? 0 : 0.25 * duration,
      ease: 'power3.inOut',
      ...tween,
      onComplete: () => {
        g.visible = !offstage;
        invalidate();
      },
    });
  }, { dependencies: [offstage, duration, top] });

  useGSAP(() => {
    if (!lift.current) return;
    gsap.to(lift.current.position, { y: (hovered || focused) && !selected ? 0.1 : 0, duration: 0.45 * duration, ease: 'power3.out', ...tween });
  }, { dependencies: [hovered, focused, selected, duration] });

  useGSAP(() => {
    if (!ring.current) return;
    const on = selected || focused || hovered || highlighted;
    gsap.to(ring.current.scale, { x: on ? 1 : 0.7, y: on ? 1 : 0.7, z: on ? 1 : 0.7, duration: 0.4 * duration, ease: 'power2.out', ...tween });
    gsap.to(ring.current.material, { opacity: on ? (selected ? 0.95 : 0.6) : 0, duration: 0.3 * duration, ...tween });
  }, { dependencies: [selected, focused, hovered, highlighted, duration] });

  // Frames: lift straight up out of the hive top, then spread into a shallow arc of cards.
  useGSAP(() => {
    tiers.forEach((tier) => {
      const size = frameSize(radius, tier.height);
      const parkedZ = framesInZ(tier.frames.length, radius);
      const out = selected && tier.index === selectedTier;
      tier.frames.forEach((_, i) => {
        const g = frameRefs.current[tier.index]?.[i];
        if (!g) return;
        const parkedY = tier.y + tier.height / 2;
        const pose = frameLiftPose(i, tier.frames.length, size, top);
        const tl = gsap.timeline({ defaults: { ease: 'power3.inOut', ...tween } });
        if (out) {
          tl.to(g.position, { x: 0, z: parkedZ[i], y: pose.y, duration: 0.55 * duration, delay: i * 0.05 * duration })
            .to(g.position, { x: pose.x, z: pose.z, duration: 0.5 * duration })
            .to(g.rotation, { y: pose.rotY, duration: 0.5 * duration }, '<');
        } else {
          tl.to(g.rotation, { y: 0, duration: 0.35 * duration })
            .to(g.position, { x: 0, z: parkedZ[i], duration: 0.35 * duration }, '<')
            .to(g.position, { y: parkedY, duration: 0.5 * duration });
        }
      });
    });
  }, { dependencies: [selected, selectedTier, duration] });

  // Hover only nudges the hovered frame up; it must not restart the lift timelines above.
  useGSAP(() => {
    if (!selected) return;
    const tier = tiers[selectedTier];
    if (!tier) return;
    const size = frameSize(radius, tier.height);
    tier.frames.forEach((_, i) => {
      const g = frameRefs.current[tier.index]?.[i];
      if (!g) return;
      const pose = frameLiftPose(i, tier.frames.length, size, top);
      gsap.to(g.position, { y: pose.y + (hoveredFrame === i ? 0.07 : 0), duration: 0.2 * duration, ease: 'power2.out', ...tween });
    });
  }, { dependencies: [hoveredFrame] });

  const plateWidth = plinthR * 0.9; // a regular hexagon's face is as wide as its radius
  return (
    <group ref={root} position={position} rotation-y={facing} name={`hive-${hive.slug}`}>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.006} scale={0.7}>
        <ringGeometry args={[plinthR * 1.12, plinthR * 1.2, 6, 1, HEX_TURN]} />
        <meshBasicMaterial color={tokens.accent} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>

      <group
        ref={lift}
        onClick={(e) => {
          // three's raycaster ignores `visible`, so hidden offstage hives must not react.
          if (offstage) return;
          e.stopPropagation();
          onSelect(hive.slug);
        }}
        onPointerOver={(e) => {
          if (offstage) return;
          e.stopPropagation();
          onHover(hive.slug);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          onHover(null);
          document.body.style.cursor = '';
        }}
      >
        {/* Gallery pedestal with the nameplate on its front face */}
        <mesh geometry={hexPrism(plinthR, PLINTH_HEIGHT, 0.03)} material={hive.type === 'university' ? stone : pedestal} castShadow receiveShadow />
        <group position={[0, PLINTH_HEIGHT * 0.5, plinthR * COS30 + 0.004]}>
          <Nameplate title={hive.shortName ?? hive.name} meta={yearSpan(model)} width={plateWidth} height={PLINTH_HEIGHT * 0.7} />
        </group>

        {tiers.map((tier) => {
          const g0 = tier.y + BAND;
          const clearH = tier.height - BAND - 2 * tier.frost;
          const out = selected && tier.index === selectedTier;
          return (
            <group key={tier.index}>
              <mesh position-y={tier.y} geometry={hexPrism(radius * 1.02, BAND, 0.006)} material={brushedMetal} />
              <mesh position-y={g0} geometry={hexPrism(radius, tier.frost, 0.012)} material={glassMaterial(hive.type, true)} />
              <mesh position-y={g0 + tier.frost} geometry={hexPrism(radius, clearH, 0.02)} material={glassMaterial(hive.type, false)} castShadow />
              <mesh position-y={g0 + tier.frost + clearH} geometry={hexPrism(radius, tier.frost, 0.012)} material={glassMaterial(hive.type, true)} />
              {tier.frames.map((frame, i) => (
                <Frame
                  key={frame}
                  ref={(g) => {
                    (frameRefs.current[tier.index] ??= [])[i] = g;
                  }}
                  initial={[0, tier.y + tier.height / 2, framesInZ(tier.frames.length, radius)[i]]}
                  size={frameSize(radius, tier.height)}
                  highlighted={out && hoveredFrame === i}
                  detailed={out}
                  onPointerOver={(e) => {
                    if (!out) return;
                    e.stopPropagation();
                    onHoverFrame(i);
                  }}
                  onPointerOut={() => {
                    if (out) onHoverFrame(null);
                  }}
                />
              ))}
            </group>
          );
        })}

        <Cap type={hive.type} radius={radius} y={top} current={current} />

        {hive.logo && (
          <Suspense fallback={null}>
            <group position-y={top + capHeight(hive.type) + 0.001} rotation-x={-Math.PI / 2}>
              <Logo url={withBase(hive.logo)} size={radius * 1.05} material={hive.type === 'project' ? brushedMetal : anodised} />
            </group>
          </Suspense>
        )}

        {hovered && !selected && (
          <Html position={[0, top + 0.6, 0]} center className={styles.label} zIndexRange={[3, 0]}>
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

function capHeight(type: HiveModel['hive']['type']) {
  return type === 'university' ? 0.2 : type === 'project' ? 0.03 : 0.07;
}

function Cap({ type, radius, y, current }: { type: HiveModel['hive']['type']; radius: number; y: number; current: boolean }) {
  const glow = current && <mesh position-y={y} geometry={hexPrism(radius * 1.035, 0.012, 0.004)} material={accentGlow} />;
  if (type === 'project') {
    return (
      <group>
        {glow}
        <mesh position-y={y + 0.015} rotation-x={Math.PI / 2} rotation-z={HEX_TURN} material={brushedMetal}>
          <torusGeometry args={[radius, 0.02, 6, 6]} />
        </mesh>
      </group>
    );
  }
  if (type === 'university') {
    return (
      <group>
        {glow}
        <mesh position-y={y + 0.012} geometry={hexPrism(radius * 1.06, 0.06, 0.012)} material={stone} castShadow />
        <mesh position-y={y + 0.072 + 0.065} rotation-y={HEX_TURN} material={stone} castShadow>
          <cylinderGeometry args={[radius * 0.62, radius, 0.13, 6]} />
        </mesh>
      </group>
    );
  }
  return (
    <group>
      {glow}
      <mesh position-y={y + 0.012} geometry={hexPrism(radius * 1.06, 0.058, 0.014)} material={brushedMetal} castShadow />
    </group>
  );
}
