/**
 * Markdown renderers turning structured {@link DocsMetadata} into compact,
 * signature-first Markdown for MCP tools/resources, `/llms.txt`, and `/md/*`.
 */

import type {
  ComponentComposableMeta,
  ComponentMeta,
  ComponentPartMeta,
  DocSection,
  DocsMetadata,
  GuideSection,
  ItemMeta,
  MethodMeta,
  PackageMeta,
  ParamMeta,
  PropertyMeta,
} from '../extractor/types';
import type { DocEntry, SearchHit, TaskRecommendationGroup } from './docs-index';
import {
  PACKAGE_ROLES,
  buildImportHint,
  countEntries,
  groupPackages,
} from './docs-index';
import { DEFAULT_DOCS_ORIGIN, normalizeSiteOrigin } from './site-url';

export { DEFAULT_DOCS_ORIGIN, normalizeSiteOrigin, resolveDocsOrigin } from './site-url';

export type DocDetailSection = 'full' | 'overview' | 'parts' | 'composables' | 'demo';

/** Collapse whitespace and trim — keeps table cells on one line. */
function inline(text: string): string {
  return text.replaceAll(/\s+/g, ' ').trim();
}

/** Escape pipe / newline so a value is safe inside a Markdown table cell. */
function cell(text: string): string {
  const value = inline(text).replaceAll('|', '\\|');
  return value.length > 0 ? value : '—';
}

/** A fenced code block; language defaults to `ts`. */
function fence(code: string, lang = 'ts'): string {
  return `\`\`\`${lang}\n${code.trim()}\n\`\`\``;
}

/** Maximum demo lines embedded verbatim before we truncate and link the source. */
const MAX_DEMO_LINES = 140;

/** A `## Demo` block, capped so a large demo.vue cannot bloat a single tool result. */
function demoBlock(source: string, sourcePath: string): string[] {
  const lines = source.trim().split('\n');
  if (lines.length <= MAX_DEMO_LINES) return ['## Demo', '', fence(source, 'vue'), ''];
  return [
    '## Demo',
    '',
    fence(lines.slice(0, MAX_DEMO_LINES).join('\n'), 'vue'),
    `_Demo truncated to ${MAX_DEMO_LINES} of ${lines.length} lines — full source: \`${sourcePath}\`._`,
    '',
  ];
}

/** Render a GitHub-flavoured Markdown table from a header + rows. */
function table(header: string[], rows: string[][]): string {
  const head = `| ${header.join(' | ')} |`;
  const divider = `| ${header.map(() => '---').join(' | ')} |`;
  const body = rows.map(r => `| ${r.join(' | ')} |`).join('\n');
  return [head, divider, body].join('\n');
}

/** A required/optional name with its default, formatted for a table cell. */
function paramName(p: ParamMeta | PropertyMeta): string {
  const base = p.optional ? `${p.name}?` : p.name;
  return p.defaultValue ? `${base} = ${p.defaultValue}` : base;
}

// ── Package list (table of contents) ─────────────────────────────────────────

export function renderPackageList(metadata: DocsMetadata): string {
  const lines: string[] = [
    '# @robonen/tools — documentation index',
    '',
    '> **Quick routing**: Need headless UI components? → `primitives`. Vue reactivity/DOM composables? → `vue`. Rich-text block editor? → `writekit`. Formal model-checking & reactivity tests? → `verify`. Plain TS utilities? → `stdlib` / `platform` / `fetch` / `encoding` / `crdt`.',
    '',
  ];

  for (const { label, packages } of groupPackages(metadata)) {
    lines.push(`## ${label}`, '');
    for (const pkg of packages) {
      const count = countEntries(pkg);
      const noun = pkg.kind === 'api' ? 'items' : pkg.kind === 'components' ? 'components' : 'sections';
      const role = PACKAGE_ROLES[pkg.slug] ?? pkg.description;
      const extra: string[] = [];

      if (pkg.kind === 'components') {
        const compCount = pkg.components.reduce((sum, c) => sum + (c.composables?.length ?? 0), 0);
        const vaporCount = pkg.components.filter(c => c.vapor).length;
        if (compCount > 0) extra.push(`${compCount} L2 composables`);
        if (vaporCount > 0) extra.push(`${vaporCount} Vapor`);
      }
      else if (pkg.kind === 'api' && pkg.categories.length > 1) {
        extra.push(`${pkg.categories.length} categories: ${pkg.categories.slice(0, 8).map(c => c.name).join(', ')}${pkg.categories.length > 8 ? ', …' : ''}`);
      }

      lines.push(
        `- **${pkg.slug}** — \`${pkg.name}\`@${pkg.version} · _${pkg.kind}_ · ${count} ${noun}${extra.length ? ` (${extra.join(' · ')})` : ''}${
          role ? `\n  ${inline(role)}` : ''}`,
      );
    }
    lines.push('');
  }

  lines.push(
    '---',
    `${metadata.packages.length} packages · generated ${metadata.generatedAt}`,
    'Next steps: call `recommend_for_task(task)` to shortlist tools for a goal, `search_docs(query, { package? })` to search, `get_package(slug, { category? })` to browse, or `get_docs(refs)` to fetch up to 10 docs in one call.',
  );

  return lines.join('\n');
}

