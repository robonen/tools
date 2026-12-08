import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // Each test runs a full Rolldown build of the fixture package.
    testTimeout: 60_000,
  },
});
