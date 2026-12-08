// Vite settings per renderer, shared by the Vitest configs and the SSR setup.
// VDOM: the repository's Vue. Vapor: Vue 3.6 (`vue-vapor`) for the runtime and
// the SFC compiler, with every `<script setup>` SFC compiled to Vapor.
import type { Plugin } from 'vite';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import Vue from 'unplugin-vue/vite';
import * as vaporCompiler from 'vue-vapor/compiler-sfc';
import { vaporOverridesPlugin } from './overrides.ts';

export type Renderer = 'vdom' | 'vapor';

const require = createRequire(import.meta.url);
const vueVapor = dirname(require.resolve('vue-vapor/package.json'));

export const packageRoot = resolve(import.meta.dirname, '../..');

/** Where Vue 3.6 is installed (the `vue-vapor` alias package). */
export const vaporVueDir = vueVapor;

export function rendererConfig(renderer: Renderer, target: 'browser' | 'node') {
  const vapor = renderer === 'vapor';
  // Browser: `vue` is the Vue 3.6 bundler build. Node (SSR bundles, see ssr.ts):
  // `vue` stays external and resolves next to the bundle.
  const alias = vapor && target === 'browser'
    ? [{ find: /^vue$/, replacement: join(vueVapor, 'dist/vue.runtime.esm-bundler.js') }]
    : [];

  return {
    plugins: [...(vapor ? [vaporOverridesPlugin()] : []), Vue(vapor ? { compiler: vaporCompiler, features: { vapor: true } } : {}) as Plugin],
    define: {
      __DEV__: 'true',
      __RENDERER__: JSON.stringify(renderer),
      __PACKAGE_ROOT__: JSON.stringify(packageRoot),
    },
    resolve: {
      alias: [...alias, { find: '@', replacement: join(packageRoot, 'src') }],
      dedupe: ['vue'],
    },
  };
}
