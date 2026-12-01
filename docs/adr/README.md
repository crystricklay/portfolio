# Architecture Decision Records

Short records of decisions that shape the codebase, and why they were made. They are written so that a future reader, human or agent, does not undo a decision without knowing what it protects.

## When to write one

Write an ADR when a change:

- picks one approach over a viable alternative that someone would plausibly suggest later;
- adds a constraint that code elsewhere must respect, for example "never fetch at runtime";
- deliberately deviates from [SPEC.md](../SPEC.md).

Small, local choices belong in code comments. Product intent belongs in the spec.

## How

1. Copy [template.md](template.md) to `NNNN-short-title.md`, using the next number.
2. Fill in Context, Decision and Consequences. Keep it under a page.
3. Add it to the index below in the same PR as the change it describes.
4. Never rewrite an accepted ADR. Supersede it with a new one, and set the old one's status to `Superseded by NNNN`.

## Index

| # | Decision | Status |
|---|---|---|
| [0001](0001-static-export-to-github-pages.md) | Static export to GitHub Pages under `/portfolio/` | Accepted |
| [0002](0002-persistent-canvas-and-url-state.md) | Persistent canvas in a route-group layout, URL as selection state | Accepted |
| [0003](0003-built-in-transmission-glass.md) | Built-in `MeshPhysicalMaterial` transmission for glass | Accepted |
| [0004](0004-no-runtime-cdn-fetches.md) | No runtime CDN fetches | Accepted |
| [0005](0005-quality-tiers-and-list-fallback.md) | Quality tiers with an inline list fallback | Accepted, runtime part superseded by 0007 |
| [0006](0006-trunk-based-release-please.md) | Trunk-based delivery, deploy only release tags | Accepted |
| [0007](0007-scale-resolution-not-tier-at-runtime.md) | Scale resolution, never the quality tier, at runtime | Accepted |
