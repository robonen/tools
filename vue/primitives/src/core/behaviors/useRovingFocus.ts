import type { Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { PartRef } from '../parts';
import type { RovingAction, RovingOrientation } from './rovingStep';
import { byDocumentOrder as compareNodes } from '@robonen/platform/browsers';
import { useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, shallowReactive, shallowRef, toValue } from 'vue';
import { useElement } from '../parts';
import { resolveRovingStep } from './rovingStep';

export type { RovingAction, RovingOrientation };
export { resolveRovingStep };

export interface UseRovingFocusOptions<Key = unknown> {
  /** Which arrow keys move focus. @default 'both' */
  orientation?: MaybeRefOrGetter<RovingOrientation | undefined>;
  /** Reading direction: in `rtl`, left and right swap. @default 'ltr' */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** Wrap from the last item to the first and back. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** No navigation at all. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * The item that holds the tab stop while focus is outside the group, like
   * the selected tab. Without it (or when it is disabled), the last focused
   * item does, then the first enabled one.
   */
  preferred?: MaybeRefOrGetter<Key | undefined>;
  /** Key bindings on top of the arrows, Home/End and PageUp/PageDown; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  /** Called after keyboard navigation moved focus to an item. */
  onNavigate?: (key: Key, event: KeyboardEvent) => void;
}

export interface RovingItemOptions<Key> {
  /** The item's identity, like a tab's value. */
  key: () => Key;
  /** A disabled item is skipped and never holds the tab stop. */
  disabled?: () => boolean;
}

interface Item<Key> {
  key: () => Key;
  disabled: () => boolean;
  el: () => HTMLElement | null;
}

const DEFAULT_KEYMAP: Keymap<RovingAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  Home: 'first',
  End: 'last',
  PageUp: 'first',
  PageDown: 'last',
};

/** Sorts items by their elements' position in the page; unbound ones keep their order at the end. */
function byDocumentOrder<Key>(a: Item<Key>, b: Item<Key>): number {
  const elA = a.el();
  const elB = b.el();

  if (!elA || !elB)
    return elA ? -1 : (elB ? 1 : 0);

  return compareNodes(elA, elB);
}

/**
 * Roving tab stop over a group of items (WAI-ARIA "roving tabindex"): one item
 * is in the tab order, arrow keys move focus between the enabled ones in page
 * order, Home/End and PageUp/PageDown jump to the ends. Each item calls
 * `item({ key })` and binds what it returns: `tabindex`, the `onKeydown`,
 * `onFocus` and `onBlur` handlers, and `ref`.
 *
 * @example
 * const roving = useRovingFocus({ orientation: 'horizontal', preferred: selected });
 * const tab = roving.item({ key: () => props.value });
 * // <button :tabindex="tab.tabindex.value" @keydown="tab.onKeydown" @focus="tab.onFocus" @blur="tab.onBlur" :ref="tab.ref">
 */
export function useRovingFocus<Key = unknown>(options: UseRovingFocusOptions<Key> = {}) {
  const items = shallowReactive(new Set<Item<Key>>());
  /** The focused item while focus is inside the group. */
  const focused = shallowRef<Key>();

  const { resolve } = useKeymap<RovingAction>(DEFAULT_KEYMAP, () => toValue(options.keymap));

  const enabled = (): Array<Item<Key>> => {
    const out: Array<Item<Key>> = [];
    for (const entry of items) {
      if (!entry.disabled())
        out.push(entry);
    }
    return out.sort(byDocumentOrder);
  };

  const findEnabled = (key: Key | undefined): Item<Key> | undefined => {
    if (key === undefined)
      return undefined;
    for (const entry of items) {
      if (!entry.disabled() && Object.is(entry.key(), key))
        return entry;
    }
    return undefined;
  };

  // Registration order, not page order: sorting every item by `compareDocumentPosition`
  // inside `tabStop` subscribed to every item's element ref and made mounting/unmounting
  // large groups quadratic in DOM reads (while SSR has no elements and already used registration order).
  const firstEnabled = () => {
    for (const entry of items) {
      if (!entry.disabled())
        return entry;
    }
    return undefined;
  };

  /** The key of the item in the tab order. */
  const tabStop = computed<Key | undefined>(() => {
    const current = findEnabled(focused.value) ?? findEnabled(toValue(options.preferred)) ?? firstEnabled();
    return current?.key();
  });

  const stepOf = (action: RovingAction) =>
    resolveRovingStep(action, toValue(options.orientation) ?? 'both', toValue(options.dir) ?? 'ltr');

  function focusItem(item: Item<Key> | undefined): Key | undefined {
    const el = item?.el();

    if (!item || !el)
      return undefined;

    el.focus();
    return item.key();
  }

  /** Moves focus from `from` (or the tab stop) by a step. Returns the key focused. */
  function move(step: -1 | 1 | 'first' | 'last', from?: Key): Key | undefined {
    const list = enabled();

    if (list.length === 0)
      return undefined;

    if (step === 'first')
      return focusItem(list[0]);

    if (step === 'last')
      return focusItem(list.at(-1));

    const origin = from ?? tabStop.value;
    const index = list.findIndex(item => Object.is(item.key(), origin));
    let next = index === -1 ? (step === 1 ? 0 : list.length - 1) : index + step;

    if (next < 0 || next >= list.length) {
      if (toValue(options.loop) === false)
        return undefined;

      next = (next + list.length) % list.length;
    }

    return focusItem(list[next]);
  }

  /** Registers an item. Bind its `tabindex`, handlers and `ref`; it unregisters with the calling scope. */
  function item(itemOptions: RovingItemOptions<Key>) {
    const element = useElement<HTMLElement>();
    const entry: Item<Key> = {
      key: itemOptions.key,
      disabled: () => itemOptions.disabled?.() === true,
      el: () => element.el.value,
    };

    items.add(entry);
    onScopeDispose(() => {
      items.delete(entry);
    });

    const isTabStop = computed(() => Object.is(tabStop.value, entry.key()));

    return {
      /** `0` for the item in the tab order, `-1` for the others. */
      tabindex: computed(() => (isTabStop.value ? 0 : -1)),
      isTabStop,
      onKeydown: (event: KeyboardEvent): boolean => {
        if (toValue(options.disabled) === true)
          return false;

        const action = resolve(event);
        const step = action && stepOf(action);

        if (step === undefined)
          return false;

        event.preventDefault();
        const key = move(step, entry.key());

        if (key !== undefined)
          options.onNavigate?.(key, event);

        return true;
      },
      onFocus: () => {
        focused.value = entry.key();
      },
      onBlur: (event: FocusEvent) => {
        const next = event.relatedTarget;
        if (!(next instanceof Node)) {
          focused.value = undefined;
          return;
        }
        // Leaving the group: the tab stop goes back to the preferred item.
        for (const other of items) {
          if (other.el()?.contains(next))
            return;
        }
        focused.value = undefined;
      },
      ref: element.setRef as PartRef,
      element: element.el,
    };
  }

  /** Every item in page order: its key, element and whether it is disabled. */
  const entries = () => [...items].sort(byDocumentOrder).map(entry => ({ key: entry.key(), element: entry.el(), disabled: entry.disabled() }));

  return {
    tabStop,
    item,
    entries,
    /** Moves focus by a step from the tab stop. Returns the key focused. */
    move,
  };
}

export type UseRovingFocusReturn<Key = unknown> = ReturnType<typeof useRovingFocus<Key>>;
export type RovingItem = ReturnType<UseRovingFocusReturn['item']>;
