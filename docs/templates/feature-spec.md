# Feature: <name>

<!--
Copy to docs/specs/<yyyy-mm>-<name>.md for any change bigger than a single PR,
or that touches product behaviour described in docs/SPEC.md. Keep it to one page.
When the feature ships, fold the lasting parts into SPEC.md (or SPEC §12 for
deviations) and add an ADR if a non-obvious technical choice was made.
-->

- **Status:** Draft | Agreed | Shipped in vX.Y.Z
- **Spec sections affected:** §…

## Problem

What is wrong or missing for the visitor, or for the owner maintaining content? Why now?

## Goals / non-goals

- Goal: …
- Non-goal: …

## Behaviour

What the visitor sees and does, step by step, on desktop, on mobile, with reduced motion, and in the `low` tier list fallback.

## Approach

The components, `lib/` functions and content fields involved. Note any new dependency and its network behaviour ([ADR 0004](../adr/0004-no-runtime-cdn-fetches.md)).

## Verification

- Unit tests: which pure functions get tests.
- E2E: which smoke path changes.
- Visual: which `shots.mjs` views to compare.
- Performance: SwiftShader FPS at `?quality=medium`, before and after.

## Open questions

1. …