// ── Package overview ─────────────────────────────────────────────────────────

export interface PackageOverviewOptions {
  category?: string;
  compact?: boolean;
}

export function renderPackageOverview(pkg: PackageMeta, options: PackageOverviewOptions = {}): string {
  const catFilter = options.category?.trim().toLowerCase();
  const lines: string[] = [`# ${pkg.name}@${pkg.version}`, ''];
  const role = PACKAGE_ROLES[pkg.slug] ?? pkg.description;
  if (role) lines.push(inline(role), '');
  lines.push(`_slug: \`${pkg.slug}\` · kind: ${pkg.kind} · group: ${pkg.group} · entry points: ${pkg.entryPoints.slice(0, 12).join(', ')}${pkg.entryPoints.length > 12 ? `, … (+${pkg.entryPoints.length - 12})` : ''}_`, '');

  const guidePages = (pkg.docs ?? []).filter(d => !d.isIntro);
  if (guidePages.length > 0 && !catFilter) {
    lines.push('## Guide Pages', '');
    for (const g of guidePages)
      lines.push(`- **${g.title}** (\`${pkg.slug}/${g.slug}\`)${g.summary ? ` — ${inline(g.summary)}` : ''}`);
    lines.push('');
  }

  if (pkg.kind === 'api') {
    const categories = catFilter
      ? pkg.categories.filter(c => c.name.toLowerCase().includes(catFilter) || c.slug.toLowerCase().includes(catFilter))
      : pkg.categories;

    if (categories.length === 0) {
      lines.push(`No category matching "${options.category}". Available categories: ${pkg.categories.map(c => `\`${c.name}\``).join(', ')}.`, '');
    }
    else if (options.compact && !catFilter) {
      lines.push('## Categories', '');
      for (const category of categories) {
        const sample = category.items.slice(0, 6).map(i => `\`${i.name}\``).join(', ');
        const more = category.items.length > 6 ? `, … (+${category.items.length - 6})` : '';
        lines.push(`- **${category.name}** (${category.items.length}): ${sample}${more}`);
      }
      lines.push('', `Pass \`category\` to \`get_package("${pkg.slug}", { category: "..." })\` to expand one category.`);
    }
    else {
      for (const category of categories) {
        lines.push(`## ${category.name} (${category.items.length})`, '');
        for (const item of category.items) {
          lines.push(`- \`${item.name}\` (\`${pkg.slug}/${item.slug}\`) · _${item.kind}_${item.description ? ` — ${inline(item.description)}` : ''}`);
        }
        lines.push('');
      }
    }
  }
  else if (pkg.kind === 'components') {
    const grouped = new Map<string, ComponentMeta[]>();
    for (const c of pkg.components) {
      const cat = c.category || 'Other';
      if (catFilter && !cat.toLowerCase().includes(catFilter)) continue;
      const list = grouped.get(cat);
      if (list) list.push(c);
      else grouped.set(cat, [c]);
    }

    if (grouped.size === 0) {
      const allCats = [...new Set(pkg.components.map(c => c.category || 'Other'))];
      lines.push(`No component category matching "${options.category}". Available categories: ${allCats.map(c => `\`${c}\``).join(', ')}.`, '');
    }
    else {
      for (const [catName, list] of grouped.entries()) {
        lines.push(`## ${catName} (${list.length})`, '');
        for (const c of list) {
          const badges = [c.vapor ? 'vapor' : '', c.hasDemo ? 'demo' : ''].filter(Boolean);
          const tag = badges.length ? ` _[${badges.join(', ')}]_` : '';
          lines.push(`- **${c.name}** (\`${pkg.slug}/${c.slug}\`)${tag}${c.description ? ` — ${inline(c.description)}` : ''}`);
          if (!options.compact) {
            const parts = c.parts.map(p => p.name).join(', ');
            const composables = (c.composables ?? []).map(fn => fn.name).join(', ');
            if (parts) lines.push(`  parts: ${parts}`);
            if (composables) lines.push(`  composables: ${composables}`);
          }
        }
        lines.push('');
      }
    }
  }
  else {
    lines.push('## Sections', '');
    for (const s of pkg.sections) lines.push(`- **${s.title}** (\`${pkg.slug}/${s.slug}\`)`);
    lines.push('');
  }

  lines.push('---', `Use \`get_doc("${pkg.slug}", name)\` or \`get_docs(["${pkg.slug}/..."])\` for full documentation. Component part names (e.g. \`DialogRoot\`) and L2 composables (e.g. \`useDialog\`) resolve automatically.`);
  return lines.join('\n');
}

