import { PerspectiveCamera, Vector3 } from 'three';
import type { HiveModel } from '@/lib/apiary';
import { PLINTH_SCALE, hiveCapHeight, hiveTop } from './layout';

interface Viewport {
  width: number;
  height: number;
}

/**
 * Overview camera pitch: high enough to read the lids, low enough to see the meadow reach the horizon.
 * Portrait screens look down more steeply, otherwise their top third would be empty sky.
 */
export function overviewPitch({ width, height }: Viewport): number {
  return ((width > height ? 27 : 38) * Math.PI) / 180;
}

/** The part of the viewport the hive cluster may use: below the header, above the dock, with side air. */
export function overviewStage({ width, height }: Viewport) {
  const narrow = width <= 720;
  const header = narrow ? Math.min(106, height * 0.2) : Math.min(90, height * 0.21);
  const dock = narrow ? Math.min(104, height * 0.18) : Math.min(84, height * 0.17);
  // Desktop keeps the inner ring of flowers in view on both sides; phones use the full width for hives.
  const sides = width * (narrow ? 0.04 : 0.26);
  const air = height * (narrow ? 0.03 : 0.12);
  return { left: sides, right: width - sides, top: header + air, bottom: height - dock - air };
}

function clusterPoints(apiary: readonly HiveModel[]): Vector3[] {
  return apiary.flatMap((model) => {
    const radius = model.radius * PLINTH_SCALE;
    const top = hiveTop(model.tierHeights) + hiveCapHeight(model.hive.type);
    return Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3;
      const x = model.position[0] + radius * Math.cos(a);
      const z = model.position[2] + radius * Math.sin(a);
      return [new Vector3(x, 0, z), new Vector3(x, top, z)];
    }).flat();
  });
}

/**
 * The overview pose: looks at the apiary from the front (+Z) at a fixed pitch and backs off just far
 * enough for every hive to fit the stage, centred in it. Pure apart from three's math classes.
 */
export function overviewPose(apiary: readonly HiveModel[], viewport: Viewport, fovDeg: number) {
  const points = clusterPoints(apiary);
  const stage = overviewStage(viewport);
  const camera = new PerspectiveCamera(fovDeg, viewport.width / viewport.height, 0.1, 500);
  const pitch = overviewPitch(viewport);
  const back = new Vector3(0, Math.sin(pitch), Math.cos(pitch));
  const right = new Vector3(1, 0, 0);
  const up = new Vector3().crossVectors(back, right);
  const centre = points.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(points.length);
  const tanY = Math.tan((fovDeg * Math.PI) / 360);
  const tanX = tanY * (viewport.width / viewport.height);
  const ndc = new Vector3();

  const place = (distance: number) => {
    const target = centre.clone();
    let bounds = { left: 0, right: 0, top: 0, bottom: 0 };
    // Re-centre the projected cluster in the stage; perspective needs a few passes to settle.
    for (let pass = 0; pass < 4; pass++) {
      camera.position.copy(target).addScaledVector(back, distance);
      camera.lookAt(target);
      camera.updateMatrixWorld();
      bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
      for (const p of points) {
        ndc.copy(p).project(camera);
        const x = ((ndc.x + 1) / 2) * viewport.width;
        const y = ((1 - ndc.y) / 2) * viewport.height;
        bounds = { left: Math.min(bounds.left, x), right: Math.max(bounds.right, x), top: Math.min(bounds.top, y), bottom: Math.max(bounds.bottom, y) };
      }
      const dx = ((bounds.left + bounds.right) / 2 - (stage.left + stage.right) / 2) / viewport.width * 2;
      const dy = ((bounds.top + bounds.bottom) / 2 - (stage.top + stage.bottom) / 2) / viewport.height * 2;
      target.addScaledVector(right, dx * distance * tanX).addScaledVector(up, -dy * distance * tanY);
    }
    const fits = bounds.right - bounds.left <= stage.right - stage.left && bounds.bottom - bounds.top <= stage.bottom - stage.top;
    return { fits, target, position: camera.position.clone() };
  };

  // Smallest distance at which the cluster fits.
  let near = 4;
  let far = 120;
  for (let i = 0; i < 28; i++) {
    const mid = (near + far) / 2;
    if (place(mid).fits) far = mid;
    else near = mid;
  }
  const { target } = place(far);
  return { position: target.clone().addScaledVector(back, far), target };
}

/** Fog window for a camera at `distance` from the apiary centre: the hives stay clear, the horizon melts. */
export function fogRange(distance: number, cameraFar: number): { near: number; far: number } {
  const near = distance + 3;
  return { near, far: Math.max(near + 1, Math.min(distance + 34, cameraFar - 5)) };
}
