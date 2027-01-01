/**
 * Builds a configured MCP server exposing the @robonen/tools documentation.
 *
 * Transport-agnostic: mounted on the Nuxt/Nitro HTTP route
 * (`docs/server/routes/mcp.post.ts`). Reuses the build-time {@link DocsMetadata}
 * so LLMs always see the exact same APIs, components, L2 composables, Vapor
 * entry points, and guides as the web documentation.
 */

import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { DocsMetadata } from '../extractor/types';
import type { Leaf } from './docs-index';
import {
  buildLeaves,
  getPackage,
  normalizePackageSlug,
  recommendForTask,
  resolveEntry,
  search,
  suggestEntries,
} from './docs-index';
import type { DocDetailSection } from './format';
import {
  renderDocEntry,
  renderLlmsTxt,
  renderPackageList,
  renderPackageOverview,
  renderSearchResults,
  renderTaskRecommendations,
} from './format';

const INSTRUCTIONS = [
  'Documentation for the @robonen/tools monorepo.',
  'Package map: `primitives` (91 headless Vue 3 + Vapor UI components & L2 composables + Agent Bridge),',
  '`vue` (370+ Vue composables: forms, sensors, reactivity, storage, browser, animation),',
  '`writekit` (headless single-contenteditable rich-text block editor + CRDT),',
  '`verify` (formal state-machine model-checker, ARIA invariant laws & reactivity verification),',
  '`stdlib` / `platform` / `fetch` / `encoding` / `crdt` (framework-agnostic TypeScript core),',
  '`eslint` / `tsconfig` / `tsdown` / `renovate` (shared config guides).',
  'Recommended workflow: (1) Call `recommend_for_task` for a plain-language goal or `search_docs` with filters',
  '(`package`, `kind`, `category`, `vaporOnly`); (2) Call `get_docs` to read up to 10 items in a single turn,',
  'or `get_doc` with `section` ("overview" | "parts" | "composables" | "demo" | "full").',
  'Note: component part names (e.g. `DialogRoot`), L2 composables (e.g. `useSwitch`), and scoped names (`@robonen/vue`) resolve automatically.',
].join(' ');

const SECTION_SCHEMA = z
  .enum(['full', 'overview', 'parts', 'composables', 'demo'])
  .optional()
  .describe('Subset to render ("full" by default). Use "overview" or "composables" to save context tokens.');

/** Wrap a not-found message as a non-fatal tool error. */
function toolError(message: string) {
  return { content: [{ type: 'text' as const, text: message }], isError: true };
}

/** Wrap rendered Markdown as a successful tool result. */
function toolText(text: string) {
  return { content: [{ type: 'text' as const, text }] };
}

