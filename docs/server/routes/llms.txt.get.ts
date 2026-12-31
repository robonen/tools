import metadata from '#docs/server-metadata';
import { renderLlmsTxt } from '../../modules/mcp/format';

export default defineEventHandler((event) => {
  const url = getRequestURL(event);
  setResponseHeader(event, 'content-type', 'text/plain; charset=utf-8');
  return renderLlmsTxt(metadata, url.origin);
});
