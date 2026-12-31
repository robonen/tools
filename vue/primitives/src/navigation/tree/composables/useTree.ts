import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { Direction } from '../../../utilities/config-provider';
import type { TreeSelectionBehavior } from './context';
import type { FlatItem } from './flatten';
import { shallowEqualArray, shallowEqualSet, toArray } from '@robonen/stdlib';
import { useControllable, useKeymap } from '@robonen/vue';
import { computed, isReadonly, isRef, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useTypeahead } from '../../../core/behaviors/useTypeahead';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { collectDescendantKeys, flattenAll, flattenVisible, keysBetween } from './flatten';

export type TreeSelectChangeReason = 'select' | 'keyboard' | 'range' | 'clear' | 'programmatic';
export type TreeExpandChangeReason = 'toggle' | 'expand' | 'collapse' | 'keyboard' | 'programmatic';
export type TreeNavAction = 'next' | 'prev' | 'first' | 'last' | 'pageUp' | 'pageDown' | 'expandSiblings';

export interface RegisteredTreeItem {
  key: string;
  element: () => HTMLElement | null;
  disabled: () => boolean;
  text: () => string;
  triggerSelect?: (event: Event) => void;
  triggerToggle?: (event: Event) => void;
}

export interface TreeVirtualAdapter<T = unknown> {
  scrollToIndex: (index: number) => void;
  textContent?: (item: FlatItem<T>) => string;
}

export interface TreeItemBindingsOptions {
  /** Disable this item independently of the root. @default false */
  disabled?: boolean;
}

export interface UseTreeOptions<T = unknown> {
  /** Nested or flat root items; children are resolved via `getChildren`. */
  items: MaybeRefOrGetter<readonly T[]>;
  /** Extract a unique string key from an item. */
  getKey: (item: T) => string;
  /** Return children of an item, or `undefined`/`null` for leaf nodes. */
  getChildren?: (item: T) => readonly T[] | undefined | null;
  /** Extract searchable text label for typeahead and the agent bridge. */
  getLabel?: (item: T) => string;
  /** Predicate marking an item as disabled in data (also honored for off-screen virtual items). */
  getDisabled?: (item: T) => boolean;
  /** Controlled selected key (`string | undefined`) or keys (`string[]` when `multiple` is true). */
  modelValue?: MaybeRefOrGetter<string | string[] | undefined>;
  /** Initial uncontrolled selected key(s). */
  defaultValue?: string | string[];
  /** Controlled expanded node keys (`v-model:expanded`). */
  expanded?: MaybeRefOrGetter<readonly string[] | undefined>;
  /** Initial uncontrolled expanded node keys. @default [] */
  defaultExpanded?: readonly string[];
  /** Allow selecting multiple items (`modelValue` becomes `string[]`). @default false */
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** `'toggle'` flips item membership; `'replace'` resets selection and enables Shift+Arrow/Click ranges. @default 'toggle' */
  selectionBehavior?: MaybeRefOrGetter<TreeSelectionBehavior | undefined>;
  /** Cascade parent selection/deselection down to all descendants (requires `multiple`). @default false */
  propagateSelect?: MaybeRefOrGetter<boolean | undefined>;
  /** Bubble selection up to parent when all descendants are selected (requires `multiple`). @default false */
  bubbleSelect?: MaybeRefOrGetter<boolean | undefined>;
  /** Wrap `ArrowUp`/`ArrowDown` navigation at list boundaries. @default false */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable the entire tree. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Reading direction (`'ltr'` or `'rtl'`), falling back to `ConfigProvider`. */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Custom navigation key bindings (`null` unbinds a default key). */
  keymap?: MaybeRefOrGetter<Keymap<TreeNavAction> | undefined>;
  onBeforeChange?: (value: string | string[] | undefined, details: ChangeDetails<TreeSelectChangeReason>) => void;
  onChange?: (value: string | string[] | undefined, details: ChangeDetails<TreeSelectChangeReason>) => void;
  onBeforeExpandedChange?: (expanded: string[], details: ChangeDetails<TreeExpandChangeReason>) => void;
  onExpandedChange?: (expanded: string[], details: ChangeDetails<TreeExpandChangeReason>) => void;
}

