import { normalizeSiteOrigin } from '../../modules/mcp/site-url';

export function useSiteOrigin() {
  const config = useRuntimeConfig();
  return computed(() => normalizeSiteOrigin(config.public.siteUrl));
}

export function useMcpUrl() {
  const origin = useSiteOrigin();
  return computed(() => `${origin.value}/mcp`);
}
