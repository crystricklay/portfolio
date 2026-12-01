# Architecture

How the apiary portfolio is put together. Product intent lives in [SPEC.md](SPEC.md). The reasons behind the big choices are in [adr/](adr/README.md). This document describes how the code is organised today.

## At a glance

```text
content/*.ts ──validate──▶ lib/ (pure model) ──▶ components/scene/ (R3F, client only)
   typed data              hexLayout, hiveMetrics,     hives, frames, bees, meadow,
                           apiary, trails, grass,      ground, light trails
                           routes, quality ──────────▶ components/ (DOM overlays)
                                                       app/ routes = overlays + SEO
```

- **Static site.** `next build` writes plain HTML, JS and assets to `out/`, and GitHub Pages serves them under `/portfolio/`. Nothing runs on a server ([ADR 0001](adr/0001-static-export-to-github-pages.md)).
- **One persistent WebGL canvas.** The canvas lives in a route-group layout, so it survives navigation. Each route only swaps the HTML overlay ([ADR 0002](adr/0002-persistent-canvas-and-url-state.md)).
- **Everything geometric is a pure function of the content.** The scene derives layout, heights and positions from `content/` through `lib/`, with no hand-placed coordinates.

## Directory map

| Path | Responsibility |
|---|---|
| `app/` | App Router routes. `(apiary)/layout.tsx` hosts the canvas. `page.tsx` files are the overlays: `/` intro, `/hives/[slug]/` hive panel, `/list/` full 2D view. Also `sitemap.ts` and metadata. |
| `components/Experience.tsx` | The client boundary that loads the scene. |
| `components/ui/` | DOM overlays: header, intro card, hive panel and detail, dock, list view, contact dialog. |
| `components/scene/` | React Three Fiber scene: hives, frames, comb, bees, flowers, ground and grass, skill trails, lights, camera. Client only. Path-scoped rules: [`.claude/rules/scene.md`](../.claude/rules/scene.md). |
| `content/` | Typed, publishable data: `hives.ts`, `skills.ts`, `profile.ts`, `beeVerses.ts`, `types.ts`. |
| `lib/` | Pure, unit-tested logic: layout, metrics, ground trails, grass placement, routes, quality detection and the resolution governor, content validation, config, design tokens. |
| `state/store.ts` | Zustand store for transient UI state shared by overlays and the scene. |
| `public/` | Self-hosted assets: `logos/`, `icons/` (normalised SVGs), `fonts/`, `images/`. |
| `scripts/` | Dev tooling: `serve-out.mjs`, `shots.mjs` (visual review), `normalize-logo.py`. |
| `e2e/` | Playwright smoke tests against the built `out/`. |
| `docs/` | Spec, architecture, ADRs, runbooks, templates. |
| `.claude/` | Claude Code project config: permissions, the lint-on-edit hook, path-scoped rules. |

## Static export

- `next.config.ts` sets `output: 'export'`, `basePath: '/portfolio'` and `trailingSlash: true`. There are no route handlers, middleware, ISR or image optimisation.
- `cacheComponents` must stay off, because it is incompatible with `dynamicParams = false` on `/hives/[slug]`.
- The base path is defined once in `lib/config.ts`. `withBase()` is only for raw `/public` asset URLs, because `next/link` and the router already add the base path.
- `SITE_URL` (sitemap, canonical URLs) comes from `NEXT_PUBLIC_SITE_URL` and falls back to localhost. CI and the release workflow derive it from the repository owner. See [`.env.example`](../.env.example).
- `BUILD_MONTH` resolves "Present" durations. `next.config` `env` inlines it at build time, so server and client agree. The monthly redeploy keeps it fresh.

## Content → model → scene

1. `content/*.ts` holds typed data only. It is public, so it holds nothing that is not meant to be published.
2. `lib/validateContent.ts` checks it: unique slugs, known skill ids, chronological tiers and so on. `lib/validateContent.test.ts` runs it, so `npm test` fails on any violation, in CI and in the release workflow. `next build` itself does not validate.
3. Pure derivations in `lib/`:
   - `hexLayout.ts` places the hives on a chronological hex spiral.
   - `hiveMetrics.ts` derives height from active months (overlaps count once), tier splits and monograms.
   - `apiary.ts` provides `buildApiary` and `buildMeadow`, using a deterministic PRNG so every build looks the same.
   - `trails.ts` (`groundTrail`) and `grass.ts` (`scatterGrass`) derive the light trails (one long S-sweep or arc each) and the grass field.
