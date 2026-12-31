import metadata from '#docs/metadata';
import type {
  CategoryMeta,
  ComponentMeta,
  DocSection,
  DocsMetadata,
  GuideSection,
  ItemMeta,
  PackageGroup,
  PackageMeta,
} from '../../modules/extractor/types';
import {
  GROUP_LABELS,
  GROUP_ORDER,
  PACKAGE_ROLES,
  buildLeaves,
  countEntries as countPackageEntries,
  search as searchLeaves,
} from '../../modules/mcp/docs-index';
import type { Leaf } from '../../modules/mcp/docs-index';

/** A unified, normalised entry for any documented leaf, regardless of kind. */
export type DocEntry =
  | { kind: 'api'; pkg: PackageMeta; category: CategoryMeta; item: ItemMeta }
  | { kind: 'components'; pkg: PackageMeta; component: ComponentMeta }
  | { kind: 'guide'; pkg: PackageMeta; section: GuideSection }
  | { kind: 'doc'; pkg: PackageMeta; section: DocSection };

export interface SearchResult {
  to: string;
  pkg?: PackageMeta;
  slug: string;
  name: string;
  description: string;
  /** Display kind for the badge */
  badge: string;
  /** Optional category/group subtitle */
  category?: string;
  /** When matched via a sub-symbol like `DialogRoot` or `useSwitch`. */
  matchedVia?: string;
  vapor?: boolean;
}

export interface AdjacentLink {
  to: string;
  title: string;
  category?: string;
}

/** Display order for component categories (unlisted categories sort last, A–Z). */
const COMPONENT_CATEGORY_ORDER: string[] = [
  'Forms',
  'Selection',
  'Color',
  'Overlays',
  'Menus',
  'Disclosure',
  'Navigation',
  'Display',
  'Feedback',
  'Canvas & editors',
  'Utilities',
  'Other',
];

/** A category bucket of components, for grouped rendering. */
export interface ComponentGroup {
  name: string;
  components: ComponentMeta[];
}

// Build the shared MCP/UI leaf index once per app lifecycle.
const data = metadata as unknown as DocsMetadata;
const leaves: Leaf[] = buildLeaves(data);
const pkgBySlug = new Map(data.packages.map(p => [p.slug, p]));

