import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { build } from 'tsdown';
import Vue from 'unplugin-vue/rolldown';
import { afterAll, describe, expect, it } from 'vitest';
import * as vaporCompiler from 'vue-vapor/compiler-sfc';
import { vueDualBuild } from '../src/vueDualBuild';

const fixture = resolve(import.meta.dirname, 'fixtures/lib');

async function buildFixture(outDir: string, components: string[]) {
  const dual = vueDualBuild({
    root: join(fixture, 'src'),
    components,
    overrides: { 'internal/primitive/index.ts': 'internal/primitive/index.vapor.ts' },
    vue: Vue,
    vueOptions: { isProduction: true },
    vaporCompiler,
  });

  await build({
    config: false,
    cwd: fixture,
    entry: ['src/*/*/index.ts'],
    outDir,
    format: ['esm'],
    dts: false,
    clean: true,
    hash: false,
    logLevel: 'silent',
    plugins: dual.plugins,
    deps: { neverBundle: ['vue'] },
    inputOptions: options => ({ ...options, input: { ...(options.input as Record<string, string>), ...dual.input } }),
    outputOptions: { chunkFileNames: 'shared/[name]-[hash].js' },
  });

  const dir = join(fixture, outDir);
  const read = (file: string) => readFileSync(join(dir, file), 'utf8');
  const files = (sub: string) => readdirSync(join(dir, sub)).map(f => `${sub}/${f}`);
  // An entry plus every chunk it imports, as one string.
  const closure = (file: string): string => {
    const seen = new Set<string>();
    const visit = (path: string) => {
      if (seen.has(path))
        return;
      seen.add(path);
      for (const match of read(path).matchAll(/from\s*['"](\.{1,2}\/[^'"]+)['"]/g))
        visit(join(path, '..', match[1]!).replaceAll('\\', '/'));
    };
    visit(file);
    return [...seen].map(read).join('\n');
  };

  return { dir, read, files, closure };
}

describe('vueDualBuild', () => {
  const outDirs: string[] = [];

  afterAll(() => {
    for (const dir of outDirs)
      rmSync(join(fixture, dir), { recursive: true, force: true });
  });

  it('builds VDOM, Vapor and Vapor SSR entries from one source', async () => {
    outDirs.push('dist-ok');
    const { read, closure, dir } = await buildFixture('dist-ok', ['forms/switch']);

    const vdom = closure('forms/switch/index.mjs');
    const vapor = closure('vapor/forms/switch/index.mjs');
    const ssr = closure('vapor-ssr/forms/switch/index.mjs');

    // VDOM: render functions, the VDOM Primitive.
    expect(vdom).not.toContain('__vapor');
    expect(vdom).toMatch(/\bh\(/);

    // Vapor: compiled for Vapor, Primitive swapped by the override, no VDOM APIs.
    expect(vapor).toContain('defineVaporComponent');
    expect(vapor).toContain('createDynamicComponent');
    expect(vapor).not.toMatch(/import\s*\{[^}]*\bh\b[^}]*\}\s*from\s*['"]vue['"]/);

    // Vapor SSR: server render functions of the Vapor-compiled SFCs.
    expect(ssr).toContain('ssrRender');
    expect(ssr).toMatch(/from\s*['"]vue\/server-renderer['"]/);
    expect(ssr).not.toContain('createRequire');
    expect(ssr).toContain('__vapor: true');

    // Virtual file names never leak into component names or SSR module ids.
    for (const code of [vapor, ssr]) {
      expect(code).toContain('__name: "SwitchRoot"');
      expect(code).not.toMatch(/__name: "[^"]*__vapor/);
      expect(code).not.toMatch(/\.add\("[^"]*__vapor/);
    }

    // The root Vapor entries re-export the components.
    expect(read('vapor/index.mjs')).toContain('SwitchRoot');
    expect(existsSync(join(dir, 'vapor-ssr/index.mjs'))).toBe(true);
  });

  it('shares composables and contexts between the VDOM and Vapor entries', async () => {
    outDirs.push('dist-shared');
    const { read, files } = await buildFixture('dist-shared', ['forms/switch']);
    const all = [...files('shared'), 'forms/switch/index.mjs', 'vapor/forms/switch/index.mjs', 'vapor-ssr/forms/switch/index.mjs']
      .map(file => [file, read(file)] as const);

    const withContext = all.filter(([, code]) => code.includes('fixture-switch-context'));
    expect(withContext).toHaveLength(1);
    expect(withContext[0]![0]).toMatch(/^shared\//);

    const sharedFile = withContext[0]![0].slice('shared/'.length);
    for (const entry of ['forms/switch/index.mjs', 'vapor/forms/switch/index.mjs'])
      expect(read(entry), entry).toContain(sharedFile);
  });

  it('emits declarations for the Vapor entries that re-export the VDOM types', async () => {
    outDirs.push('dist-dts');
    const { read } = await buildFixture('dist-dts', ['forms/switch']);
    expect(read('vapor/forms/switch/index.d.mts')).toBe('export * from "../../../forms/switch/index.mjs";\n');
    expect(read('vapor/index.d.mts')).toBe('export * from "../forms/switch/index.mjs";\n');
  });

  it('builds components left out of the Vapor list for VDOM only', async () => {
    outDirs.push('dist-vdom-only');
    const { dir } = await buildFixture('dist-vdom-only', ['forms/switch']);
    expect(existsSync(join(dir, 'forms/legacy/index.mjs'))).toBe(true);
    expect(existsSync(join(dir, 'vapor/forms/legacy'))).toBe(false);
  });

  it('rejects a Vapor entry that reaches a VDOM-only API', async () => {
    outDirs.push('dist-bad');
    await expect(buildFixture('dist-bad', ['forms/switch', 'forms/legacy']))
      .rejects.toThrow(/VDOM-only Vue APIs[\s\S]*vapor\/forms\/legacy\/index\.mjs[\s\S]*\bh\b/);
  });
});