const DEFAULT_TREE_KEYMAP: Keymap<TreeNavAction> = {
  ArrowDown: 'next',
  'Shift+ArrowDown': 'next',
  ArrowUp: 'prev',
  'Shift+ArrowUp': 'prev',
  Home: 'first',
  'Shift+Home': 'first',
  PageUp: 'pageUp',
  'Shift+PageUp': 'pageUp',
  End: 'last',
  'Shift+End': 'last',
  PageDown: 'pageDown',
  'Shift+PageDown': 'pageDown',
  '*': 'expandSiblings',
  'Shift+*': 'expandSiblings',
};

function defaultGetChildren<T>(item: T): readonly T[] | undefined | null {
  if (item && typeof item === 'object' && 'children' in item) {
    const ch = (item as { children?: unknown }).children;
    if (Array.isArray(ch))
      return ch as readonly T[];
  }
  return undefined;
}

function normalizeKeys(val: string | readonly string[] | undefined): string[] {
  return toArray(val as string | string[] | undefined).slice();
}

/**
 * Headless hierarchical tree view (`role="tree"`): coordinates single/multiple
 * selection (`useControllable`, `selectionBehavior: 'toggle' | 'replace'`,
 * `propagateSelect`, `bubbleSelect`, `isIndeterminate`, `Shift+Arrow`/`Shift+Click`
 * ranges), `expanded` state (`useControllable`), iterative $O(V)$ visible
 * flattening with `aria-level`/`aria-setsize`/`aria-posinset`, single-tabstop
 * roving focus, RTL-aware `ArrowLeft`/`ArrowRight` expand/collapse/parent/child
 * traversal, `PageUp`/`PageDown`/`*`, `useTypeahead`, `TreeVirtualizer`
 * off-screen scrolling, and an agent bridge descriptor.
 */