// ── Single entry ─────────────────────────────────────────────────────────────

function renderParams(params: ParamMeta[]): string[] {
  if (params.length === 0) return [];
  const rows = params.map(p => [cell(paramName(p)), cell(`\`${p.type}\``), cell(p.description)]);
  return ['## Parameters', '', table(['Parameter', 'Type', 'Description'], rows), ''];
}

function renderProperties(title: string, props: PropertyMeta[], headingLevel: '##' | '###' | '####' = '##'): string[] {
  if (props.length === 0) return [];
  const rows = props.map(p => [
    cell(`${paramName(p)}${p.readonly ? ' _(readonly)_' : ''}`),
    cell(`\`${p.type}\``),
    cell(p.description),
  ]);
  return [`${headingLevel} ${title}`, '', table(['Name', 'Type', 'Description'], rows), ''];
}

function renderMethods(methods: MethodMeta[]): string[] {
  if (methods.length === 0) return [];
  const out: string[] = ['## Methods', ''];
  for (const m of methods) {
    out.push(`### ${m.name}${m.visibility && m.visibility !== 'public' ? ` _(${m.visibility})_` : ''}`);
    if (m.description) out.push('', inline(m.description));
    if (m.signatures.length > 0) out.push('', fence(m.signatures.join('\n')));
    out.push(...renderParams(m.params));
    if (m.returns) out.push(`**Returns** \`${inline(m.returns.type)}\`${m.returns.description ? ` — ${inline(m.returns.description)}` : ''}`, '');
  }
  return out;
}

function renderApiItem(pkg: PackageMeta, item: ItemMeta, section: DocDetailSection = 'full'): string {
  const importHint = buildImportHint({ kind: 'api', pkg, category: { name: '', slug: '', items: [] }, item });
  const lines: string[] = [
    `# ${item.name}`,
    '',
    `_${item.kind} · ${pkg.name}${item.since ? ` · since ${item.since}` : ''} · \`${item.entryPoint}\`_`,
    '',
  ];
  if (item.description) lines.push(inline(item.description), '');
  if (importHint) lines.push(fence(importHint, 'ts'), '');

  if (section === 'demo') {
    if (item.hasDemo && item.demoSource)
      lines.push(...demoBlock(item.demoSource, item.sourcePath));
    else
      lines.push('_No interactive demo for this item._', '');
    lines.push('---', `Source: \`${item.sourcePath}\``);
    return lines.join('\n');
  }

  if (item.signatures.length > 0) {
    lines.push('## Signature', '', fence(item.signatures.join('\n\n')), '');
  }

  if (section === 'overview') {
    if (item.examples.length > 0)
      lines.push('## Examples', '', fence(item.examples[0]!), '');
    lines.push('---', `Source: \`${item.sourcePath}\`${item.hasTests ? ' · has tests' : ''}`);
    return lines.join('\n');
  }

  if (item.typeParams.length > 0) {
    const rows = item.typeParams.map(tp => [
      cell(tp.name),
      cell(tp.constraint ? `\`${tp.constraint}\`` : '—'),
      cell(tp.default ? `\`${tp.default}\`` : '—'),
      cell(tp.description),
    ]);
    lines.push('## Type Parameters', '', table(['Name', 'Constraint', 'Default', 'Description'], rows), '');
  }

  lines.push(...renderParams(item.params));

  if (item.returns) {
    lines.push(
      '## Returns',
      '',
      `\`${inline(item.returns.type)}\`${item.returns.description ? ` — ${inline(item.returns.description)}` : ''}`,
      '',
    );
    if (item.returns.properties && item.returns.properties.length > 0) {
      lines.push(...renderProperties('Returned Properties', item.returns.properties, '###'));
    }
  }

  lines.push(...renderMethods(item.methods));
  lines.push(...renderProperties('Properties', item.properties));

  if (item.examples.length > 0) {
    lines.push('## Examples', '');
    for (const ex of item.examples) lines.push(fence(ex), '');
  }

  if (item.relatedTypes.length > 0) {
    lines.push('## Related Types', '');
    for (const t of item.relatedTypes) {
      lines.push(`### ${t.name}${t.description ? ` — ${inline(t.description)}` : ''}`);
      if (t.signatures.length > 0) lines.push('', fence(t.signatures.join('\n')));
      lines.push(...renderProperties('Properties', t.properties, '####'));
      lines.push('');
    }
  }

  if (item.hasDemo && item.demoSource) {
    lines.push(...demoBlock(item.demoSource, item.sourcePath));
  }

  lines.push('---', `Source: \`${item.sourcePath}\`${item.hasTests ? ' · has tests' : ''}`);
  return lines.join('\n');
}

