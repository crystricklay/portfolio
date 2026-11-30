'use client';

import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';

/** High tier only. Bloom threshold > 1 so only un-tonemapped accent emissives glow. */
export function Effects() {
  return (
    <EffectComposer multisampling={4}>
      <Bloom luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.7} mipmapBlur />
      <Vignette offset={0.3} darkness={0.33} />
    </EffectComposer>
  );
}
