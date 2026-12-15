import type { MetadataRoute } from 'next';
import { HAS_CONFIGURED_SITE_URL, SITE_URL } from '@/lib/siteUrl';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/about', '/privacy', '/terms'],
        disallow: [
          '/dashboard',
          '/settings',
          '/api/',
          '/admin/',
          '/manager/',
          '/driver/',
          '/client/',
          '/onboarding',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    ...(HAS_CONFIGURED_SITE_URL ? { host: SITE_URL } : {}),
  };
}
