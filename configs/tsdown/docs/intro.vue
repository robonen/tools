<script setup lang="ts">
const usageExample = `import { defineConfig } from 'tsdown';
import { sharedConfig } from '@robonen/tsdown';

export default defineConfig({
  ...sharedConfig,
  tsconfig: './tsconfig.src.json',
  entry: ['src/index.ts'],
});`;

const overrideExample = `import { defineConfig } from 'tsdown';
import { sharedConfig } from '@robonen/tsdown';
import Vue from 'unplugin-vue/rolldown';

export default defineConfig({
  ...sharedConfig,
  entry: ['src/index.ts', 'src/*/index.ts'],
  plugins: [Vue({ isProduction: true })],
  // layer on top of the shared defaults
  dts: { vue: true },
});`;

const dualExample = `import { resolve } from 'node:path';
import { defineConfig } from 'tsdown';
import { sharedConfig, vueDualBuild } from '@robonen/tsdown';
import Vue from 'unplugin-vue/rolldown';
import * as vaporCompiler from 'vue-vapor/compiler-sfc'; // vue-vapor = npm:vue@3.6

const dual = vueDualBuild({
  root: resolve(import.meta.dirname, 'src'),
  // folders that also ship a Vapor build
  components: ['forms/switch'],
  // renderer-specific modules swapped in the Vapor builds
  overrides: { 'internal/primitive/index.ts': 'internal/primitive/index.vapor.ts' },
  vue: Vue,
  vueOptions: { isProduction: true },
  vaporCompiler,
});

export default defineConfig({
  ...sharedConfig,
  format: ['esm'],
  entry: ['src/*/*/index.ts'],
  plugins: dual.plugins,
  dts: { vue: true, entry: ['src/*/*/index.ts'] },
  inputOptions: options => ({ ...options, input: { ...options.input, ...dual.input } }),
});`;
</script>

<template>
  <div class="docs-section">
    <div class="prose-docs">
      <h1>@robonen/tsdown</h1>
      <p class="text-lg text-(--fg-muted)">
        Shared tsdown build configuration for every <code>@robonen</code>
        package — one source of truth for output formats, declarations, and
        bundle hygiene.
      </p>
    </div>

    <div class="prose-docs">
      <p>
        Every library in this monorepo ships dual ESM/CJS builds with type
        declarations, a clean <code>dist</code>, and a consistent license
        banner. Re-declaring that in each package's
        <code>tsdown.config.ts</code> is repetitive and drifts over time.
        <code>@robonen/tsdown</code> exports a single
        <code>sharedConfig</code> object you spread into
        <code>defineConfig</code>, then add only what is package-specific —
        usually just <code>entry</code> and <code>tsconfig</code>.
      </p>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div class="rounded-lg border border-(--border) bg-(--bg-subtle) p-5">
        <h3 class="font-medium text-(--fg) mb-1.5">Dual ESM + CJS</h3>
        <p class="text-sm text-(--fg-muted) m-0">
          Emits both <code>esm</code> and <code>cjs</code> formats so packages
          work in modern bundlers and legacy <code>require</code> setups alike.
        </p>
      </div>
      <div class="rounded-lg border border-(--border) bg-(--bg-subtle) p-5">
        <h3 class="font-medium text-(--fg) mb-1.5">Types included</h3>
        <p class="text-sm text-(--fg-muted) m-0">
          <code>dts: true</code> generates <code>.d.ts</code> declarations on
          every build — no separate type pipeline to maintain.
        </p>
      </div>
      <div class="rounded-lg border border-(--border) bg-(--bg-subtle) p-5">
        <h3 class="font-medium text-(--fg) mb-1.5">Clean, stable output</h3>
        <p class="text-sm text-(--fg-muted) m-0">
          <code>clean: true</code> wipes <code>dist</code> first and
          <code>hash: false</code> keeps file names deterministic for
          predictable publishing.
        </p>
      </div>
      <div class="rounded-lg border border-(--border) bg-(--bg-subtle) p-5">
        <h3 class="font-medium text-(--fg) mb-1.5">Spread &amp; override</h3>
        <p class="text-sm text-(--fg-muted) m-0">
          It is a plain object typed as <code>InlineConfig</code> — spread it,
          override any field, and let editor autocomplete guide you.
        </p>
      </div>
    </div>

    <div class="prose-docs">
      <h2>Install</h2>
      <p>
        Add the config package and <code>tsdown</code> itself as dev
        dependencies:
      </p>
    </div>
    <DocsCode :code="`pnpm add -D @robonen/tsdown tsdown`" lang="bash" />

    <div class="prose-docs">
      <h2>Usage</h2>
      <p>
        Create <code>tsdown.config.ts</code> in your package, spread
        <code>sharedConfig</code>, and supply your entry points:
      </p>
    </div>
    <DocsCode :code="usageExample" lang="ts" />

    <div class="prose-docs">
      <p>
        Because <code>sharedConfig</code> is a normal object, you can override
        or extend any field after spreading — add plugins, extra entries, or
        tweak the declaration options:
      </p>
    </div>
    <DocsCode :code="overrideExample" lang="ts" />

    <div class="prose-docs">
      <h2>Vue: VDOM and Vapor from one source</h2>
      <p>
        <code>vueDualBuild</code> compiles a component package for the virtual DOM
        and for Vapor in one build. Every SFC is compiled three times — VDOM,
        Vapor and Vapor SSR — into <code>dist/</code>, <code>dist/vapor/</code> and
        <code>dist/vapor-ssr/</code>. TypeScript modules that never import an SFC
        (composables, injection contexts) are shared chunks, so VDOM and Vapor
        parts use the same context instances. The build fails if a Vapor entry
        reaches a VDOM-only API such as <code>h</code> or <code>cloneVNode</code>, and
        the Vapor entries get declarations that re-export the VDOM ones.
      </p>
    </div>
    <DocsCode :code="dualExample" lang="ts" />

    <div class="prose-docs">
      <p>
        Point the Vapor subpaths at the two builds with conditional exports, so
        server renderers (they resolve <code>node</code>, not <code>browser</code>)
        get the SSR-compiled components:
      </p>
    </div>
    <DocsCode :code="`&quot;./vapor/*&quot;: {
  &quot;types&quot;: &quot;./dist/vapor/*/index.d.mts&quot;,
  &quot;browser&quot;: &quot;./dist/vapor/*/index.mjs&quot;,
  &quot;node&quot;: &quot;./dist/vapor-ssr/*/index.mjs&quot;,
  &quot;default&quot;: &quot;./dist/vapor/*/index.mjs&quot;
}`" lang="json" />

    <div class="rounded-lg border border-(--border) bg-(--bg-elevated) p-5">
      <h3 class="font-medium text-(--fg) mb-2">Where to next</h3>
      <ul class="text-sm text-(--fg-muted) space-y-1.5 list-disc pl-5 m-0">
        <li>
          <NuxtLink to="/tsdown/overview" class="text-(--accent-text) hover:underline">sharedConfig</NuxtLink>
          — the full list of defaults and their exact values.
        </li>
        <li>
          Read the guide sections below for the conventions baked into the
          shared build and tips for package-specific overrides.
        </li>
      </ul>
    </div>
  </div>
</template>
