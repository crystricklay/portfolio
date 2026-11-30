# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Portfolio site presented as an "apiary". The source of truth for product decisions is `docs/SPEC.md`. Section 12 lists where the implementation deliberately differs from the earlier sections.

## Commands

```bash
npm run dev            # dev server at http://localhost:3000/portfolio/ (note the base path)
npm run lint           # ESLint flat config (next lint no longer exists in Next 16)
npm run typecheck      # next typegen && tsc — typegen is required for PageProps/LayoutProps route types
npm test               # Vitest unit tests (lib/**, components/scene/focusPose)
npx vitest run lib/hexLayout.test.ts      # single test file
npx vitest run -t "clamps height"         # single test by name
npm run build          # static export into out/
npm run serve          # serve out/ under /portfolio/ on :4173 (like GitHub Pages)
npm run test:e2e       # Playwright against the built out/ — run `npm run build` first
npx playwright test -g "keyboard" --project=desktop   # single e2e test
npm run verify         # everything, in CI order
```

## Architecture

- **Static export only** (`next.config.ts`: `output: 'export'`, `basePath: '/portfolio'`, `trailingSlash: true`). There are no server features. `cacheComponents` must stay off because it is incompatible with `dynamicParams = false` on `/hives/[slug]`. The base path is defined once in `lib/config.ts`. Use `withBase()` only for raw `/public` asset URLs, because `next/link` and the router add the base path themselves.
- **Content → model → scene.** Typed data in `content/*.ts` is validated by `lib/validateContent.ts`, which a unit test enforces. Pure functions in `lib/` derive everything geometric: `hexLayout.ts` (chronological hex spiral), `hiveMetrics.ts` (height = duration, tier split, monograms), and `apiary.ts` (`buildApiary`/`buildMeadow`, deterministic PRNG). `lib/content.ts` exposes the resolved `apiary`/`meadow`. `BUILD_MONTH` resolves "Present" and is inlined at build time via `next.config` `env` so server and client agree.
- **Persistent canvas.** `app/(apiary)/layout.tsx` renders `components/Experience.tsx`, so the WebGL canvas survives navigation between `/`, `/hives/[slug]/` and `/list/`. The page content is the overlay: `/` = intro card, `/hives/[slug]/` = the server-rendered hive panel, `/list/` = the full 2D view (the canvas is hidden and paused there).
- **URL is the selection state.** The open hive comes from `usePathname()` (`lib/routes.ts`), and opening or closing a hive is `router.push`. Everything else that is transient UI state (hover, focus, active skill, selected tier, quality, intro) lives in the zustand store `state/store.ts`, which DOM overlays and the R3F scene share.
- **Scene** (`components/scene/`, client only via `next/dynamic` `ssr:false` inside the `'use client'` Experience):
  - Geometry is procedural: hex prisms, plus honeycomb and monogram `CanvasTexture`s.
  - Glass is three's built-in transmission. Keep anything that must show *through* glass opaque.
  - Lighting uses drei `Lightformer`s. Never use drei `Environment preset` or troika `Text` without a local font, because both fetch from CDNs.
  - Camera framing for an open hive is the pure `focusPose()` and is unit-tested by projecting through a real `PerspectiveCamera`.
- **Quality tiers** (`lib/quality.ts`): `high` / `medium` render 3D, and `low` (no WebGL2 or a software renderer) shows the list fallback. `?quality=…` pins a tier. E2E relies on `?quality=medium` because CI Chromium uses SwiftShader. Reduced motion freezes bees, disables sway and camera tweens, and switches to `frameloop="demand"`. GSAP tweens must call `invalidate` to work in that mode.
- **Scene performance rules.**
  - Weak GPUs, and SwiftShader in CI, are sensitive to draw calls and per-pixel cost.
  - Merge static parts. For example, the frame borders are one geometry (`Frame.tsx`).
  - Keep the instanced comb on the one lifted frame. Parked frames use the comb texture.
  - Skip rendering the bodies of lowered hives. Their lids stay visible and interactive.
  - Hives share one soft shadow texture. Decoration on `DECOR_LAYER` stays visible and interactive.
  - Measure before and after with SwiftShader FPS. `main` must not regress noticeably.
- **Visual review.** `npm run dev`, then `node scripts/shots.mjs <dir>` (real GPU via ANGLE Metal; `?shot=1` freezes motion). Compare the overview, the close-ups and mobile.
- **Logos and icons.** Run new SVGs through `python3 -I scripts/normalize-logo.py in.svg public/logos/x.svg [--drop-fill COLOR]`. In 3D, flat logo inlays are double-sided (SVG winding is arbitrary) and flat-shaded (degenerate triangles would otherwise produce NaNs that black out bloom).
- **Design tokens** live in `lib/tokens.ts`. They are injected as CSS custom properties on `<html>` and imported by three.js. Ice blue is the UI accent. Warm light and metallic finishes belong to the 3D scene.

## Conventions and gotchas

- The `react-hooks` lint rules from `eslint-config-next` are strict: no mutating `useThree` values in render or effects (go through `get()`), no `setState` directly in effects, and no reassigning closure variables in render callbacks.
- Privacy: the site and repo are public. Never add a phone number, home address or references from the owner's CV. `content/` holds only what is meant to be published.
- CI and releases (trunk-based, no `dev` branch):
  - `.github/workflows/ci.yml` runs on every PR and on `main` and never deploys. The `checks` job runs lint → typecheck → unit, and the `e2e` matrix splits Playwright across 6 runners (`--shard=i/6`, each builds `out/` itself), because SwiftShader allows one worker per runner. The `build` job only gates on both and is the required check of the "Protect main" ruleset, so don't rename it.
  - `.github/workflows/release.yml` runs release-please on `main`. Feature merges only update the open release PR (version + CHANGELOG). Merging the release PR creates the `vX.Y.Z` tag and GitHub Release, and the same run builds that tag and deploys it to Pages. Production therefore always runs a tagged version.
  - The monthly schedule and manual runs redeploy the latest release tag (fresh "Present" durations), never unreleased commits. To ship, merge the release PR; to roll back, revert on `main` and release again.
  - `NEXT_PUBLIC_SITE_URL` comes from the repository owner.
