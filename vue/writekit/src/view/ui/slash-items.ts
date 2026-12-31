import type { Attrs } from '../../model';
import type { Registry } from '../../registry';

/** A slash-menu entry: a block type, optionally with the attrs of one of its variants. */
export interface SlashItem {
  type: string;
  attrs?: Attrs;
  title: string;
  group: string;
  keywords: readonly string[];
  description?: string;
}

interface IndexedSlashItem {
  readonly item: SlashItem;
  readonly searchTitle: string;
  readonly searchKeywords: readonly string[];
}

const blockItemsCache = new WeakMap<Registry, readonly IndexedSlashItem[]>();
const turnIntoCache = new WeakMap<Registry, readonly SlashItem[]>();

function indexedItemsFor(registry: Registry): readonly IndexedSlashItem[] {
  let cached = blockItemsCache.get(registry);
  if (cached)
    return cached;

  const list: IndexedSlashItem[] = [];

  for (const def of registry.listBlocks()) {
    const meta = def.meta;
    if (!meta)
      continue;

    const base: SlashItem = {
      type: def.type,
      title: meta.title,
      group: meta.group ?? 'blocks',
      keywords: meta.keywords ?? [],
      ...(meta.description !== undefined && { description: meta.description }),
    };

    if (!meta.variants?.length) {
      list.push({
        item: base,
        searchTitle: base.title.toLowerCase(),
        searchKeywords: base.keywords.map(k => k.toLowerCase()),
      });
      continue;
    }

    for (const variant of meta.variants) {
      const keywords = [...base.keywords, ...(variant.keywords ?? [])];
      const item: SlashItem = {
        ...base,
        attrs: variant.attrs,
        title: variant.title,
        keywords,
        ...(variant.description !== undefined && { description: variant.description }),
      };
      list.push({
        item,
        searchTitle: item.title.toLowerCase(),
        searchKeywords: keywords.map(k => k.toLowerCase()),
      });
    }
  }

  cached = list;
  blockItemsCache.set(registry, cached);
  return cached;
}

/**
 * Every pickable block, one entry per definition — or one per `meta.variants`
 * entry when the definition declares them (Heading 1/2/3). Also what the
 * gutter's "turn into" menu lists, minus the atoms. Data-driven: any newly
 * registered block with `meta` shows up automatically.
 */
export function listBlockItems(registry: Registry): SlashItem[] {
  return indexedItemsFor(registry).map(entry => entry.item);
}

/** Slash-menu items filtered by `query` against each item's title and keywords. */
export function getSlashItems(registry: Registry, query = ''): SlashItem[] {
  const indexed = indexedItemsFor(registry);
  const q = query.trim().toLowerCase();

  if (!q)
    return indexed.map(entry => entry.item);

  const matched: SlashItem[] = [];
  for (let i = 0; i < indexed.length; i++) {
    const entry = indexed[i]!;
    if (entry.searchTitle.includes(q) || entry.searchKeywords.some(k => k.includes(q)))
      matched.push(entry.item);
  }
  return matched;
}

/** What a text block can be turned into: the text-kind entries, the current one flagged. */
export function getTurnIntoItems(registry: Registry): SlashItem[] {
  let cached = turnIntoCache.get(registry);
  if (!cached) {
    cached = listBlockItems(registry).filter(item => registry.getBlock(item.type)?.spec.content.kind === 'text');
    turnIntoCache.set(registry, cached);
  }
  return cached as SlashItem[];
}
