import { createError, defineHandler, getRouterParam } from 'nuxt/server';
import metadata from '#docs/server-metadata';
import { getPackage } from '../../../../modules/mcp/docs-index';
import { renderPackageOverview } from '../../../../modules/mcp/format';

export default defineHandler((event) => {
  const pkgSlug = getRouterParam(event, 'package') ?? '';
  const pkg = getPackage(metadata, pkgSlug);
  if (!pkg) {
    throw createError({ status: 404, statusText: `Unknown package "${pkgSlug}"` });
  }
  return new Response(renderPackageOverview(pkg), {
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
});
