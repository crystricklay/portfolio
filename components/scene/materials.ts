import { Color, DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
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

/** Comb: soft ceramic wax, neutral (no yellow). */
export const combWallMaterial = new MeshStandardMaterial({ color: '#f1f0ec', roughness: 0.5, metalness: 0 });
export const combBackMaterial = new MeshStandardMaterial({ color: '#d5d4cf', roughness: 0.85, metalness: 0, side: DoubleSide });

/** Thin glowing accent (current entries, hover edges). Not tone-mapped so bloom can pick it up. */
export const accentGlow = new MeshBasicMaterial({ color: new Color(tokens.accent).multiplyScalar(1.6), toneMapped: false });
export const accentEdge = new MeshBasicMaterial({ color: tokens.accent, toneMapped: true });

/**
 * Medium tier (phones, weak GPUs): drop the most expensive per-pixel features. Called whenever the
 * tier changes; materials are shared singletons, so this switches the whole scene at once.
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
