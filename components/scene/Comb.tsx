'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, type InstancedMesh } from 'three';
import { combCellGeometry } from './hexGeometry';
import { CELL_RADIUS, combCells } from './layout';
import { combBackMaterial, combWallMaterial } from './materials';

interface CombProps {
  width: number;
  height: number;
  /** Depth of the cell walls (toward +Z from the back plate). */
  depth?: number;
  /** Render both faces (frames are seen from the front and back once lifted). */
  doubleSided?: boolean;
}

/**
 * Real comb geometry: a back plate plus instanced hexagonal cell walls of a fixed size, so the
 * pattern never stretches with the frame's aspect ratio.
 */
export function Comb({ width, height, depth = 0.018, doubleSided = true }: CombProps) {
  const front = useRef<InstancedMesh>(null);
  const back = useRef<InstancedMesh>(null);
  const cells = useMemo(() => combCells(width, height), [width, height]);
  const geometry = combCellGeometry();

  useLayoutEffect(() => {
    const o = new Object3D();
    const r = CELL_RADIUS * 1.0;
    cells.forEach(([x, y], i) => {
      o.position.set(x, y, 0.002);
      o.rotation.set(0, 0, 0);
      o.scale.set(r, r, depth);
      o.updateMatrix();
      front.current?.setMatrixAt(i, o.matrix);
      if (back.current) {
        o.position.set(x, y, -0.002);
        o.rotation.set(0, Math.PI, 0);
        o.updateMatrix();
        back.current.setMatrixAt(i, o.matrix);
      }
    });
    if (front.current) front.current.instanceMatrix.needsUpdate = true;
    if (back.current) back.current.instanceMatrix.needsUpdate = true;
  }, [cells, depth]);

  return (
    <group>
      <mesh material={combBackMaterial}>
        <boxGeometry args={[width, height, 0.006]} />
      </mesh>
      <instancedMesh ref={front} args={[geometry, combWallMaterial, cells.length]} castShadow={false} />
      {doubleSided && <instancedMesh ref={back} args={[geometry, combWallMaterial, cells.length]} />}
    </group>
  );
}
