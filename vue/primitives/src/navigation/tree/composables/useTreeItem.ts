import type { UseVirtualListOptions } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { FlatItem } from './flatten';
import type { UseTreeReturn } from './useTree';
import { useVirtualList } from '@robonen/vue';
import { computed, onScopeDispose, toValue, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export const TREE_SELECT_EVENT = 'tree.select';
export const TREE_TOGGLE_EVENT = 'tree.toggle';

export interface TreeItemSelectEventDetail<T = unknown> {
  originalEvent: Event;
  value: T;
  isExpanded: boolean;
  isSelected: boolean;
}

export type TreeItemSelectEvent<T = unknown> = CustomEvent<TreeItemSelectEventDetail<T>>;
export type TreeItemToggleEvent<T = unknown> = CustomEvent<TreeItemSelectEventDetail<T>>;

export interface UseTreeItemOptions<T = unknown> {
  /** The tree root (`useTree`). */
  tree: UseTreeReturn<T>;
  /** Flattened node descriptor produced by `tree.flatItems`. */
  item: MaybeRefOrGetter<FlatItem<T>>;
  /** Disable this item independently of the root. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Cancelable callback fired before selection commits (`event.preventDefault()` blocks change). */
  onSelect?: (event: TreeItemSelectEvent<T>) => void;
  /** Cancelable callback fired before expand/collapse commits (`event.preventDefault()` blocks change). */
  onToggle?: (event: TreeItemToggleEvent<T>) => void;
}

/**
 * Individual tree node (`role="treeitem"`): participates in the single-tabstop
 * roving focus group, stamps `aria-level` / `aria-setsize` / `aria-posinset` /
 * `aria-selected` / `aria-expanded`, dispatches cancelable `tree.select` and
 * `tree.toggle` `CustomEvent`s, and exposes imperative `handleSelect` /
 * `handleToggle` helpers for custom sub-controls (chevrons, checkboxes).
 */
export function useTreeItem<T = unknown>(options: UseTreeItemOptions<T>) {
  const { tree } = options;
  const element = useElement<HTMLElement>();

  const flatItem = computed(() => toValue(options.item));
  const localDisabled = computed(() => toValue(options.disabled) === true);
  const isDisabled = computed(() =>
    tree.disabled.value || localDisabled.value || tree.isDataDisabled(flatItem.value.value));
  const isExpanded = computed(() => flatItem.value.hasChildren && tree.isExpanded(flatItem.value.key));
  const isSelected = computed(() => tree.isSelected(flatItem.value.key));
  const isIndeterminate = computed(() => tree.isIndeterminate(flatItem.value));
  const isTabStop = computed(() => !isDisabled.value && tree.currentTabStopKey.value === flatItem.value.key);

  function dispatchSelect(originalEvent: Event): boolean {
    const selectEvent: TreeItemSelectEvent<T> = new CustomEvent(TREE_SELECT_EVENT, {
      bubbles: false,
      cancelable: true,
      detail: {
        originalEvent,
        value: flatItem.value.value,
        isExpanded: isExpanded.value,
        isSelected: isSelected.value,
      },
    });
    options.onSelect?.(selectEvent);
    if (selectEvent.defaultPrevented)
      return false;
    element.el.value?.dispatchEvent(selectEvent);
    return !selectEvent.defaultPrevented;
  }

  function dispatchToggle(originalEvent: Event): boolean {
    const toggleEvent: TreeItemToggleEvent<T> = new CustomEvent(TREE_TOGGLE_EVENT, {
      bubbles: false,
      cancelable: true,
      detail: {
        originalEvent,
        value: flatItem.value.value,
        isExpanded: isExpanded.value,
        isSelected: isSelected.value,
      },
    });
    options.onToggle?.(toggleEvent);
    if (toggleEvent.defaultPrevented)
      return false;
    element.el.value?.dispatchEvent(toggleEvent);
    return !toggleEvent.defaultPrevented;
  }

  function runSelect(originalEvent: Event): void {
    if (isDisabled.value)
      return;
    if (dispatchSelect(originalEvent)) {
      tree.select(flatItem.value.value, {
        reason: originalEvent instanceof KeyboardEvent ? 'keyboard' : 'select',
        source: 'user',
        event: originalEvent,
      });
    }
  }

  function runToggle(originalEvent: Event): void {
    if (isDisabled.value || !flatItem.value.hasChildren)
      return;
    if (dispatchToggle(originalEvent)) {
      tree.toggleExpanded(flatItem.value.value, {
        reason: originalEvent instanceof KeyboardEvent ? 'keyboard' : 'toggle',
        source: 'user',
        event: originalEvent,
      });
    }
  }

  function handleSelect(): void {
    runSelect(new Event('select'));
  }

  function handleToggle(): void {
    runToggle(new Event('toggle'));
  }

  watch(
    () => flatItem.value.key,
    (key, _prev, onCleanup) => {
      onCleanup(tree.registerItem({
        key,
        element: () => element.el.value,
        disabled: () => localDisabled.value,
        text: () => element.el.value?.dataset['textValue'] ?? element.el.value?.textContent?.trim() ?? '',
        triggerSelect: runSelect,
        triggerToggle: runToggle,
      }));
    },
    { immediate: true, flush: 'sync' },
  );

  function onClick(event: MouseEvent): void {
    if (isDisabled.value || event.defaultPrevented)
      return;
    event.stopPropagation();
    const fi = flatItem.value;
    if (event.shiftKey && tree.multiple.value && tree.selectionBehavior.value === 'replace') {
      if (dispatchSelect(event))
        tree.selectRangeTo(fi.key, { reason: 'range', source: 'user', event });
      return;
    }
    runSelect(event);
    if (fi.hasChildren)
      runToggle(event);
  }

  function onKeydown(event: KeyboardEvent): void {
    tree.onItemKeyDown(event, flatItem.value);
  }

  function onFocus(): void {
    if (!isDisabled.value)
      tree.setTabStop(flatItem.value.key);
  }

  const item = definePart(() => {
    const fi = flatItem.value;
    const off = isDisabled.value;
    const exp = isExpanded.value;
    const sel = isSelected.value;
    const ind = isIndeterminate.value;

    return {
      role: 'treeitem' as const,
      tabindex: isTabStop.value ? 0 : -1,
      'aria-level': fi.level,
      'aria-setsize': fi.setSize,
      'aria-posinset': fi.posInSet,
      'aria-selected': sel,
      'aria-expanded': fi.hasChildren ? exp : undefined,
      'aria-disabled': off || undefined,
      'data-state': fi.hasChildren ? (exp ? 'open' : 'closed') : undefined,
      'data-selected': sel ? '' : undefined,
      'data-expanded': exp ? '' : undefined,
      'data-indeterminate': ind ? '' : undefined,
      'data-disabled': off ? '' : undefined,
      'data-level': fi.level,
      'data-indent': fi.level,
      'data-key': fi.key,
      'data-primitives-tree-item': '',
      onClick,
      onKeydown,
      onFocus,
    };
  }, element.setRef);

  return {
    item: flatItem,
    isExpanded,
    isSelected,
    isIndeterminate,
    isDisabled,
    handleSelect,
    handleToggle,
    element: element.el,
    parts: { item },
  };
}

export type UseTreeItemReturn<T = unknown> = ReturnType<typeof useTreeItem<T>>;

export interface UseTreeVirtualizerOptions<T = unknown> {
  /** The tree root (`useTree`), whose element acts as the scroll viewport. */
  tree: UseTreeReturn<T>;
  /** Estimated row height in pixels (number or `(item, index) => number`). @default 32 */
  estimateSize?: UseVirtualListOptions<FlatItem<T>>['estimateSize'];
  /** Extra rows rendered above and below the scroll viewport. @default 5 */
  overscan?: number;
  /** Assumed container height before measurement (also used for SSR window). @default 240 */
  initialContainerSize?: number;
  /** Extract searchable text for off-screen typeahead when `getLabel` is not set on `TreeRoot`. */
  textContent?: (item: FlatItem<T>) => string;
}

/**
 * Virtualized list adapter for `TreeRoot` powered by `@robonen/vue`'s
 * Fenwick-tree `useVirtualList`: mounts only the visible window of
 * `tree.flatItems` with dynamic `ResizeObserver` height measurement while
 * keeping `ArrowUp`/`ArrowDown`/`Home`/`End`/`PageUp`/`PageDown`/`ArrowLeft`
 * (jump to off-screen parent) and typeahead functional across the full tree.
 */
export function useTreeVirtualizer<T = unknown>(options: UseTreeVirtualizerOptions<T>) {
  const { tree } = options;

  const virtual = useVirtualList(tree.flatItems, {
    scrollElement: () => tree.element.value,
    estimateSize: options.estimateSize ?? 32,
    overscan: options.overscan ?? 5,
    initialContainerSize: options.initialContainerSize ?? 240,
    getItemKey: item => item.key,
  });

  tree.setVirtualAdapter({
    scrollToIndex: idx => virtual.scrollTo(idx, { align: 'auto' }),
    textContent: options.textContent,
  });

  onScopeDispose(() => {
    tree.setVirtualAdapter(null);
  });

  const wrapper = definePart(() => ({
    role: 'presentation' as const,
    'data-primitives-tree-virtualizer': '',
    style: virtual.wrapperProps.value.style,
  }));

  return {
    virtualItems: virtual.list,
    totalSize: virtual.totalSize,
    range: virtual.range,
    scrollTo: virtual.scrollTo,
    parts: { wrapper },
  };
}

export type UseTreeVirtualizerReturn<T = unknown> = ReturnType<typeof useTreeVirtualizer<T>>;
