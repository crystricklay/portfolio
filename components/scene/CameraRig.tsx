'use client';

import { CameraControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Box3, Vector3 } from 'three';
import type { HiveModel } from '@/lib/apiary';
import { focusPose } from './focusPose';

const OVERVIEW = { position: new Vector3(0, 10.5, 19), target: new Vector3(0, 0.8, 0) };
/** The beekeeper's spot at the edge of the apiary, where the intro starts. */
const ENTRANCE = { position: new Vector3(2.5, 1.8, 27), target: new Vector3(0, 1.4, 0) };
const TARGET_BOUNDS = new Box3(new Vector3(-16, -6, -16), new Vector3(16, 8, 16));

interface CameraRigProps {
  selected: HiveModel | null;
  frameCount: number;
  introActive: boolean;
  /** Changes when the visitor asks to reset the view. */
  resetSignal: number;
  reducedMotion: boolean;
}

export function CameraRig({ selected, frameCount, introActive, resetSignal, reducedMotion }: CameraRigProps) {
  const controls = useRef<CameraControls>(null);
  const size = useThree((s) => s.size);
  const fov = useThree((s) => ('fov' in s.camera ? s.camera.fov : 38));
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
    const pose = selected ? focusPose(selected, frameCount, size, fov) : introActive ? ENTRANCE : OVERVIEW;
    void c.setLookAt(pose.position.x, pose.position.y, pose.position.z, pose.target.x, pose.target.y, pose.target.z, animate);
  }, [selected, frameCount, introActive, resetSignal, reducedMotion, size, fov]);

  // Arrow keys orbit when focus is not in a form control or an open dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const c = controls.current;
      const el = document.activeElement;
      if (!c || e.altKey || e.metaKey || e.ctrlKey) return;
      if (el && el.closest('input, textarea, select, dialog[open]')) return;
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
  }, [reducedMotion]);

  return <CameraControls ref={controls} makeDefault />;
}
