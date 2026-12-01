import { mulberry32 } from './apiary';

/** A round patch kept free of grass (a plinth or a flower), with grass growing back over `fade`. */
export interface GrassClearing {
  x: number;
  z: number;
  radius: number;
  fade: number;
}

export interface GrassBlade {
  x: number;
  z: number;
  /** Rotation around Y. */
  angle: number;
  /** Lean away from vertical, in radians. */
  lean: number;
  height: number;
  width: number;
  /** 0..1 colour variation between blades. */
  tint: number;
}

const MIN_HEIGHT = 0.06;
const MAX_HEIGHT = 0.17;

/**
 * Deterministic grass blades scattered uniformly over a disc. Blades never grow inside a clearing and
 * are shorter near its edge, so plinths and flower feet stay readable. Density fades out towards the
 * rim, so the field has no visible edge. Blades that land in a clearing or in the thinned rim are
 * dropped, so the result holds fewer than `count` blades.
 */
export function scatterGrass({ count, radius, clearings, seed = 3 }: { count: number; radius: number; clearings: readonly GrassClearing[]; seed?: number }): GrassBlade[] {
  const rand = mulberry32(seed);
  const blades: GrassBlade[] = [];
  for (let i = 0; i < count; i++) {
    const r = radius * Math.sqrt(rand());
    const a = rand() * Math.PI * 2;
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    const angle = rand() * Math.PI * 2;
    const lean = (rand() - 0.5) * 0.5;
    const tall = rand();
    const width = 0.018 + rand() * 0.014;
    const tint = rand();

    // Thin out over the outer 40% of the disc, so the field has no visible edge.
    const edge = Math.min(1, Math.max(0, (r - radius * 0.6) / (radius * 0.4)));
    if (rand() < edge * edge * (3 - 2 * edge)) continue;

    let growth = 1;
    for (const c of clearings) {
      const d = Math.hypot(x - c.x, z - c.z) - c.radius;
      if (d < 0) {
        growth = 0;
        break;
      }
      const t = Math.min(1, d / c.fade);
      growth = Math.min(growth, 0.25 + 0.75 * t * t * (3 - 2 * t));
    }
    if (growth === 0) continue;
    blades.push({ x, z, angle, lean, height: (MIN_HEIGHT + tall * (MAX_HEIGHT - MIN_HEIGHT)) * growth, width, tint });
  }
  return blades;
}
