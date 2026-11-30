# Runbook: visual review of the 3D scene

Use this for any change under `components/scene/`, `lib/tokens.ts` or the lighting and materials. Unit tests do not catch visual regressions.

## Capture

Capture the baseline from a clean `main` worktree, so neither your uncommitted files nor a running dev server get in the way:

```bash
# Baseline: main in a separate worktree, on another port
git worktree add ../portfolio-main main
(cd ../portfolio-main && npm ci && npx next dev -p 3001)      # leave running
node scripts/shots.mjs /tmp/shots-before http://localhost:3001/portfolio/

# Your change
npm run dev                                                    # :3000
node scripts/shots.mjs /tmp/shots-after

git worktree remove ../portfolio-main                          # when done
```

- `scripts/shots.mjs` drives headless Chrome on the real GPU (ANGLE Metal on macOS).
- It loads each page with `?quality=high&shot=1`. `shot=1` freezes motion and waits for `data-shot-ready`, so the frames are deterministic.
- It captures the desktop overview, two desktop hive close-ups, the mobile overview and a mobile hive. Add a shot to the list in the script if your change affects a view it does not cover.
- An optional second argument sets a different base URL, for example the built site from `npm run serve`: `http://localhost:4173/portfolio/`.

## Compare

- Glass: edges, frost bands and transmission. Nothing behind glass should disappear (it must be opaque, see [ADR 0003](../adr/0003-built-in-transmission-glass.md)).
- Lids, logos and nameplates: legible, no black flashes (NaN bloom from logo inlays).
- Mobile: framing from `focusPose()`, and overlays not covering the hive.

For a PR that changes visuals, attach before and after shots of the affected views. `docs/screenshots/` holds the reference set from the last visual overhaul.

## Performance

Measure FPS before and after at `?quality=medium` in Chromium with SwiftShader, which matches CI. `main` must not regress noticeably. Rules: [`.claude/rules/scene.md`](../../.claude/rules/scene.md).
