export type Quality = 'high' | 'medium' | 'low';

const QUALITIES: readonly Quality[] = ['high', 'medium', 'low'];

export interface QualityDecision {
  quality: Quality;
  /** True when forced via `?quality=`: runtime resolution scaling is disabled. */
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

const MAX_DPR: Record<Exclude<Quality, 'low'>, number> = { high: 2, medium: 1.5 };

/**
 * Runtime adaptation. The tier (materials, effects) is fixed at start-up; under sustained load only the
 * resolution scales between 1 and the tier ceiling, in quarter steps, and it recovers with headroom.
 * `factor` is the 0..1 factor from `nextDprGovernor`. Never renders above the device pixel ratio.
 */
export function dprForFactor(quality: Exclude<Quality, 'low'>, factor: number, deviceRatio: number): number {
  const ceiling = Math.max(1, Math.min(MAX_DPR[quality], deviceRatio));
  const k = Math.min(1, Math.max(0, factor));
  return Math.min(ceiling, Math.round((1 + (ceiling - 1) * k) * 4) / 4);
}

/** State of the runtime resolution governor. `factor` feeds `dprForFactor`. */
export interface DprGovernor {
  factor: number;
  /** Highest frame rate seen, as an estimate of the display's refresh rate. */
  refreshRate: number;
  slowWindows: number;
  fastWindows: number;
}

/** One measurement window (about a second of continuous rendering). */
export interface FrameWindow {
  fps: number;
  longestFrameMs: number;
}

const STEP = 0.25;
/** A frame this long is a one-off stall (shader compile, tab switch, GC), not sustained load. */
const STALL_MS = 250;

export function initialDprGovernor(): DprGovernor {
  return { factor: 1, refreshRate: 0, slowWindows: 0, fastWindows: 0 };
}

/**
 * Lowers the resolution after two slow windows in a row and raises it again only after four fast ones,
 * so a camera move or a compile hitch never changes the picture. Thresholds follow the refresh rate.
 */
export function nextDprGovernor(state: DprGovernor, sample: FrameWindow): DprGovernor {
  if (sample.longestFrameMs >= STALL_MS) return { ...state, slowWindows: 0, fastWindows: 0 };
  const refreshRate = Math.max(state.refreshRate, sample.fps);
  const [slow, fast] = refreshRate > 100 ? [50, 90] : [40, 55];
  if (sample.fps < slow) {
    const slowWindows = state.slowWindows + 1;
    if (slowWindows < 2) return { ...state, refreshRate, slowWindows, fastWindows: 0 };
    return { factor: Math.max(0, state.factor - STEP), refreshRate, slowWindows: 0, fastWindows: 0 };
  }
  if (sample.fps >= fast && state.factor < 1) {
    const fastWindows = state.fastWindows + 1;
    if (fastWindows < 4) return { ...state, refreshRate, slowWindows: 0, fastWindows };
    return { factor: Math.min(1, state.factor + STEP), refreshRate, slowWindows: 0, fastWindows: 0 };
  }
  return { ...state, refreshRate, slowWindows: 0, fastWindows: 0 };
}
