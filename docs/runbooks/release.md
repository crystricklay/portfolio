# Runbook: release, redeploy, roll back

Background: [ADR 0006](../adr/0006-trunk-based-release-please.md). Production always runs a `vX.Y.Z` tag.

## Ship merged changes

1. Merge feature PRs into `main` as usual. Nothing deploys yet.
2. Open the release PR that release-please maintains, titled `chore(main): release X.Y.Z`. Check the proposed version and the CHANGELOG entries.
   - `feat:` bumps the minor version, `fix:` bumps the patch version, and `feat!:` or a `BREAKING CHANGE:` footer bumps the major version.
   - Only user-facing types (`feat`, `fix`, `perf`, `revert`) open or update a release PR. `docs:`, `chore:`, `ci:`, `refactor:` and `test:` commits alone do not.
   - PRs are squash-merged, and the **PR title** becomes the single commit on `main`. Get the title right before merging. The `PR title` check flags non-conventional titles.
   - If a merged PR's entry is wrong, edit **the merged PR's description** and add the corrected message. The next release-please run uses it instead of the original:

     ```text
     BEGIN_COMMIT_OVERRIDE
     feat: the message it should have had
     END_COMMIT_OVERRIDE
     ```
   - If the proposed version is wrong, push an empty commit through a PR: `git commit --allow-empty -m "chore: release X.Y.Z" -m "Release-As: X.Y.Z"`.
3. Wait for CI on the release PR to pass, then merge it.
   - Without a `RELEASE_PLEASE_TOKEN` secret, release-please opens the PR as GitHub Actions, and GitHub holds its `CI` and `PR title` runs as **awaiting approval**. The required `build` check stays missing and the PR shows as blocked. Open the PR and click **Approve workflows to run**, then wait for CI.
   - To skip that click for good, add a repository secret `RELEASE_PLEASE_TOKEN`: a fine-grained token for this repository with Contents and Pull requests read/write. The workflow uses it automatically, and CI then starts on its own.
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

1. Open a `fix/` branch and revert the PR's squash commit (one PR is one commit on `main`):

   ```bash
   git revert --no-edit <sha-of-the-bad-PR-commit>
   ```

2. Open the PR with a conventional title such as `fix: revert "<original title>"`. The default `Revert "…"` title is not conventional, so it would not trigger a release.
3. Squash-merge it. The `fix:` commit opens or updates the release PR with a patch bump. Merge that PR, and the new tag deploys.

Do not redeploy an older tag by hand. The next scheduled run would redeploy the latest tag and bring the bad version back.

## Don'ts

- Don't hand-edit `package.json` versions, `.release-please-manifest.json` or `CHANGELOG.md`.
- Don't rename the `build` job in `ci.yml`. The "Protect main" ruleset requires it by name.
- Don't add deploy steps to `ci.yml`.
