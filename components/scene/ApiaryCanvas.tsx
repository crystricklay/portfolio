'use client';

import { Canvas, type RootState } from '@react-three/fiber';
import { AgXToneMapping } from 'three';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { hiveSlugFromPath, routes } from '@/lib/routes';
import { dprForFactor } from '@/lib/quality';
import { useApiary } from '@/state/store';
import { DECOR_LAYER } from './layers';
import { Scene } from './Scene';

// Stable Canvas props: the Canvas re-renders on every navigation and DPR step.
const CAMERA = { fov: 30, near: 0.1, far: 140, position: [0, 12, 23.5] as [number, number, number] };
const GL_HIGH = { antialias: false, powerPreference: 'high-performance' as const };
const GL_MEDIUM = { antialias: true, powerPreference: 'high-performance' as const };
const onCreated = ({ camera, gl, raycaster }: RootState) => {
  camera.layers.enable(DECOR_LAYER);
  raycaster.layers.enable(DECOR_LAYER);
  gl.toneMapping = AgXToneMapping;
  gl.toneMappingExposure = 1.05;
};

/** Client-only entry (loaded via next/dynamic with ssr:false). */
export default function ApiaryCanvas({ paused }: { paused: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const quality = useApiary((s) => s.quality);
  const reducedMotion = useApiary((s) => s.reducedMotion);
  const shot = useApiary((s) => s.shot);
  const introDismissed = useApiary((s) => s.introDismissed);
  const setActiveSkill = useApiary((s) => s.setActiveSkill);
  const selectedSlug = hiveSlugFromPath(pathname);
  // Kept in state and passed as the `dpr` prop: R3F re-applies the prop on every Canvas render.
  const [dprFactor, setDprFactor] = useState(1);

  // Pointer-out never fires once the canvas is hidden or unmounted: clear hover state and the cursor.
  useEffect(() => {
    const clear = () => {
      const s = useApiary.getState();
      s.setHovered(null);
      s.setHoveredSkill(null);
      document.body.style.cursor = '';
    };
    if (paused) clear();
    return clear;
  }, [paused]);

  const onSelect = useCallback(
    (slug: string) => {
      router.push(slug === selectedSlug ? routes.home : routes.hive(slug), { scroll: false });
    },
    [router, selectedSlug],
  );

  if (quality !== 'high' && quality !== 'medium') return null;

  return (
    <Canvas
      data-testid="apiary-canvas"
      frameloop={paused ? 'never' : reducedMotion && !shot ? 'demand' : 'always'}
      dpr={dprForFactor(quality, dprFactor, window.devicePixelRatio)}
      camera={CAMERA}
      gl={quality === 'high' ? GL_HIGH : GL_MEDIUM}
      onCreated={onCreated}
      onPointerMissed={() => {
        setActiveSkill(null);
        if (!selectedSlug) return;
        const state = useApiary.getState();
        if (state.frameFocusSlug === selectedSlug) state.clearFrameFocus(selectedSlug);
        else router.push(routes.home, { scroll: false });
      }}
    >
      <Scene selectedSlug={selectedSlug} introActive={!introDismissed && !selectedSlug} quality={quality} onSelect={onSelect} paused={paused} dprFactor={dprFactor} onDprFactor={setDprFactor} />
    </Canvas>
  );
}
