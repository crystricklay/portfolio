'use client';

import { useLoader } from '@react-three/fiber';
import { useMemo } from 'react';
import { Box3, DoubleSide, ShapeGeometry, Vector3, type BufferGeometry, type MeshPhysicalMaterial } from 'three';
import { SVGLoader, type SVGResult } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The SVGs in /public use fill="currentColor" so CSS can tint them in 2D. three's colour parser does
 * not know that keyword, so swap it for a plain colour before parsing (the 3D material decides anyway).
 */
class MonochromeSVGLoader extends SVGLoader {
  parse(text: string): SVGResult {
    return super.parse(text.replaceAll('currentColor', '#000000'));
  }
}

interface LogoProps {
  url: string;
  /** Largest side of the logo in world units. */
  size: number;
  depth?: number;
  material: MeshPhysicalMaterial;
}

/**
 * Monochrome SVG logo as a flat inlay (a raised extrusion of detailed emblems costs tens of thousands
 * of triangles), centred on the origin, lying in the XY plane with its face toward +Z. Filled paths only; strokes and colours are ignored (the material decides).
 */
export function Logo({ url, size, depth = 0.002, material }: LogoProps) {
  const svg = useLoader(MonochromeSVGLoader, url);
  const geometry = useMemo<BufferGeometry | null>(() => {
    const parts: BufferGeometry[] = [];
    for (const path of svg.paths) {
      const fill = (path.userData?.style as { fill?: string } | undefined)?.fill;
      if (fill === 'none') continue;
      for (const shape of path.toShapes()) {
        parts.push(new ShapeGeometry(shape, 4));
      }
    }
    if (parts.length === 0) return null;
    // Flat shading derives normals per pixel, so drop the stored ones (traced logos contain
    // degenerate triangles whose zero normals become NaN in the shader and black out bloom).
    for (const p of parts) p.deleteAttribute('normal');
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    if (!merged) return null;
    // SVG y points down: flip it. Shape winding from SVG paths is arbitrary, so the flat inlay is
    // rendered double-sided (see the material below) instead of relying on face orientation.
    merged.scale(1, -1, 1);
    const box = new Box3().setFromBufferAttribute(merged.getAttribute('position') as never);
    const dims = box.getSize(new Vector3());
    const longest = Math.max(dims.x, dims.y);
    if (!(longest > 0)) return null;
    const centre = box.getCenter(new Vector3());
    merged.translate(-centre.x, -centre.y, 0);
    const k = size / longest;
    merged.scale(k, k, 1);
    merged.translate(0, 0, depth);
    return merged;
  }, [svg, size, depth]);

  const flat = useMemo(() => {
    const m = material.clone();
    m.flatShading = true;
    m.side = DoubleSide;
    // Sits just above the cap; offset keeps it from z-fighting at grazing angles.
    m.polygonOffset = true;
    m.polygonOffsetFactor = -2;
    return m;
  }, [material]);

  if (!geometry) return null;
  // R3F disposes the geometry and the cloned material when this mesh unmounts.
  return <mesh geometry={geometry} material={flat} />;
}
