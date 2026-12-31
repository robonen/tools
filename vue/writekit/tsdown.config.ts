import { defineConfig } from 'tsdown';
import { sharedConfig } from '@robonen/tsdown';
import Vue from 'unplugin-vue/rolldown';

export default defineConfig({
  ...sharedConfig,
  tsconfig: './tsconfig.src.json',
  entry: ['src/index.ts', 'src/*/index.ts'],
  // `comments: false` matches primitives: a root-adjacent template comment
  // turns the root into a Fragment, and production Vue drops fallthrough attrs
  // on fragment roots (WritekitBubbleMenu/WritekitSlashMenu were affected).
  plugins: [Vue({ isProduction: true, template: { compilerOptions: { comments: false } } })],
  dts: { vue: true },
  deps: {
    neverBundle: ['vue'],
  },
  outputOptions: {
    ...sharedConfig.outputOptions,
    chunkFileNames: 'shared/[name]-[hash].js',
  },
  define: {
    __DEV__: 'false',
  },
});
