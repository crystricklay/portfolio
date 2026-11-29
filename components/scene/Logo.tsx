'use client';

import { useLoader } from '@react-three/fiber';
import { useMemo } from 'react';
import { Box3, ExtrudeGeometry, Vector3, type BufferGeometry, type Material } from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

interface LogoProps {
  url: string;
  /** Largest side of the logo in world units. */
  size: number;
  depth?: number;
  material: Material;
}

/**
 * Monochrome SVG logo extruded into a shallow relief, centred on the origin, lying in the XY plane
 * with its face toward +Z. Filled paths only; strokes and colours are ignored (the material decides).
 */
export function Logo({ url, size, depth = 0.012, material }: LogoProps) {
  const svg = useLoader(SVGLoader, url);
  const geometry = useMemo<BufferGeometry | null>(() => {
    const parts: BufferGeometry[] = [];
    for (const path of svg.paths) {
      const fill = (path.userData?.style as { fill?: string } | undefined)?.fill;
      if (fill === 'none') continue;
      for (const shape of SVGLoader.createShapes(path)) {
        parts.push(new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false, curveSegments: 8 }));
      }
    }
    if (parts.length === 0) return null;
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    if (!merged) return null;
    // SVG y points down: flip, then centre and scale to `size`, extrusion → `depth`.
    merged.scale(1, -1, 1);
    const box = new Box3().setFromBufferAttribute(merged.getAttribute('position') as never);
    const dims = box.getSize(new Vector3());
    const centre = box.getCenter(new Vector3());
    merged.translate(-centre.x, -centre.y, -box.min.z);
    const k = size / Math.max(dims.x, dims.y);
    merged.scale(k, k, depth);
    merged.computeVertexNormals();
    return merged;
  }, [svg, size, depth]);

  if (!geometry) return null;
  return <mesh geometry={geometry} material={material} />;
}
