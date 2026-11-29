'use client';

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Object3D, type InstancedMesh } from 'three';
import { combTileFor } from './combTexture';
import { combCellGeometry } from './hexGeometry';
import { CELL_RADIUS, combCells } from './layout';
import { combBackMaterial, combWallMaterial } from './materials';

interface CombProps {
  width: number;
  height: number;
  /** How far the cell walls stand out of the plate on each side. */
  depth?: number;
  /** Real instanced cells (close-ups) or a textured plate with the same lattice (parked frames). */
  detailed: boolean;
}

/**
 * Real comb geometry: a thin plate plus instanced hexagonal cell walls of a fixed size, so the
 * pattern never stretches with the frame's aspect ratio. Each wall passes through the plate, so one
 * instance per cell serves both faces.
 */
export function Comb({ width, height, depth = 0.016, detailed }: CombProps) {
  if (!detailed) return <CombPlate width={width} height={height} />;
  return <CombCells width={width} height={height} depth={depth} />;
}

function CombPlate({ width, height }: { width: number; height: number }) {
  const map = useMemo(() => combTileFor(width, height), [width, height]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh>
      <boxGeometry args={[width, height, 0.012]} />
      <meshStandardMaterial map={map} roughness={0.6} />
    </mesh>
  );
}

function CombCells({ width, height, depth }: { width: number; height: number; depth: number }) {
  const cellsRef = useRef<InstancedMesh>(null);
  const cells = useMemo(() => combCells(width, height), [width, height]);
  const geometry = combCellGeometry();

  useLayoutEffect(() => {
    const o = new Object3D();
    cells.forEach(([x, y], i) => {
      o.position.set(x, y, 0);
      o.scale.set(CELL_RADIUS, CELL_RADIUS, depth * 2 + 0.006);
      o.updateMatrix();
      cellsRef.current?.setMatrixAt(i, o.matrix);
    });
    if (cellsRef.current) cellsRef.current.instanceMatrix.needsUpdate = true;
  }, [cells, depth]);

  return (
    <group>
      <mesh material={combBackMaterial}>
        <boxGeometry args={[width, height, 0.006]} />
      </mesh>
      <instancedMesh ref={cellsRef} args={[geometry, combWallMaterial, cells.length]} />
    </group>
  );
}
