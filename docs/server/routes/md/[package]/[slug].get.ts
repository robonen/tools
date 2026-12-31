import { createError, defineHandler, getRouterParam } from 'nuxt/server';
import metadata from '#docs/server-metadata';
import { buildLeaves, resolveEntry } from '../../../../modules/mcp/docs-index';
import { renderDocEntry } from '../../../../modules/mcp/format';

let cachedLeaves: ReturnType<typeof buildLeaves> | null = null;

export default defineHandler((event) => {
  const pkgSlug = getRouterParam(event, 'package') ?? '';
  const slug = (getRouterParam(event, 'slug') ?? '').replace(/\.md$/i, '');
  cachedLeaves ??= buildLeaves(metadata);

  const entry = resolveEntry(cachedLeaves, pkgSlug, slug);
  if (!entry) {
    throw createError({ status: 404, statusText: `No entry "${slug}" in package "${pkgSlug}"` });
  }

  return new Response(renderDocEntry(entry, 'full'), {
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
});
