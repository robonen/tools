/**
 * Canonical documentation origin resolution.
 *
 * Priority order:
 * 1. Explicit runtime/build override (`NUXT_PUBLIC_SITE_URL` / `SITE_URL` / `configured`)
 * 2. Vercel system environment variables (which omit the `https://` protocol):
 *    - Preview deployments (`VERCEL_ENV === 'preview'`): `VERCEL_BRANCH_URL` → `VERCEL_URL` → `VERCEL_PROJECT_PRODUCTION_URL`
 *    - Production / other deployments: `VERCEL_PROJECT_PRODUCTION_URL` → `VERCEL_URL`
 * 3. Default fallback (`DEFAULT_DOCS_ORIGIN`)
 */

export const DEFAULT_DOCS_ORIGIN = 'https://tools.robonen.ru';

export type EnvLike = Record<string, string | undefined>;

export function normalizeSiteOrigin(raw?: string | null, fallback = DEFAULT_DOCS_ORIGIN): string {
  const trimmed = (raw ?? '').trim().replace(/\/+$/, '');
  if (!trimmed)
    return fallback;
  if (/^https?:\/\//i.test(trimmed))
    return trimmed;
  const isLocal = /^(?:localhost|127\.0\.0\.1|0\.0\.0\.0)(?::\d+)?$/i.test(trimmed);
  return `${isLocal ? 'http' : 'https'}://${trimmed}`;
}

export function resolveDocsOrigin(env: EnvLike = {}, configured?: string | null, fallback = DEFAULT_DOCS_ORIGIN): string {
  const explicit = env.NUXT_PUBLIC_SITE_URL || env.SITE_URL;
  if (explicit && explicit.trim())
    return normalizeSiteOrigin(explicit, fallback);

  const vercelHost = env.VERCEL_ENV === 'preview'
    ? (env.VERCEL_BRANCH_URL || env.VERCEL_URL || env.VERCEL_PROJECT_PRODUCTION_URL)
    : (env.VERCEL_PROJECT_PRODUCTION_URL || env.VERCEL_URL);

  if (vercelHost && vercelHost.trim())
    return normalizeSiteOrigin(vercelHost, fallback);

  if (configured && configured.trim())
    return normalizeSiteOrigin(configured, fallback);

  return fallback;
}
