# 0006. Deliver trunk-based and deploy only release tags

- **Status:** Accepted
- **Date:** 2026-11-30

## Context

The repository and the site are public. A broken commit on `main` must never reach production, and every deployed build should map to a documented version that can be rolled back.

## Options considered

1. **Deploy on every push to `main`.** Simple, but production would run unreleased commits.
2. **Git-flow with `develop` and `release/*` branches.** Too much ceremony for a single maintainer.
3. **Trunk-based development with release-please.** Merges accumulate in a release PR, and only merging that PR ships.

## Decision

- Short-lived `feat/`, `fix/` and `chore/` branches open PRs into `main`. `ci.yml` (job id `build`) must pass, and the "Protect main" ruleset requires it.
- PRs are squash-merged only (repository setting and ruleset). The PR title, a Conventional Commit checked by `pr-title.yml`, becomes the one commit on `main`.
- `ci.yml` never deploys.
- `release.yml` runs release-please on `main`. Merging the release PR creates the `vX.Y.Z` tag and GitHub Release, and the same run builds that tag and deploys it to Pages.
- The monthly schedule and manual runs redeploy the latest release tag, never unreleased commits.

## Consequences

- release-please derives the version and CHANGELOG from the squash commits. Only `feat`, `fix`, `perf` and `revert` commits trigger a release.
- A wrong entry can be fixed after merging with a `BEGIN_COMMIT_OVERRIDE` block in the merged PR's description. This works only because of squash merges.
- One PR is one commit, so it can be reverted as a unit. Keep PRs small, because `git bisect` on `main` resolves to a whole PR.
- `pr-title.yml` is deliberately not a required check. Release PRs are opened with `GITHUB_TOKEN`, which triggers no workflows, so a required check would block them.
- Never hand-edit versions or `CHANGELOG.md`, and never rename the `build` job.
- Roll back by reverting on `main` with a `fix: revert …` commit and releasing again. See [runbooks/release.md](../runbooks/release.md).
