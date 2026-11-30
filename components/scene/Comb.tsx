'use client';

import { useLayoutEffect, useMemo, useRef } from 'react';
import { Color, Object3D, type InstancedMesh } from 'three';
import { combPlate } from './combTexture';
import { combCellGeometry } from './hexGeometry';
import { CELL_RADIUS, combCells } from './layout';
import { combBackMaterial, combWallMaterial, combWarmth, warmLight } from './materials';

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
  const { geometry, material } = combPlate(width, height);
  // Cached per size and shared by every plate of that size: R3F must not dispose it on unmount.
  return <mesh geometry={geometry} material={material} dispose={null} />;
}

function CombCells({ width, height, depth }: { width: number; height: number; depth: number }) {
  const cellsRef = useRef<InstancedMesh>(null);
  const cells = useMemo(() => combCells(width, height), [width, height]);
  const geometry = combCellGeometry();

  useLayoutEffect(() => {
    const mesh = cellsRef.current;
    if (!mesh) return;
    const o = new Object3D();
    const silver = new Color('#e4ecf5');
    const gold = new Color(warmLight);
    const color = new Color();
    cells.forEach(([x, y], i) => {
      o.position.set(x, y, 0);
      o.scale.set(CELL_RADIUS, CELL_RADIUS, depth * 2 + 0.006);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, color.copy(silver).lerp(gold, 0.82 * combWarmth(x / width + 0.5, y / height + 0.5)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [cells, depth, height, width]);

  return (
    <group>
      <mesh material={combBackMaterial} dispose={null}>
        <boxGeometry args={[width, height, 0.006]} />
      </mesh>
      {/* Shared geometry/material: never let R3F dispose them when a detailed comb unmounts. */}
      <instancedMesh ref={cellsRef} args={[geometry, combWallMaterial, cells.length]} dispose={null} />
    </group>
  );
}