export function useDocs() {
  function getPackages(): PackageMeta[] {
    return data.packages;
  }

  /** Packages grouped & ordered for sidebar / landing (Vue first, then Core, Configs, Infra). */
  function getGroupedPackages(): Array<{ group: PackageGroup; label: string; packages: PackageMeta[] }> {
    return GROUP_ORDER
      .map(group => ({
        group,
        label: GROUP_LABELS[group],
        packages: data.packages.filter(p => p.group === group),
      }))
      .filter(g => g.packages.length > 0);
  }

  function getPackage(slug: string): PackageMeta | undefined {
    return pkgBySlug.get(slug);
  }

  function getPackageRole(slug: string): string {
    return PACKAGE_ROLES[slug] ?? pkgBySlug.get(slug)?.description ?? '';
  }

  function countEntries(pkg: PackageMeta): number {
    return countPackageEntries(pkg);
  }

  function getIntro(pkg: PackageMeta): DocSection | undefined {
    return pkg.docs.find(s => s.isIntro);
  }

  function getDocSections(pkg: PackageMeta): DocSection[] {
    return pkg.docs.filter(s => !s.isIntro);
  }

  function getComponentGroups(pkg: PackageMeta): ComponentGroup[] {
    if (pkg.kind !== 'components') return [];
    const buckets = new Map<string, ComponentMeta[]>();
    for (const c of pkg.components) {
      const cat = c.category || 'Other';
      const list = buckets.get(cat);
      if (list) list.push(c);
      else buckets.set(cat, [c]);
    }
    const rank = (name: string) => {
      const i = COMPONENT_CATEGORY_ORDER.indexOf(name);
      return i === -1 ? COMPONENT_CATEGORY_ORDER.length : i;
    };
    return [...buckets.entries()]
      .map(([name, components]) => ({ name, components }))
      .sort((a, b) => rank(a.name) - rank(b.name) || a.name.localeCompare(b.name));
  }

  /** Resolve any `/:package/:slug` route to a normalised entry. */
  function resolveEntry(packageSlug: string, slug: string): DocEntry | undefined {
    const pkg = getPackage(packageSlug);
    if (!pkg) return undefined;

    const docSection = pkg.docs.find(s => !s.isIntro && s.slug === slug);
    if (docSection) return { kind: 'doc', pkg, section: docSection };

    if (pkg.kind === 'api') {
      for (const category of pkg.categories) {
        const item = category.items.find(i => i.slug === slug);
        if (item) return { kind: 'api', pkg, category, item };
      }
    }
    else if (pkg.kind === 'components') {
      const component = pkg.components.find(c => c.slug === slug);
      if (component) return { kind: 'components', pkg, component };
    }
    else {
      const section = pkg.sections.find(s => s.slug === slug);
      if (section) return { kind: 'guide', pkg, section };
    }

    return undefined;
  }

  function firstEntrySlug(pkg: PackageMeta): string | undefined {
    if (pkg.kind === 'api') return pkg.categories[0]?.items[0]?.slug;
    if (pkg.kind === 'components') return pkg.components[0]?.slug;
    return pkg.sections[0]?.slug;
  }

  function getAdjacentEntries(packageSlug: string, slug: string): { prev: AdjacentLink | null; next: AdjacentLink | null } {
    const pkg = getPackage(packageSlug);
    if (!pkg) return { prev: null, next: null };

    const flat: AdjacentLink[] = [];

    for (const s of getDocSections(pkg)) {
      flat.push({ to: `/${pkg.slug}/${s.slug}`, title: s.title, category: 'Guide' });
    }

    if (pkg.kind === 'api') {
      for (const cat of pkg.categories) {
        for (const item of cat.items) {
          flat.push({ to: `/${pkg.slug}/${item.slug}`, title: item.name, category: cat.name });
        }
      }
    }
    else if (pkg.kind === 'components') {
      for (const group of getComponentGroups(pkg)) {
        for (const c of group.components) {
          flat.push({ to: `/${pkg.slug}/${c.slug}`, title: c.name, category: group.name });
        }
      }
    }
    else {
      for (const s of pkg.sections) {
        flat.push({ to: `/${pkg.slug}/${s.slug}`, title: s.title });
      }
    }

    const target = `/${pkg.slug}/${slug}`;
    const idx = flat.findIndex(item => item.to === target);
    if (idx === -1) return { prev: null, next: null };

    return {
      prev: idx > 0 ? flat[idx - 1]! : null,
      next: idx < flat.length - 1 ? flat[idx + 1]! : null,
    };
  }

  /**
   * Unified search powered by the same synonym-, camelCase-, part- and
   * composable-aware index used by the MCP server, plus built-in site pages
   * like `/get-started/mcp`.
   */
  function search(query: string, packageFilter?: string): SearchResult[] {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const results: SearchResult[] = [];

    if (!packageFilter && ('mcp server llm ai claude cursor antigravity codex llms.txt'.includes(q) || q.includes('mcp') || q.includes('llm'))) {
      results.push({
        to: '/get-started/mcp',
        slug: 'mcp',
        name: 'MCP Server & AI Setup',
        description: 'Connect Antigravity, Claude Code, Codex, Cursor or VS Code to /mcp + live playground',
        badge: 'guide',
        category: 'Get Started',
      });
    }

    const hits = searchLeaves(leaves, query, {
      package: packageFilter || undefined,
      limit: 30,
    });

    for (const hit of hits) {
      const pkg = pkgBySlug.get(hit.packageSlug);
      results.push({
        to: `/${hit.packageSlug}/${hit.slug}`,
        pkg,
        slug: hit.slug,
        name: hit.name,
        description: hit.description,
        badge: hit.badge,
        category: hit.category,
        matchedVia: hit.matchedVia,
        vapor: hit.vapor,
      });
    }

    return results;
  }

  function getTotalItems(): number {
    return data.packages.reduce((sum, pkg) => sum + countPackageEntries(pkg), 0);
  }

  return {
    data,
    getPackages,
    getGroupedPackages,
    getPackage,
    getPackageRole,
    countEntries,
    resolveEntry,
    firstEntrySlug,
    getAdjacentEntries,
    getIntro,
    getDocSections,
    getComponentGroups,
    search,
    getTotalItems,
  };
}
