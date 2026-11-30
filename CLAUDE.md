# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

Portfolio site presented as a 3D "apiary": hives are jobs and studies, flowers are skills. It is a static Next.js export on GitHub Pages under `/portfolio/`.

## Where things are

| Need | Read |
|---|---|
| Product intent and its deliberate deviations (§12) | [docs/SPEC.md](docs/SPEC.md) |
| How the code is organised and how data flows | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Why a fundamental choice was made, before changing it | [docs/adr/](docs/adr/README.md) |
| Shipping, adding content, visual review | [docs/runbooks/](docs/README.md) |
| Branches, commits and the PR checklist | [CONTRIBUTING.md](CONTRIBUTING.md) |
| 3D scene rules (auto-loaded for scene files) | [.claude/rules/scene.md](.claude/rules/scene.md) |

## Commands

```bash
npm run dev            # dev server at http://localhost:3000/portfolio/ (note the base path)
npm run lint           # ESLint flat config (next lint no longer exists in Next 16)
npm run typecheck      # next typegen && tsc — typegen is required for PageProps/LayoutProps route types
npm test               # Vitest unit tests (lib/**, components/scene/*.test.ts)
npx vitest run lib/hexLayout.test.ts      # single test file
npx vitest run -t "clamps height"         # single test by name
npm run build          # static export into out/
npm run serve          # serve out/ under /portfolio/ on :4173 (like GitHub Pages)
npm run test:e2e       # Playwright against the built out/ — run `npm run build` first
npx playwright test -g "keyboard" --project=desktop   # single e2e test
npm run verify         # everything, in CI order
```

## Rules that break things if ignored

- **Static export only.** No route handlers, middleware, ISR or image optimisation. `cacheComponents` stays off, because it conflicts with `dynamicParams = false` on `/hives/[slug]`. Use `withBase()` (`lib/config.ts`) only for raw `/public` URLs, because `next/link` and the router add the base path themselves.
- **The URL is the selection state.** The open hive comes from `usePathname()` (`lib/routes.ts`), and opening or closing a hive is `router.push`. Never mirror it into `state/store.ts`, which holds only transient UI state.
- **Content stays pure data.** Typed `content/*.ts` is validated by `lib/validateContent.ts`, which a unit test enforces. Everything geometric is derived by pure, unit-tested functions in `lib/`. Add tests there for behaviour changes.
- **Quality and motion.** `?quality=high|medium|low` pins a tier. E2E tests rely on `?quality=medium`, because CI renders with SwiftShader. Reduced motion uses `frameloop="demand"`, so every GSAP tween, in the scene or in the overlays, must call `invalidate()`.
- **No runtime CDN fetches.** All assets are self-hosted in `public/`. New logos and icons go through `python3 -I scripts/normalize-logo.py`.
- **Design tokens** live only in `lib/tokens.ts`. They become CSS variables and are imported by three.js. Ice blue is the UI accent.
- **Strict `react-hooks` lint.** Don't mutate `useThree` values in render or effects (use `get()`), don't call `setState` directly in effects, and don't reassign closure variables in render callbacks.
- **Privacy.** The site and repo are public. Never add a phone number, home address or private CV references. `content/` holds only what is meant to be published.
- **Delivery.** Trunk-based with release-please. PRs are squash-merged, so the PR title must be a Conventional Commit, because it becomes the commit on `main`. CI never deploys, and only merging the release PR ships a `vX.Y.Z` tag. Never rename the `build` job in `ci.yml` (the "Protect main" ruleset requires it), and never hand-edit versions or `CHANGELOG.md`.

## Keeping docs alive

- When a change contradicts SPEC, add a note to SPEC §12.
- When it makes a non-obvious, lasting technical choice, add an ADR.
- When it changes how code is organised, update ARCHITECTURE.md.
- Keep this file short. Detail goes in `docs/`.
