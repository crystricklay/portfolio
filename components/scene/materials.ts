import { Color, DataTexture, DoubleSide, LinearFilter, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, PlaneGeometry } from 'three';
import type { HiveType } from '@/content/types';
import { tokens } from '@/lib/tokens';

/*
 * "Gallery glass" material kit. Glass uses three's built-in transmission (one shared pass);
 * everything meant to be seen through glass (comb, frames) is opaque. Clear glass is nearly
 * smooth so edges stay crisp; the frosted look comes from separate sandblasted bands, not blur.
 */

const CLEAR_ROUGHNESS: Record<HiveType, number> = { company: 0.04, university: 0.07, project: 0.03 };
const FROST_ROUGHNESS: Record<HiveType, number> = { company: 0.38, university: 0.5, project: 0.32 };

const glassCache = new Map<string, MeshPhysicalMaterial>();

export function glassMaterial(type: HiveType, frosted: boolean): MeshPhysicalMaterial {
  const key = `${type}:${frosted}`;
  let m = glassCache.get(key);
  if (!m) {
    m = new MeshPhysicalMaterial({
      color: new Color('#ffffff'),
      transmission: 1,
      roughness: frosted ? FROST_ROUGHNESS[type] : CLEAR_ROUGHNESS[type],
      thickness: frosted ? 0.35 : 0.22,
      ior: 1.5,
      attenuationColor: new Color('#e4edf2'),
      attenuationDistance: 6,
      specularIntensity: 1,
      envMapIntensity: 1.25,
      clearcoat: frosted ? 0 : 1,
      clearcoatRoughness: 0.04,
    });
    glassCache.set(key, m);
  }
  return m;
}

/** Brushed aluminium: caps, bands, frame borders. */
export const brushedMetal = new MeshPhysicalMaterial({
  color: '#aeb5bc',
  metalness: 1,
  roughness: 0.36,
  anisotropy: 0.6,
  envMapIntensity: 0.75,
});

/** Dark anodised metal: nameplates, lattice caps. */
export const anodised = new MeshPhysicalMaterial({
  color: '#2c3136',
  metalness: 0.85,
  roughness: 0.38,
  clearcoat: 0.4,
  clearcoatRoughness: 0.3,
});

/** Gallery pedestal: warm, matte, slightly cool grey. */
export const pedestal = new MeshStandardMaterial({ color: '#d9dbdd', roughness: 0.92, metalness: 0 });
export const stone = new MeshStandardMaterial({ color: '#b9bdc1', roughness: 0.88, metalness: 0 });

export const warmLight = '#ffd39a';
/** Cold white LED light for selection and skill trails; above 1 so the high-tier bloom catches it. */
export const ledWhite = new Color('#ffffff').multiplyScalar(1.8);
export const frameMetal = new MeshStandardMaterial({ color: '#718391', metalness: 0.88, roughness: 0.29 });

/** Shared light masks work both with and without the post-processing pass. */
function lightTexture(width: number, height: number, sample: (u: number, v: number) => number) {
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 4;
      const value = Math.round(255 * Math.min(1, sample(x / (width - 1), y / (height - 1))));
      pixels.set([value, value, value, 255], offset);
    }
  }
  const texture = new DataTexture(pixels, width, height);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/** Broad, angled reflection from the light in the bottom of the hive. */
export function combWarmth(u: number, v: number): number {
  const distance = (v - 0.17 - 0.16 * u) / 0.25;
  return Math.exp(-distance * distance);
}

export const combMetalFinish = {
  metalness: 0.68,
  roughness: 0.36,
  envMapIntensity: 1.28,
  emissive: '#ffb967',
  emissiveIntensity: 0.52,
  emissiveMap: lightTexture(24, 64, combWarmth),
};

export const combWallMaterial = new MeshStandardMaterial({ color: '#edf3f9', roughness: 0.3, metalness: 0.55 });
export const combBackMaterial = new MeshStandardMaterial({ color: '#c8d2db', ...combMetalFinish, side: DoubleSide });

export const hiveLightMaterial = new MeshBasicMaterial({
  color: new Color(warmLight).multiplyScalar(2.45),
  toneMapped: false,
});

export const flowerFootMaterial = new MeshBasicMaterial({
  alphaMap: lightTexture(64, 64, (u, v) => {
    const radius = Math.hypot(u - 0.5, v - 0.5) * 2;
    const edgeFade = Math.max(0, 1 - radius);
    const ring = (radius - 0.49) / 0.055;
    const halo = (radius - 0.49) / 0.24;
    return 0.18 * edgeFade * edgeFade + 0.18 * Math.exp(-halo * halo) + 0.56 * Math.exp(-ring * ring);
  }),
  transparent: true,
  depthWrite: false,
  toneMapped: false,
});

export const workplaceTrim = new MeshStandardMaterial({ color: tokens.accent, metalness: 0.22, roughness: 0.36 });
export const paleInlay = new MeshPhysicalMaterial({ color: '#e2eaee', metalness: 0.15, roughness: 0.42 });

/** The hexagonal contact shadow fades out under the plinth, without an extra scene render. */
const shadowSize = 64;
const shadowPixels = new Uint8Array(shadowSize * shadowSize * 4);
for (let row = 0; row < shadowSize; row++) {
  for (let column = 0; column < shadowSize; column++) {
    const x = Math.abs((column + 0.5) / shadowSize * 2 - 1);
    const z = Math.abs((row + 0.5) / shadowSize * 2 - 1);
    const edge = Math.max(z * 2 / Math.sqrt(3), x + z / Math.sqrt(3));
    const fade = Math.min(1, Math.max(0, (edge - 0.43) / 0.55));
    shadowPixels[(row * shadowSize + column) * 4 + 1] = Math.round(255 * (1 - fade * fade * (3 - 2 * fade)));
  }
}
const shadowMap = new DataTexture(shadowPixels, shadowSize, shadowSize);
shadowMap.minFilter = LinearFilter;
shadowMap.magFilter = LinearFilter;
shadowMap.needsUpdate = true;
export const contactShadowGeometry = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
export const contactShadowMaterial = new MeshBasicMaterial({
  alphaMap: shadowMap,
  color: '#526372',
  opacity: 0.45,
  transparent: true,
  depthWrite: false,
  toneMapped: false,
});

export const hiveFootMaterial = new MeshBasicMaterial({
  alphaMap: shadowMap,
  color: '#ffcf97',
  opacity: 0.49,
  transparent: true,
  depthWrite: false,
  toneMapped: false,
});

/**
 * Medium tier (phones, weak GPUs): drop the most expensive per-pixel features. Called when the scene
 * mounts with its tier (fixed for the session, or pinned via `?quality=`); materials are shared singletons.
 */
export function applyQualityToMaterials(quality: 'high' | 'medium') {
  const high = quality === 'high';
  brushedMetal.anisotropy = high ? 0.6 : 0;
  anodised.clearcoat = high ? 0.4 : 0;
  for (const m of glassCache.values()) {
    m.clearcoat = high && m.roughness < 0.2 ? 1 : 0;
  }
  for (const m of [brushedMetal, anodised, ...glassCache.values()]) m.needsUpdate = true;
}
