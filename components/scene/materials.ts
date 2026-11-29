import { Color, MeshPhysicalMaterial, MeshStandardMaterial } from 'three';
import type { HiveType } from '@/content/types';
import { tokens } from '@/lib/tokens';

/**
 * Frosted glass via three's built-in transmission (one shared transmission pass for all glass,
 * instead of a render target per object). Transmissive meshes do not see each other, so everything
 * meant to be visible *through* the glass (combs, bees, ground) stays opaque.
 */
const GLASS_BY_TYPE: Record<HiveType, { roughness: number; thickness: number }> = {
  company: { roughness: 0.16, thickness: 0.35 },
  university: { roughness: 0.3, thickness: 0.45 },
  project: { roughness: 0.08, thickness: 0.25 },
};

const glassCache = new Map<HiveType, MeshPhysicalMaterial>();

export function glassMaterial(type: HiveType): MeshPhysicalMaterial {
  let m = glassCache.get(type);
  if (!m) {
    const cfg = GLASS_BY_TYPE[type];
    m = new MeshPhysicalMaterial({
      color: new Color('#ffffff'),
      transmission: 1,
      roughness: cfg.roughness,
      thickness: cfg.thickness,
      ior: 1.45,
      attenuationColor: new Color('#d5e2ea'),
      attenuationDistance: 8,
      specularIntensity: 1,
      envMapIntensity: 1.1,
      clearcoat: type === 'project' ? 0.6 : 0.2,
      clearcoatRoughness: 0.25,
    });
    glassCache.set(type, m);
  }
  return m;
}

export const metalMaterial = new MeshStandardMaterial({ color: tokens.metal, metalness: 0.9, roughness: 0.32 });
export const stoneMaterial = new MeshStandardMaterial({ color: tokens.stone, metalness: 0, roughness: 0.85 });
export const accentColor = new Color(tokens.accent);