function registerTools(server: McpServer, metadata: DocsMetadata, leaves: Leaf[]): void {
  server.registerTool(
    'list_packages',
    {
      title: 'List documentation packages',
      description:
        'List every documented @robonen/tools package (vue, core, configs, infra) with its slug, '
        + 'role ("when to use"), version, entry count, and top categories. Start here if you are unsure which package to use.',
      inputSchema: {},
    },
    async () => toolText(renderPackageList(metadata)),
  );

  server.registerTool(
    'search_docs',
    {
      title: 'Search documentation',
      description:
        'Smart search across all functions, classes, types, components, component parts (e.g. DialogRoot), '
        + 'L2 composables (e.g. useCarousel, useTree), and guides. Handles camelCase/kebab-case, domain synonyms '
        + '(e.g. "modal" → Dialog, "hotkey" → useKeymap, "wysiwyg" → writekit), and soft partial-match fallback. '
        + 'Returns ready-to-use `package/slug` refs and import snippets.',
      inputSchema: {
        query: z.string().min(1).describe('Keywords or symbol name, e.g. "virtualized carousel", "DialogRoot", "useLocalStorage", "form validation".'),
        package: z.string().optional().describe('Optional package filter, e.g. "primitives", "vue", "writekit", "verify", "stdlib".'),
        kind: z.string().optional().describe('Optional kind filter: "component", "composable", "function", "class", "type", "interface", "guide".'),
        category: z.string().optional().describe('Optional category filter, e.g. "forms", "overlays", "display", "sensors".'),
        vaporOnly: z.boolean().optional().describe('When true, return only Vue 3.6 Vapor-ready primitives.'),
        limit: z.number().int().min(1).max(50).optional().describe('Maximum number of results (default 20).'),
      },
    },
    async ({ query, package: pkg, kind, category, vaporOnly, limit }) => {
      const hits = search(leaves, query, {
        package: pkg,
        kind,
        category,
        vaporOnly,
        limit: limit ?? 20,
      });
      return toolText(renderSearchResults(hits, query));
    },
  );

  server.registerTool(
    'recommend_for_task',
    {
      title: 'Recommend packages and APIs for a task',
      description:
        'Describe what you are building in plain English (e.g. "searchable multi-select dropdown with keyboard navigation", '
        + '"collaborative rich text editor with slash commands", "test reactivity fanout and roving tabindex invariants"). '
        + 'Returns a curated, package-grouped shortlist with import snippets and a ready `get_docs` call.',
      inputSchema: {
        task: z.string().min(2).describe('Plain-English description of the feature or problem you want to solve.'),
        packages: z.array(z.string()).optional().describe('Optional list of package slugs to focus on, e.g. ["primitives", "vue"].'),
        limit: z.number().int().min(1).max(30).optional().describe('Maximum total candidates to evaluate (default 15).'),
      },
    },
    async ({ task, packages, limit }) => {
      const groups = recommendForTask(leaves, task, { packages, limit: limit ?? 15 });
      return toolText(renderTaskRecommendations(groups, task));
    },
  );

  server.registerTool(
    'get_package',
    {
      title: 'Get a package overview',
      description:
        'Show a package\'s table of contents: categories & items (`api`), grouped components with parts & L2 composables (`components`), '
        + 'guide pages (`docs`), or sections (`guide`). Use `category` or `compact: true` for large packages like `vue` (374 items) or `primitives` (91 components).',
      inputSchema: {
        slug: z.string().min(1).describe('Package slug or scoped name, e.g. "primitives", "vue", "writekit", "verify", "stdlib", "@robonen/vue".'),
        category: z.string().optional().describe('Optional category filter, e.g. "forms", "overlays", "sensors", "commands".'),
        compact: z.boolean().optional().describe('When true, summarize categories instead of listing every symbol.'),
      },
    },
    async ({ slug, category, compact }) => {
      const pkg = getPackage(metadata, slug);
      if (!pkg) {
        const available = metadata.packages.map(p => `\`${p.slug}\``).join(', ');
        return toolError(`No package matching "${slug}". Available slugs: ${available}.`);
      }
      return toolText(renderPackageOverview(pkg, { category, compact }));
    },
  );

  server.registerTool(
    'get_doc',
    {
      title: 'Get full documentation for an item',
      description:
        'Return full documentation for one function, class, type, component (including SFC parts, Vapor imports, '
        + 'L2 composables, props/emits/exposes, and demo source), or guide page. '
        + 'Accepts slug, exported name, component part name (e.g. `DialogRoot`), or L2 composable name (e.g. `useCarousel`).',
      inputSchema: {
        package: z.string().min(1).describe('Package slug or name, e.g. "primitives", "vue", "writekit", "verify", "stdlib".'),
        name: z.string().min(1).describe('Item slug, exported name, component part name, or composable name (e.g. "dialog", "DialogRoot", "useForm").'),
        section: SECTION_SCHEMA,
      },
    },
    async ({ package: pkgSlug, name, section }) => {
      const entry = resolveEntry(leaves, pkgSlug, name);
      if (!entry) {
        const pkg = getPackage(metadata, pkgSlug);
        const suggestions = suggestEntries(leaves, pkgSlug, name, 5);
        const hint = suggestions.length > 0
          ? `\n\nDid you mean:\n${suggestions.map(s => `- **${s.name}** (\`${s.packageSlug}/${s.slug}\`)${s.matchedVia ? ` — via ${s.matchedVia}` : ''}`).join('\n')}`
          : '';
        if (!pkg) {
          const available = metadata.packages.map(p => `\`${p.slug}\``).join(', ');
          return toolError(`Unknown package "${pkgSlug}". Available packages: ${available}.${hint}`);
        }
        return toolError(
          `No documented item "${name}" in package "${pkg.slug}". Call \`get_package("${pkg.slug}", { compact: true })\` or \`search_docs\` to browse.${hint}`,
        );
      }
      return toolText(renderDocEntry(entry, (section ?? 'full') as DocDetailSection));
    },
  );

  server.registerTool(
    'get_docs',
    {
      title: 'Batch-fetch documentation for multiple items',
      description:
        'Fetch documentation for up to 10 items in a single tool call to avoid sequential round-trips. '
        + 'Pass `refs` as `"package/name"` strings (e.g. `["primitives/dialog", "vue/use-form", "verify/verify-machine"]`).',
      inputSchema: {
        refs: z.array(z.string().min(1)).min(1).max(10).describe('List of `"package/name"` references, e.g. ["primitives/carousel", "vue/use-virtual-list"].'),
        section: SECTION_SCHEMA,
      },
    },
    async ({ refs, section }) => {
      const targetSection = (section ?? 'overview') as DocDetailSection;
      const blocks: string[] = [];
      let foundCount = 0;

      for (const raw of refs) {
        const trimmed = raw.trim();
        const slash = trimmed.indexOf('/');
        if (slash === -1) {
          const suggestions = search(leaves, trimmed, { limit: 3 });
          blocks.push(`> **Invalid ref \`${trimmed}\`** — expected \`"package/name"\`.${suggestions.length ? ` Closest: ${suggestions.map(s => `\`${s.packageSlug}/${s.slug}\``).join(', ')}.` : ''}`);
          continue;
        }
        const pkgPart = normalizePackageSlug(trimmed.slice(0, slash));
        const namePart = trimmed.slice(slash + 1);
        const entry = resolveEntry(leaves, pkgPart, namePart);
        if (!entry) {
          const suggestions = suggestEntries(leaves, pkgPart, namePart, 3);
          blocks.push(`> **Not found: \`${trimmed}\`**${suggestions.length ? ` — did you mean ${suggestions.map(s => `\`${s.packageSlug}/${s.slug}\``).join(', ')}?` : ''}`);
          continue;
        }
        foundCount += 1;
        blocks.push(renderDocEntry(entry, targetSection));
      }

      if (foundCount === 0)
        return toolError(blocks.join('\n\n'));
      return toolText(blocks.join('\n\n---\n\n'));
    },
  );
}