export function useTree<T = unknown>(options: UseTreeOptions<T>) {
  const element = useElement<HTMLElement>();
  const getKey = options.getKey;
  const getChildren = options.getChildren ?? defaultGetChildren<T>;

  const multiple = computed(() => {
    const raw = toValue(options.multiple);
    return raw === true || (raw as unknown) === '';
  });
  const disabled = computed(() => toValue(options.disabled) === true);
  const loop = computed(() => toValue(options.loop) === true);
  const propagateSelect = computed(() => toValue(options.propagateSelect) === true);
  const bubbleSelect = computed(() => toValue(options.bubbleSelect) === true);
  const selectionBehavior = computed<TreeSelectionBehavior>(() => toValue(options.selectionBehavior) ?? 'toggle');
  const dir = useDirection(() => toValue(options.dir));

  const writableModel = isRef(options.modelValue) && !isReadonly(options.modelValue)
    ? (options.modelValue as Ref<string | string[] | undefined>)
    : undefined;

  const selectedModel = useControllable<string[], TreeSelectChangeReason>({
    value: () => {
      const raw = toValue(options.modelValue);
      return raw === undefined ? undefined : normalizeKeys(raw);
    },
    defaultValue: normalizeKeys(options.defaultValue),
    equals: shallowEqualArray,
    onBeforeChange: (next, details) => {
      options.onBeforeChange?.(multiple.value ? next : next[0], details);
    },
    onChange: (next, details) => {
      const out = multiple.value ? next : next[0];
      if (writableModel)
        writableModel.value = out;
      options.onChange?.(out, details);
    },
  });

  if (options.modelValue !== undefined && !writableModel) {
    watch(
      () => toValue(options.modelValue),
      (next, prev) => {
        if (next === undefined && prev !== undefined)
          selectedModel.set([], { reason: 'clear', source: 'api' });
      },
      { flush: 'sync' },
    );
  }

  const expandedModel = useControllable<string[], TreeExpandChangeReason>({
    value: () => {
      const raw = toValue(options.expanded);
      return raw === undefined ? undefined : [...raw];
    },
    defaultValue: [...(options.defaultExpanded ?? [])],
    equals: shallowEqualArray,
    onBeforeChange: options.onBeforeExpandedChange,
    onChange: options.onExpandedChange,
  });

  const selectedKeys = computed<string[]>((prev) => {
    const next = selectedModel.value.value;
    return shallowEqualArray(prev, next) ? prev! : next;
  });
  const expandedKeys = computed<string[]>((prev) => {
    const next = expandedModel.value.value;
    return shallowEqualArray(prev, next) ? prev! : next;
  });
  const value = computed<string | string[] | undefined>(() =>
    multiple.value ? selectedKeys.value : selectedKeys.value[0]);

  const selectedSet = computed<Set<string>>((prev) => {
    const set = new Set(selectedKeys.value);
    return shallowEqualSet(prev, set) ? prev! : set;
  });
  const expandedSet = computed<Set<string>>((prev) => {
    const set = new Set(expandedKeys.value);
    return shallowEqualSet(prev, set) ? prev! : set;
  });

  const flatItems = computed<Array<FlatItem<T>>>(() =>
    flattenVisible(toValue(options.items), getKey, getChildren, expandedSet.value));

  const flatIndexByKey = computed(() => {
    const map = new Map<string, number>();
    const list = flatItems.value;
    for (let i = 0; i < list.length; i++)
      map.set(list[i]!.key, i);
    return map;
  });

  const fullTreeByKey = computed(() => {
    const map = new Map<string, { value: T; parentKey?: string }>();
    const all = flattenAll(toValue(options.items), getKey, getChildren);
    for (let i = 0; i < all.length; i++) {
      const entry = all[i]!;
      map.set(entry.key, { value: entry.value, parentKey: entry.parentKey });
    }
    return map;
  });

  const registeredItems = shallowRef(new Map<string, RegisteredTreeItem>());
  const virtualAdapter = shallowRef<TreeVirtualAdapter<T> | null>(null);
  const isVirtual = computed(() => virtualAdapter.value !== null);

  function registerItem(entry: RegisteredTreeItem) {
    registeredItems.value.set(entry.key, entry);
    triggerRef(registeredItems);
    return () => {
      if (registeredItems.value.get(entry.key) === entry) {
        registeredItems.value.delete(entry.key);
        triggerRef(registeredItems);
      }
    };
  }

  function setVirtualAdapter(adapter: TreeVirtualAdapter<T> | null) {
    virtualAdapter.value = adapter;
  }

  function isDataDisabled(nodeValue: T): boolean {
    return options.getDisabled?.(nodeValue) === true;
  }

  function isKeyDisabled(key: string, nodeValue?: T): boolean {
    if (disabled.value)
      return true;
    const reg = registeredItems.value.get(key);
    if (reg?.disabled())
      return true;
    if (nodeValue !== undefined && options.getDisabled?.(nodeValue) === true)
      return true;
    return false;
  }

  function isSelected(key: string): boolean {
    return selectedSet.value.has(key);
  }

  function isExpanded(key: string): boolean {
    return expandedSet.value.has(key);
  }

  function selectableDescendants(nodeValue: T): string[] {
    const raw = collectDescendantKeys(nodeValue, getKey, getChildren);
    const byKey = fullTreeByKey.value;
    const out: string[] = [];
    for (let i = 0; i < raw.length; i++) {
      const k = raw[i]!;
      if (!isKeyDisabled(k, byKey.get(k)?.value))
        out.push(k);
    }
    return out;
  }

  function isIndeterminate(item: FlatItem<T>): boolean | undefined {
    if (!multiple.value || !item.hasChildren)
      return undefined;
    if (!bubbleSelect.value && !propagateSelect.value)
      return undefined;
    const descendants = selectableDescendants(item.value);
    if (descendants.length === 0)
      return undefined;
    const set = selectedSet.value;
    let some = false;
    let all = true;
    for (let i = 0; i < descendants.length; i++) {
      if (set.has(descendants[i]!))
        some = true;
      else
        all = false;
      if (some && !all)
        return true;
    }
    return undefined;
  }

  function labelOfFlatItem(item: FlatItem<T>): string {
    if (options.getLabel)
      return options.getLabel(item.value);
    const vText = virtualAdapter.value?.textContent?.(item);
    if (vText !== undefined)
      return vText;
    const reg = registeredItems.value.get(item.key);
    const domText = reg?.text();
    if (domText)
      return domText;
    if (item.value && typeof item.value === 'object' && 'label' in item.value) {
      const lbl = (item.value as { label?: unknown }).label;
      if (typeof lbl === 'string')
        return lbl;
    }
    return item.key;
  }

  // Selection & expansion mutations ------------------------------------------

  const anchorKey = shallowRef<string | undefined>(selectedKeys.value.at(-1));

  function applyBubbleSelect(key: string, set: Set<string>): void {
    const byKey = fullTreeByKey.value;
    let parentKey = byKey.get(key)?.parentKey;
    while (parentKey !== undefined) {
      const parent = byKey.get(parentKey);
      if (!parent)
        break;
      const descendants = selectableDescendants(parent.value);
      const allSelected = descendants.length > 0 && descendants.every(k => set.has(k));
      if (allSelected)
        set.add(parentKey);
      else
        set.delete(parentKey);
      parentKey = parent.parentKey;
    }
  }

  function select(nodeValue: T, details?: ChangeInit<TreeSelectChangeReason>): boolean {
    const key = getKey(nodeValue);
    if (isKeyDisabled(key, nodeValue))
      return false;

    const init = details ?? { reason: 'select', source: 'api' };
    const current = selectedKeys.value;

    if (multiple.value) {
      const alreadySelected = selectedSet.value.has(key);
      anchorKey.value = key;

      if (selectionBehavior.value === 'replace')
        return selectedModel.set([key], init);

      if (propagateSelect.value) {
        const cascadeKeys = selectableDescendants(nodeValue);
        cascadeKeys.push(key);
        const merged = new Set(current);
        if (alreadySelected) {
          for (let i = 0; i < cascadeKeys.length; i++)
            merged.delete(cascadeKeys[i]!);
        }
        else {
          for (let i = 0; i < cascadeKeys.length; i++)
            merged.add(cascadeKeys[i]!);
        }
        if (bubbleSelect.value)
          applyBubbleSelect(key, merged);
        return selectedModel.set([...merged], init);
      }

      const merged = new Set(current);
      if (alreadySelected)
        merged.delete(key);
      else
        merged.add(key);
      if (bubbleSelect.value)
        applyBubbleSelect(key, merged);
      return selectedModel.set([...merged], init);
    }

    anchorKey.value = key;
    if (current[0] === key) {
      if (selectionBehavior.value === 'replace')
        return false;
      return selectedModel.set([], init);
    }
    return selectedModel.set([key], init);
  }

  function selectRangeTo(targetKey: string, details?: ChangeInit<TreeSelectChangeReason>): boolean {
    if (!multiple.value || disabled.value)
      return false;
    const anchor = anchorKey.value ?? selectedKeys.value.at(-1);
    if (!anchor) {
      const idx = flatIndexByKey.value.get(targetKey);
      const item = idx !== undefined ? flatItems.value[idx] : undefined;
      if (!item)
        return false;
      anchorKey.value = targetKey;
      return selectedModel.set([targetKey], details ?? { reason: 'range', source: 'user' });
    }
    const enabledKeys = enabledFlatItems.value.map(fi => fi.key);
    const range = keysBetween(enabledKeys, anchor, targetKey);
    if (range.length === 0)
      return false;
    return selectedModel.set(range, details ?? { reason: 'range', source: 'user' });
  }

  function setExpanded(key: string, nextOpen: boolean, details?: ChangeInit<TreeExpandChangeReason>): boolean {
    if (disabled.value)
      return false;
    const nodeEntry = fullTreeByKey.value.get(key);
    if (!nodeEntry)
      return false;
    const children = getChildren(nodeEntry.value);
    if (!Array.isArray(children) || children.length === 0)
      return false;

    const currentlyOpen = expandedSet.value.has(key);
    if (currentlyOpen === nextOpen)
      return false;

    const current = expandedKeys.value;
    const next = nextOpen ? [...current, key] : current.filter(k => k !== key);
    return expandedModel.set(next, details ?? {
      reason: nextOpen ? 'expand' : 'collapse',
      source: 'api',
    });
  }

  function toggleExpanded(nodeValue: T, details?: ChangeInit<TreeExpandChangeReason>): boolean {
    const key = getKey(nodeValue);
    if (isKeyDisabled(key, nodeValue))
      return false;
    const children = getChildren(nodeValue);
    if (!Array.isArray(children) || children.length === 0)
      return false;

    const nextOpen = !expandedSet.value.has(key);
    const current = expandedKeys.value;
    const next = nextOpen ? [...current, key] : current.filter(k => k !== key);
    return expandedModel.set(next, details ?? { reason: 'toggle', source: 'api' });
  }

  function expandSiblings(item: FlatItem<T>, event?: KeyboardEvent): boolean {
    if (disabled.value)
      return false;
    const visible = flatItems.value;
    const additions: string[] = [];
    for (let i = 0; i < visible.length; i++) {
      const candidate = visible[i]!;
      if (
        candidate.parentKey === item.parentKey
        && candidate.hasChildren
        && !expandedSet.value.has(candidate.key)
        && !isKeyDisabled(candidate.key, candidate.value)
      ) {
        additions.push(candidate.key);
      }
    }
    if (additions.length === 0)
      return false;
    return expandedModel.set([...expandedKeys.value, ...additions], {
      reason: 'keyboard',
      source: 'user',
      event,
    });
  }

  // Roving single tab stop & keyboard navigation -----------------------------

  const enabledFlatItems = computed<Array<FlatItem<T>>>(() =>
    flatItems.value.filter(fi => !isKeyDisabled(fi.key, fi.value)));

  const currentTabStopKey = shallowRef<string | undefined>();
  const isTabbingBackOut = shallowRef(false);

  const effectiveTabStopKey = computed<string | undefined>(() => {
    if (disabled.value)
      return undefined;
    const enabled = enabledFlatItems.value;
    if (enabled.length === 0)
      return undefined;

    const cur = currentTabStopKey.value;
    if (cur !== undefined && enabled.some(fi => fi.key === cur))
      return cur;

    const firstSelected = enabled.find(fi => selectedSet.value.has(fi.key));
    if (firstSelected)
      return firstSelected.key;

    return enabled[0]!.key;
  });

  // Expose tabindex=0 on the tree root ONLY when virtualized and the active tab stop is scrolled off-screen.
  const rootNeedsFallbackTabStop = computed(() => {
    if (disabled.value || isTabbingBackOut.value || !isVirtual.value)
      return false;
    const stopKey = effectiveTabStopKey.value;
    if (!stopKey)
      return false;
    return !registeredItems.value.get(stopKey)?.element();
  });

  const pendingFocusKey = shallowRef<string | undefined>();

  watch(
    () => (pendingFocusKey.value ? registeredItems.value.get(pendingFocusKey.value)?.element() ?? null : null),
    (el) => {
      if (el && el.isConnected) {
        pendingFocusKey.value = undefined;
        el.focus({ preventScroll: true });
      }
    },
    { flush: 'post' },
  );

  function setTabStop(key: string): void {
    pendingFocusKey.value = undefined;
    currentTabStopKey.value = key;
  }

  function focusKey(key: string | undefined): void {
    if (!key)
      return;
    currentTabStopKey.value = key;
    const liveEl = registeredItems.value.get(key)?.element();
    if (liveEl && liveEl.isConnected) {
      pendingFocusKey.value = undefined;
      liveEl.focus({ preventScroll: isVirtual.value });
      return;
    }
    const adapter = virtualAdapter.value;
    const flatIdx = flatIndexByKey.value.get(key);
    if (adapter && flatIdx !== undefined) {
      pendingFocusKey.value = key;
      adapter.scrollToIndex(flatIdx);
    }
  }

  const typeahead = useTypeahead<FlatItem<T>>({
    items: () => enabledFlatItems.value,
    text: labelOfFlatItem,
    timeout: 1000,
  });

  const { resolve: resolveKey } = useKeymap<TreeNavAction>(
    DEFAULT_TREE_KEYMAP,
    () => toValue(options.keymap),
  );

  function handleNavAction(action: TreeNavAction, event: KeyboardEvent, item: FlatItem<T>): void {
    const enabled = enabledFlatItems.value;
    if (enabled.length === 0)
      return;

    if (action === 'expandSiblings') {
      expandSiblings(item, event);
      return;
    }

    const curIdx = enabled.findIndex(fi => fi.key === item.key);
    let target: FlatItem<T> | undefined;

    if (action === 'first' || action === 'pageUp') {
      target = enabled[0];
    }
    else if (action === 'last' || action === 'pageDown') {
      target = enabled.at(-1);
    }
    else if (action === 'next') {
      if (curIdx === -1)
        target = enabled[0];
      else if (curIdx + 1 < enabled.length)
        target = enabled[curIdx + 1];
      else if (loop.value)
        target = enabled[0];
    }
    else if (action === 'prev') {
      if (curIdx === -1)
        target = enabled.at(-1);
      else if (curIdx - 1 >= 0)
        target = enabled[curIdx - 1];
      else if (loop.value)
        target = enabled.at(-1);
    }

    if (!target)
      return;

    if (event.shiftKey && multiple.value && selectionBehavior.value === 'replace')
      selectRangeTo(target.key, { reason: 'range', source: 'user', event });

    focusKey(target.key);
  }

  function onItemKeyDown(event: KeyboardEvent, item: FlatItem<T>): void {
    if (isKeyDisabled(item.key, item.value) || event.defaultPrevented)
      return;

    if (event.key === 'Tab' && event.shiftKey) {
      isTabbingBackOut.value = true;
      return;
    }

    // Enter / Space -> cancelable select on the item (or direct select in composable mode)
    if ((event.key === 'Enter' || event.key === ' ') && !event.ctrlKey && !event.altKey && !event.metaKey) {
      event.preventDefault();
      const reg = registeredItems.value.get(item.key);
      if (reg?.triggerSelect)
        reg.triggerSelect(event);
      else
        select(item.value, { reason: 'keyboard', source: 'user', event });
      return;
    }

    // RTL-aware Left / Right hierarchy navigation (decoupled from DOM aria-level)
    if (!event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) {
      const ltr = dir.value !== 'rtl';
      const forwardKey = ltr ? 'ArrowRight' : 'ArrowLeft';
      const backKey = ltr ? 'ArrowLeft' : 'ArrowRight';

      if (event.key === forwardKey) {
        event.preventDefault();
        if (!item.hasChildren)
          return;
        if (!isExpanded(item.key)) {
          const reg = registeredItems.value.get(item.key);
          if (reg?.triggerToggle)
            reg.triggerToggle(event);
          else
            toggleExpanded(item.value, { reason: 'keyboard', source: 'user', event });
          return;
        }
        // Already expanded -> move to first enabled direct child
        const firstChild = enabledFlatItems.value.find(fi => fi.parentKey === item.key);
        if (firstChild)
          focusKey(firstChild.key);
        return;
      }

      if (event.key === backKey) {
        event.preventDefault();
        if (item.hasChildren && isExpanded(item.key)) {
          const reg = registeredItems.value.get(item.key);
          if (reg?.triggerToggle)
            reg.triggerToggle(event);
          else
            toggleExpanded(item.value, { reason: 'keyboard', source: 'user', event });
          return;
        }
        // Walk up parent chain to nearest enabled ancestor
        let pKey = item.parentKey;
        while (pKey !== undefined) {
          const pIdx = flatIndexByKey.value.get(pKey);
          const parentItem = pIdx !== undefined ? flatItems.value[pIdx] : undefined;
          if (!parentItem)
            break;
          if (!isKeyDisabled(parentItem.key, parentItem.value)) {
            focusKey(parentItem.key);
            return;
          }
          pKey = parentItem.parentKey;
        }
        return;
      }
    }

    // Keymap navigation (ArrowUp/Down, Home/End, PageUp/Down, Shift+ranges, `*`)
    const action = resolveKey(event);
    if (action) {
      event.preventDefault();
      handleNavAction(action, event, item);
      return;
    }

    // Printable character typeahead (exclude Space, already handled above)
    if (event.key !== ' ' && typeahead.isTypeaheadKey(event)) {
      const match = typeahead.type(event.key, item);
      if (match) {
        event.preventDefault();
        focusKey(match.key);
      }
    }
  }

  // Inline `getItemProps` + cached `itemRef` for headless composable templates
  const inlineRefs = new Map<string, (val: unknown) => void>();
  const inlineCleanups = new Map<string, () => void>();
  const inlineDisabled = new Map<string, boolean>();

  function itemRef(key: string): (val: unknown) => void {
    let setter = inlineRefs.get(key);
    if (!setter) {
      let currentEl: HTMLElement | null = null;
      setter = (val: unknown) => {
        const htmlEl = val instanceof HTMLElement ? val : null;
        if (currentEl === htmlEl)
          return;
        currentEl = htmlEl;
        inlineCleanups.get(key)?.();
        inlineCleanups.delete(key);
        if (htmlEl) {
          const cleanup = registerItem({
            key,
            element: () => currentEl,
            disabled: () => inlineDisabled.get(key) === true,
            text: () => currentEl?.dataset['textValue'] ?? currentEl?.textContent?.trim() ?? '',
          });
          inlineCleanups.set(key, cleanup);
        }
      };
      inlineRefs.set(key, setter);
    }
    return setter;
  }

  function getItemProps(item: FlatItem<T>, itemOptions: TreeItemBindingsOptions = {}) {
    const localOff = itemOptions.disabled === true || options.getDisabled?.(item.value) === true;
    inlineDisabled.set(item.key, localOff);
    const isOff = isKeyDisabled(item.key, item.value) || localOff;
    const expandedState = item.hasChildren && isExpanded(item.key);
    const selectedState = isSelected(item.key);
    const indet = isIndeterminate(item);
    const isStop = !isOff && effectiveTabStopKey.value === item.key;

    return {
      role: 'treeitem' as const,
      tabindex: isStop ? 0 : -1,
      'aria-level': item.level,
      'aria-setsize': item.setSize,
      'aria-posinset': item.posInSet,
      'aria-selected': selectedState,
      'aria-expanded': item.hasChildren ? expandedState : undefined,
      'aria-disabled': isOff || undefined,
      'data-state': item.hasChildren ? (expandedState ? 'open' : 'closed') : undefined,
      'data-selected': selectedState ? '' : undefined,
      'data-expanded': expandedState ? '' : undefined,
      'data-indeterminate': indet ? '' : undefined,
      'data-disabled': isOff ? '' : undefined,
      'data-level': item.level,
      'data-indent': item.level,
      'data-key': item.key,
      'data-primitives-tree-item': '',
      onClick: (event: MouseEvent) => {
        if (isOff || event.defaultPrevented)
          return;
        event.stopPropagation();
        if (event.shiftKey && multiple.value && selectionBehavior.value === 'replace') {
          selectRangeTo(item.key, { reason: 'range', source: 'user', event });
          return;
        }
        select(item.value, { reason: 'select', source: 'user', event });
        if (item.hasChildren)
          toggleExpanded(item.value, { reason: 'toggle', source: 'user', event });
      },
      onKeydown: (event: KeyboardEvent) => {
        onItemKeyDown(event, item);
      },
      onFocus: () => {
        if (!isOff) {
          isTabbingBackOut.value = false;
          setTabStop(item.key);
        }
      },
      ref: itemRef(item.key),
    };
  }

  function onRootFocus(event: FocusEvent): void {
    if (event.target === event.currentTarget && !disabled.value) {
      isTabbingBackOut.value = false;
      focusKey(effectiveTabStopKey.value);
    }
  }

  function onRootFocusout(event: FocusEvent): void {
    const nextTarget = event.relatedTarget as Node | null;
    if (!nextTarget || !element.el.value?.contains(nextTarget))
      isTabbingBackOut.value = false;
  }

  const root = definePart(() => ({
    role: 'tree',
    tabindex: rootNeedsFallbackTabStop.value ? 0 : undefined,
    'aria-multiselectable': multiple.value || undefined,
    'aria-disabled': disabled.value || undefined,
    dir: dir.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-primitives-tree-root': '',
    onFocus: onRootFocus,
    onFocusout: onRootFocusout,
  }), element.setRef);

  useAgentDescriptor({
    kind: 'tree',
    element: () => element.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: value.value ?? (multiple.value ? [] : null),
      expanded: expandedKeys.value,
    }),
    items: () => flatItems.value.map(fi => ({
      value: fi.key,
      label: labelOfFlatItem(fi),
      disabled: isKeyDisabled(fi.key, fi.value),
    })),
    actions: {
      setValue: (next: string | string[]) => {
        if (disabled.value)
          return false;
        if (multiple.value && Array.isArray(next))
          return selectedModel.set(next.map(String), { reason: 'select', source: 'agent' });
        const key = String(Array.isArray(next) ? next[0] ?? '' : next);
        const entry = fullTreeByKey.value.get(key);
        if (!entry)
          return false;
        return select(entry.value, { reason: 'select', source: 'agent' });
      },
      expand: (key: string) => setExpanded(String(key), true, { reason: 'expand', source: 'agent' }),
      collapse: (key: string) => setExpanded(String(key), false, { reason: 'collapse', source: 'agent' }),
      toggleExpanded: (key: string) => {
        const entry = fullTreeByKey.value.get(String(key));
        if (!entry)
          return false;
        return toggleExpanded(entry.value, { reason: 'toggle', source: 'agent' });
      },
    },
  });

  return {
    value,
    selectedKeys,
    expandedKeys,
    flatItems,
    multiple,
    disabled,
    direction: dir,
    dir,
    loop,
    propagateSelect,
    bubbleSelect,
    selectionBehavior,
    currentTabStopKey: effectiveTabStopKey,
    isVirtual,
    element: element.el,
    getKey,
    getChildren,
    isExpanded,
    isSelected,
    isIndeterminate,
    isDataDisabled,
    isKeyDisabled,
    select,
    selectRangeTo,
    setExpanded,
    toggleExpanded,
    expandSiblings,
    setTabStop,
    focusKey,
    registerItem,
    setVirtualAdapter,
    onItemKeyDown,
    getItemProps,
    itemRef,
    parts: { root },
  };
}

export type UseTreeReturn<T = unknown> = ReturnType<typeof useTree<T>>;
