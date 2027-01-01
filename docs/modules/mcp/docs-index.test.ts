import { describe, expect, it } from 'vitest';
import type { DocsMetadata, ItemMeta } from '../extractor/types';
import {
  buildLeaves,
  countEntries,
  getPackage,
  groupPackages,
  normalizePackageSlug,
  recommendForTask,
  resolveEntry,
  search,
  suggestEntries,
} from './docs-index';
import { renderDocEntry, renderLlmsTxt, renderPackageOverview, resolveDocsOrigin } from './format';

function item(partial: Partial<ItemMeta> & Pick<ItemMeta, 'name' | 'slug' | 'kind' | 'description'>): ItemMeta {
  return {
    since: '',
    signatures: [],
    params: [],
    returns: null,
    typeParams: [],
    examples: [],
    methods: [],
    properties: [],
    hasDemo: false,
    demoSource: '',
    hasTests: false,
    relatedTypes: [],
    sourcePath: '',
    entryPoint: '.',
    ...partial,
  };
}

const metadata: DocsMetadata = {
  generatedAt: '2026-06-08T00:00:00.000Z',
  packages: [
    {
      name: '@robonen/stdlib',
      version: '1.0.0',
      description: 'Standard library utilities',
      slug: 'stdlib',
      kind: 'api',
      group: 'core',
      entryPoints: ['.'],
      categories: [
        {
          name: 'Numbers',
          slug: 'numbers',
          items: [
            item({ name: 'clamp', slug: 'clamp', kind: 'function', description: 'Clamp a number to a range' }),
            item({ name: 'debounce', slug: 'debounce', kind: 'function', description: 'Debounce a function call' }),
          ],
        },
      ],
      components: [],
      sections: [],
      docs: [],
    },
    {
      name: '@robonen/vue',
      version: '0.2.3',
      description: 'Vue composables',
      slug: 'vue',
      kind: 'api',
      group: 'vue',
      entryPoints: ['.'],
      categories: [
        {
          name: 'Browser',
          slug: 'browser',
          items: [
            item({
              name: 'useClipboard',
              slug: 'use-clipboard',
              kind: 'function',
              description: 'Reactive clipboard access',
              returns: {
                type: 'UseClipboardReturn',
                description: 'Clipboard controls',
                properties: [
                  { name: 'copy', type: '(text: string) => Promise<void>', description: 'Copy text', optional: false, defaultValue: null, readonly: false },
                ],
              },
            }),
            item({
              name: 'useLocalStorage',
              slug: 'use-local-storage',
              kind: 'function',
              description: 'Persist reactive state in localStorage',
            }),
          ],
        },
      ],
      components: [],
      sections: [],
      docs: [],
    },
    {
      name: '@robonen/primitives',
      version: '0.0.11',
      description: 'Headless UI primitives',
      slug: 'primitives',
      kind: 'components',
      group: 'vue',
      entryPoints: ['.', './overlays/dialog'],
      categories: [],
      components: [
        {
          name: 'Dialog',
          slug: 'dialog',
          category: 'Overlays',
          description: 'Accessible modal window with focus trap and Escape dismissal',
          entryPoint: './overlays/dialog',
          vapor: true,
          parts: [
            { name: 'DialogRoot', role: 'Root', description: 'Owns open state', props: [], emits: [] },
            { name: 'DialogTrigger', role: 'Trigger', description: 'Opens the dialog', props: [], emits: [] },
          ],
          composables: [
            {
              name: 'useDialog',
              description: 'Headless dialog state machine',
              signature: 'function useDialog(options?: UseDialogOptions): UseDialogReturn',
              examples: [],
              options: [{ name: 'open', type: 'boolean', description: 'Controlled open state', optional: true, defaultValue: 'false', readonly: false }],
              params: [],
              returns: [{ name: 'open', type: 'Ref<boolean>', description: 'Current open state', optional: false, defaultValue: null, readonly: false }],
              parts: [{ name: 'trigger', hasRef: true, description: 'Trigger attributes' }],
            },
          ],
          hasDemo: true,
          demoSource: '<template><DialogRoot /></template>',
          sourcePath: 'vue/primitives/src/overlays/dialog',
        },
      ],
      sections: [],
      docs: [
        {
          title: 'Agent Bridge playground',
          slug: 'agent-bridge',
          order: 2,
          isIntro: false,
          sourcePath: 'vue/primitives/docs/02-agent-bridge.vue',
          summary: 'Control Vue primitives from AI agents with snapshot, query and act.',
          markdown: '# Agent Bridge playground\n\nControl Vue primitives via `createAgent`.',
        },
      ],
    },
    {
      name: '@robonen/eslint',
      version: '3.0.0',
      description: 'Shared ESLint config',
      slug: 'eslint',
      kind: 'guide',
      group: 'configs',
      entryPoints: ['.'],
      categories: [],
      components: [],
      sections: [
        { title: 'Imports preset', slug: 'imports', markdown: '# Imports\nSorts and dedupes imports.' },
      ],
      docs: [],
    },
  ],
};

