import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { SelectionBehavior, SelectionBy } from '../../../core/behaviors/useListSelection';
import type { Direction } from '../../../utilities/config-provider';
import type { ComboboxFilterFunction, ComboboxFilterItem, ComboboxFilterState } from './filter';
import { isObject } from '@robonen/stdlib';
import { useControllable, useEventListener, useId } from '@robonen/vue';
import { computed, nextTick, shallowRef, toValue, triggerRef, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE, toFormValue } from '../../../core/behaviors/useFormControl';
import { useListSelection } from '../../../core/behaviors/useListSelection';
import { definePart, useElement } from '../../../core/parts';
import { usePopper } from '../../../overlays/popper/composables/usePopper';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { defaultComboboxFilter, foldAccents, isTruthy } from './filter';

export type ComboboxValueChangeReason = 'select' | 'keyboard' | 'clear' | 'reset';
export type ComboboxOpenChangeReason =
  | 'trigger'
  | 'input'
  | 'focus'
  | 'click'
  | 'select'
  | 'keyboard'
  | 'escape'
  | 'outside'
  | 'blur';
export type ComboboxSearchChangeReason = 'input' | 'clear' | 'select' | 'blur' | 'reset';
export type ComboboxMoveStep = 1 | -1 | 10 | -10 | 'first' | 'last';

export interface ComboboxOptionItem<V = unknown> {
  value: V;
  label: string;
  disabled?: boolean;
}

export interface ComboboxOptionGroup<V = unknown> {
  label?: string;
  items: ReadonlyArray<ComboboxOptionItem<V> | V>;
}

export type ComboboxOptionInput<V = unknown> = ComboboxOptionItem<V> | ComboboxOptionGroup<V> | V;

export interface ComboboxHighlightPayload<V = unknown> {
  value: V;
  ref: HTMLElement | undefined;
}

export interface ComboboxRegisteredItem<V = unknown> {
  id: string;
  groupId: string | undefined;
  value: () => V;
  textValue: () => string;
  disabled: () => boolean;
  element: () => HTMLElement | null;
  select: (originalEvent: Event) => boolean;
}

export type ComboboxItemInfo<V = unknown> = ComboboxRegisteredItem<V>;

export interface ComboboxVirtualNavigationAdapter<V = unknown> {
  totalCount: () => number;
  move: (step: ComboboxMoveStep, loop: boolean) => void;
  highlightSelectedOrFirst: () => void;
  commitHighlighted: (event: KeyboardEvent) => boolean;
  highlightedValue: () => V | undefined;
}

