import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      'configs/eslint/vitest.config.ts',
      'configs/tsdown/vitest.config.ts',
      'core/crdt/vitest.config.ts',
      'core/encoding/vitest.config.ts',
      'core/fetch/vitest.config.ts',
      'core/stdlib/vitest.config.ts',
      'core/platform/vitest.config.ts',
      'vue/verify/vitest.config.ts',
      'vue/toolkit/vitest.config.ts',
      'vue/primitives/vitest.config.ts',
      'vue/primitives/vitest.logic.config.ts',
      'vue/writekit/vitest.config.ts',
      'docs/vitest.config.ts',
    ],
    coverage: {
      provider: 'v8',
      include: ['core/*', 'vue/*'],
      exclude: ['**/node_modules/**', '**/dist/**'],
    },
  },
});