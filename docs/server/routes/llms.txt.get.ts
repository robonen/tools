import { defineHandler, useRuntimeConfig } from 'nuxt/server';
import metadata from '#docs/server-metadata';
import { renderLlmsTxt } from '../../modules/mcp/format';
import { resolveDocsOrigin } from '../../modules/mcp/site-url';

export default defineHandler(() => {
  const config = useRuntimeConfig();
  const origin = resolveDocsOrigin(process.env, config.public.siteUrl);
  return new Response(renderLlmsTxt(metadata, origin), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
});