describe('buildLeaves', () => {
  it('flattens every leaf across all package kinds including hand-authored doc sections', () => {
    const leaves = buildLeaves(metadata);
    expect(leaves).toHaveLength(7);
    expect(leaves.map(l => l.slug).sort()).toEqual([
      'agent-bridge',
      'clamp',
      'debounce',
      'dialog',
      'imports',
      'use-clipboard',
      'use-local-storage',
    ]);
  });

  it('tags each leaf with the right badge and records component part & composable aliases', () => {
    const leaves = buildLeaves(metadata);
    const byName = new Map(leaves.map(l => [l.name, l]));
    expect(byName.get('clamp')?.badge).toBe('function');
    expect(byName.get('Dialog')?.badge).toBe('component');
    expect(byName.get('Dialog')?.aliases).toEqual(['DialogRoot', 'DialogTrigger', 'useDialog']);
    expect(byName.get('Agent Bridge playground')?.badge).toBe('guide');
    expect(byName.get('Imports preset')?.badge).toBe('guide');
  });
});

describe('search', () => {
  const leaves = buildLeaves(metadata);

  it('returns empty for a blank query', () => {
    expect(search(leaves, '   ')).toEqual([]);
  });

  it('ranks an exact name match first', () => {
    const hits = search(leaves, 'clamp');
    expect(hits[0]?.name).toBe('clamp');
    expect(hits[0]?.packageSlug).toBe('stdlib');
  });

  it('matches camelCase, kebab-case, and spaced queries interchangeably', () => {
    expect(search(leaves, 'use local storage')[0]?.name).toBe('useLocalStorage');
    expect(search(leaves, 'use-local-storage')[0]?.name).toBe('useLocalStorage');
    expect(search(leaves, 'useLocalStorage')[0]?.name).toBe('useLocalStorage');
  });

  it('expands domain synonyms (e.g. "modal" finds Dialog, "copy" finds useClipboard)', () => {
    const modalHits = search(leaves, 'modal');
    expect(modalHits[0]?.name).toBe('Dialog');

    const copyHits = search(leaves, 'copy');
    expect(copyHits.map(h => h.name)).toContain('useClipboard');
  });

  it('matches component parts and L2 composables with matchedVia annotation', () => {
    const partHits = search(leaves, 'DialogRoot');
    expect(partHits[0]?.name).toBe('Dialog');
    expect(partHits[0]?.matchedVia).toBe('DialogRoot');

    const compHits = search(leaves, 'useDialog');
    expect(compHits[0]?.name).toBe('Dialog');
    expect(compHits[0]?.matchedVia).toBe('useDialog');
  });

  it('supports package, kind, category and vaporOnly filters', () => {
    expect(search(leaves, 'dialog', { package: 'primitives', vaporOnly: true })[0]?.name).toBe('Dialog');
    expect(search(leaves, 'dialog', { package: 'stdlib' })).toEqual([]);
    expect(search(leaves, 'use', { kind: 'composable', package: 'toolkit' }).length).toBeGreaterThanOrEqual(2);
  });

  it('falls back to soft partial matches on multi-word natural-language queries', () => {
    const hits = search(leaves, 'accessible modal dialog nonexistentterm');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.name).toBe('Dialog');
    expect(hits[0]?.partial).toBe(true);
  });

  it('honours the limit', () => {
    expect(search(leaves, 'a', 1)).toHaveLength(1);
  });
});

