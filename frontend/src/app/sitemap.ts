import type { MetadataRoute } from 'next';
import { toSiteUrl } from '@/lib/siteUrl';

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return [
    {
      url: toSiteUrl('/'),
      lastModified,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: toSiteUrl('/about'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: toSiteUrl('/privacy'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    {
      url: toSiteUrl('/terms'),
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];
}