function renderComponentPart(part: ComponentPartMeta): string[] {
  const out: string[] = [`### ${part.name}${part.role ? ` _(${part.role})_` : ''}`];
  if (part.description) out.push('', inline(part.description), '');
  out.push(...renderProperties('Props', part.props, '####'));

  if (part.emits.length > 0) {
    const rows = part.emits.map(e => [cell(e.name), cell(`\`${e.payload}\``), cell(e.description)]);
    out.push('#### Emits', '', table(['Event', 'Payload', 'Description'], rows), '');
  }

  if (part.exposes && part.exposes.length > 0) {
    const rows = part.exposes.map(x => [cell(x.name), cell(`\`${x.type}\``), cell(x.description)]);
    out.push('#### Exposes (template ref)', '', table(['Name', 'Type', 'Description'], rows), '');
  }
  return out;
}

function renderComponentComposable(fn: ComponentComposableMeta): string[] {
  const out: string[] = [`### ${fn.name}`];
  if (fn.description) out.push('', inline(fn.description), '');
  if (fn.signature) out.push(fence(fn.signature, 'ts'), '');

  if (fn.parts.length > 0) {
    const rows = fn.parts.map(pt => [
      cell(`\`parts.${pt.name}\``),
      cell(pt.hasRef ? `\`v-bind="parts.${pt.name}" :ref="parts.${pt.name}.ref"\`` : `\`v-bind="parts.${pt.name}"\``),
      cell(pt.description),
    ]);
    out.push('#### Parts (`return.parts`)', '', table(['Part', 'Template binding', 'Description'], rows), '');
  }

  out.push(...renderProperties('Options', fn.options, '####'));
  if (fn.params.length > 0) {
    const rows = fn.params.map(p => [cell(paramName(p)), cell(`\`${p.type}\``), cell(p.description)]);
    out.push('#### Parameters', '', table(['Parameter', 'Type', 'Description'], rows), '');
  }
  out.push(...renderProperties('Returns', fn.returns, '####'));

  if (fn.examples.length > 0) {
    out.push('#### Example', '');
    for (const ex of fn.examples)
      out.push(fence(ex, ex.trim().startsWith('<') ? 'vue' : 'ts'), '');
  }

  return out;
}