describe('getPackage / resolveEntry / aliases', () => {
  const leaves = buildLeaves(metadata);

  it('normalizes package slugs, scoped names, and common aliases', () => {
    expect(normalizePackageSlug('@robonen/vue')).toBe('vue');
    expect(normalizePackageSlug('toolkit')).toBe('vue');
    expect(normalizePackageSlug('@robonen/vue-verify')).toBe('verify');
    expect(getPackage(metadata, 'STDLIB')?.name).toBe('@robonen/stdlib');
    expect(getPackage(metadata, 'toolkit')?.name).toBe('@robonen/vue');
    expect(getPackage(metadata, '@robonen/primitives')?.name).toBe('@robonen/primitives');
    expect(getPackage(metadata, 'nope')).toBeUndefined();
  });

  it('resolves API items, components, component parts, L2 composables, and doc sections', () => {
    expect(resolveEntry(leaves, 'stdlib', 'clamp')?.kind).toBe('api');
    expect(resolveEntry(leaves, 'toolkit', 'use-clipboard')?.kind).toBe('api');
    expect(resolveEntry(leaves, '@robonen/primitives', 'DialogRoot')?.kind).toBe('components');
    expect(resolveEntry(leaves, 'primitives', 'useDialog')?.kind).toBe('components');
    expect(resolveEntry(leaves, 'primitives', 'agent-bridge')?.kind).toBe('doc');
    expect(resolveEntry(leaves, '', 'primitives/dialog')?.kind).toBe('components');
    expect(resolveEntry(leaves, 'eslint', 'imports')?.kind).toBe('guide');
    expect(resolveEntry(leaves, 'stdlib', 'missing')).toBeUndefined();
  });

  it('suggests closest alternatives on lookup miss', () => {
    const suggestions = suggestEntries(leaves, 'primitives', 'modal');
    expect(suggestions[0]?.name).toBe('Dialog');
  });

  it('groups task recommendations by package', () => {
    const groups = recommendForTask(leaves, 'build a modal dialog with copy to clipboard');
    const pkgSlugs = groups.map(g => g.packageSlug);
    expect(pkgSlugs).toContain('primitives');
    expect(pkgSlugs).toContain('vue');
  });
});

