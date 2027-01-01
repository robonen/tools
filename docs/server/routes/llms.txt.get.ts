import { defineHandler, getRequestURL } from 'nuxt/server';
import metadata from '#docs/server-metadata';
import { DEFAULT_DOCS_ORIGIN, renderLlmsTxt } from '../../modules/mcp/format';

export default defineHandler((event) => {
  const url = getRequestURL(event);
  const isLocal = url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '0.0.0.0';
  const origin = isLocal ? DEFAULT_DOCS_ORIGIN : url.origin;
  return new Response(renderLlmsTxt(metadata, origin), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
});
