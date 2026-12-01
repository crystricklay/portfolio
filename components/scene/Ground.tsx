'use client';

import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshBasicMaterial,
  Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  type InstancedMesh,
} from 'three';
import { mulberry32, type FlowerModel, type HiveModel } from '@/lib/apiary';
import { scatterGrass, type GrassClearing } from '@/lib/grass';
import { DECOR_LAYER } from './layers';
import { PLINTH_SCALE } from './layout';

/** Frosted meadow palette: silvery mint that sits between the ice-blue fog and the white glass. */
export const meadowColors = {
  /** Multiplied by the meadow map (about 0.86 on average), so the visible ground is a little darker. */
  ground: '#cfe4da',
  root: '#adc2bb',
  tip: '#d8e6e1',
} as const;

/**
 * 3D grass per tier. SwiftShader (the CI proxy for weak devices) pays for every blade twice, once more
 * in the transmission pass, so `medium` relies on the grass painted into the ground texture alone.
 */
const GRASS = { high: { count: 24000, radius: 17 }, medium: { count: 0, radius: 0 } } as const;
const GROUND_SIZE = 420;
/** World size of one texture tile. */
const TILE = 5;

/**
 * Tileable frost meadow map: soft value-noise patches plus short painted grass strokes (light tips over a
 * darker root), so the ground reads as a meadow even where no 3D blades grow. Generated, no network.
 */
function meadowTexture(size = 256) {
  const rand = mulberry32(19);
  const grid = 8;
  const lattice = Array.from({ length: grid * grid }, () => rand());
  const at = (x: number, y: number) => lattice[((y + grid) % grid) * grid + ((x + grid) % grid)];
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const shade = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * grid;
      const gy = (y / size) * grid;
      const ix = Math.floor(gx);
      const iy = Math.floor(gy);
      const fx = smooth(gx - ix);
      const fy = smooth(gy - iy);
      const top = at(ix, iy) * (1 - fx) + at(ix + 1, iy) * fx;
      const bottom = at(ix, iy + 1) * (1 - fx) + at(ix + 1, iy + 1) * fx;
      shade[y * size + x] = 0.86 + 0.05 * (top * (1 - fy) + bottom * fy);
    }
  }
  // Short strokes in random directions, wrapped so the tile stays seamless.
  const plot = (x: number, y: number, v: number) => {
    const i = (((Math.round(y) % size) + size) % size) * size + (((Math.round(x) % size) + size) % size);
    shade[i] = v;
  };
  for (let n = 0; n < 2600; n++) {
    const x = rand() * size;
    const y = rand() * size;
    const angle = rand() * Math.PI * 2;
    const length = 3 + rand() * 4;
    const tip = 0.95 + rand() * 0.05;
    for (let t = 0; t <= length; t++) {
      plot(x + Math.cos(angle) * t, y + Math.sin(angle) * t, t < 1 ? 0.8 : 0.86 + (tip - 0.86) * (t / length));
    }
  }
  const pixels = new Uint8Array(size * size * 4);
  shade.forEach((v, i) => {
    const c = Math.round(255 * v);
    pixels.set([c, c, c, 255], i * 4);
  });
  const texture = new DataTexture(pixels, size, size);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(GROUND_SIZE / TILE, GROUND_SIZE / TILE);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.colorSpace = SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** One blade: a tapered strip of three segments, root at the origin, tip at y = 1. */
function bladeGeometry() {
  const levels = [0, 0.4, 0.75];
  const widths = [1, 0.78, 0.42];
  const positions: number[] = [];
  const colors: number[] = [];
  const root = new Color(meadowColors.root);
  const tip = new Color(meadowColors.tip);
  const c = new Color();
  levels.forEach((y, i) => {
    c.copy(root).lerp(tip, y);
    positions.push(-widths[i] / 2, y, 0, widths[i] / 2, y, 0);
    colors.push(c.r, c.g, c.b, c.r, c.g, c.b);
  });
  positions.push(0, 1, 0);
  colors.push(tip.r, tip.g, tip.b);
  const index = [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  return geometry;
}

/** Wind clock shared by the (single) grass field; advanced in `useFrame` only while animating. */
const windTime = { value: 0 };

/**
 * Unlit, fogged grass: the root-to-tip gradient carries the shape. Lit double-sided blades would turn
 * dark on their back faces, and an unlit material is also the cheapest for SwiftShader.
 * Wind sway runs in the vertex shader: only the blade's upper part moves, phase varies across the field.
 */
function grassMaterial() {
  const material = new MeshBasicMaterial({ vertexColors: true, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = windTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 bladeRoot = vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]);
        float gust = sin(uTime * 1.3 + bladeRoot.x * 0.45 + bladeRoot.z * 0.3) + 0.5 * sin(uTime * 2.1 + bladeRoot.z * 0.8);
        transformed.x += gust * 0.09 * position.y * position.y;`,
      );
  };
  return material;
}

interface GroundProps {
  hives: readonly HiveModel[];
  flowers: readonly FlowerModel[];
  quality: 'high' | 'medium';
  animate: boolean;
}

/**
 * The frosted meadow: a fogged ground plane far larger than the camera can reach (its edge never shows),
 * and instanced grass around the apiary that thins out under plinths and flower feet.
 */
export function Ground({ hives, flowers, quality, animate }: GroundProps) {
  const grass = useRef<InstancedMesh>(null);
  const frost = useMemo(() => meadowTexture(), []);
  const geometry = useMemo(() => bladeGeometry(), []);
  const material = useMemo(() => grassMaterial(), []);
  // Generated resources are not owned by any JSX element, so R3F would not dispose of them.
  useEffect(() => () => {
    frost.dispose();
    geometry.dispose();
    material.dispose();
  }, [frost, geometry, material]);

  const blades = useMemo(() => {
    const clearings: GrassClearing[] = [
      ...hives.map((h) => ({ x: h.position[0], z: h.position[2], radius: h.radius * PLINTH_SCALE * 1.2, fade: 1.1 })),
      ...flowers.map((f) => ({ x: f.position[0], z: f.position[2], radius: 0.38, fade: 0.5 })),
    ];
    return scatterGrass({ ...GRASS[quality], clearings });
  }, [hives, flowers, quality]);

  useLayoutEffect(() => {
    const mesh = grass.current;
    if (!mesh) return;
    mesh.layers.set(DECOR_LAYER);
    const dummy = new Object3D();
    const tint = new Color();
    blades.forEach((b, i) => {
      dummy.position.set(b.x, 0, b.z);
      dummy.rotation.set(b.lean, b.angle, 0, 'YXZ');
      dummy.scale.set(b.width, b.height, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, tint.setScalar(0.9 + b.tint * 0.12));
    });
    mesh.count = blades.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [blades]);

  useFrame(({ clock }) => {
    if (animate) windTime.value = clock.elapsedTime;
  });

  return (
    <group name="ground">
      <mesh rotation-x={-Math.PI / 2} position-y={-0.002} name="meadow-ground">
        <planeGeometry args={[GROUND_SIZE, GROUND_SIZE]} />
        <meshStandardMaterial color={meadowColors.ground} map={frost} roughness={1} metalness={0} />
      </mesh>
      {blades.length > 0 && <instancedMesh
        ref={grass}
        key={blades.length}
        args={[geometry, material, blades.length]}
        name="grass"
        frustumCulled={false}
        raycast={() => null}
      />}
    </group>
  );
}
