export type Quality = 'high' | 'medium' | 'low';

const QUALITIES: readonly Quality[] = ['high', 'medium', 'low'];

export interface QualityDecision {
  quality: Quality;
  /** True when forced via `?quality=`: runtime downgrades are disabled. */
  pinned: boolean;
}

/**
 * `?shot=1` freezes time-based motion (bees, sway, tweens, camera transitions) and exposes
 * `data-shot-ready`, so screenshots of the scene are deterministic.
 */
export function parseShotMode(search: string): boolean {
  return new URLSearchParams(search).get('shot') === '1';
}

export function parseQualityOverride(search: string): Quality | null {
  const value = new URLSearchParams(search).get('quality');
  return value && (QUALITIES as readonly string[]).includes(value) ? (value as Quality) : null;
}

/** Classifies a WebGL renderer string. Software rasterisers cannot run the glass scene. */
export function classifyRenderer(renderer: string | null, coarsePointer: boolean): Quality {
  if (renderer && /swiftshader|llvmpipe|software|basic render/i.test(renderer)) return 'low';
  return coarsePointer ? 'medium' : 'high';
}

/** Browser-only. Probes WebGL2 and the GPU without any network calls. */
export function detectQuality(win: Window): QualityDecision {
  const override = parseQualityOverride(win.location.search);
  if (override) return { quality: override, pinned: true };

  const canvas = win.document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) return { quality: 'low', pinned: false };
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : null;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  const coarse = win.matchMedia('(pointer: coarse)').matches;
  return { quality: classifyRenderer(renderer, coarse), pinned: false };
}

/** Runtime downgrade step. Never drops below medium, so the canvas is never swapped out under the user. */
export function downgrade(q: Quality): Quality {
  return q === 'high' ? 'medium' : q;
}
