import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/config';
import { hives } from '@/lib/content';
import { routes } from '@/lib/routes';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  return [routes.home, routes.list, ...hives.map((h) => routes.hive(h.slug))].map((path) => ({ url: absoluteUrl(path) }));
}
