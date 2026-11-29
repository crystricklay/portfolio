'use client';

import { Canvas } from '@react-three/fiber';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { hiveSlugFromPath, routes } from '@/lib/routes';
import { useApiary } from '@/state/store';
import { BEE_LAYER } from './Bees';
import { Scene } from './Scene';

/** Client-only entry (loaded via next/dynamic with ssr:false). */
export default function ApiaryCanvas({ paused }: { paused: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const quality = useApiary((s) => s.quality);
  const reducedMotion = useApiary((s) => s.reducedMotion);
  const introDismissed = useApiary((s) => s.introDismissed);
  const setActiveSkill = useApiary((s) => s.setActiveSkill);
  const selectedSlug = hiveSlugFromPath(pathname);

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
      frameloop={paused ? 'never' : reducedMotion ? 'demand' : 'always'}
      dpr={quality === 'high' ? [1, 2] : [1, 1.5]}
      camera={{ fov: 38, near: 0.1, far: 120, position: [0, 10.5, 19] }}
      gl={{ antialias: quality !== 'high', powerPreference: 'high-performance' }}
      onCreated={({ camera }) => camera.layers.enable(BEE_LAYER)}
      onPointerMissed={() => {
        setActiveSkill(null);
        if (selectedSlug) router.push(routes.home, { scroll: false });
      }}
    >
      <Scene selectedSlug={selectedSlug} introActive={!introDismissed && !selectedSlug} quality={quality} onSelect={onSelect} />
    </Canvas>
  );
}