4. `lib/content.ts` exposes the resolved `apiary` and `meadow` to both the overlays and the scene.

## Routing and state

- **The URL is the selection state.** The open hive comes from `usePathname()` through `lib/routes.ts`. Opening or closing a hive is `router.push`, so every hive has a shareable, pre-rendered URL.
- **Transient UI state** lives in `state/store.ts` (zustand): hover, focus, active skill, selected tier, quality and intro. DOM overlays and the R3F scene read the same store.
- **`/list/`** hides and pauses the canvas and renders 100% of the content as semantic HTML.

## Scene

- Client only: `components/Experience.tsx` (`'use client'`) loads the scene through `next/dynamic` with `ssr: false`.
- Geometry is procedural: bevelled hex prisms, an instanced comb, and `CanvasTexture`s for the honeycomb and monograms.
- Glass is three's built-in `MeshPhysicalMaterial` transmission, one shared pass ([ADR 0003](adr/0003-built-in-transmission-glass.md)). Anything that must show through glass is opaque.
- Lighting is drei `Lightformer`s. Text is drei `Text` with self-hosted Geist. Nothing is fetched at runtime ([ADR 0004](adr/0004-no-runtime-cdn-fetches.md)).
- Camera framing is pure and unit-tested by projecting through a real `PerspectiveCamera`: `focusPose()` for an open hive, `overviewPose()` for the overview, fitted to the viewport. Fog and the maximum orbit distance follow the overview distance.
- The ground (`Ground.tsx`) is a fogged plane far larger than the camera can reach, with a generated meadow texture and, on the high tier, instanced grass with wind in the vertex shader. Skill links (`SkillLinks.tsx`) are `groundTrail` paths drawn as thin drei `Line`s in the warm base light: a core above 1 for the bloom, plus a faint halo for the medium tier. All trails of a hive share its sweep direction (`hiveFlow`).
- Bee flight maths lives in `beeRoutes.ts`, shared by `Bees.tsx` and the e2e test that taps a bee.
- Performance rules: [`.claude/rules/scene.md`](../.claude/rules/scene.md).

## Quality tiers

`lib/quality.ts`, rationale in [ADR 0005](adr/0005-quality-tiers-and-list-fallback.md):

| Tier | When | Rendering |
|---|---|---|
| `high` | Capable GPU | Full materials, bloom (`Effects`), 45 bees, DPR up to 2 |
| `medium` | Mobile (coarse pointer) | Half-resolution transmission, no anisotropy, clearcoat or bloom, no 3D grass, 20 bees, DPR up to 1.5 |
| `low` | No WebGL2 or a software renderer | Inline list fallback with a "Try 3D anyway" button |

- `?quality=high|medium|low` pins the tier. E2E tests use `?quality=medium`, because CI Chromium renders with SwiftShader.
- The tier never changes at runtime. `nextDprGovernor` scales only the DPR between 1 and the tier ceiling after sustained slow frames, and back up with headroom. The DPR is Canvas state passed as the `dpr` prop ([ADR 0007](adr/0007-scale-resolution-not-tier-at-runtime.md)).
- `prefers-reduced-motion` freezes the bees, disables sway and camera tweens, and switches to `frameloop="demand"`. GSAP tweens must call `invalidate()`.
- `?shot=1` freezes motion for deterministic screenshots ([runbook](runbooks/visual-review.md)).

## Design tokens

`lib/tokens.ts` is the single source. Tokens are injected as CSS custom properties on `<html>` and imported by three.js. Ice blue is the UI accent. Warm light and metallic finishes belong to the 3D scene.

## Delivery

Trunk-based, with release-please ([ADR 0006](adr/0006-trunk-based-release-please.md), [release runbook](runbooks/release.md)):

- PRs are squash-merged. `pr-title.yml` checks that the PR title, which becomes the commit on `main`, is a Conventional Commit.
- `ci.yml` runs on every PR and on `main` and never deploys. The `checks` job runs lint → typecheck → unit. The `e2e` matrix splits Playwright across 6 runners (`--shard=i/6`, each builds `out/` itself), because SwiftShader allows only one worker per runner. The `build` job only gates on both: its id is the required check of the "Protect main" ruleset.
- `release.yml` maintains the release PR. Merging that PR tags `vX.Y.Z`, and the same run builds that tag and deploys it to Pages. Monthly and manual runs redeploy the latest tag.