function registerResources(server: McpServer, metadata: DocsMetadata, leaves: Leaf[], origin?: string): void {
  server.registerResource(
    'docs-index',
    'robonen-docs://index',
    {
      title: '@robonen/tools documentation index',
      description: 'Table of contents and package routing map for every documented package.',
      mimeType: 'text/markdown',
    },
    async uri => ({
      contents: [{ uri: uri.href, mimeType: 'text/markdown', text: renderPackageList(metadata) }],
    }),
  );

  server.registerResource(
    'docs-llms-txt',
    'robonen-docs://llms.txt',
    {
      title: '@robonen/tools llms.txt',
      description: 'Compact llmstxt.org manifest listing all packages, guides, and Markdown links.',
      mimeType: 'text/markdown',
    },
    async uri => ({
      contents: [{ uri: uri.href, mimeType: 'text/markdown', text: renderLlmsTxt(metadata, origin) }],
    }),
  );

  server.registerResource(
    'docs-entry',
    new ResourceTemplate('robonen-docs://{package}/{slug}', {
      list: async () => ({
        resources: leaves.map(leaf => ({
          uri: `robonen-docs://${leaf.packageSlug}/${leaf.slug}`,
          name: `${leaf.packageName} / ${leaf.name}`,
          description: leaf.description || `${leaf.badge} in ${leaf.packageName}`,
          mimeType: 'text/markdown',
        })),
      }),
    }),
    {
      title: 'Documentation entry',
      description: 'Full documentation for a single documented item.',
      mimeType: 'text/markdown',
    },
    async (uri, variables) => {
      const pkgSlug = String(variables.package);
      const slug = String(variables.slug);
      const entry = resolveEntry(leaves, pkgSlug, slug);
      if (!entry) throw new Error(`Unknown documentation resource: ${uri.href}`);
      return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text: renderDocEntry(entry) }] };
    },
  );
}