export interface UseComboboxOptions<V = string> {
  /** Controlled selected value (`V`, or `V[]` when `multiple` is true). */
  modelValue?: MaybeRefOrGetter<V | V[] | undefined>;
  /** Initial uncontrolled selected value. */
  defaultValue?: V | V[];
  /** Allow selecting multiple options (`modelValue` becomes `V[]`). @default false */
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** Value comparator: property key or `(a, b) => boolean`. @default deep equality */
  by?: SelectionBy<V>;
  /** `'replace'` or `'toggle'`. Defaults to `'toggle'` when `multiple` is true, else `'replace'`. */
  selectionBehavior?: MaybeRefOrGetter<SelectionBehavior | undefined>;
  /** Controlled open state. */
  open?: MaybeRefOrGetter<boolean | undefined>;
  /** Initial uncontrolled open state. @default false */
  defaultOpen?: MaybeRefOrGetter<boolean | undefined>;
  /** Controlled search query string. */
  searchTerm?: MaybeRefOrGetter<string | undefined>;
  /** Initial uncontrolled search query string. @default '' */
  defaultSearchTerm?: string;
  /** Reset the search term when closing or blurring the input. @default true */
  resetSearchTermOnBlur?: MaybeRefOrGetter<boolean | undefined>;
  /** Reset the search term after selecting an item in single mode. @default true */
  resetSearchTermOnSelect?: MaybeRefOrGetter<boolean | undefined>;
  /** Also clear `modelValue` (`undefined` or `[]`) when `ComboboxCancel` clears the search. @default false */
  resetModelValueOnClear?: MaybeRefOrGetter<boolean | undefined>;
  /** Open the popup when `ComboboxInput` receives focus. @default false */
  openOnFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Open the popup when `ComboboxInput` is clicked. @default false */
  openOnClick?: MaybeRefOrGetter<boolean | undefined>;
  /** Highlight options on pointer hover. @default true */
  highlightOnHover?: MaybeRefOrGetter<boolean | undefined>;
  /** Wrap keyboard navigation at the start/end of the list. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Bypass built-in filtering (for external/server-side filtering). @default false */
  ignoreFilter?: MaybeRefOrGetter<boolean | undefined>;
  /** Custom filter function overriding the default accent-insensitive substring matcher. */
  filterFunction?: ComboboxFilterFunction;
  /** Format the committed `modelValue` into the input's display string. */
  displayValue?: (value: V | V[] | undefined) => string;
  /** Optional known options so SSR, `<form>`, and the agent bridge know labels while closed. */
  items?: MaybeRefOrGetter<ReadonlyArray<ComboboxOptionInput<V>> | undefined>;
  /** Reading direction (`'ltr'` or `'rtl'`), falling back to `ConfigProvider`. */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Disable the entire combobox. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Mark required for ARIA and native `<form>` validation. @default false */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Native `<form>` field name (renders one hidden `<input>` per selected value). */
  name?: MaybeRefOrGetter<string | undefined>;
  /** External `<form>` id to associate hidden inputs with. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Base id for generated ARIA element ids. */
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: V | V[] | undefined, details: ChangeDetails<ComboboxValueChangeReason>) => void;
  onChange?: (value: V | V[] | undefined, details: ChangeDetails<ComboboxValueChangeReason>) => void;
  onBeforeOpenChange?: (open: boolean, details: ChangeDetails<ComboboxOpenChangeReason>) => void;
  onOpenChange?: (open: boolean, details: ChangeDetails<ComboboxOpenChangeReason>) => void;
  onBeforeSearchChange?: (term: string, details: ChangeDetails<ComboboxSearchChangeReason>) => void;
  onSearchChange?: (term: string, details: ChangeDetails<ComboboxSearchChangeReason>) => void;
  onHighlight?: (payload: ComboboxHighlightPayload<V> | undefined) => void;
}

function isOptionGroup<V>(entry: ComboboxOptionInput<V>): entry is ComboboxOptionGroup<V> {
  return isObject(entry) && 'items' in entry && Array.isArray((entry as ComboboxOptionGroup<V>).items);
}

function isOptionItem<V>(entry: ComboboxOptionInput<V>): entry is ComboboxOptionItem<V> {
  return isObject(entry) && 'value' in entry && 'label' in entry && typeof (entry as ComboboxOptionItem<V>).label === 'string';
}

function flattenOptions<V>(inputs: ReadonlyArray<ComboboxOptionInput<V>> | undefined): Array<ComboboxOptionItem<V>> {
  if (!inputs || inputs.length === 0)
    return [];
  const out: Array<ComboboxOptionItem<V>> = [];
  const walk = (list: ReadonlyArray<ComboboxOptionInput<V>>) => {
    for (const item of list) {
      if (isOptionGroup(item))
        walk(item.items);
      else if (isOptionItem(item))
        out.push(item);
      else
        out.push({ value: item, label: toFormValue(item) });
    }
  };
  walk(inputs);
  return out;
}

