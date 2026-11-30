/**
 * Single source of truth for the Worker origin used by native builds.
 *
 * Web builds derive the origin from `window.location`. Native builds have no
 * origin, so `EXPO_PUBLIC_DOMAIN` must be inlined at build time (Expo replaces
 * `process.env.EXPO_PUBLIC_*`). Keeping the lookup here means a fork or a
 * self-hosted deployment changes one build variable instead of editing code,
 * and a misconfigured build fails with an actionable message instead of
 * silently calling someone else's server.
 */
export const MISSING_API_DOMAIN_MESSAGE =
  'EXPO_PUBLIC_DOMAIN is not configured. Set it to your Cloudflare Worker hostname (for example "my-worker.my-name.workers.dev") before building the native app.';

export class MissingApiDomainError extends Error {
  constructor() {
    super(MISSING_API_DOMAIN_MESSAGE);
    this.name = 'MissingApiDomainError';
  }
}

/** Returns the configured domain without trailing slashes, or null when unset. */
export function configuredApiDomain(
  domain: string | undefined = process.env.EXPO_PUBLIC_DOMAIN,
): string | null {
  const trimmed = domain?.trim().replace(/\/+$/, '');
  return trimmed ? trimmed : null;
}

/** Returns the absolute Worker base URL, adding https:// when no scheme is given. */
export function apiBaseUrl(
  domain: string | undefined = process.env.EXPO_PUBLIC_DOMAIN,
): string {
  const configured = configuredApiDomain(domain);
  if (!configured) throw new MissingApiDomainError();
  return /^https?:\/\//i.test(configured) ? configured : `https://${configured}`;
}

/**
 * Resolves an API path. Web keeps same-origin requests (and relative paths for
 * SSR); native requires a configured domain.
 */
export function resolveApiUrl(path: string, domain?: string): string {
  if (
    typeof window !== 'undefined' &&
    typeof window.location?.origin === 'string' &&
    window.location.origin.startsWith('http')
  ) {
    return `${window.location.origin}/api${path}`;
  }
  return `${apiBaseUrl(domain)}/api${path}`;
}
