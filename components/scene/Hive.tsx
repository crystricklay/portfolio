'use client';

import { useGSAP } from '@gsap/react';
import { Html } from '@react-three/drei';
import { useThree, type ThreeEvent } from '@react-three/fiber';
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
import { CAP_COLLAR_HEIGHT, CAP_CROWN_HEIGHT, COS30, PLINTH_HEIGHT, PLINTH_SCALE, framesInZ, hiveCapHeight, hiveTop, presentedFrame, type PresentedFrame } from './layout';
import { Logo } from './Logo';
import { anodised, brushedMetal, contactShadowGeometry, contactShadowMaterial, glassMaterial, hiveFootMaterial, hiveLightMaterial, paleInlay, pedestal, stone, workplaceTrim } from './materials';
import { Nameplate } from './Nameplate';
import styles from './scene.module.css';

const HEX_TURN = Math.PI / 6; // turns three's 6-segment cylinders to match hexPrism (vertices on ±X)
const BAND = 0.018;

export interface HiveState {
  selected: boolean;
  /** Another hive is open: only this hive's lid stays above the floor. */
  lowered: boolean;
  hovered: boolean;
  focused: boolean;
  /** Linked to the active skill. */
  highlighted: boolean;
  selectedTier: number;
  selectedFrame: number | null;
  frameFocused: boolean;
}

interface HiveProps extends HiveState {
  model: HiveModel;
  reducedMotion: boolean;
  onSelect: (slug: string) => void;
  onHover: (slug: string | null) => void;
  onToggleFrameFocus: (slug: string, index: number) => void;
}

interface TierLayout {
  index: number;
  /** Bottom of the tier (the metal band sits here). */
  y: number;
  height: number;
  frost: number;
  frames: string[];
  frame: PresentedFrame;
}

function yearSpan(model: HiveModel) {
  const start = hiveStart(model.hive).slice(0, 4);
  const end = hiveEnd(model.hive)?.slice(0, 4);
  return end ? (end === start ? start : `${start} – ${end}`) : `${start} – now`;
}

