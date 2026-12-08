import { defineConfig } from 'vitest/config';
import { rendererConfig } from './test/kit/vite.ts';

// Group 1: composable logic in Node, without a DOM.
export default defineConfig({
  ...rendererConfig('vdom', 'node'),
  test: {
    name: 'logic',
    environment: 'node',
    include: ['src/**/*.logic.test.ts', 'test/**/*.logic.test.ts'],
  },
});
