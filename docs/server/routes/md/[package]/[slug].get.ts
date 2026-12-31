import metadata from '#docs/server-metadata';
import { buildLeaves, resolveEntry } from '../../../../modules/mcp/docs-index';
import { renderDocEntry } from '../../../../modules/mcp/format';

let cachedLeaves: ReturnType<typeof buildLeaves> | null = null;

export default defineEventHandler((event) => {
  const pkgSlug = getRouterParam(event, 'package') ?? '';
  const slug = (getRouterParam(event, 'slug') ?? '').replace(/\.md$/i, '');
  cachedLeaves ??= buildLeaves(metadata);

  const entry = resolveEntry(cachedLeaves, pkgSlug, slug);
  if (!entry) {
    throw createError({ statusCode: 404, statusMessage: `No entry "${slug}" in package "${pkgSlug}"` });
  }

  setResponseHeader(event, 'content-type', 'text/markdown; charset=utf-8');
  return renderDocEntry(entry, 'full');
});
