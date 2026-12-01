'use client';

import { CameraControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Box3, Vector3 } from 'three';
import type { HiveModel } from '@/lib/apiary';
import { focusPose } from './focusPose';
import type { PresentedFrame } from './layout';

/** The beekeeper's spot at the edge of the apiary, where the intro starts. */
const ENTRANCE = { position: new Vector3(3, 2.4, 32), target: new Vector3(0, 1.4, 0) };
const TARGET_BOUNDS = new Box3(new Vector3(-16, -6, -16), new Vector3(16, 8, 16));

interface CameraRigProps {
  selected: HiveModel | null;
  /** Overview pose fitted to the viewport (`overviewPose`). */
  overview: { position: Vector3; target: Vector3 };
  frame: PresentedFrame | null;
  inspectedFrame: number | null;
  introActive: boolean;
  /** Changes when the visitor asks to reset the view. */
  resetSignal: number;
  reducedMotion: boolean;
  /** False while the canvas is paused (list view): no keyboard orbiting. */
  enabled: boolean;
}

export function CameraRig({ selected, overview, frame, inspectedFrame, introActive, resetSignal, reducedMotion, enabled }: CameraRigProps) {
  const controls = useRef<CameraControls>(null);
  const getThree = useThree((s) => s.get);
  // Re-frame an open hive on every resize. The overview only re-frames when the layout class changes
  // (phone/desktop, portrait/landscape), so small resizes keep the visitor's orbit.
  const sizeKey = useThree((s) => (selected ? `${s.size.width}x${s.size.height}` : `${s.size.width <= 720}:${s.size.width > s.size.height}`));
  const overviewDistance = overview.position.distanceTo(overview.target);
  const first = useRef(true);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    c.minPolarAngle = 0.3;
    c.maxPolarAngle = 1.38;
    c.setBoundary(TARGET_BOUNDS);
  }, []);

  useEffect(() => {
    if (controls.current) controls.current.maxDistance = Math.max(38, overviewDistance * 1.25);
  }, [overviewDistance]);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const animate = !reducedMotion && !first.current;
    first.current = false;
    const { size, camera } = getThree();
    const fov = 'fov' in camera ? camera.fov : 38;
    const close = inspectedFrame !== null;
    c.minDistance = close ? 2 : 3;
    c.smoothTime = close ? 0.32 : 0.45;
    const pose = selected && frame ? focusPose(selected, frame, size, fov, close ? 'frame' : 'hive') : introActive ? ENTRANCE : overview;
    void c.setLookAt(pose.position.x, pose.position.y, pose.position.z, pose.target.x, pose.target.y, pose.target.z, animate);
    // `overview` is read when the layout class changes (sizeKey), not on every pixel of a resize.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, frame, inspectedFrame, introActive, resetSignal, reducedMotion, sizeKey, getThree]);

  // Arrow keys orbit only when nothing else has focus (body or the canvas itself), so lists, panels,
  // dock links and buttons keep their native arrow-key behaviour.
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const c = controls.current;
      const el = document.activeElement;
      if (!c || e.altKey || e.metaKey || e.ctrlKey || e.defaultPrevented) return;
      if (el && el !== document.body && el !== getThree().gl.domElement) return;
      const step = 0.18;
      const moves: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      };
      const m = moves[e.key];
      if (!m) return;
      e.preventDefault();
      void c.rotate(m[0], m[1], !reducedMotion);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [reducedMotion, enabled, getThree]);

  return <CameraControls ref={controls} makeDefault />;
}
