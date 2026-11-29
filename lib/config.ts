/**
 * Single source of truth for where the site is served from.
 * GitHub Pages project site: https://<owner>.github.io/portfolio/
 */
export const BASE_PATH = '/portfolio';

/** Absolute site URL including the base path and trailing slash. Set in CI from the repository owner. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? `http://localhost:3000${BASE_PATH}/`).replace(/\/?$/, '/');

/**
 * Prefixes a root-relative public asset path with the base path.
 * Only for raw asset URLs (e.g. files in /public); `next/link` and the router add the base path themselves.
 */
export function withBase(path: string): string {
  if (!path.startsWith('/')) throw new Error(`withBase expects a root-relative path, got "${path}"`);
  return `${BASE_PATH}${path}`;
}

/** Absolute URL for a route path (used in metadata and the sitemap). */
export function absoluteUrl(path: string): string {
  return new URL(path.replace(/^\//, ''), SITE_URL).toString();
}
