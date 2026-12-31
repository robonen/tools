import { byDocumentOrder as compareNodes } from '@robonen/platform/browsers';
import { shallowReactive, shallowRef } from 'vue';

export interface CollectionItem<Key, Data = undefined> {
  key: Key;
  element: HTMLElement | null;
  disabled: boolean;
  data: Data;
}

interface Entry<Key, Data> {
  key: () => Key;
  element: () => HTMLElement | null;
  disabled: () => boolean;
  data: () => Data;
}

function byDocumentOrder<Key, Data>(a: Entry<Key, Data>, b: Entry<Key, Data>): number {
  const elA = a.element();
  const elB = b.element();

  if (!elA || !elB)
    return elA ? -1 : (elB ? 1 : 0);

  return compareNodes(elA, elB);
}

/**
 * An ordered set of items registered by child parts (options, tabs, menu
 * items). Items are listed in page order, which survives `v-for` reorders and
 * portals; the order is sorted once and cached until an item joins, leaves
 * or rebinds its element (call `invalidate()` after moving elements yourself).
 * Each item carries a key, its element, whether it is disabled, and data,
 * like the text typeahead matches.
 */
export function useCollection<Key = unknown, Data = undefined>() {
  const entries = shallowReactive(new Set<Entry<Key, Data>>());
  /** Bumped when the page order may have changed. */
  const version = shallowRef(0);
  let cache: Array<Entry<Key, Data>> | undefined;
  let cacheVersion = -1;

  const invalidate = () => {
    version.value++;
  };

  function sorted(): Array<Entry<Key, Data>> {
    // Reading both keeps callers reactive to membership and order changes.
    const size = entries.size;
    const current = version.value;

    if (!cache || cacheVersion !== current || cache.length !== size) {
      cache = [...entries].sort(byDocumentOrder);
      cacheVersion = current;
    }

    return cache;
  }

  /** Every item in page order. */
  function items(): Array<CollectionItem<Key, Data>> {
    return sorted().map(entry => ({ key: entry.key(), element: entry.element(), disabled: entry.disabled(), data: entry.data() }));
  }

  /** The keys of the enabled items, in page order. */
  function enabledKeys(): Key[] {
    const out: Key[] = [];

    for (const entry of sorted()) {
      if (!entry.disabled())
        out.push(entry.key());
    }

    return out;
  }

  function find(key: Key): CollectionItem<Key, Data> | undefined {
    for (const entry of entries) {
      if (Object.is(entry.key(), key))
        return { key: entry.key(), element: entry.element(), disabled: entry.disabled(), data: entry.data() };
    }

    return undefined;
  }

  /**
   * Adds an item. Call `bind(element)` from its ref (the order is refreshed
   * when it changes); the returned `remove` takes it out.
   */
  function add(item: { key: () => Key; disabled?: () => boolean; data?: () => Data }) {
    const element = shallowRef<HTMLElement | null>(null);
    const entry: Entry<Key, Data> = {
      key: item.key,
      element: () => element.value,
      disabled: () => item.disabled?.() === true,
      data: item.data ?? (() => undefined as Data),
    };

    entries.add(entry);
    invalidate();

    return {
      element,
      bind: (el: HTMLElement | null) => {
        if (element.value !== el) {
          element.value = el;
          invalidate();
        }
      },
      remove: () => {
        entries.delete(entry);
        invalidate();
      },
    };
  }

  return { add, items, enabledKeys, find, invalidate };
}

export type UseCollectionReturn<Key = unknown, Data = undefined> = ReturnType<typeof useCollection<Key, Data>>;
