import { QuadraticBezierCurve3, Vector3 } from 'three';
import { flowerHead, mulberry32, type FlowerModel, type HiveModel } from '@/lib/apiary';

export interface BeeRoute {
  curve: QuadraticBezierCurve3;
  speed: number;
  phase: number;
  wobble: number;
}

/** Deterministic flight routes: each bee commutes between a hive and one of the flowers it uses. */
export function beeRoutes(hives: readonly HiveModel[], flowers: readonly FlowerModel[], count: number): BeeRoute[] {
  const rand = mulberry32(42);
  const weighted = hives.flatMap((h) => (h.current ? [h, h, h] : [h]));
  return Array.from({ length: count }, () => {
    const hive = weighted[Math.floor(rand() * weighted.length)];
    const candidates = flowers.filter((f) => f.hiveSlugs.includes(hive.hive.slug));
    const flower = candidates[Math.floor(rand() * candidates.length)] ?? flowers[0];
    const a = new Vector3(...flowerHead(flower)).add(new Vector3(0, 0.12, 0));
    const b = new Vector3(hive.position[0], hive.height * 0.85 + 0.3, hive.position[2]);
    const mid = a.clone().lerp(b, 0.5).setY(Math.max(a.y, b.y) + 0.8 + rand() * 1.2);
    mid.x += (rand() - 0.5) * 1.6;
    mid.z += (rand() - 0.5) * 1.6;
    return { curve: new QuadraticBezierCurve3(a, mid, b), speed: 0.025 + rand() * 0.035, phase: rand() * 2, wobble: rand() * 10 };
  });
}

/**
 * Where a bee is at `flightTime`: ping-pong along its route, easing in and out (bees hover at flowers
 * and hive entrances). Writes into `out`, and the look-ahead point into `ahead` when given.
 */
export function beePoint(route: BeeRoute, flightTime: number, out: Vector3, ahead?: Vector3): Vector3 {
  const raw = (flightTime * route.speed + route.phase) % 2;
  const t = raw < 1 ? raw : 2 - raw;
  const eased = 0.5 - Math.cos(t * Math.PI) / 2;
  route.curve.getPoint(eased, out);
  if (ahead) route.curve.getPoint(Math.min(1, Math.max(0, eased + (raw < 1 ? 0.01 : -0.01))), ahead);
  out.y += Math.sin(flightTime * 5 + route.wobble) * 0.025;
  return out;
}
