'use client';

import { Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { MEADOW } from '@/lib/apiary';
import { apiary, meadow } from '@/lib/content';
import { downgrade, type Quality } from '@/lib/quality';
import { tokens } from '@/lib/tokens';
import { useApiary } from '@/state/store';
import { Bees } from './Bees';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { Hive } from './Hive';
import { presentedFrame } from './layout';
import { applyQualityToMaterials, warmLight } from './materials';
import { Meadow } from './Meadow';
import { SkillLinks } from './SkillLinks';

const FLOOR_RADIUS = MEADOW.outerRadius + 0.95;

interface SceneProps {
  selectedSlug: string | null;
  introActive: boolean;
  quality: Exclude<Quality, 'low'>;
  onSelect: (slug: string) => void;
  paused: boolean;
}

export function Scene({ selectedSlug, introActive, quality, onSelect, paused }: SceneProps) {
  const getThree = useThree((s) => s.get);
  const prefersReducedMotion = useApiary((s) => s.reducedMotion);
  const shot = useApiary((s) => s.shot);
  // Shot mode behaves like reduced motion for tweens and camera, but still renders the bees (frozen).
  const reducedMotion = prefersReducedMotion || shot;
  const pinned = useApiary((s) => s.qualityPinned);
  const setQuality = useApiary((s) => s.setQuality);
  const hoveredSlug = useApiary((s) => s.hoveredSlug);
  const focusedSlug = useApiary((s) => s.focusedSlug);
  const activeSkill = useApiary((s) => s.activeSkill);
  const hoveredSkill = useApiary((s) => s.hoveredSkill);
  const tierBySlug = useApiary((s) => s.tierBySlug);
  const selectedFrame = useApiary((s) => selectedSlug ? s.frameBySlug[selectedSlug] ?? 0 : null);
  const inspectedFrame = useApiary((s) => selectedSlug && s.frameFocusSlug === selectedSlug ? s.frameBySlug[selectedSlug] : null);
  const resetSignal = useApiary((s) => s.resetToken);
  const setHovered = useApiary((s) => s.setHovered);
  const toggleFrameFocus = useApiary((s) => s.toggleFrameFocus);
  const setHoveredSkill = useApiary((s) => s.setHoveredSkill);
  const setActiveSkill = useApiary((s) => s.setActiveSkill);

  // Compile every material up front (in parallel where the driver supports it) and only then flag the
  // scene as ready. Software renderers can block the main thread for seconds on the first frame otherwise.
  const setSceneReady = useApiary((s) => s.setSceneReady);
  useEffect(() => {
    let cancelled = false;
    const { gl: renderer, scene, camera } = getThree();
    renderer
      .compileAsync(scene, camera)
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) requestAnimationFrame(() => !cancelled && setSceneReady(true));
      });
    return () => {
      cancelled = true;
      setSceneReady(false);
    };
  }, [getThree, setSceneReady]);

  // Full-resolution refraction keeps the glass crisp; the medium tier reduces DPR and bee density.
  useEffect(() => {
    getThree().gl.transmissionResolutionScale = quality === 'high' ? 1 : 0.5;
    applyQualityToMaterials(quality);
  }, [getThree, quality]);

  const selected = apiary.find((h) => h.hive.slug === selectedSlug) ?? null;
  const tierOf = (slug: string) => tierBySlug[slug] ?? apiary.find((h) => h.hive.slug === slug)!.hive.tiers.length - 1;
  const skill = hoveredSkill ?? activeSkill;
  const hoveredHive = hoveredSlug ? (apiary.find((h) => h.hive.slug === hoveredSlug) ?? null) : null;
  // Hovering a lowered lid is for navigation. Its old tower height would leave trails floating.
  const linkHive = skill || selected ? null : hoveredHive;

  const { lit, pairs } = useMemo(() => {
    if (skill) {
      const flower = meadow.find((f) => f.skill.id === skill);
      if (!flower) return { lit: new Set<string>(), pairs: [] };
      return {
        lit: new Set([skill]),
        pairs: apiary.filter((h) => (!selected || h === selected) && h.hive.skills.includes(skill)).map((hive) => ({ hive, flower })),
      };
    }
    if (linkHive) {
      return {
        lit: new Set(linkHive.hive.skills),
        pairs: meadow.filter((f) => linkHive.hive.skills.includes(f.skill.id)).map((flower) => ({ hive: linkHive, flower })),
      };
    }
    return { lit: new Set<string>(), pairs: [] };
  }, [skill, linkHive, selected]);

  const selectedTier = selected ? tierOf(selected.hive.slug) : 0;
  const frame = useMemo(
    () => selected ? presentedFrame(selected.radius, selected.tierHeights, selectedTier) : null,
    [selected, selectedTier],
  );

  return (
    <>
      <color attach="background" args={[tokens.fog]} />
      <fog attach="fog" args={[tokens.fog, 22, 50]} />

      {/* Gallery lighting from light formers (no HDRI, no CDN). Tall strips draw crisp vertical
          highlights along the bevelled glass edges; a large soft box keeps the tops bright. */}
      <Environment resolution={512} frames={1}>
        <Lightformer form="rect" intensity={1.6} position={[0, 10, 0]} rotation-x={Math.PI / 2} scale={[16, 16, 1]} />
        {[-1, 1].map((side) => (
          <Lightformer key={side} form="rect" intensity={2.2} position={[side * 9, 4, 3]} rotation-y={(side * -Math.PI) / 2} scale={[0.7, 10, 1]} />
        ))}
        <Lightformer form="rect" intensity={1.4} position={[0, 4, 11]} scale={[0.6, 10, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[0, 4, -11]} rotation-y={Math.PI} scale={[12, 3, 1]} />
        <Lightformer form="rect" color={warmLight} intensity={2} position={[0, 0.55, 8]} scale={[14, 0.9, 1]} />
        <Lightformer form="ring" intensity={0.5} color={tokens.accent} position={[-6, 6, -8]} scale={4} />
      </Environment>
      <hemisphereLight args={['#ffffff', '#bdcdd8', 0.55]} />
      <directionalLight position={[-4, 9, 6]} intensity={1.15} color="#fff8f3" />
      <directionalLight position={[6, 3, -8]} intensity={0.6} color="#d2eafa" />
      <directionalLight position={[1, -1, 5]} intensity={0.3} color={warmLight} />

      <mesh position-y={-0.115} rotation-x={-Math.PI / 2} name="ground">
        <circleGeometry args={[70, 96]} />
        <meshStandardMaterial color={tokens.fog} roughness={1} />
      </mesh>
      <mesh position-y={-0.05} name="gallery-floor">
        <cylinderGeometry args={[FLOOR_RADIUS, FLOOR_RADIUS, 0.1, 96]} />
        <meshStandardMaterial color="#c2d4e5" roughness={0.57} metalness={0.1} />
      </mesh>
      <mesh position-y={0.002} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[FLOOR_RADIUS - 0.13, FLOOR_RADIUS - 0.105, 96]} />
        <meshBasicMaterial color="#e8f1f7" opacity={0.62} transparent depthWrite={false} />
      </mesh>
      <group>
        {apiary.map((model) => {
          const slug = model.hive.slug;
          return (
            <Hive
              key={slug}
              model={model}
              selected={slug === selectedSlug}
              lowered={!!selected && model !== selected}
              hovered={slug === hoveredSlug}
              focused={slug === focusedSlug}
              highlighted={!!skill && model.hive.skills.includes(skill)}
              selectedTier={tierOf(slug)}
              selectedFrame={slug === selectedSlug ? selectedFrame : null}
              frameFocused={slug === selectedSlug && inspectedFrame !== null}
              reducedMotion={reducedMotion}
              onSelect={onSelect}
              onHover={setHovered}
              onToggleFrameFocus={toggleFrameFocus}
            />
          );
        })}
      </group>

      <Meadow
        flowers={meadow}
        lit={lit}
        hoveredSkill={hoveredSkill}
        animate={!reducedMotion}
        onHoverSkill={setHoveredSkill}
        onToggleSkill={(id) => setActiveSkill(activeSkill === id ? null : id)}
      />
      <SkillLinks pairs={pairs} />
      <Bees
        hives={apiary}
        flowers={meadow}
        count={quality === 'high' && !prefersReducedMotion ? 45 : 20}
        frozenTime={reducedMotion ? 3.2 : undefined}
        view={paused ? 'list' : selectedSlug ?? 'overview'}
      />
      {shot && <ShotReadySignal />}

      <CameraRig
        selected={selected}
        frame={frame}
        inspectedFrame={inspectedFrame}
        introActive={introActive}
        resetSignal={resetSignal}
        reducedMotion={reducedMotion}
        enabled={!paused}
      />

      {quality === 'high' && <Effects />}
      {!pinned && <PerformanceMonitor onDecline={() => setQuality(downgrade(quality))} />}
    </>
  );
}

/** Shot mode: flags the image as stable once the scene is compiled and a few dozen frames have rendered. */
function ShotReadySignal() {
  const sceneReady = useApiary((s) => s.sceneReady);
  const setShotReady = useApiary((s) => s.setShotReady);
  const frames = useRef(0);
  useFrame(() => {
    if (!sceneReady || frames.current > 40) return;
    frames.current += 1;
    if (frames.current === 40) setShotReady(true);
  });
  return null;
}