describe('format renderers', () => {
  const leaves = buildLeaves(metadata);

  it('renders SFC imports, Vapor imports, and L2 composables for components', () => {
    const dialog = resolveEntry(leaves, 'primitives', 'dialog')!;
    const md = renderDocEntry(dialog, 'full');
    expect(md).toContain('@robonen/primitives/overlays/dialog');
    expect(md).toContain('@robonen/primitives/vapor/overlays/dialog');
    expect(md).toContain('## Headless Composables (L2)');
    expect(md).toContain('### useDialog');
    expect(md).toContain('v-bind="parts.trigger" :ref="parts.trigger.ref"');
  });

  it('renders returned object properties for API items', () => {
    const clip = resolveEntry(leaves, 'vue', 'useClipboard')!;
    const md = renderDocEntry(clip, 'full');
    expect(md).toContain('### Returned Properties');
    expect(md).toContain('(text: string) => Promise<void>');
  });

  it('renders package overview with guide pages and category filtering', () => {
    const pkg = getPackage(metadata, 'primitives')!;
    const md = renderPackageOverview(pkg);
    expect(md).toContain('## Guide Pages');
    expect(md).toContain('Agent Bridge playground');
    expect(md).toContain('composables: useDialog');
  });

  it('renders llmstxt.org manifest with MCP endpoint and package links', () => {
    const txt = renderLlmsTxt(metadata);
    expect(txt).toContain('# @robonen/tools');
    expect(txt).toContain('https://tools.robonen.ru/mcp');
    expect(txt).toContain('https://tools.robonen.ru/md/primitives/agent-bridge');
  });

  it('resolves origin from explicit NUXT_PUBLIC_SITE_URL, Vercel env, or fallback', () => {
    expect(resolveDocsOrigin({})).toBe('https://tools.robonen.ru');
    expect(resolveDocsOrigin({
      VERCEL_ENV: 'production',
      VERCEL_PROJECT_PRODUCTION_URL: 'tools.robonen.ru',
      VERCEL_URL: 'tools-abc123.vercel.app',
    })).toBe('https://tools.robonen.ru');
    expect(resolveDocsOrigin({
      VERCEL_ENV: 'preview',
      VERCEL_BRANCH_URL: 'tools-git-feat.vercel.app',
      VERCEL_PROJECT_PRODUCTION_URL: 'tools.robonen.ru',
    })).toBe('https://tools-git-feat.vercel.app');
    expect(resolveDocsOrigin({
      NUXT_PUBLIC_SITE_URL: 'https://custom.robonen.ru/',
      VERCEL_PROJECT_PRODUCTION_URL: 'tools.robonen.ru',
    })).toBe('https://custom.robonen.ru');
  });
});

describe('slug uniqueness & collisions', () => {
  const colliding: DocsMetadata = {
    generatedAt: '2026-06-08T00:00:00.000Z',
    packages: [
      {
        name: '@robonen/writekit',
        version: '1.0.0',
        description: 'Writekit',
        slug: 'writekit',
        kind: 'api',
        group: 'vue',
        entryPoints: ['.'],
        categories: [
          {
            name: 'Model',
            slug: 'model',
            items: [
              item({ name: 'position', slug: 'position', kind: 'function', description: 'Create a position' }),
              item({ name: 'Position', slug: 'position', kind: 'interface', description: 'A position' }),
            ],
          },
        ],
        components: [],
        sections: [],
        docs: [],
      },
    ],
  };

  it('disambiguates colliding slugs so every (package, slug) pair is unique', () => {
    const leaves = buildLeaves(colliding);
    const slugs = leaves.map(l => l.slug);
    expect(slugs).toEqual(['position', 'position-interface']);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('reaches both colliding symbols — function and interface — independently', () => {
    const leaves = buildLeaves(colliding);
    const fn = resolveEntry(leaves, 'writekit', 'position');
    const iface = resolveEntry(leaves, 'writekit', 'Position');
    expect(fn?.kind === 'api' && fn.item.kind).toBe('function');
    expect(iface?.kind === 'api' && iface.item.kind).toBe('interface');
    const bySlug = resolveEntry(leaves, 'writekit', 'position-interface');
    expect(bySlug?.kind === 'api' && bySlug.item.kind).toBe('interface');
  });

  it('throws when a slug contains a URI-reserved character', () => {
    const bad: DocsMetadata = {
      generatedAt: '2026-06-08T00:00:00.000Z',
      packages: [{
        name: '@robonen/x',
        version: '1.0.0',
        description: '',
        slug: 'x',
        kind: 'guide',
        group: 'infra',
        entryPoints: ['.'],
        categories: [],
        components: [],
        sections: [{ title: 'Nested', slug: 'rules/no-foo', markdown: '#' }],
        docs: [],
      }],
    };
    expect(() => buildLeaves(bad)).toThrow(/reserved URI character/);
  });
});

describe('grouping helpers', () => {
  it('orders groups vue → core → configs and drops empties', () => {
    expect(groupPackages(metadata).map(g => g.group)).toEqual(['vue', 'core', 'configs']);
  });

  it('counts entries per package kind', () => {
    expect(countEntries(metadata.packages[0]!)).toBe(2);
    expect(countEntries(metadata.packages[2]!)).toBe(1);
    expect(countEntries(metadata.packages[3]!)).toBe(1);
  });
});