export function Hive({ model, selected, lowered, hovered, focused, highlighted, selectedTier, selectedFrame, frameFocused, reducedMotion, onSelect, onHover, onToggleFrameFocus }: HiveProps) {
  const { hive, radius, tierHeights, currentWorkplace, position, facing } = model;
  const invalidate = useThree((s) => s.invalidate);
  const descent = useRef<Group>(null);
  const body = useRef<Group>(null);
  const lift = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const frameRefs = useRef<(Group | null)[][]>([]);
  const extendedFrame = useRef<Group | null>(null);

  const plinthR = radius * PLINTH_SCALE;
  const university = hive.type === 'university';
  const tiers = useMemo<TierLayout[]>(
    () =>
      tierHeights.map((h, i) => ({
        index: i,
        y: PLINTH_HEIGHT + tierHeights.slice(0, i).reduce((a, b) => a + b, 0),
        height: h,
        frost: Math.min(university ? 0.21 : 0.14, (h - BAND) * (university ? 0.21 : 0.14)),
        frames: hive.tiers[i].frames,
        frame: presentedFrame(radius, tierHeights, i),
      })),
    [tierHeights, hive.tiers, radius, university],
  );
  const top = hiveTop(tierHeights);

  const duration = reducedMotion ? 0 : 1;
  // Invalidate on every step and at the end: with reduced motion the canvas renders on demand.
  const tween = { onUpdate: invalidate, onComplete: invalidate, overwrite: 'auto' as const };

  useGSAP(() => {
    const moving = descent.current;
    const bodyGroup = body.current;
    if (!moving || !bodyGroup) return;
    // Keep the lid interactive and skip glass and frame draws once the body is underground.
    if (!lowered) bodyGroup.visible = true;
    gsap.to(moving.position, {
      y: lowered ? -top : 0,
      duration: 0.9 * duration,
      ease: 'power3.inOut',
      ...tween,
      onComplete: () => {
        bodyGroup.visible = !lowered;
        invalidate();
      },
    });
  }, { dependencies: [lowered, duration, top] });

  useGSAP(() => {
    if (!lift.current) return;
    gsap.to(lift.current.position, { y: (hovered || focused) && !selected && !lowered ? 0.1 : 0, duration: 0.45 * duration, ease: 'power3.out', ...tween });
  }, { dependencies: [hovered, focused, selected, lowered, duration] });

  useGSAP(() => {
    if (!ring.current) return;
    const on = selected || focused || hovered || highlighted;
    gsap.to(ring.current.scale, { x: on ? 1 : 0.7, y: on ? 1 : 0.7, z: on ? 1 : 0.7, duration: 0.4 * duration, ease: 'power2.out', ...tween });
    gsap.to(ring.current.material, { opacity: on ? (selected ? 0.95 : 0.6) : 0, duration: 0.3 * duration, ...tween });
  }, { dependencies: [selected, focused, hovered, highlighted, duration] });

  // Retract the previous frame before sliding the next one out. Both stay at their tier height.
  useGSAP(() => {
    const previous = extendedFrame.current;
    extendedFrame.current = selected && selectedFrame !== null
      ? frameRefs.current[selectedTier]?.[selectedFrame] ?? null
      : null;
    tiers.forEach((tier) => {
      const parkedZ = framesInZ(tier.frames.length, radius);
      const position = tier.frame.position;
      tier.frames.forEach((_, i) => {
        const g = frameRefs.current[tier.index]?.[i];
        if (!g) return;
        const out = g === extendedFrame.current;
        if (!out && g.position.x === 0 && g.position.z === parkedZ[i] && !gsap.isTweening(g.position)) return;
        gsap.to(g.position, {
          x: out ? position.x : 0,
          z: out ? position.z : parkedZ[i],
          duration: (out ? 0.48 : 0.26) * duration,
          delay: out && previous && previous !== g ? 0.26 * duration : 0,
          ease: 'power2.inOut',
          ...tween,
          overwrite: true,
        });
      });
    });
  }, { dependencies: [selected, selectedTier, selectedFrame, duration, tiers, radius] });

  const actions = {
    onClick: (event: ThreeEvent<MouseEvent>) => {
      event.stopPropagation();
      onHover(null);
      document.body.style.cursor = '';
      onSelect(hive.slug);
    },
    onPointerOver: (event: ThreeEvent<PointerEvent>) => {
      event.stopPropagation();
      onHover(hive.slug);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      onHover(null);
      document.body.style.cursor = '';
    },
  };

  return (
    <group position={position} rotation-y={facing} name={`hive-${hive.slug}`}>
      <mesh
        geometry={contactShadowGeometry}
        material={contactShadowMaterial}
        position-y={0.004}
        scale={plinthR * 3.35}
        dispose={null}
      />
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.006} scale={0.7}>
        <ringGeometry args={[plinthR * 1.12, plinthR * 1.2, 6, 1, HEX_TURN]} />
        <meshBasicMaterial color={tokens.accent} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>

      <group ref={descent}>
        <mesh
          geometry={contactShadowGeometry}
          material={hiveFootMaterial}
          position-y={0.008}
          scale={plinthR * 2.75}
          dispose={null}
        />
        <group ref={lift}>
          <group ref={body} {...(lowered ? undefined : actions)}>
            <mesh geometry={hexPrism(plinthR, PLINTH_HEIGHT, 0.03)} material={university ? stone : pedestal} />
            <mesh position-y={PLINTH_HEIGHT + BAND + 0.004} rotation-x={-Math.PI / 2} material={hiveLightMaterial}>
              <ringGeometry args={[radius * 0.982, radius * 1.048, 6]} />
            </mesh>

            {tiers.map((tier) => {
              const g0 = tier.y + BAND;
              const clearH = tier.height - BAND - 2 * tier.frost;
              const activeIndex = selected && tier.index === selectedTier ? selectedFrame : null;
              const parkedZ = framesInZ(tier.frames.length, radius);
              return (
                <group key={tier.index}>
                  <mesh position-y={tier.y} geometry={hexPrism(radius * 1.02, BAND, 0.006)} material={university ? stone : brushedMetal} />
                  <mesh position-y={g0} geometry={hexPrism(radius, tier.frost, 0.012)} material={glassMaterial(hive.type, true)} />
                  <mesh position-y={g0 + tier.frost} geometry={hexPrism(radius, clearH, 0.02)} material={glassMaterial(hive.type, false)} />
                  <mesh position-y={g0 + tier.frost + clearH} geometry={hexPrism(radius, tier.frost, 0.012)} material={glassMaterial(hive.type, true)} />
                  {tier.frames.map((frame, i) => (
                    <Frame
                      key={frame}
                      ref={(g) => {
                        (frameRefs.current[tier.index] ??= [])[i] = g;
                      }}
                      initial={[0, tier.frame.position.y, parkedZ[i]]}
                      size={tier.frame.size}
                      extended={activeIndex === i}
                      inscription={activeIndex === i && frameFocused ? frame : undefined}
                      onClick={activeIndex === i ? (e) => {
                        e.stopPropagation();
                        onToggleFrameFocus(hive.slug, i);
                      } : undefined}
                    />
                  ))}
                </group>
              );
            })}
          </group>

          <group {...actions}>
            <Cap model={model} y={top} />
          </group>

          {hovered && !selected && (
            <Html position={[0, top + hiveCapHeight(hive.type) + 0.32, 0]} center className={styles.label} zIndexRange={[3, 0]}>
              <strong>{hive.name}</strong>
              <span>
                {currentWorkplace ? 'Current workplace' : HIVE_TYPE_LABEL[hive.type]} · {formatPeriod(hiveStart(hive), hiveEnd(hive))}
              </span>
            </Html>
          )}
        </group>
      </group>
    </group>
  );
}

