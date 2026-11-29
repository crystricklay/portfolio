'use client';

import { ContactShadows, Environment, Lightformer, PerformanceMonitor } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { apiary, meadow } from '@/lib/content';
import { downgrade, type Quality } from '@/lib/quality';
import { tokens } from '@/lib/tokens';
import { useApiary } from '@/state/store';
import { Bees } from './Bees';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';
import { Hive } from './Hive';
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
  const reducedMotion = useApiary((s) => s.reducedMotion);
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

  // Glass refraction is sampled from a half-resolution buffer on the medium tier.
  useEffect(() => {
    getThree().gl.transmissionResolutionScale = quality === 'high' ? 1 : 0.5;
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

  const selectedFrames = selected ? selected.hive.tiers[tierOf(selected.hive.slug)].frames.length : 0;

  return (
    <>
      <color attach="background" args={[tokens.fog]} />
      <fog attach="fog" args={[tokens.fog, 22, 52]} />

      {/* Studio lighting built from light formers: no HDRI download, no CDN. */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.4} position={[0, 9, 0]} rotation-x={Math.PI / 2} scale={[14, 14, 1]} />
        <Lightformer form="rect" intensity={1.4} position={[-9, 3, 4]} rotation-y={Math.PI / 2} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.1} position={[9, 2, -3]} rotation-y={-Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="ring" intensity={0.6} color={tokens.accent} position={[0, 4, -10]} scale={6} />
      </Environment>
      <hemisphereLight args={['#ffffff', tokens.ground, 0.6]} />
      <directionalLight position={[6, 12, 8]} intensity={1.1} />

      <mesh rotation-x={-Math.PI / 2} name="ground">
        <circleGeometry args={[60, 64]} />
        <meshStandardMaterial color={tokens.ground} roughness={0.95} />
      </mesh>
      <ContactShadows
        position-y={0.006}
        scale={32}
        blur={2.6}
        opacity={0.34}
        far={6}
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
              hovered={slug === hoveredSlug}
              focused={slug === focusedSlug}
              highlighted={!!skill && model.hive.skills.includes(skill)}
              dimmed={!!skill && !model.hive.skills.includes(skill)}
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
      {!reducedMotion && <Bees hives={apiary} flowers={meadow} count={quality === 'high' ? 70 : 30} />}

      <CameraRig
        selected={selected}
        frameCount={selectedFrames}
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
