const rawSiteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.RENDER_EXTERNAL_URL ||
  ''
)
  .trim()
  .replace(/\/+$/, '');

export const HAS_CONFIGURED_SITE_URL = /^https?:\/\/[^/\s]+/i.test(rawSiteUrl);

/**
 * Resolves the public frontend origin dynamically from environment config.
 * Falls back to the `[FRONTEND_URL]` placeholder when unconfigured rather than
 * hardcoding any deployment hostname.
 */
export const SITE_URL = HAS_CONFIGURED_SITE_URL ? rawSiteUrl : '[FRONTEND_URL]';

export const METADATA_BASE = HAS_CONFIGURED_SITE_URL ? new URL(rawSiteUrl) : undefined;

export function toSiteUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${SITE_URL}${normalized}`;
}
