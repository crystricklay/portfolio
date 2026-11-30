# 0004. Fetch nothing from CDNs at runtime

- **Status:** Accepted
- **Date:** 2026-11-29

## Context

Several convenient 3D helpers silently download assets from third-party CDNs. drei `Environment preset` loads HDRIs, troika `Text` without a font loads a default font, and `detect-gpu` loads benchmark data. These downloads break the static, self-contained deployment, slow down the first render, leak visits to third parties, and make CI flaky.

## Decision

- All assets are self-hosted under `public/`.
- Lighting is built from drei `Lightformer`s instead of an HDRI file.
- Text is drei `Text` with the self-hosted Geist font in `public/fonts`.
- GPU tiering uses a WebGL2 probe, a renderer-string heuristic and drei `PerformanceMonitor`, not `detect-gpu`.

## Consequences

- Never use drei `Environment preset`, troika `Text` without a local `font`, or any library that fetches at runtime.
- Before adding a 3D or UI dependency, check its network behaviour, for example in the browser devtools Network tab with the page on `?quality=high`.
