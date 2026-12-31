import metadata from '#docs/server-metadata';
import { getPackage } from '../../../../modules/mcp/docs-index';
import { renderPackageOverview } from '../../../../modules/mcp/format';

export default defineEventHandler((event) => {
  const pkgSlug = getRouterParam(event, 'package') ?? '';
  const pkg = getPackage(metadata, pkgSlug);
  if (!pkg) {
    throw createError({ statusCode: 404, statusMessage: `Unknown package "${pkgSlug}"` });
  }
  setResponseHeader(event, 'content-type', 'text/markdown; charset=utf-8');
  return renderPackageOverview(pkg);
});
