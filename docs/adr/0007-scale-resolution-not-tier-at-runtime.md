# 0007. Scale resolution, never the quality tier, at runtime

- **Status:** Accepted
- **Date:** 2026-12-01
- **Supersedes:** the runtime part of [ADR 0005](0005-quality-tiers-and-list-fallback.md) (drei `PerformanceMonitor` downgrading `high` to `medium`)

## Context

ADR 0005 let drei `PerformanceMonitor` downgrade the tier from `high` to `medium` at runtime, once and for good. Above 100 Hz its lower bound is 60 fps, so on a 120 Hz MacBook a few seconds of dips during a camera move or shader warm-up were enough. The scene then lost bloom, vignette, clearcoat and full-resolution glass for the rest of the visit, exactly when the visitor zoomed into a hive. On the owner's M4 Pro the scene measures 130+ fps both in the overview and in close-ups, so the downgrade was a false positive.

## Options considered

1. **Keep tier switching, tune the bounds.** Still a visible, one-way change in materials and effects, triggered by any long enough dip.
2. **drei `PerformanceMonitor` driving the DPR.** Its `flipped` counter also counts inclines, so `flipflops` stops monitoring after about ten seconds of good frames; without it, it can oscillate every 2.5 s. Its default `factor` is 0.5.
3. **A small, tested governor that only scales the DPR.** Full control over hysteresis and stalls, and no change in look.

## Decision

- The tier (`high` / `medium`) is chosen once at start-up (`detectQuality`) or pinned by `?quality=`. It never changes while the canvas runs.
- `nextDprGovernor` (`lib/quality.ts`) reads one-second windows of continuous rendering. It steps the factor down by 0.25 after two slow windows in a row, up by 0.25 after four fast ones, and ignores windows with a stall of 250 ms or more. Thresholds follow the refresh rate: 50/90 fps above 100 Hz, 40/55 fps otherwise.
- `dprForFactor` maps the factor to a DPR between 1 and the tier ceiling (2 or 1.5), capped by the device pixel ratio, in quarter steps.
- The DPR lives in `ApiaryCanvas` state and goes in as the Canvas `dpr` prop. R3F re-applies the prop on every Canvas render, so calling `setDpr` directly would be undone by the next navigation.
- The governor runs only with a continuous frame loop. With reduced motion, `?shot=1`, a pinned tier or a paused canvas, it is not mounted, because demand mode renders sparse frames that would read as slow.

## Consequences

- Materials and effects never change under the visitor. The worst case under sustained load is a softer image, which recovers.
- `lib/quality.test.ts` covers the governor (single dips, stalls, refresh-rate thresholds, slow recovery, clamping) and the DPR mapping.
- Revisit if a device needs cheaper materials mid-session rather than fewer pixels, for example a thermally throttled phone.
