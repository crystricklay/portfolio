import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { tokens } from '@/lib/tokens';

let honeycomb: CanvasTexture | null = null;

/** Procedural comb pattern used as colour + bump map on the frames (no image downloads). */
export function getHoneycombTexture(): CanvasTexture {
  if (honeycomb) return honeycomb;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = tokens.comb;
  ctx.fillRect(0, 0, size, size);

  // Pointy-top hexes tiled so the texture repeats seamlessly: 4 columns × 4 rows.
  const r = size / 4 / Math.sqrt(3);
  const w = Math.sqrt(3) * r;
  const h = 1.5 * r;
  ctx.strokeStyle = '#a9b3bc';
  ctx.lineWidth = 3;
  const rows = Math.round(size / h) + 1;
  for (let row = -1; row <= rows; row++) {
    for (let col = -1; col <= 5; col++) {
      const cx = col * w + (row % 2 ? w / 2 : 0);
      const cy = row * h;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        const x = cx + r * 0.92 * Math.cos(a);
        const y = cy + r * 0.92 * Math.sin(a);
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, tokens.comb);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.stroke();
    }
  }
  honeycomb = new CanvasTexture(canvas);
  honeycomb.wrapS = honeycomb.wrapT = RepeatWrapping;
  honeycomb.colorSpace = SRGBColorSpace;
  honeycomb.anisotropy = 4;
  return honeycomb;
}

const monograms = new Map<string, Texture>();

/** White monogram on transparent background, used as an alpha map to "etch" the glass. */
export function getMonogramTexture(text: string): Texture {
  const cached = monograms.get(text);
  if (cached) return cached;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const fontSize = text.length > 2 ? 92 : 120;
  const draw = () => {
    const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
    ctx.clearRect(0, 0, size, size);
    ctx.font = `600 ${fontSize}px ${family}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, size / 2, size / 2 + 6);
  };
  draw();
  const texture = new CanvasTexture(canvas);
  // The web font may still be loading on first use: redraw once it is ready.
  void document.fonts.ready.then(() => {
    draw();
    texture.needsUpdate = true;
  });
  monograms.set(text, texture);
  return texture;
}
