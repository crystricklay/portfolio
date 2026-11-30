/**
 * Design tokens shared by CSS (injected as custom properties in the root layout) and the three.js scene.
 * Ice blue is the UI accent. Warm light and metallic finishes are local to the scene.
 */
export const tokens = {
  accent: '#a8dcf0',
  /** Darker accent for text/focus rings on light glass panels (AA on #f4f6f8). */
  accentInk: '#1f5f78',
  bgTop: '#edf5fa',
  bgBottom: '#c0d1df',
  fog: '#cfdee8',
  ink: '#151a1f',
  inkMuted: '#4c5864',
  glass: '#f4f6f8',
  ground: '#b9c2cb',
  metal: '#8a949e',
  stone: '#9aa1a8',
  comb: '#e6eaee',
} as const;

export type TokenName = keyof typeof tokens;

export function tokensAsCssVars(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tokens).map(([k, v]) => [`--${k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`, v]),
  );
}
