---
paths:
  - "components/scene/**"
  - "components/Experience.tsx"
  - "lib/quality.ts"
  - "lib/tokens.ts"
  - "public/logos/**"
  - "public/icons/**"
---

# 3D scene rules

Background: [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md#scene), ADRs [0003](../../docs/adr/0003-built-in-transmission-glass.md), [0004](../../docs/adr/0004-no-runtime-cdn-fetches.md), [0005](../../docs/adr/0005-quality-tiers-and-list-fallback.md).

## Hard rules

- The scene is client only. It loads through `next/dynamic` with `ssr: false` inside `components/Experience.tsx`.
- Glass is the built-in `MeshPhysicalMaterial` transmission. Anything that must show *through* glass is opaque.
- Fetch nothing at runtime. Use `Lightformer`s, never drei `Environment preset`. Text is drei `Text` with the local Geist font, never troika `Text` without `font`.
- Flat logo inlays are double-sided (SVG winding is arbitrary) and flat-shaded, because degenerate triangles produce NaNs that black out the bloom.
- Reduced motion uses `frameloop="demand"`, so every GSAP tween must call `invalidate()`.
- Camera framing goes through the pure `focusPose()` (open hive) and `overviewPose()` (overview). Update their tests in `components/scene/` when you change them. The e2e bee test derives its tap point from `overviewPose()` and `beeRoutes`.
- The quality tier never changes at runtime; only the DPR adapts ([ADR 0007](../../docs/adr/0007-scale-resolution-not-tier-at-runtime.md)).

## Performance

Weak GPUs, and SwiftShader in CI, are sensitive to draw calls and per-pixel cost.

- Merge static parts. For example, the frame borders are one geometry (`Frame.tsx`).
- The instanced comb lives only on the one lifted frame. Parked frames use the comb texture.
- Skip rendering the bodies of lowered hives. Their lids stay visible and interactive.
- Hives share one soft shadow texture. Decoration on `DECOR_LAYER` stays visible and interactive and does not cast contact shadows.
- Opaque geometry is drawn twice while glass is visible (once more in the transmission pass). Dense decoration such as 3D grass is high tier only.
- Measure SwiftShader FPS at `?quality=medium` before and after. `main` must not regress noticeably.

## Lint gotchas (react-hooks from eslint-config-next)

- Don't mutate `useThree` values in render or effects. Go through `get()`.
- Don't call `setState` directly in effects.
- Don't reassign closure variables in render callbacks.

## Verify visually

Follow [docs/runbooks/visual-review.md](../../docs/runbooks/visual-review.md): `npm run dev`, then `node scripts/shots.mjs <dir>`, and compare the overview, the close-ups and mobile.