function renderComponent(pkg: PackageMeta, component: ComponentMeta, section: DocDetailSection = 'full'): string {
  const sub = component.entryPoint.replace(/^\.\/?/, '');
  const sfcPath = sub ? `${pkg.name}/${sub}` : pkg.name;
  const vaporPath = sub ? `${pkg.name}/vapor/${sub}` : `${pkg.name}/vapor`;
  const partNames = component.parts.map(p => p.name);
  const composableNames = (component.composables ?? []).map(c => c.name);

  const lines: string[] = [
    `# ${component.name}`,
    '',
    `_component · ${pkg.name}${component.category ? ` · ${component.category}` : ''}${component.vapor ? ' · Vue 3.6 Vapor ready' : ''} · \`${component.entryPoint}\`_`,
    '',
  ];
  if (component.description) lines.push(inline(component.description), '');

  // Copy-ready import paths (SFC, Vapor, and Headless L2 composables)
  const importLines: string[] = [];
  if (partNames.length > 0) {
    importLines.push(`// SFC parts (VDOM)`);
    importLines.push(`import { ${partNames.join(', ')} } from '${sfcPath}';`);
  }
  if (component.vapor && partNames.length > 0) {
    importLines.push(`// Vue 3.6 Vapor parts`);
    importLines.push(`import { ${partNames.join(', ')} } from '${vaporPath}';`);
  }
  if (composableNames.length > 0) {
    importLines.push(`// Headless L2 composables (VDOM + Vapor)`);
    importLines.push(`import { ${composableNames.join(', ')} } from '${sfcPath}';`);
  }
  if (importLines.length > 0) {
    lines.push('## Imports', '', fence(importLines.join('\n'), 'ts'), '');
  }

  if (section === 'overview') {
    if (partNames.length > 0) lines.push(`**Parts (${partNames.length})**: ${partNames.map(n => `\`${n}\``).join(', ')}`, '');
    if (composableNames.length > 0) lines.push(`**Composables (${composableNames.length})**: ${composableNames.map(n => `\`${n}\``).join(', ')}`, '');
    lines.push('---', `Source: \`${component.sourcePath}\` · Call \`get_doc("${pkg.slug}", "${component.slug}", { section: "parts" | "composables" | "demo" | "full" })\` for details.`);
    return lines.join('\n');
  }

  if (section === 'full' || section === 'parts') {
    if (component.parts.length > 0) {
      lines.push('## Component Parts', '');
      for (const part of component.parts) lines.push(...renderComponentPart(part));
    }
  }

  if ((section === 'full' || section === 'composables') && component.composables && component.composables.length > 0) {
    lines.push('## Headless Composables (L2)', '');
    for (const fn of component.composables) lines.push(...renderComponentComposable(fn));
  }

  if ((section === 'full' || section === 'demo') && component.hasDemo && component.demoSource) {
    lines.push(...demoBlock(component.demoSource, component.sourcePath));
  }
  else if (section === 'demo') {
    lines.push('_No interactive demo for this component._', '');
  }

  lines.push('---', `Source: \`${component.sourcePath}\``);
  return lines.join('\n');
}

function renderGuide(pkg: PackageMeta, section: GuideSection): string {
  return [`# ${section.title}`, '', `_guide · ${pkg.name}_`, '', section.markdown.trim()].join('\n');
}

function renderDocSection(pkg: PackageMeta, section: DocSection): string {
  const body = section.markdown?.trim()
    || (section.summary ? section.summary : `Interactive documentation page for **${section.title}** in \`${pkg.name}\`.`);
  return [
    `# ${section.title}`,
    '',
    `_guide · ${pkg.name} · \`${section.sourcePath}\`_`,
    '',
    body,
    '',
    '---',
    `Source: \`${section.sourcePath}\``,
  ].join('\n');
}

/** Render any documented leaf to full (or section-scoped) Markdown. */
export function renderDocEntry(entry: DocEntry, section: DocDetailSection = 'full'): string {
  if (entry.kind === 'api') return renderApiItem(entry.pkg, entry.item, section);
  if (entry.kind === 'components') return renderComponent(entry.pkg, entry.component, section);
  if (entry.kind === 'doc') return renderDocSection(entry.pkg, entry.section);
  return renderGuide(entry.pkg, entry.section);
}

// ── Search & task recommendation renderers ───────────────────────────────────