function registerPrompts(server: McpServer): void {
  server.registerPrompt(
    'choose-tools-for-task',
    {
      title: 'Choose @robonen/tools packages for a task',
      description: 'Guides the assistant to shortlist and inspect the right @robonen/* primitives, composables, and core utilities before writing code.',
      argsSchema: {
        task: z.string().describe('What you want to build, e.g. "a virtualized carousel with keyboard controls and dark mode".'),
      },
    },
    ({ task }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `I want to build: ${task}`,
              '',
              'Use the `@robonen/tools` MCP server before writing code:',
              '1. Call `recommend_for_task` with this goal to find matching primitives, Vue composables, and core utilities.',
              '2. Call `get_docs` on the best matching refs to verify exact imports, props, L2 composables, and Vapor paths.',
              '3. Propose a clean implementation reusing existing `@robonen/*` packages instead of re-implementing utilities.',
            ].join('\n'),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'implement-primitive',
    {
      title: 'Implement a UI component with @robonen/primitives',
      description: 'Guides the assistant to inspect SFC parts, Vue 3.6 Vapor paths, and L2 headless composables before scaffolding a component.',
      argsSchema: {
        component: z.string().describe('Component name or idea, e.g. "Dialog", "DateRangePicker", "Tree", "Carousel".'),
        style: z.string().optional().describe('Styling preference, e.g. "Tailwind CSS v4" or "headless L2 composable".'),
      },
    },
    ({ component, style }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Implement "${component}" using \`@robonen/primitives\`${style ? ` styled with ${style}` : ''}.`,
              '',
              `1. Call \`get_doc({ package: "primitives", name: ${JSON.stringify(component)}, section: "full" })\` (or \`search_docs\` if unsure of the exact name).`,
              '2. Inspect both the SFC parts (and `as="template"` / Vapor subpath) and the L2 headless composables.',
              '3. Preserve all ARIA attributes, keyboard shortcuts, and controlled `v-model` conventions shown in the docs.',
            ].join('\n'),
          },
        },
      ],
    }),
  );

  server.registerPrompt(
    'verify-vue-component',
    {
      title: 'Write formal invariant & reactivity tests with @robonen/vue-verify',
      description: 'Guides the assistant to generate state-machine invariant tests and reactivity fanout gates using @robonen/vue-verify.',
      argsSchema: {
        target: z.string().describe('Composable or component to verify, e.g. "useTabs" or "Calendar".'),
      },
    },
    ({ target }) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: [
              `Write formal verification tests for "${target}" using \`@robonen/vue-verify\`.`,
              '',
              '1. Call `get_package({ slug: "verify" })` and `get_docs({ refs: ["verify/verify-machine", "verify/roving-tabstop-law", "verify/expect-fanout-budget"] })`.',
              '2. Verify invariants across randomized transitions (`verifyMachine`) or bounded BFS (`exploreMachine`) with minimal counterexample shrinking.',
              '3. Include reactivity isolation & positive-control assertions (`expectStableRef`, `expectReactiveChange`, `expectZeroListenerLeak`).',
            ].join('\n'),
          },
        },
      ],
    }),
  );
}

/** Build an MCP server for the given documentation metadata, ready to connect to a transport. */
export function createDocsMcpServer(metadata: DocsMetadata, version = '0.0.0', origin?: string): McpServer {
  const leaves = buildLeaves(metadata);
  const server = new McpServer({ name: 'robonen-docs', version }, { instructions: INSTRUCTIONS });
  registerTools(server, metadata, leaves);
  registerResources(server, metadata, leaves, origin);
  registerPrompts(server);
  return server;
}
