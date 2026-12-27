// `vite` is not a dependency of this package: its types come through Vitest.
import type { Plugin } from 'vitest/config';
import { join } from 'node:path';
import { VAPOR_OVERRIDES } from '../../vapor.config.ts';
import { packageRoot } from './vite.ts';

/** Resolves the Vapor replacements (`vapor.config.ts`) the way the Vapor build does. Works in Vite and Rolldown. */
export function vaporOverridesPlugin(): Plugin {
  const src = join(packageRoot, 'src');
  const overrides = new Map(Object.entries(VAPOR_OVERRIDES).map(([from, to]) => [join(src, from), join(src, to)]));

  return {
    name: 'primitives:vapor-overrides',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!importer || !source.startsWith('.'))
        return null;

      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      return resolved ? overrides.get(resolved.id) ?? null : null;
    },
  };
}
