import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';
import { syncTestFrame } from './test/kit/frame-sync.ts';
import { rendererConfig } from './test/kit/vite.ts';
import { VAPOR_BENCH } from './vapor.config.ts';

// Vapor: the component specs only, on Vue 3.6 with every SFC compiled to Vapor.
export default defineConfig({
  ...rendererConfig('vapor', 'browser'),
  optimizeDeps: {
    include: ['@robonen/vue'],
  },
  test: {
    name: 'vapor',
    include: ['src/**/*.spec.ts', 'test/**/*.spec.ts'],
    // Only benchmarks of Vapor components and the kit; the others use VDOM APIs.
    benchmark: VAPOR_BENCH,
    globalSetup: ['./test/kit/ssr.vapor.setup.ts'],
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
