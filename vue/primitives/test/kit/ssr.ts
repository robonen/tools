// Server-renders every fixture before the browser tests run (Vitest
// `globalSetup`): the fixtures are bundled for the server with tsdown and
// rendered in Node, with no DOM globals, so a component that touches the DOM
// during setup fails here. The HTML reaches the tests through `inject('ssr')`.
//
// The bundle keeps `vue` external and lives in node_modules/.cache, where Node
// resolves `vue` next to it: the repository's Vue for VDOM, a link to Vue 3.6
// for Vapor.
import type { TestProject } from 'vitest/node';
import type { Renderer } from './vite';
import { existsSync, mkdirSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'tsdown';
import Vue from 'unplugin-vue/rolldown';
import * as vaporCompiler from 'vue-vapor/compiler-sfc';
import { vaporOverridesPlugin } from './overrides';
import { packageRoot, vaporVueDir } from './vite';

const FIXTURE_DIRS = ['src', 'test'];

function findFixtures(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);

    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules')
        findFixtures(path, out);
    }
    // Only files directly in `__fixtures__/` are fixtures; subfolders hold their helper components.
    else if (entry.name.endsWith('.vue') && basename(dir) === '__fixtures__') {
      out.push(path);
    }
  }

  return out;
}

export async function renderFixtures(project: TestProject, renderer: Renderer): Promise<void> {
  const vapor = renderer === 'vapor';
  const fixtures = FIXTURE_DIRS.flatMap(dir => findFixtures(join(packageRoot, dir)));
  const outDir = join(packageRoot, 'node_modules/.cache/primitives-ssr', renderer);
  const entryFile = join(outDir, 'render.entry.mjs');

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(join(outDir, 'node_modules'), { recursive: true });

  if (vapor)
    symlinkSync(vaporVueDir, join(outDir, 'node_modules/vue'), 'dir');

  writeFileSync(entryFile, [
    'import { createSSRApp } from \'vue\';',
    'import { renderToString } from \'vue/server-renderer\';',
    'export const render = component => renderToString(createSSRApp(component));',
  ].join('\n'));

  const keys = new Map(fixtures.map((file, index) => [`fixture${index}`, relative(packageRoot, file)]));
  const output: Record<string, { html: string } | { error: string }> = {};

  try {
    await build({
      config: false,
      cwd: packageRoot,
      entry: { render: entryFile, ...Object.fromEntries([...keys.keys()].map((name, index) => [name, fixtures[index]!])) },
      outDir: join(outDir, 'dist'),
      format: ['esm'],
      platform: 'node',
      dts: false,
      clean: true,
      hash: false,
      logLevel: 'silent',
      plugins: [
        ...(vapor ? [vaporOverridesPlugin()] : []),
        // The Vue 3.6 compiler has its own types; the plugin types the option as Vue 3.5's.
        Vue({ ssr: true, ...(vapor ? { compiler: vaporCompiler as never, features: { vapor: true } } : {}) }),
      ],
      define: { __DEV__: 'true', __RENDERER__: JSON.stringify(renderer), __PACKAGE_ROOT__: JSON.stringify(packageRoot) },
      alias: { '@': join(packageRoot, 'src') },
      deps: { neverBundle: [/^vue($|\/)/, /^@vue\//], alwaysBundle: [/^@robonen\//] },
    });
  }
  catch (error) {
    const message = `bundling the fixtures for the server failed: ${error instanceof Error ? error.message : String(error)}`;

    for (const key of keys.values())
      output[key] = { error: message };

    project.provide('ssr', output);
    return;
  }

  const load = (name: string) => import(pathToFileURL(join(outDir, 'dist', `${name}.mjs`)).href);
  const { render } = await load('render') as { render: (component: unknown) => Promise<string> };

  for (const [name, key] of keys) {
    try {
      output[key] = { html: await render((await load(name)).default) };
    }
    catch (error) {
      output[key] = { error: error instanceof Error ? `${error.message}\n${error.stack}` : String(error) };
    }
  }

  if (!existsSync(outDir))
    throw new Error('SSR output vanished');

  project.provide('ssr', output);
}