function Cap({ model, y }: { model: HiveModel; y: number }) {
  const { hive, radius, currentWorkplace } = model;
  const university = hive.type === 'university';
  const project = hive.type === 'project';
  const collar = CAP_COLLAR_HEIGHT;
  const crown = CAP_CROWN_HEIGHT[hive.type];
  const collarRadius = radius * (project ? 1 : 1.055);
  const logoY = project ? collar : hiveCapHeight(hive.type);
  const logoMaterial = university || currentWorkplace ? anodised : paleInlay;

  return (
    <group position-y={y}>
      <mesh geometry={hexPrism(collarRadius, collar, 0.016)} material={university ? stone : brushedMetal} />
      <group position={[0, collar / 2, collarRadius * COS30 + 0.004]}>
        <Nameplate
          title={hive.shortName ?? hive.name}
          meta={currentWorkplace ? 'Current workplace' : yearSpan(model)}
          width={collarRadius * 0.94}
          height={collar * 0.85}
          currentWorkplace={currentWorkplace}
        />
      </group>

      {university ? (
        <mesh position-y={collar + crown / 2} rotation-y={HEX_TURN} material={stone}>
          <cylinderGeometry args={[radius * 0.76, radius * 1.13, crown, 6]} />
        </mesh>
      ) : project ? (
        <mesh position-y={collar + crown / 2} rotation-x={Math.PI / 2} rotation-z={HEX_TURN} material={brushedMetal}>
          <torusGeometry args={[radius, crown / 2, 6, 6]} />
        </mesh>
      ) : (
        <mesh position-y={collar} geometry={hexPrism(radius * 1.13, crown, 0.014)} material={currentWorkplace ? workplaceTrim : brushedMetal} />
      )}

      {hive.logo && (
        <Suspense fallback={null}>
          <group position-y={logoY + 0.001} rotation-x={-Math.PI / 2}>
            <Logo url={withBase(hive.logo)} size={radius * (university ? 0.91 : 1.05)} material={logoMaterial} />
          </group>
        </Suspense>
      )}
    </group>
  );
}
