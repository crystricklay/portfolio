import { BufferGeometry, ExtrudeGeometry, Path, Shape } from 'three';

/** Hexagon outline in the XY plane, vertices on ±X (so, once stood up, a flat face points to +Z). */
function hexShape(radius: number): Shape {
  const s = new Shape();
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const x = radius * Math.cos(a);
    const y = radius * Math.sin(a);
    if (k === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

const prisms = new Map<string, BufferGeometry>();

/**
 * Upright hexagonal prism with bevelled edges, base at y = 0, overall radius `radius` and height
 * `height` (the bevel is taken from inside those dimensions). Memoised by size.
 */
export function hexPrism(radius: number, height: number, bevel = 0.022): BufferGeometry {
  const key = `${radius.toFixed(4)}:${height.toFixed(4)}:${bevel}`;
  const cached = prisms.get(key);
  if (cached) return cached;
  const b = Math.min(bevel, height / 3, radius / 4);
  const g = new ExtrudeGeometry(hexShape(radius - b), {
    depth: Math.max(0.001, height - 2 * b),
    bevelEnabled: b > 0,
    bevelThickness: b,
    bevelSize: b,
    bevelSegments: 3,
    curveSegments: 1,
  });
  // Extrusion runs along +Z; stand it up so it runs along +Y, then put the base on y = 0.
  g.rotateX(-Math.PI / 2);
  g.translate(0, b, 0);
  g.computeVertexNormals();
  prisms.set(key, g);
  return g;
}

let cellWall: BufferGeometry | null = null;

/**
 * One comb cell wall: a hexagonal ring (pointy-top, as seen from the front), unit radius and unit
 * depth centred on z = 0, so a single instance pokes through the comb plate and reads from both
 * sides. No bevel: ~48 triangles per cell keeps thousands of instances cheap on weak GPUs.
 */
export function combCellGeometry(): BufferGeometry {
  if (cellWall) return cellWall;
  const outer = new Shape();
  const inner = new Path();
  const wall = 0.16;
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + (k * Math.PI) / 3; // pointy-top
    const [ox, oy] = [Math.cos(a), Math.sin(a)];
    if (k === 0) {
      outer.moveTo(ox, oy);
      inner.moveTo(ox * (1 - wall), oy * (1 - wall));
    } else {
      outer.lineTo(ox, oy);
      inner.lineTo(ox * (1 - wall), oy * (1 - wall));
    }
  }
  outer.closePath();
  inner.closePath();
  outer.holes.push(inner);
  cellWall = new ExtrudeGeometry(outer, { depth: 1, bevelEnabled: false, curveSegments: 1 });
  cellWall.translate(0, 0, -0.5);
  cellWall.computeVertexNormals();
  return cellWall;
}