export function renderSearchResults(hits: SearchHit[], query: string, suggestions?: string[]): string {
  if (hits.length === 0) {
    const lines = [`No documentation matches "${query}".`];
    if (suggestions && suggestions.length > 0)
      lines.push('', `Try one of: ${suggestions.join(', ')}`);
    lines.push('', 'Tip: try `recommend_for_task` with a plain-English description of what you are building, or `list_packages` to see every package.');
    return lines.join('\n');
  }

  const lines: string[] = [`Found ${hits.length} result${hits.length === 1 ? '' : 's'} for "${query}":`, ''];
  for (const hit of hits) {
    const tags = [
      hit.badge,
      hit.category,
      hit.vapor ? 'vapor' : '',
      hit.matchedVia ? `matched via ${hit.matchedVia}` : '',
      hit.partial ? 'partial' : '',
    ].filter(Boolean);
    lines.push(
      `- **${hit.name}** · \`${hit.packageSlug}/${hit.slug}\` · _${tags.join(' · ')}_${
        hit.description ? `\n  ${inline(hit.description)}` : ''}${
        hit.importHint ? `\n  \`${hit.importHint}\`` : ''}`,
    );
  }
  lines.push(
    '',
    'Fetch details with `get_doc(package, name)` or batch-fetch several at once with `get_docs(["package/slug", ...])`.',
  );
  return lines.join('\n');
}

export function renderTaskRecommendations(groups: TaskRecommendationGroup[], task: string): string {
  if (groups.length === 0) {
    return [
      `No direct matches found for task: "${task}".`,
      '',
      'Call `list_packages` to inspect all 13 packages or search with simpler domain keywords (e.g. "dialog", "form", "carousel", "storage", "editor").',
    ].join('\n');
  }

  const refs: string[] = [];
  const lines: string[] = [`# Recommended tools for: "${inline(task)}"`, ''];

  for (const group of groups) {
    lines.push(`## ${group.packageName} (\`${group.packageSlug}\`)`);
    if (group.role) lines.push(`_${group.role}_`);
    lines.push('');
    for (const hit of group.hits) {
      const ref = `${hit.packageSlug}/${hit.slug}`;
      if (refs.length < 6) refs.push(ref);
      const extras = [hit.badge, hit.vapor ? 'vapor' : '', hit.matchedVia ? `via ${hit.matchedVia}` : ''].filter(Boolean).join(' · ');
      lines.push(
        `- **${hit.name}** (\`${ref}\`) _${extras}_${
          hit.description ? ` — ${inline(hit.description)}` : ''}${
          hit.importHint ? `\n  \`${hit.importHint}\`` : ''}`,
      );
    }
    lines.push('');
  }

  if (refs.length > 0) {
    lines.push(
      '---',
      `Next step — read the top entries in one call:`,
      fence(`get_docs({ refs: ${JSON.stringify(refs)} })`, 'json'),
    );
  }

  return lines.join('\n');
}

// ── llms.txt renderer (llmstxt.org format) ───────────────────────────────────

export function renderLlmsTxt(metadata: DocsMetadata, origin = DEFAULT_DOCS_ORIGIN): string {
  const prefix = normalizeSiteOrigin(origin);
  const lines: string[] = [
    '# @robonen/tools',
    '',
    '> Monorepo of headless Vue 3 & Vapor UI primitives, Vue composables, a CRDT-backed rich-text editor, a formal Vue verification framework, and zero-dependency TypeScript core packages.',
    '',
    '## AI & MCP Access',
    '',
    `- MCP Streamable HTTP endpoint: \`${prefix}/mcp\``,
    `- MCP Setup & Interactive Playground: ${prefix}/get-started/mcp`,
    '- Recommended MCP workflow: `recommend_for_task(task)` → `get_docs(refs)` (or `search_docs` → `get_doc`).',
    '- Any documentation page is available as raw Markdown at `/md/<package>/<slug>` (and package overviews at `/md/<package>`).',
    '',
  ];

  for (const { label, packages } of groupPackages(metadata)) {
    lines.push(`## ${label}`, '');
    for (const pkg of packages) {
      const count = countEntries(pkg);
      const noun = pkg.kind === 'api' ? 'items' : pkg.kind === 'components' ? 'components' : 'sections';
      const role = PACKAGE_ROLES[pkg.slug] ?? pkg.description;
      lines.push(`- [${pkg.name}](${prefix}/md/${pkg.slug}) (\`${pkg.slug}\`, v${pkg.version}, ${count} ${noun}): ${inline(role)}`);

      // Highlight key guide pages under each package
      for (const guide of (pkg.docs ?? []).filter(d => !d.isIntro)) {
        lines.push(`  - [${guide.title}](${prefix}/md/${pkg.slug}/${guide.slug})${guide.summary ? `: ${inline(guide.summary)}` : ''}`);
      }
    }
    lines.push('');
  }

  return lines.join('\n');
}
