import { defineHandler, getRequestURL } from 'nuxt/server';
import metadata from '#docs/server-metadata';
import { renderLlmsTxt } from '../../modules/mcp/format';

export default defineHandler((event) => {
  const url = getRequestURL(event);
  return new Response(renderLlmsTxt(metadata, url.origin), {
    headers: { 'content-type': 'text/plain; charset=utf-8' },
  });
});
