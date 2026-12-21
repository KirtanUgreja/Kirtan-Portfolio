import type { MetadataRoute } from 'next';
import { PAGES, UPDATED, url, type Path } from '@/lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  return (Object.keys(PAGES) as Path[]).map((p) => ({ url: url(p), lastModified: UPDATED }));
}
