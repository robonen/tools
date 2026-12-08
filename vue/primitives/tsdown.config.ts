import { resolve } from 'node:path';
import { defineConfig } from 'tsdown';
import { sharedConfig, vueDualBuild } from '@robonen/tsdown';
import Vue from 'unplugin-vue/rolldown';
import * as vaporCompiler from 'vue-vapor/compiler-sfc';
import { VAPOR_COMPONENTS, VAPOR_OVERRIDES } from './vapor.config.ts';

const dual = vueDualBuild({
  root: resolve(import.meta.dirname, 'src'),
  components: VAPOR_COMPONENTS,
  // Renderer-specific modules: the Vapor builds take these instead.
  overrides: VAPOR_OVERRIDES,
  vue: Vue,
  // `comments: false` is load-bearing: a template comment next to a single
  // root node compiles into a Fragment root, and production Vue never applies
  // fallthrough attrs to fragments (dev filters comments out, prod does not) —
  // consumers' `class` silently vanished from SelectTrigger/ComboboxAnchor.
  vueOptions: { isProduction: true, template: { compilerOptions: { comments: false } } },
  vaporCompiler,
});

// `src/core/agent` is renderer-agnostic: one entry for VDOM and Vapor (also exported as `./agent`).
const ENTRY = ['src/index.ts', 'src/*/*/index.ts'];

export default defineConfig({
  ...sharedConfig,
  // ESM only, for the VDOM and the Vapor builds alike.
  format: ['esm'],
  tsconfig: './tsconfig.src.json',
  // Components live one level deep: src/<category>/<component>/index.ts.
  entry: ENTRY,
  plugins: dual.plugins,
  // Declarations come from the VDOM entries; the Vapor entries re-export them.
  dts: { vue: true, entry: ENTRY },
  deps: {
    neverBundle: ['vue'],
    // `@robonen/*` stay external (deduped by the package manager); only the
    // stateless `@vue/shared` helpers are inlined (a Vue internal consumers
    // don't install directly, so it can't be externalized reliably).
    alwaysBundle: ['@vue/shared'],
  },
  inputOptions: options => ({
    ...options,
    input: { ...(options.input as Record<string, string>), ...dual.input },
    resolve: {
      ...options.resolve,
      alias: {
        '@vue/shared': '@vue/shared/dist/shared.esm-bundler.js',
      },
    },
  }),
  outputOptions: {
    ...sharedConfig.outputOptions,
    chunkFileNames: 'shared/[name]-[hash].js',
  },
  define: {
    __DEV__: 'false',
  },
});
