/** Route paths without the base path (next/link and the router add it). Trailing slash matches `trailingSlash: true`. */
export const routes = {
  home: '/',
  list: '/list/',
  hive: (slug: string) => `/hives/${slug}/`,
} as const;

/** Extracts the hive slug from a pathname as returned by `usePathname()` (base path already stripped). */
export function hiveSlugFromPath(pathname: string | null): string | null {
  const m = pathname ? /^\/hives\/([a-z0-9-]+)\/?$/.exec(pathname) : null;
  return m ? m[1] : null;
}

export function isListPath(pathname: string | null): boolean {
  return pathname === '/list' || pathname === '/list/';
}
