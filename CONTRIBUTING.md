# Contributing

This is a personal portfolio, but every change goes through the same workflow. That keeps `main` releasable and the history readable for release-please.

## Setup

```bash
nvm use                         # Node version from .nvmrc (CI uses the same)
npm ci
npx playwright install chromium # once, for e2e tests
cp .env.example .env.local      # optional, see the comments inside
npm run dev                     # http://localhost:3000/portfolio/
```

## Workflow

1. Branch from an up-to-date `main` as `feat/<name>`, `fix/<name>` or `chore/<name>`. There is no `dev` branch.
2. Keep commits small and use [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`, `ci:`). They make the PR easy to review.
3. Before pushing, run `npm run verify`. It runs lint, typecheck, unit tests, build and e2e, in CI order. Never push red.
4. Open a PR into `main` and fill in the template. **The PR title must be a Conventional Commit.** PRs are squash-merged, so the title becomes the single commit on `main` that release-please uses for the version and CHANGELOG. The `PR title` check flags bad titles. CI (job `build`) must pass before merging.
5. Shipping is separate: see [docs/runbooks/release.md](docs/runbooks/release.md).

For changes bigger than one PR, start from [docs/templates/feature-spec.md](docs/templates/feature-spec.md).

## What a good PR includes

- Tests for behaviour changes. Pure logic in `lib/` gets unit tests, and user-visible flows get an e2e smoke test where it is cheap.
- Before and after screenshots for anything visible in the 3D scene ([visual-review runbook](docs/runbooks/visual-review.md)).
- SwiftShader FPS before and after for scene changes.
- Docs updated in the same PR: SPEC §12 for deviations, an ADR for lasting technical choices, ARCHITECTURE.md for structural changes.

## Conventions

- TypeScript strict. ESLint flat config from `eslint-config-next`, whose `react-hooks` rules are strict.
- Formatting follows `.editorconfig`. ESLint `--fix` runs automatically on files that Claude Code edits (`.claude/hooks/lint-on-edit.sh`).
- Public repository: never commit secrets (`.env*` other than `.env.example`), phone numbers, addresses or private CV details.

## Working with Claude Code

- [CLAUDE.md](CLAUDE.md) is the agent's entry point. Keep it short and link to `docs/` instead of duplicating it.
- `.claude/settings.json` is shared: it holds the permissions allowlist and the lint-on-edit hook. The allowlist saves prompts for routine commands. It is not a security boundary, because the allowed scripts run code from the repository. The `.env*` deny rules block only Claude's Read tool, so they are best-effort. Personal overrides go in `.claude/settings.local.json` and `CLAUDE.local.md`, which are both gitignored.
- `.claude/rules/*.md` hold rules that load only when Claude works on matching paths.
