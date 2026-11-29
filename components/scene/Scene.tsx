'use client';

import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { apiary, meadow } from '@/lib/content';
import { downgrade, type Quality } from '@/lib/quality';
import { tokens } from '@/lib/tokens';
import { useApiary } from '@/state/store';
import { Bees } from './Bees';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { Hive } from './Hive';
import { frameSize } from './layout';
import { applyQualityToMaterials } from './materials';
import { Meadow } from './Meadow';
import { SkillLinks } from './SkillLinks';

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
  const hoveredFrame = useApiary((s) => s.hoveredFrame);
  const resetSignal = useApiary((s) => s.resetToken);
  const setHovered = useApiary((s) => s.setHovered);
  const setHoveredFrame = useApiary((s) => s.setHoveredFrame);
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

  // Full-resolution refraction keeps the glass crisp; the medium tier saves elsewhere (DPR, shadows, bees).
  useEffect(() => {
    getThree().gl.transmissionResolutionScale = quality === 'high' ? 1 : 0.5;
    applyQualityToMaterials(quality);
  }, [getThree, quality]);

  const selected = apiary.find((h) => h.hive.slug === selectedSlug) ?? null;
  const tierOf = (slug: string) => tierBySlug[slug] ?? apiary.find((h) => h.hive.slug === slug)!.hive.tiers.length - 1;
  const skill = hoveredSkill ?? activeSkill;
  const hoveredHive = hoveredSlug ? (apiary.find((h) => h.hive.slug === hoveredSlug) ?? null) : null;
  // Trails for the selected hive would cut through the close-up, so only hover shows them.
  const linkHive = skill ? null : hoveredHive;

  const { lit, pairs } = useMemo(() => {
    if (skill) {
      const flower = meadow.find((f) => f.skill.id === skill);
      if (!flower) return { lit: new Set<string>(), pairs: [] };
      return {
        lit: new Set([skill]),
        pairs: apiary.filter((h) => h.hive.skills.includes(skill)).map((hive) => ({ hive, flower })),
      };
    }
    if (linkHive) {
      return {
        lit: new Set(linkHive.hive.skills),
        pairs: meadow.filter((f) => linkHive.hive.skills.includes(f.skill.id)).map((flower) => ({ hive: linkHive, flower })),
      };
    }
    return { lit: new Set<string>(), pairs: [] };
  }, [skill, linkHive]);

  const selectedTier = selected ? tierOf(selected.hive.slug) : 0;
  const frames = useMemo(
    () =>
      selected
        ? { count: selected.hive.tiers[selectedTier].frames.length, size: frameSize(selected.radius, selected.tierHeights[selectedTier]) }
        : { count: 0, size: { width: 0, height: 0 } },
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
        <Lightformer form="ring" intensity={0.5} color={tokens.accent} position={[-6, 6, -8]} scale={4} />
      </Environment>
      <hemisphereLight args={['#ffffff', '#c9ccd0', 0.55]} />
      <directionalLight position={[-4, 9, 6]} intensity={1.15} />
      <directionalLight position={[6, 3, -8]} intensity={0.6} color="#dfe9f0" />

      <mesh rotation-x={-Math.PI / 2} name="ground" receiveShadow>
        <circleGeometry args={[70, 96]} />
        <meshStandardMaterial color={tokens.fog} roughness={1} />
      </mesh>
      {/* Soft contact shadows that fade out towards their edges (no visible plane border).
          Rendered once on the medium tier; bees are on another layer and never smear. */}
      <ContactShadows
        position-y={0.003}
        scale={28}
        blur={2.8}
        far={2.4}
        opacity={0.42}
        color="#3d464e"
        resolution={quality === 'high' ? 1024 : 512}
        frames={quality === 'high' ? Infinity : 1}
      />

      <group>
        {apiary.map((model) => {
          const slug = model.hive.slug;
          return (
            <Hive
              key={slug}
              model={model}
              selected={slug === selectedSlug}
              offstage={!!selectedSlug && slug !== selectedSlug}
              hovered={slug === hoveredSlug}
              focused={slug === focusedSlug}
              highlighted={!!skill && model.hive.skills.includes(skill)}
              selectedTier={tierOf(slug)}
              hoveredFrame={slug === selectedSlug ? hoveredFrame : null}
              reducedMotion={reducedMotion}
              onSelect={onSelect}
              onHover={setHovered}
              onHoverFrame={setHoveredFrame}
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
      <SkillLinks pairs={pairs} animate={!reducedMotion} />
      {!prefersReducedMotion && <Bees hives={apiary} flowers={meadow} count={quality === 'high' ? 45 : 20} frozenTime={shot ? 3.2 : undefined} />}
      {shot && <ShotReadySignal />}

      <CameraRig
        selected={selected}
        frames={frames}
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
