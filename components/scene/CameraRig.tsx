'use client';

import { CameraControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Box3, Vector3 } from 'three';
import type { HiveModel } from '@/lib/apiary';
import { focusPose } from './focusPose';
import type { FrameSize } from './layout';

const OVERVIEW = { position: new Vector3(0, 9.5, 18.5), target: new Vector3(0, 0.9, 0) };
/** The beekeeper's spot at the edge of the apiary, where the intro starts. */
const ENTRANCE = { position: new Vector3(2.5, 1.8, 27), target: new Vector3(0, 1.4, 0) };
const TARGET_BOUNDS = new Box3(new Vector3(-16, -6, -16), new Vector3(16, 8, 16));

interface CameraRigProps {
  selected: HiveModel | null;
  frames: { count: number; size: FrameSize };
  introActive: boolean;
  /** Changes when the visitor asks to reset the view. */
  resetSignal: number;
  reducedMotion: boolean;
  /** False while the canvas is paused (list view): no keyboard orbiting. */
  enabled: boolean;
}

export function CameraRig({ selected, frames, introActive, resetSignal, reducedMotion, enabled }: CameraRigProps) {
  const controls = useRef<CameraControls>(null);
  const getThree = useThree((s) => s.get);
  // Re-frame an open hive on resize; the overview pose ignores resizes so the visitor's orbit is kept.
  const sizeKey = useThree((s) => (selected ? `${s.size.width}x${s.size.height}` : 'any'));
  const first = useRef(true);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    c.minPolarAngle = 0.3;
    c.maxPolarAngle = 1.38;
    c.minDistance = 3;
    c.maxDistance = 30;
    c.smoothTime = 0.45;
    c.setBoundary(TARGET_BOUNDS);
  }, []);

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const animate = !reducedMotion && !first.current;
    first.current = false;
    const { size, camera } = getThree();
    const fov = 'fov' in camera ? camera.fov : 38;
    const pose = selected ? focusPose(selected, frames, size, fov) : introActive ? ENTRANCE : OVERVIEW;
    void c.setLookAt(pose.position.x, pose.position.y, pose.position.z, pose.target.x, pose.target.y, pose.target.z, animate);
  }, [selected, frames, introActive, resetSignal, reducedMotion, sizeKey, getThree]);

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
