import type { MetadataRoute } from 'next';
import { NAV } from '@/lib/nav';
import { SITE } from '@/lib/site';

export const dynamic = 'force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', ...NAV.flatMap((section) => section.items.map((item) => item.href))];
  return paths.map((path) => ({ url: `${SITE.url}${path}` }));
}
