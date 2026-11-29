/** Axial hex coordinates (pointy-top grid on the XZ ground plane). */
export interface Axial {
  q: number;
  r: number;
}

const DIRECTIONS: Axial[] = [
  { q: 1, r: 0 },
  { q: 1, r: -1 },
  { q: 0, r: -1 },
  { q: -1, r: 0 },
  { q: -1, r: 1 },
  { q: 0, r: 1 },
];

const key = (a: Axial) => `${a.q},${a.r}`;

/** Yields axial cells in spiral order: center, then ring 1, ring 2, … */
export function* hexSpiral(): Generator<Axial> {
  yield { q: 0, r: 0 };
  for (let radius = 1; ; radius++) {
    // Start at the cell `radius` steps in direction 4 and walk around the ring.
    let cell: Axial = { q: DIRECTIONS[4].q * radius, r: DIRECTIONS[4].r * radius };
    for (let side = 0; side < 6; side++) {
      for (let step = 0; step < radius; step++) {
        yield cell;
        cell = { q: cell.q + DIRECTIONS[side].q, r: cell.r + DIRECTIONS[side].r };
      }
    }
  }
}

/**
 * Assigns a cell to every item, in order. Items with a fixed `position` keep it;
 * the rest fill the spiral (oldest first → center), skipping occupied cells.
 */
export function layoutOnHexGrid<T extends { position?: Axial }>(items: readonly T[]): Axial[] {
  const taken = new Set<string>();
  for (const item of items) {
    if (!item.position) continue;
    const k = key(item.position);
    if (taken.has(k)) throw new Error(`Two items share hex position ${k}`);
    taken.add(k);
  }

  const spiral = hexSpiral();
  return items.map((item) => {
    if (item.position) return item.position;
    for (;;) {
      const cell = spiral.next().value as Axial;
      if (!taken.has(key(cell))) {
        taken.add(key(cell));
        return cell;
      }
    }
  });
}

/** Axial → world XZ for a grid where neighbouring cell centres are `spacing` apart. */
export function axialToWorld({ q, r }: Axial, spacing: number): [x: number, z: number] {
  const x = spacing * (q + r / 2);
  const z = spacing * (Math.sqrt(3) / 2) * r;
  return [x, z];
}
