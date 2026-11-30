# Runbook: add or change content

All content is typed TypeScript in `content/`. The site and repository are public, so add only what is meant to be published: no phone number, home address or private CV details.

## Add a hive (job, study or project)

1. Add an entry to `content/hives.ts`. Keep the array chronological by the first tier's start. The fields are documented in `content/types.ts`:
   - `slug`: URL-safe and unique. It becomes `/hives/<slug>/`.
   - `type`: `company`, `university` or `project`. It sets the lid style.
   - `tiers`: at least one, chronological. Omit `end` for an ongoing role. Each `frames` entry is one comb frame, the highlight shown up close.
   - `skills`: ids from `content/skills.ts`.
   - Optional: `shortName` for long names on the nameplate, `monogram`, `logo`, `links`, `draft: true` while awaiting review.
2. If you add a logo, normalise it first:

   ```bash
   python3 -I scripts/normalize-logo.py in.svg public/logos/<slug>.svg [--drop-fill "#FFFFFF"]
   ```

   The output is a monochrome `currentColor` SVG. In 2D it is tinted through a CSS mask. In 3D it becomes a flat, double-sided, flat-shaded inlay.
3. Run `npm test`. `lib/validateContent.test.ts` fails on:
   - slugs that are not URL-safe, or duplicate slugs;
   - unknown skill ids, and skills that no hive uses;
   - hives without tiers, tiers without frames, tiers that end before they start or are out of order, and hives out of chronological order;
   - a few known private markers, such as phone numbers. This guard is minimal, so it does not replace reviewing what you publish.
4. Review it visually ([visual-review.md](visual-review.md)). The hive height follows the active months, so a long role makes a tall hive.

## Add a skill

1. Add `{ id, name, category, icon? }` to `content/skills.ts`, in the matching category block.
2. Normalise an optional icon into `public/icons/` with the same script.
3. Reference the id from at least one hive, because validation rejects unused skills. Then run `npm test`.

## Profile

`content/profile.ts` holds the bio, socials and certifications. A social with `href: null` is not rendered. `cvPath: null` hides the CV link until a public CV is uploaded to `public/`.
