import { BoxGeometry, CanvasTexture, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { CELL_RADIUS } from './layout';
import { combMetalFinish } from './materials';

/**
 * One seamless period of the comb lattice used by combCells(): pointy-top cells, horizontal period
 * w = sqrt(3) * r, vertical period 3r (two rows). Repeating it by (width / w, height / 3r) on a plate
 * reproduces the instanced comb at a fraction of the cost (used for frames parked inside hives).
 */
let tile: CanvasTexture | null = null;

export function combTile(): CanvasTexture {
  if (tile) return tile;
  const px = 64; // pixels per cell radius
  const w = Math.sqrt(3) * px;
  const h = 3 * px;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w);
  canvas.height = Math.round(h);
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#8e9ca9'; // inset seam between cells
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const centres: [number, number][] = [];
  for (const [cx, cy] of [[0, 0], [w / 2, 1.5 * px]] as [number, number][])
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) centres.push([cx + dx, cy + dy]);
  for (const [cx, cy] of centres) {
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 6 + (k * Math.PI) / 3;
      const x = cx + px * Math.cos(a);
      const y = cy + px * Math.sin(a);
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    const g = ctx.createRadialGradient(cx, cy, px * 0.1, cx, cy, px);
    g.addColorStop(0, '#bfcbd7');
    g.addColorStop(0.78, '#acb9c7');
    g.addColorStop(1, '#e6edf4');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = px * 0.24;
    ctx.strokeStyle = '#e9f0f7';
    ctx.stroke();
  }
  tile = new CanvasTexture(canvas);
  tile.wrapS = tile.wrapT = RepeatWrapping;
  tile.colorSpace = SRGBColorSpace;
  tile.anisotropy = 8;
  return tile;
}

const views = new Map<string, Texture>();

/**
 * A per-size view of the shared tile, cached for the page lifetime: there are only a handful of
 * distinct frame sizes and every clone shares the same image, so nothing is worth disposing.
 * The lattice is shifted so a cell centre sits at the plate centre, like combCells().
 */
export function combTileFor(width: number, height: number): Texture {
  const key = `${width.toFixed(4)}:${height.toFixed(4)}`;
  const hit = views.get(key);
  if (hit) return hit;
  const t = combTile().clone();
  const rx = width / (Math.sqrt(3) * CELL_RADIUS);
  const ry = height / (3 * CELL_RADIUS);
  t.repeat.set(rx, ry);
  const frac = (v: number) => v - Math.floor(v);
  t.offset.set(-frac(0.5 * rx), -frac(0.5 * ry));
  views.set(key, t);
  return t;
}

const plates = new Map<string, { geometry: BoxGeometry; material: MeshStandardMaterial }>();

/** Cached plate (geometry + textured material) per frame size, shared and never disposed. */
export function combPlate(width: number, height: number) {
  const key = `${width.toFixed(4)}:${height.toFixed(4)}`;
  let plate = plates.get(key);
  if (!plate) {
    plate = {
      geometry: new BoxGeometry(width, height, 0.012),
      material: new MeshStandardMaterial({ map: combTileFor(width, height), ...combMetalFinish }),
    };
    plates.set(key, plate);
  }
  return plate;
}
