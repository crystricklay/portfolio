'use client';

import { create } from 'zustand';
import type { Quality } from '@/lib/quality';

interface ApiaryState {
  /** `null` until detected on the client. */
  quality: Quality | null;
  qualityPinned: boolean;
  reducedMotion: boolean;
  hoveredSlug: string | null;
  focusedSlug: string | null;
  /** Skill pinned by clicking its flower. */
  activeSkill: string | null;
  /** Skill under the pointer in the meadow. */
  hoveredSkill: string | null;
  /** Incremented to ask the camera to return to the overview pose. */
  resetToken: number;
  /** Selected tier per hive slug; defaults to the latest tier. */
  tierBySlug: Record<string, number>;
  hoveredFrame: number | null;
  introDismissed: boolean;
  /** True once the scene's shaders are compiled and the first frame can render without stalling. */
  sceneReady: boolean;
  /** Deterministic screenshot mode (`?shot=1`): frozen motion, instant camera. */
  shot: boolean;
  /** Shot mode only: enough frames rendered after compile for a stable image. */
  shotReady: boolean;
  contactOpen: boolean;

  setQuality: (quality: Quality, pinned?: boolean) => void;
  setReducedMotion: (value: boolean) => void;
  setHovered: (slug: string | null) => void;
  setFocused: (slug: string | null) => void;
  setActiveSkill: (id: string | null) => void;
  setHoveredSkill: (id: string | null) => void;
  resetView: () => void;
  setTier: (slug: string, index: number) => void;
  setHoveredFrame: (index: number | null) => void;
  dismissIntro: () => void;
  setSceneReady: (ready: boolean) => void;
  setShot: (shot: boolean) => void;
  setShotReady: (ready: boolean) => void;
  setContactOpen: (open: boolean) => void;
}

export const useApiary = create<ApiaryState>((set) => ({
  quality: null,
  qualityPinned: false,
  reducedMotion: false,
  hoveredSlug: null,
  focusedSlug: null,
  activeSkill: null,
  hoveredSkill: null,
  resetToken: 0,
  tierBySlug: {},
  hoveredFrame: null,
  introDismissed: false,
  sceneReady: false,
  shot: false,
  shotReady: false,
  contactOpen: false,

  setQuality: (quality, pinned) => set((s) => ({ quality, qualityPinned: pinned ?? s.qualityPinned })),
  setReducedMotion: (reducedMotion) => set({ reducedMotion }),
  setHovered: (hoveredSlug) => set({ hoveredSlug }),
  setFocused: (focusedSlug) => set({ focusedSlug }),
  setActiveSkill: (activeSkill) => set({ activeSkill }),
  setHoveredSkill: (hoveredSkill) => set({ hoveredSkill }),
  resetView: () => set((s) => ({ resetToken: s.resetToken + 1, activeSkill: null })),
  setTier: (slug, index) => set((s) => ({ tierBySlug: { ...s.tierBySlug, [slug]: index }, hoveredFrame: null })),
  setHoveredFrame: (hoveredFrame) => set({ hoveredFrame }),
  dismissIntro: () => set({ introDismissed: true }),
  setSceneReady: (sceneReady) => set({ sceneReady }),
  setShot: (shot) => set({ shot }),
  setShotReady: (shotReady) => set({ shotReady }),
  setContactOpen: (contactOpen) => set({ contactOpen }),
}));
