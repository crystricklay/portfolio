# Feature: Frosted meadow, ground light trails and stable quality

- **Status:** Agreed
- **Spec sections affected:** §4.5 (meadow), §4.6 (skill links), §5 (bees), §6 (quality tiers)

## Problem

- The apiary stands on a round podium whose rim is visible, so the scene reads as an island in a void.
- Hovering a hive draws thick dark-blue arcs through the air. They cross other hives and clutter the frame.
- On a high-refresh laptop the scene drops to the `medium` tier the first time the camera moves close to a hive and never comes back. drei `PerformanceMonitor` uses a 60 fps lower bound above 100 Hz, so a short dip during a camera move or shader warm-up is enough. The glass turns grey and soft, bloom and vignette disappear. Measured on the owner's M4 Pro: 130+ fps in both overview and close-up, so the downgrade is a false positive.
- Tapping a bee reads the stanza aloud with speech synthesis, which the owner does not want.
- The overview pose is fixed, so on phones hives are cropped at the sides and near flowers sit on the dock. The top third of the desktop frame is empty sky.

## Goals / non-goals

- Goal: an endless frosted meadow: silvery-mint grass in the existing ice palette that fades into the fog, with no visible edge.
- Goal: skill links run **along the ground** as wavy, glowing white lines (like LED strips) from the hive plinth to the flower, and the lit flowers glow white with their skill name shown.
- Goal: skill names appear only on lit flowers (hovered/pinned skill, hovered or opened hive).
- Goal: the selection hexagon under a hive becomes a white LED strip instead of ice blue.
- Goal: the visible quality never switches tier at runtime; under load only the resolution scales down, and it recovers.
- Goal: bees no longer speak; the stanza bubble stays.
- Goal: the overview pose fits the hive cluster to the viewport (desktop and phone), so nothing is cropped and less sky is wasted.
- Non-goal: changing bees' look, hive geometry, the hive hover tooltip, or the UI panels.
- Non-goal: a green, realistic meadow (rejected in favour of the frosted palette).

## Behaviour

- **Overview:** hives stand on frosted grass that stretches to the misty horizon. Grass is shorter around plinths so contact shadows and hive glow stay visible. Grass sways gently; with reduced motion or `?shot=1` it is still.
- **Hover/pin a skill or hover a hive:** for every hive–flower pair a white line appears on the ground, meandering from the hive plinth edge to the flower's foot. Lit flowers get a white glowing centre and a white light pool on the ground, and their skill name floats above them. Unlit flowers keep their quiet warm look. Hovering a flower still shows the richer tooltip with its hives.
- **Open hive:** the selection hexagon is a white light strip. Lines/labels behave as before (only the opened hive's pairs when a skill is active).
- **Bees:** tapping shows the stanza bubble without audio.
- **Quality:** `high` keeps all materials and effects. If frames are consistently slow, DPR steps down towards 1 and steps back up when there is headroom. `medium` (phones, coarse pointer, or `?quality=medium`) is chosen once at start-up only.
- **Mobile:** the overview camera backs off to fit the cluster within the portrait stage between header and dock.
- **Low tier list fallback:** unchanged.

## Approach

- `lib/trails.ts` (pure, unit-tested): `groundTrail(from, to, options)` returns ground-level points of a wavy path: endpoints exact, lateral sine offset tapered to zero at both ends, deterministic per seed.
- `lib/overview.ts` (pure, unit-tested): `overviewPose(viewport, fov, clusterRadius)` returns camera position/target so the cluster's bounding circle fits the stage between header and dock; desktop pose stays close to today's.
- `lib/quality.ts`: drop `downgrade`; add `dprForFactor(quality, factor, deviceRatio)` and the `nextDprGovernor` reducer (both tested). drei `PerformanceMonitor` was dropped after review: its `flipflops` counter also counts inclines, and its default factor is 0.5 ([ADR 0007](../adr/0007-scale-resolution-not-tier-at-runtime.md)).
- `components/scene/Ground.tsx` (new): a large fogged ground plane with a generated meadow texture (frost patches plus painted grass strokes, no network), plus one unlit `InstancedMesh` of grass blades on the high tier only (`lib/grass.ts` placement: clearings under plinths and flower feet, soft rim; wind in the vertex shader via `onBeforeCompile`, only advanced when animating). Grass is on `DECOR_LAYER` and never raycast. On `medium`, 3D grass cost SwiftShader 13 → 6 fps (8000 blades) and 13 → 8.5 fps (3000 blades), so that tier relies on the texture.
- `components/scene/SkillLinks.tsx`: render each `groundTrail` with drei `Line` (white core, toneMapped off, value > 1 so bloom catches it on `high`) plus a wider faint halo line for `medium`, which has no bloom.
- `components/scene/Meadow.tsx`: lit colours become white LED; labels for every lit flower, hidden when the flower is shrunk near the camera.
- `components/scene/Hive.tsx`: selection ring colour → white light.
- `components/scene/Scene.tsx`: remove podium meshes, mount `Ground`; a `ResolutionGovernor` reports factor changes to `ApiaryCanvas`, which keeps the DPR in state and passes it as the Canvas `dpr` prop. Fog follows the overview distance.
- `components/scene/CameraRig.tsx`: overview uses `overviewPose` (portrait pitch 38°, landscape 27°); `maxDistance` follows it.
- `components/scene/beeRoutes.ts`: bee flight maths, shared with the e2e test that taps a bee.
- `components/scene/Bees.tsx`: remove speech synthesis.
- No new dependencies.

## Verification

- Unit tests: `groundTrail`, `overviewPose`, `dprForFactor`.
- E2E: the bee test asserts nothing is spoken and derives its tap point from `overviewPose` + `beeRoutes`. Existing hover/keyboard/list tests must pass.
- Visual: `shots.mjs` overview, veni, khnure, mobile views plus hover states, before and after.
- Performance: SwiftShader at `?quality=medium`, 1280×800: overview 11.5 → 12.3 fps, Veni close-up 11.0 → 13.0 fps. Real GPU (M4 Pro, headless Metal) at `?quality=high`: 130+ fps before, in both views.

## Open questions

None. Decided with the owner on 2026-12-01: frosted meadow, ground-level glowing wavy lines, names only on lit flowers, white selection light, camera/mobile framing.

## Follow-up

- 2026-12-01: the wavy white trails read as noodles. Trails are now thin warm light strips, each a single long S-sweep or arc, bundled per hive; lit flowers use the same warm light (SPEC §12.5).
