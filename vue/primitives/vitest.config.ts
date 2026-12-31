import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { syncTestFrame } from './test/kit/frame-sync.ts';
import { rendererConfig } from './test/kit/vite.ts';

// VDOM: every browser test (`*.test.ts`) plus the component specs (`*.spec.ts`).
// The Vapor specs and the Node logic tests run in their own processes
// (`vitest.vapor.config.ts`, `vitest.logic.config.ts`): the SFC compile cache
// must not mix renderers.
export default defineConfig({
  ...rendererConfig('vdom', 'browser'),
  optimizeDeps: {
    // `vue/server-renderer` is pre-bundled up front: discovered mid-run, Vite
    // reloads the page and the browser suite flakes.
    include: ['@robonen/vue', 'vue/server-renderer'],
  },
  test: {
    include: ['src/**/*.{test,spec}.ts', 'test/**/*.{test,spec}.ts'],
    exclude: ['**/node_modules/**', '**/*.logic.test.ts'],
    globalSetup: ['./test/kit/ssr.vdom.setup.ts'],
    setupFiles: ['./test/kit/frame-sync.setup.ts'],
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      screenshotFailures: false,
      instances: [{ browser: 'chromium' }],
      commands: { syncTestFrame },
    },
  },
});
