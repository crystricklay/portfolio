# Runbook: release, redeploy, roll back

Background: [ADR 0006](../adr/0006-trunk-based-release-please.md). Production always runs a `vX.Y.Z` tag.

## Ship merged changes

1. Merge feature PRs into `main` as usual. Nothing deploys yet.
2. Open the release PR that release-please maintains, titled `chore(main): release X.Y.Z`. Check the proposed version and the CHANGELOG entries.
   - `feat:` bumps the minor version, `fix:` bumps the patch version, and `feat!:` or a `BREAKING CHANGE:` footer bumps the major version.
   - Only user-facing types (`feat`, `fix`, `perf`, `revert`) open or update a release PR. `docs:`, `chore:`, `ci:`, `refactor:` and `test:` commits alone do not.
   - Commit messages are final once merged. PRs land as merge commits, so release-please's `BEGIN_COMMIT_OVERRIDE` does not apply. Check every commit subject before merging a feature PR.
   - If the proposed version is wrong, push an empty commit through a PR: `git commit --allow-empty -m "chore: release X.Y.Z" -m "Release-As: X.Y.Z"`.
3. Wait for CI on the release PR to pass, then merge it.
4. The **Release & deploy** workflow creates the tag and the GitHub Release, builds that tag and deploys it to Pages.
5. Check the live site:
   - Open `https://<owner>.github.io/portfolio/`.
   - Open one hive page directly.
   - Open `/list/`.

## Redeploy without a new release

Use this when "Present" durations need refreshing before the monthly run, or after a Pages outage.

- In GitHub, go to Actions → **Release & deploy** → **Run workflow** on `main`.
- It rebuilds and deploys the **latest release tag**, never unreleased commits.
- The same thing runs automatically at 06:00 UTC on the 1st of every month.

## Roll back

1. Open a `fix/` branch and revert with a conventional message. The default `Revert "…"` subject is not a conventional commit, so don't rely on it:

   ```bash
   git revert --no-commit <sha>...
   git commit -m 'fix: revert "<original subject>"'
   ```

2. Merge it into `main`. The `fix:` commit opens or updates the release PR with a patch bump. Merge that PR, and the new tag deploys.

Do not redeploy an older tag by hand. The next scheduled run would redeploy the latest tag and bring the bad version back.

## Don'ts

- Don't hand-edit `package.json` versions, `.release-please-manifest.json` or `CHANGELOG.md`.
- Don't rename the `build` job in `ci.yml`. The "Protect main" ruleset requires it by name.
- Don't add deploy steps to `ci.yml`.
