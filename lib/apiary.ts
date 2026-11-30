import type { Hive, Skill } from '@/content/types';
import { axialToWorld, layoutOnHexGrid, type Axial } from './hexLayout';
import { hiveHeight, hiveMonths, isCurrent, isCurrentWorkplace, tierHeights } from './hiveMetrics';

/** Distance between neighbouring hive centres. */
export const HIVE_SPACING = 3.6;
export const HIVE_RADIUS: Record<Hive['type'], number> = { company: 0.7, university: 0.76, project: 0.5 };
export const MEADOW = { innerRadius: 8.2, outerRadius: 11.5 } as const;

export interface HiveModel {
  hive: Hive;
  index: number;
  cell: Axial;
  position: [x: number, y: number, z: number];
  /** Rotation around Y so the hive's front (+Z) faces away from the apiary centre. */
  facing: number;
  radius: number;
  months: number;
  height: number;
  tierHeights: number[];
  current: boolean;
  currentWorkplace: boolean;
}

export function buildApiary(hives: readonly Hive[], now: string): HiveModel[] {
  const cells = layoutOnHexGrid(hives);
  return hives.map((hive, index) => {
    const [x, z] = axialToWorld(cells[index], HIVE_SPACING);
    const months = hiveMonths(hive, now);
    const height = hiveHeight(months);
    const facing = x === 0 && z === 0 ? 0 : Math.atan2(x, z);
    return {
      hive,
      index,
      cell: cells[index],
      position: [x, 0, z],
      facing,
      radius: HIVE_RADIUS[hive.type],
      months,
      height,
      tierHeights: tierHeights(hive, height, now),
      current: isCurrent(hive),
      currentWorkplace: isCurrentWorkplace(hive, now),
    };
  });
}

export interface FlowerModel {
  skill: Skill;
  index: number;
  position: [x: number, y: number, z: number];
  /** Stem height, grows with how many hives use the skill. */
  height: number;
  /** Petal ring radius. */
  size: number;
  hiveSlugs: string[];
}

/** The centre of a flower's head, where bees land and trails end. */
export function flowerHead(f: FlowerModel): [number, number, number] {
  return [f.position[0], f.height, f.position[2]];
}

/** Small deterministic PRNG so the meadow is identical on every build and render. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Places one flower per skill on a ring around the hives. Skills of the same category sit next
 * to each other, so the meadow reads as patches.
 */
export function buildMeadow(skills: readonly Skill[], hives: readonly Hive[], seed = 7): FlowerModel[] {
  const rand = mulberry32(seed);
  const order: Skill['category'][] = ['platform', 'framework', 'language', 'tool', 'practice'];
  const sorted = [...skills].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category));
  const maxUse = Math.max(1, ...skills.map((s) => hives.filter((h) => h.skills.includes(s.id)).length));

  return sorted.map((skill, index) => {
    const hiveSlugs = hives.filter((h) => h.skills.includes(skill.id)).map((h) => h.slug);
    const usage = hiveSlugs.length / maxUse;
    const angle = (index / sorted.length) * Math.PI * 2 + (rand() - 0.5) * 0.12;
    const radius = MEADOW.innerRadius + rand() * (MEADOW.outerRadius - MEADOW.innerRadius);
    return {
      skill,
      index,
      position: [Math.sin(angle) * radius, 0, Math.cos(angle) * radius],
      height: 0.45 + usage * 0.9,
      size: 0.16 + usage * 0.18,
      hiveSlugs,
    };
  });
}
