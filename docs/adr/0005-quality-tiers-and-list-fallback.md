# 0005. Use quality tiers with an inline list fallback

- **Status:** Accepted. The runtime downgrade is superseded by [0007](0007-scale-resolution-not-tier-at-runtime.md)
- **Date:** 2026-11-29
- **Deviates from:** SPEC §6, which redirected low-tier devices to `/list/`

## Context

Visitors range from desktop GPUs to old phones and software renderers. The content must always be reachable (SPEC §8 accessibility), and the canvas must not be swapped out while someone is using it.

## Decision

- `lib/quality.ts` classifies the device as `high`, `medium` or `low`: WebGL2 probe, then a renderer-string heuristic (software rasterisers count as low), then drei `PerformanceMonitor` at runtime.
- Runtime downgrades never go below `medium`, so a running canvas is never replaced.
- `low` renders the list inline on `/` with a notice and a "Try 3D anyway" button, instead of redirecting.
- `?quality=high|medium|low` pins the tier. E2E tests use `?quality=medium`, because CI Chromium renders with SwiftShader.
- `prefers-reduced-motion` freezes the ambient motion and switches to `frameloop="demand"`.

## Consequences

- `/list/` and the inline fallback must contain 100% of the content.
- GSAP tweens must call `invalidate()`, otherwise they do not render in demand mode.
- Performance work is measured at the `medium` tier under SwiftShader, which matches the CI conditions.