function byDomOrder(a: HTMLElement, b: HTMLElement): number {
  if (a === b)
    return 0;
  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

/**
 * Root state of an accessible autocomplete / searchable combobox: coordinates
 * `open` state, `searchTerm` with accent-insensitive or custom `filterFunction`,
 * single/multiple `useListSelection` with `by` equality, `aria-activedescendant`
 * highlight management (including virtualized lists via `ComboboxVirtualizer`),
 * `usePopper` anchor positioning, polite result announcements, native `<form>`
 * multi-value submission & `reset`, and an agent bridge descriptor.
 */
export function useCombobox<V = string>(options: UseComboboxOptions<V> = {}) {
  const initialValue = options.defaultValue;
  const initialSearch = options.defaultSearchTerm ?? '';
  const popper = usePopper();

  const selection = useListSelection<V, ComboboxValueChangeReason>({
    modelValue: options.modelValue,
    defaultValue: initialValue,
    multiple: () => isTruthy(toValue(options.multiple)),
    by: options.by,
    behavior: () => toValue(options.selectionBehavior) ?? (isTruthy(toValue(options.multiple)) ? 'toggle' : 'replace'),
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  // When a controlled `v-model` owner clears a previously defined value back to `undefined`, sync the selection.
  if (options.modelValue !== undefined) {
    watch(
      () => toValue(options.modelValue),
      (next, prev) => {
        if (next === undefined && prev !== undefined)
          selection.set(undefined, { reason: 'clear', source: 'api' });
      },
      { flush: 'sync' },
    );
  }

  const openModel = useControllable<boolean, ComboboxOpenChangeReason>({
    value: options.open,
    defaultValue: isTruthy(toValue(options.defaultOpen)),
    onBeforeChange: options.onBeforeOpenChange,
    onChange: options.onOpenChange,
  });

  const searchModel = useControllable<string, ComboboxSearchChangeReason>({
    value: options.searchTerm,
    defaultValue: initialSearch,
    onBeforeChange: options.onBeforeSearchChange,
    onChange: options.onSearchChange,
  });

  const open = computed(() => openModel.value.value);
  const searchTerm = computed(() => searchModel.value.value);
  const isUserInputted = shallowRef(Boolean(initialSearch));

  const dir = useDirection(() => toValue(options.dir));
  const disabled = computed(() => isTruthy(toValue(options.disabled)));
  const required = computed(() => isTruthy(toValue(options.required)));
  const loop = computed(() => toValue(options.loop) !== false);
  const resetSearchTermOnBlur = computed(() => toValue(options.resetSearchTermOnBlur) !== false);
  const resetSearchTermOnSelect = computed(() => toValue(options.resetSearchTermOnSelect) !== false);
  const resetModelValueOnClear = computed(() => isTruthy(toValue(options.resetModelValueOnClear)));
  const openOnFocus = computed(() => isTruthy(toValue(options.openOnFocus)));
  const openOnClick = computed(() => isTruthy(toValue(options.openOnClick)));
  const highlightOnHover = computed(() => toValue(options.highlightOnHover) !== false);
  const ignoreFilter = computed(() => isTruthy(toValue(options.ignoreFilter)));

  const baseId = useId(() => toValue(options.id), 'combobox');
  const inputId = computed(() => `${baseId.value}-input`);
  const contentId = computed(() => `${baseId.value}-content`);
  const liveId = computed(() => `${baseId.value}-live`);

  const anchorElement = shallowRef<HTMLElement | null>(null);
  const inputElement = shallowRef<HTMLInputElement | null>(null);
  const triggerElement = shallowRef<HTMLElement | null>(null);
  const contentElement = shallowRef<HTMLElement | null>(null);
  const validationElement = useElement<HTMLInputElement>();

  // Presence tracking so ComboboxPortal unmounts cleanly after exit animations and renders nothing while closed.
  const presences = shallowRef<Array<() => boolean>>([]);
  function registerPresence(getter: () => boolean) {
    presences.value = [...presences.value, getter];
    return () => {
      presences.value = presences.value.filter(fn => fn !== getter);
    };
  }

  const contentRendered = computed(() => open.value || presences.value.some(fn => fn()));

  // Item, group, and virtualizer registries ----------------------------------

  const registeredItems = shallowRef(new Map<string, ComboboxRegisteredItem<V>>());
  const registeredGroups = shallowRef(new Map<string, Set<string>>());
  const registeredCount = shallowRef(0);
  const cachedOptions = shallowRef<Array<ComboboxOptionItem<V>>>([]);
  const virtualAdapter = shallowRef<ComboboxVirtualNavigationAdapter<V> | null>(null);
  const isVirtual = computed(() => virtualAdapter.value !== null);

  function rememberOption(val: V, label: string, isDisabled = false) {
    if (!label)
      return;
    const list = cachedOptions.value;
    const idx = list.findIndex(opt => selection.same(opt.value, val));
    if (idx !== -1) {
      const prev = list[idx]!;
      if (prev.label === label && Boolean(prev.disabled) === isDisabled)
        return;
      const copy = [...list];
      copy[idx] = { value: val, label, disabled: isDisabled };
      cachedOptions.value = copy;
    }
    else {
      cachedOptions.value = [...list, { value: val, label, disabled: isDisabled }];
    }
  }

  function registerItem(entry: ComboboxRegisteredItem<V>) {
    const isNew = !registeredItems.value.has(entry.id);
    registeredItems.value.set(entry.id, entry);
    if (isNew)
      registeredCount.value += 1;
    if (entry.groupId) {
      let set = registeredGroups.value.get(entry.groupId);
      if (!set) {
        set = new Set();
        registeredGroups.value.set(entry.groupId, set);
      }
      set.add(entry.id);
      triggerRef(registeredGroups);
    }
    triggerRef(registeredItems);
    rememberOption(entry.value(), entry.textValue(), entry.disabled());
  }

  function updateItem(entry: ComboboxRegisteredItem<V>) {
    triggerRef(registeredItems);
    rememberOption(entry.value(), entry.textValue(), entry.disabled());
  }

  function unregisterItem(id: string, groupId?: string) {
    if (registeredItems.value.delete(id)) {
      registeredCount.value = Math.max(0, registeredCount.value - 1);
      triggerRef(registeredItems);
    }
    if (groupId) {
      const set = registeredGroups.value.get(groupId);
      if (set?.delete(id))
        triggerRef(registeredGroups);
    }
    if (highlightedId.value === id && !isVirtual.value) {
      highlightedId.value = undefined;
      highlightedValue.value = undefined;
    }
  }

  function registerGroup(groupId: string) {
    if (!registeredGroups.value.has(groupId)) {
      registeredGroups.value.set(groupId, new Set());
      triggerRef(registeredGroups);
    }
  }

  function unregisterGroup(groupId: string) {
    if (registeredGroups.value.delete(groupId))
      triggerRef(registeredGroups);
  }

  function setVirtualAdapter(adapter: ComboboxVirtualNavigationAdapter<V> | null) {
    virtualAdapter.value = adapter;
  }

  // Filtering ----------------------------------------------------------------

  const isFiltering = computed(() =>
    Boolean(searchTerm.value) && isUserInputted.value && !ignoreFilter.value);

  const customFilteredSet = computed<Set<string> | null>(() => {
    if (!isFiltering.value || isVirtual.value)
      return null;
    const term = searchTerm.value;
    const items = registeredItems.value;

    if (options.filterFunction) {
      const candidates: ComboboxFilterItem[] = [];
      for (const [id, info] of items)
        candidates.push({ id, textValue: info.textValue() });
      const matched = options.filterFunction(candidates, term);
      const ids = new Set<string>();
      for (let i = 0; i < matched.length; i++)
        ids.add(matched[i]!.id);
      return ids;
    }

    const foldedNeedle = foldAccents(term);
    if (!foldedNeedle)
      return null;

    const ids = new Set<string>();
    for (const [id, info] of items) {
      if (foldAccents(info.textValue()).includes(foldedNeedle))
        ids.add(id);
    }
    return ids;
  });

  function isItemMatched(id: string, localText?: string): boolean {
    if (!isFiltering.value || isVirtual.value)
      return true;
    const set = customFilteredSet.value;
    if (set !== null)
      return set.has(id);
    if (localText !== undefined)
      return defaultComboboxFilter([{ id, textValue: localText }], searchTerm.value).length > 0;
    return true;
  }

  function isGroupVisible(groupId: string): boolean {
    const groupSet = registeredGroups.value.get(groupId);
    if (!groupSet || groupSet.size === 0)
      return !isFiltering.value;
    if (!isFiltering.value || isVirtual.value)
      return true;
    const set = customFilteredSet.value;
    if (set === null)
      return true;
    for (const itemId of groupSet) {
      if (set.has(itemId))
        return true;
    }
    return false;
  }

  const filteredCount = computed<number>(() => {
    if (virtualAdapter.value)
      return virtualAdapter.value.totalCount();
    if (!isFiltering.value)
      return registeredCount.value;
    const set = customFilteredSet.value;
    return set === null ? registeredCount.value : set.size;
  });

  const filterState = computed<ComboboxFilterState>(() => {
    const items = registeredItems.value;
    const groups = registeredGroups.value;
    const set = customFilteredSet.value;

    if (set === null) {
      return {
        count: virtualAdapter.value ? virtualAdapter.value.totalCount() : items.size,
        items: new Set(items.keys()),
        groups: new Set(groups.keys()),
      };
    }

    const visibleGroups = new Set<string>();
    for (const [groupId, memberIds] of groups) {
      for (const itemId of memberIds) {
        if (set.has(itemId)) {
          visibleGroups.add(groupId);
          break;
        }
      }
    }

    return {
      count: set.size,
      items: set,
      groups: visibleGroups,
    };
  });

  // Known options & display formatting ---------------------------------------

  const knownOptions = computed<Array<ComboboxOptionItem<V>>>(() => {
    const out: Array<ComboboxOptionItem<V>> = [];
    const pushUnique = (opt: ComboboxOptionItem<V>) => {
      const idx = out.findIndex(existing => selection.same(existing.value, opt.value));
      if (idx === -1)
        out.push(opt);
      else if (!out[idx]!.label && opt.label)
        out.push(opt);
    };

    for (const opt of flattenOptions(toValue(options.items)))
      pushUnique(opt);

    for (const live of registeredItems.value.values())
      pushUnique({ value: live.value(), label: live.textValue(), disabled: live.disabled() });

    for (const cached of cachedOptions.value)
      pushUnique(cached);

    return out;
  });

  function formatDisplayValue(val: V | V[] | undefined): string {
    if (options.displayValue)
      return options.displayValue(val);
    if (val === undefined || val === null)
      return '';
    if (Array.isArray(val))
      return '';
    const match = knownOptions.value.find(opt => selection.same(opt.value, val));
    if (match?.label)
      return match.label;
    if (typeof val === 'object')
      return '';
    return String(val);
  }

  const displayText = computed(() => formatDisplayValue(selection.value.value));

  // Highlight / active-descendant --------------------------------------------

  const highlightedId = shallowRef<string | undefined>();
  const highlightedValue = shallowRef<V | undefined>();

  watch([highlightedId, () => virtualAdapter.value?.highlightedValue()], ([id]) => {
    if (virtualAdapter.value) {
      const vVal = virtualAdapter.value.highlightedValue();
      if (vVal === undefined) {
        options.onHighlight?.(undefined);
        return;
      }
      let matchedEl: HTMLElement | undefined;
      for (const info of registeredItems.value.values()) {
        if (selection.same(info.value(), vVal)) {
          matchedEl = info.element() ?? undefined;
          break;
        }
      }
      options.onHighlight?.({ value: vVal, ref: matchedEl });
      return;
    }

    if (!id) {
      options.onHighlight?.(undefined);
      return;
    }
    const info = registeredItems.value.get(id);
    if (!info) {
      options.onHighlight?.(undefined);
      return;
    }
    options.onHighlight?.({ value: info.value(), ref: info.element() ?? undefined });
  });

  function getOrderedVisibleEntries(): Array<ComboboxRegisteredItem<V>> {
    const entries: Array<ComboboxRegisteredItem<V>> = [];
    for (const info of registeredItems.value.values()) {
      if (!info.disabled() && isItemMatched(info.id, info.textValue()))
        entries.push(info);
    }
    if (entries.length <= 1)
      return entries;

    const allMounted = entries.every(e => e.element() !== null);
    if (allMounted)
      entries.sort((a, b) => byDomOrder(a.element()!, b.element()!));
    return entries;
  }

  function getVisibleItemElements(): HTMLElement[] {
    return getOrderedVisibleEntries()
      .map(entry => entry.element())
      .filter((el): el is HTMLElement => el !== null);
  }

  function highlightItemById(id: string | undefined, shouldScroll = true) {
    if (!id) {
      highlightedId.value = undefined;
      highlightedValue.value = undefined;
      return;
    }
    const info = registeredItems.value.get(id);
    if (!info || info.disabled())
      return;
    highlightedId.value = id;
    highlightedValue.value = info.value();
    if (shouldScroll)
      info.element()?.scrollIntoView({ block: 'nearest' });
  }

  function highlightFirstItem(shouldScroll = false) {
    if (virtualAdapter.value) {
      virtualAdapter.value.move('first', false);
      return;
    }
    const entries = getOrderedVisibleEntries();
    if (entries.length === 0) {
      highlightedId.value = undefined;
      highlightedValue.value = undefined;
      return;
    }
    highlightItemById(entries[0]!.id, shouldScroll);
  }

  function highlightSelectedOrFirst() {
    if (virtualAdapter.value) {
      virtualAdapter.value.highlightSelectedOrFirst();
      return;
    }
    const entries = getOrderedVisibleEntries();
    if (entries.length === 0) {
      highlightedId.value = undefined;
      highlightedValue.value = undefined;
      return;
    }
    const firstSelected = selection.values.value[0];
    if (firstSelected !== undefined) {
      const found = entries.find(entry => selection.same(entry.value(), firstSelected));
      if (found) {
        highlightItemById(found.id, true);
        return;
      }
    }
    highlightItemById(entries[0]!.id, false);
  }

  function moveHighlight(step: ComboboxMoveStep) {
    if (virtualAdapter.value) {
      virtualAdapter.value.move(step, loop.value);
      return;
    }
    const entries = getOrderedVisibleEntries();
    if (entries.length === 0)
      return;

    if (step === 'first') {
      highlightItemById(entries[0]!.id, true);
      return;
    }
    if (step === 'last') {
      highlightItemById(entries.at(-1)!.id, true);
      return;
    }

    const currentIdx = highlightedId.value
      ? entries.findIndex(entry => entry.id === highlightedId.value)
      : -1;

    let nextIdx: number;
    if (currentIdx === -1) {
      nextIdx = step > 0 ? 0 : entries.length - 1;
    }
    else if (Math.abs(step) > 1) {
      nextIdx = Math.max(0, Math.min(entries.length - 1, currentIdx + step));
    }
    else {
      nextIdx = currentIdx + step;
      if (nextIdx < 0 || nextIdx >= entries.length) {
        if (!loop.value)
          return;
        nextIdx = (nextIdx + entries.length) % entries.length;
      }
    }

    highlightItemById(entries[nextIdx]!.id, true);
  }

  function commitHighlighted(event: KeyboardEvent): boolean {
    if (virtualAdapter.value)
      return virtualAdapter.value.commitHighlighted(event);

    const id = highlightedId.value;
    if (!id)
      return false;
    const info = registeredItems.value.get(id);
    if (!info || info.disabled() || !isItemMatched(id, info.textValue()))
      return false;
    return info.select(event);
  }

  watch(filteredCount, (nextCount, prevCount) => {
    if (!open.value)
      return;
    if (nextCount === 0) {
      highlightedId.value = undefined;
      if (!isVirtual.value)
        highlightedValue.value = undefined;
      return;
    }
    if (
      (prevCount === 0 && nextCount > 0)
      || (highlightedId.value && !isItemMatched(highlightedId.value))
    ) {
      highlightFirstItem(false);
    }
  });

  // Actions ------------------------------------------------------------------

  function setSearchTerm(
    next: string,
    details?: ChangeInit<ComboboxSearchChangeReason>,
    userInputted = false,
  ): boolean {
    isUserInputted.value = userInputted;
    return searchModel.set(next, details ?? { reason: 'input', source: 'api' });
  }

  function setOpen(next: boolean, details?: ChangeInit<ComboboxOpenChangeReason>): boolean {
    if (next && disabled.value)
      return false;
    const changed = openModel.set(next, details ?? { reason: 'trigger', source: 'api' });
    return changed;
  }

  watch(open, (isOpen) => {
    if (isOpen) {
      if (!isUserInputted.value && searchTerm.value !== '')
        searchModel.set('', { reason: 'input', source: 'api' });
      void nextTick(() => {
        if (!open.value)
          return;
        inputElement.value?.focus({ preventScroll: true });
        if (isUserInputted.value)
          highlightFirstItem(false);
        else
          highlightSelectedOrFirst();
      });
    }
    else {
      highlightedId.value = undefined;
      highlightedValue.value = undefined;
      if (resetSearchTermOnBlur.value && searchTerm.value !== '')
        searchModel.set('', { reason: 'blur', source: 'api' });
      isUserInputted.value = false;
    }
  });

  watch(
    () => selection.values.value,
    () => {
      if (isUserInputted.value)
        return;
      if (!resetSearchTermOnSelect.value && searchTerm.value !== '')
        return;
      if (searchTerm.value !== '')
        searchModel.set('', { reason: 'select', source: 'api' });
    },
  );

  function selectValue(
    val: V,
    details?: ChangeInit<ComboboxValueChangeReason>,
    label?: string,
  ): boolean {
    if (disabled.value)
      return false;
    if (label)
      rememberOption(val, label);

    const init = details ?? { reason: 'select', source: 'api' };
    const changed = selection.select(val, init);

    if (selection.multiple.value) {
      inputElement.value?.focus({ preventScroll: true });
    }
    else {
      if (resetSearchTermOnSelect.value) {
        isUserInputted.value = false;
        if (searchTerm.value !== '')
          searchModel.set('', { reason: 'select', source: init.source, event: init.event });
      }
      setOpen(false, { reason: 'select', source: init.source, event: init.event });
    }

    return changed;
  }

  function clear(details?: ChangeInit<'clear'>) {
    if (disabled.value)
      return;
    const init = details ?? { reason: 'clear', source: 'user' };
    isUserInputted.value = false;
    searchModel.set('', init);
    if (resetModelValueOnClear.value)
      selection.set(selection.multiple.value ? [] : undefined, init);
    if (open.value) {
      void nextTick(() => {
        highlightFirstItem(false);
      });
    }
    inputElement.value?.focus({ preventScroll: true });
  }

  // Live region & native <form> integration ----------------------------------

  const announceText = computed(() =>
    filteredCount.value === 1 ? '1 result available.' : `${filteredCount.value} results available.`);

  const liveRegion = definePart(() => ({
    id: liveId.value,
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
    'data-primitives-combobox-announce': '',
    style: HIDDEN_STYLE,
  }));

  const name = computed(() => toValue(options.name));
  const form = computed(() => toValue(options.form));
  const hasFormControl = computed(() => Boolean(name.value));

  const hiddenInputs = computed<string[]>(() => {
    if (!name.value)
      return [];
    return selection.values.value.map(toFormValue);
  });

  const needsRequiredValidation = computed(() =>
    Boolean(name.value) && required.value && selection.values.value.length === 0);

  const validationInput = definePart(() => ({
    type: 'text',
    value: '',
    form: form.value,
    required: true,
    disabled: disabled.value || undefined,
    tabindex: -1,
    'aria-hidden': 'true',
    style: HIDDEN_STYLE,
    onFocus: () => {
      inputElement.value?.focus();
    },
  }), validationElement.setRef);

  const owningForm = () => {
    if (form.value)
      return globalThis.document?.getElementById(form.value);
    return (
      inputElement.value?.form
      ?? validationElement.el.value?.form
      ?? anchorElement.value?.closest('form')
      ?? inputElement.value?.closest('form')
      ?? null
    );
  };

  useEventListener<Event>(() => (hasFormControl.value ? owningForm() : undefined), 'reset', () => {
    isUserInputted.value = Boolean(initialSearch);
    searchModel.set(initialSearch, { reason: 'reset', source: 'user' });
    selection.set(initialValue, { reason: 'reset', source: 'user' });
  });

  // Agent bridge -------------------------------------------------------------

  useAgentDescriptor({
    kind: 'combobox',
    element: () => inputElement.value ?? anchorElement.value ?? triggerElement.value,
    owns: () =>
      [anchorElement.value, triggerElement.value, contentElement.value].filter(
        (el): el is HTMLElement => el !== null,
      ),
    disabled: () => disabled.value,
    state: () => ({
      value: selection.value.value ?? (selection.multiple.value ? [] : null),
      open: open.value,
      searchTerm: searchTerm.value,
    }),
    items: () =>
      knownOptions.value.map(opt => ({
        value: opt.value,
        label: opt.label,
        disabled: opt.disabled,
      })),
    actions: {
      setOpen: (next: boolean) => setOpen(Boolean(next), { reason: 'trigger', source: 'agent' }),
      setValue: (next: V) => {
        if (disabled.value)
          return false;
        if (selection.multiple.value && Array.isArray(next))
          return selection.set(next, { reason: 'select', source: 'agent' });
        return selectValue(next, { reason: 'select', source: 'agent' });
      },
      setSearch: (query: string) => {
        if (disabled.value)
          return false;
        const text = String(query ?? '');
        const ok = setSearchTerm(text, { reason: 'input', source: 'agent' }, text.length > 0);
        if (!open.value && text.length > 0)
          setOpen(true, { reason: 'input', source: 'agent' });
        return ok;
      },
      clear: () => {
        if (disabled.value)
          return false;
        clear({ reason: 'clear', source: 'agent' });
        return true;
      },
    },
  });

  return {
    value: selection.value,
    values: selection.values,
    multiple: selection.multiple,
    open,
    searchTerm,
    isUserInputted,
    isFiltering,
    isVirtual,
    filteredCount,
    filterState,
    filterFunction: () => options.filterFunction,
    dir,
    disabled,
    required,
    loop,
    resetSearchTermOnBlur,
    resetSearchTermOnSelect,
    resetModelValueOnClear,
    openOnFocus,
    openOnClick,
    highlightOnHover,
    ignoreFilter,
    displayText,
    knownOptions,
    highlightedId,
    highlightedValue,
    popper,
    baseId,
    inputId,
    contentId,
    anchorElement,
    inputElement,
    triggerElement,
    contentElement,
    contentRendered,
    rendered: contentRendered,
    announceText,
    name,
    form,
    hasFormControl,
    hiddenInputs,
    needsRequiredValidation,
    registerPresence,
    registerItem,
    updateItem,
    unregisterItem,
    registerGroup,
    unregisterGroup,
    setVirtualAdapter,
    rememberOption,
    isItemMatched,
    isGroupVisible,
    isSelected: selection.isSelected,
    same: selection.same,
    formatDisplayValue,
    getVisibleItemElements,
    highlightItemById,
    highlightFirstItem,
    highlightSelectedOrFirst,
    moveHighlight,
    commitHighlighted,
    setOpen,
    setSearchTerm,
    select: selectValue,
    set: selection.set,
    clear,
    parts: {
      liveRegion,
      validationInput,
    },
  };
}

export type UseComboboxReturn<V = string> = ReturnType<typeof useCombobox<V>>;

/** Value-agnostic view of `useCombobox` consumed by non-option child composables. */
export type ComboboxMembership = Pick<
  UseComboboxReturn<unknown>,
  | 'open'
  | 'multiple'
  | 'searchTerm'
  | 'isUserInputted'
  | 'isFiltering'
  | 'isVirtual'
  | 'filteredCount'
  | 'filterState'
  | 'filterFunction'
  | 'dir'
  | 'disabled'
  | 'required'
  | 'loop'
  | 'resetSearchTermOnBlur'
  | 'resetSearchTermOnSelect'
  | 'resetModelValueOnClear'
  | 'openOnFocus'
  | 'openOnClick'
  | 'highlightOnHover'
  | 'ignoreFilter'
  | 'displayText'
  | 'highlightedId'
  | 'popper'
  | 'baseId'
  | 'inputId'
  | 'contentId'
  | 'anchorElement'
  | 'inputElement'
  | 'triggerElement'
  | 'contentElement'
  | 'contentRendered'
  | 'rendered'
  | 'announceText'
  | 'registerPresence'
  | 'registerGroup'
  | 'unregisterGroup'
  | 'isItemMatched'
  | 'isGroupVisible'
  | 'highlightItemById'
  | 'highlightFirstItem'
  | 'highlightSelectedOrFirst'
  | 'moveHighlight'
  | 'commitHighlighted'
  | 'setOpen'
  | 'setSearchTerm'
  | 'clear'
  | 'parts'
>;
