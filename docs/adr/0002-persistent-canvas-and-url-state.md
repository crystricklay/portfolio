# 0002. Keep one persistent canvas and use the URL as the selection state

- **Status:** Accepted
- **Date:** 2026-11-29

## Context

Opening a hive must feel like a camera move inside one scene. Rebuilding the WebGL context would mean a reload flash and a recompile. At the same time, every hive needs its own crawlable, shareable URL with server-rendered text (SPEC §3, §8 SEO).

## Options considered

1. **A canvas in a shared route-group layout, with pages as overlays.** The scene survives navigation, and each route only changes the HTML on top of it.
2. **One page with client-side state and hash routes.** This gives no pre-rendered hive pages and weak SEO.
3. **A canvas on each page.** The context is recreated on every navigation.

## Decision

- `app/(apiary)/layout.tsx` renders `components/Experience.tsx`, which holds the only canvas.
- `/`, `/hives/[slug]/` and `/list/` are overlays. The hive panel is the server-rendered `/hives/[slug]/` page.
- The open hive is derived from `usePathname()` (`lib/routes.ts`). Opening or closing a hive is `router.push`.
- Other transient UI state lives in the zustand store `state/store.ts`, which overlays and the scene share.

## Consequences

- Browser back and forward and deep links work for free, and there is no second source of truth for "which hive is open".
- Never mirror the open hive into the store. Derive it from the pathname.
- `/list/` must hide and pause the canvas rather than unmount it.
