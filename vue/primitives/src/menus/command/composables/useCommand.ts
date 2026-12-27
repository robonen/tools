import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { InputHTMLAttributes, MaybeRefOrGetter, ShallowRef } from 'vue';
import type { SelectionBehavior, SelectionBy } from '../../../core/behaviors/useListSelection';
import type { Direction } from '../../../utilities/config-provider';
import type { CommandFilterFunction } from './filter';
import { getAccessibleName } from '@robonen/platform/browsers';
import { useControllable, useEventListener, useId, useKeymap } from '@robonen/vue';
import { computed, nextTick, readonly, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useCollection } from '../../../core/behaviors/useCollection';
import { HIDDEN_STYLE, toFormValue } from '../../../core/behaviors/useFormControl';
import { useListSelection } from '../../../core/behaviors/useListSelection';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';
import { defaultCommandFilter } from './filter';

export type CommandChangeReason = 'press' | 'keyboard' | 'clear' | 'reset';
export type CommandSearchReason = 'input' | 'clear' | 'select' | 'reset';
export type CommandNavAction = 'next' | 'prev' | 'first' | 'last';

export interface CommandSelectDetail<V = string> {
  value: V;
  originalEvent?: Event;
}

export interface CommandItemData<V = unknown> {
  id: () => string;
  value: () => V;
  text: () => string;
  score: () => number;
  selectable: () => boolean;
  element: () => HTMLElement | null;
  dispatchSelect: (originalEvent?: Event) => boolean;
}

export interface UseCommandOptions<V = string> {
  /** Controlled committed selection (`v-model`): a value, or an array when `multiple`. */
  modelValue?: MaybeRefOrGetter<V | V[] | undefined>;
  /** Initial uncontrolled selection. */
  defaultValue?: V | V[];
  /** Allow selecting multiple items (`modelValue` becomes `V[]`). @default false */
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** How item values are compared: a property key or a comparator. @default deep equality */
  by?: SelectionBy<V>;
  /**
   * `'replace'` commits/replaces the selection on click or Enter; `'toggle'`
   * deselects an already-selected value. Defaults to `'toggle'` when `multiple`
   * is true and `'replace'` otherwise.
   */
  selectionBehavior?: MaybeRefOrGetter<SelectionBehavior | undefined>;
  /** Controlled search query (`v-model:searchTerm`). */
  searchTerm?: MaybeRefOrGetter<string | undefined>;
  /** Initial uncontrolled search query. @default '' */
  defaultSearchTerm?: MaybeRefOrGetter<string | undefined>;
  /** Custom scoring filter returning `0..1` (`0` hides the item). */
  filter?: MaybeRefOrGetter<CommandFilterFunction | undefined>;
  /** Automatically filter and rank registered items by `searchTerm`. @default true */
  shouldFilter?: MaybeRefOrGetter<boolean | undefined>;
  /** Wrap keyboard navigation at the start and end of the list. @default false */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Disable the entire command palette. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Highlight items under mouse/pen movement. @default true */
  highlightOnHover?: MaybeRefOrGetter<boolean | undefined>;
  /** Clear `searchTerm` automatically after an item is selected. @default false */
  resetSearchOnSelect?: MaybeRefOrGetter<boolean | undefined>;
  /** Accessible name for the palette, search box, and option list. @default 'Command palette' */
  label?: MaybeRefOrGetter<string | undefined>;
  /** Reading direction (`'ltr'` or `'rtl'`), falling back to `ConfigProvider`. */
  dir?: MaybeRefOrGetter<Direction | undefined>;
  /** Native `<form>` field name; submits one hidden input per selected value. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** External `<form>` id to associate hidden inputs with. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Require at least one committed value for native form validation. @default false */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Extra key bindings for moving the highlight (`next`, `prev`, `first`, `last`). */
  keymap?: MaybeRefOrGetter<Keymap<CommandNavAction> | undefined>;
  /** Base id for generated ARIA element ids. */
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (value: V | V[] | undefined, details: ChangeDetails<CommandChangeReason>) => void;
  onChange?: (value: V | V[] | undefined, details: ChangeDetails<CommandChangeReason>) => void;
  onBeforeSearchChange?: (term: string, details: ChangeDetails<CommandSearchReason>) => void;
  onSearchChange?: (term: string, details: ChangeDetails<CommandSearchReason>) => void;
  onHighlight?: (value: V | undefined) => void;
}

const DEFAULT_KEYMAP: Keymap<CommandNavAction> = {
  ArrowDown: 'next',
  ArrowUp: 'prev',
  Home: 'first',
  End: 'last',
  PageUp: 'first',
  PageDown: 'last',
  'Shift+ArrowDown': 'next',
  'Shift+ArrowUp': 'prev',
  'Shift+Home': 'first',
  'Shift+End': 'last',
  'Shift+PageUp': 'first',
  'Shift+PageDown': 'last',
};

interface ScoredEntry<V> {
  itemId: string;
  value: V;
  score: number;
  domIndex: number;
  element: HTMLElement | null;
  data: CommandItemData<V>;
}

/**
 * Searchable, keyboard-first command palette and picker: owns the search query,
 * ranked fuzzy/keyword filtering, cached document-order item collection, virtual
 * highlight (`aria-activedescendant`), single/multiple selection with `by`
 * equality, polite result-count announcements, native form submission, and an
 * agent bridge descriptor.
 */
export function useCommand<V = string>(options: UseCommandOptions<V> = {}) {
  const rootElement = useElement<HTMLElement>();
  const listElement = shallowRef<HTMLElement | null>(null);
  const inputElement = shallowRef<HTMLInputElement | null>(null);
  const hasInput = shallowRef(false);

  const initialValue = options.defaultValue;
  const initialSearch = toValue(options.defaultSearchTerm) ?? '';

  const selection = useListSelection<V, CommandChangeReason>({
    modelValue: options.modelValue,
    defaultValue: initialValue,
    multiple: options.multiple,
    by: options.by,
    behavior: () => toValue(options.selectionBehavior) ?? (toValue(options.multiple) === true ? 'toggle' : 'replace'),
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const search = useControllable<string, CommandSearchReason>({
    value: options.searchTerm,
    defaultValue: initialSearch,
    onBeforeChange: options.onBeforeSearchChange,
    onChange: options.onSearchChange,
  });

  const dir = useDirection(() => toValue(options.dir));
  const disabled = computed(() => toValue(options.disabled) === true);
  const shouldFilter = computed(() => toValue(options.shouldFilter) !== false);
  const loop = computed(() => toValue(options.loop) === true);
  const highlightOnHover = computed(() => toValue(options.highlightOnHover) !== false);
  const label = computed(() => toValue(options.label) ?? 'Command palette');
  const baseId = useId(() => toValue(options.id), 'command');
  const listId = computed(() => `${baseId.value}-list`);

  const collection = useCollection<string, CommandItemData<V>>();
  /** Insertion-ordered map for O(1) initial highlight and lookup without DOM sorting. */
  const registry = new Map<string, CommandItemData<V>>();
  const selectableRevision = shallowRef(0);
  const matchedCount = shallowRef(0);
  const forceMountedCount = shallowRef(0);
  const emptyVisibleCount = shallowRef(0);
  const loadingCount = shallowRef(0);

  const bumpSelectable = () => {
    selectableRevision.value++;
  };

  /** Evaluates an item's filter score; avoids reading `text` when no search filter is active. */
  function scoreText(text: () => string, keywords: () => readonly string[]): number {
    const term = search.value.value;
    if (!shouldFilter.value || term.length === 0)
      return 1;
    const fn = toValue(options.filter) ?? defaultCommandFilter;
    return fn(text(), term, keywords());
  }

  function registerEntry(itemId: string, data: CommandItemData<V>) {
    registry.set(itemId, data);
    bumpSelectable();
  }

  function unregisterEntry(itemId: string) {
    if (registry.delete(itemId))
      bumpSelectable();
  }

  function getSelectableEntries(): Array<ScoredEntry<V>> {
    const ordered = collection.items();
    const applyRanking = shouldFilter.value && search.value.value.length > 0;
    const out: Array<ScoredEntry<V>> = [];

    for (let i = 0; i < ordered.length; i++) {
      const entry = ordered[i]!;
      if (entry.disabled || !entry.data.selectable())
        continue;
      out.push({
        itemId: entry.key,
        value: entry.data.value(),
        score: applyRanking ? entry.data.score() : 1,
        domIndex: i,
        element: entry.element,
        data: entry.data,
      });
    }

    if (applyRanking)
      out.sort((a, b) => b.score - a.score || a.domIndex - b.domIndex);

    return out;
  }

  const filteredCount = readonly(matchedCount);
  const selectableValues = computed<V[]>(() => {
    void selectableRevision.value;
    void search.value.value;
    return getSelectableEntries().map(entry => entry.value);
  });

  const hasVisibleOptions = computed(() => matchedCount.value > 0 || forceMountedCount.value > 0);

  const highlighted = shallowRef<V | undefined>();
  const activeOptionId = shallowRef<string | undefined>();
  let anchor: V | undefined;

  const isHighlighted = (val: V): boolean =>
    highlighted.value !== undefined && selection.same(highlighted.value, val);

  function findDataByValue(val: V): CommandItemData<V> | undefined {
    for (const data of registry.values()) {
      if (data.selectable() && selection.same(data.value(), val))
        return data;
    }
    return undefined;
  }

  function firstUnfilteredSelectable(): CommandItemData<V> | undefined {
    for (const data of registry.values()) {
      if (data.selectable())
        return data;
    }
    return undefined;
  }

  function highlight(val: V | undefined, scroll = true, knownData?: CommandItemData<V>) {
    const sameVal = (val === undefined && highlighted.value === undefined)
      || (val !== undefined && highlighted.value !== undefined && selection.same(highlighted.value, val));

    const data = val === undefined ? undefined : (knownData ?? findDataByValue(val));
    activeOptionId.value = data?.id();

    if (sameVal)
      return;

    highlighted.value = val;
    options.onHighlight?.(val);

    if (scroll && data)
      data.element()?.scrollIntoView?.({ block: 'nearest' });
  }

  // Keep the best matching item highlighted as search results or selectable items change.
  watch(
    [() => search.value.value, selectableRevision, shouldFilter] as const,
    ([term, , filterOn], prev) => {
      const prevTerm = prev?.[0];
      const current = highlighted.value;
      const rankingActive = filterOn && term.length > 0;

      if (term === prevTerm && current !== undefined) {
        const existing = findDataByValue(current);
        if (existing) {
          activeOptionId.value = existing.id();
          return;
        }
      }

      // Fast O(1) path when no query ranking is active: take the first registered selectable item without sorting DOM.
      if (!rankingActive) {
        const first = firstUnfilteredSelectable();
        highlight(first?.value(), false, first);
        return;
      }

      const top = getSelectableEntries()[0];
      highlight(top?.value, false, top?.data);
    },
    { immediate: true, flush: 'post' },
  );

  function setSearchTerm(term: string, details?: ChangeInit<CommandSearchReason>): boolean {
    if (disabled.value)
      return false;
    return search.set(term, details ?? { reason: 'input', source: 'api' });
  }

  function selectData(
    data: CommandItemData<V>,
    details: ChangeInit<CommandChangeReason>,
    modifiers: { shift?: boolean; toggle?: boolean } = {},
  ): boolean {
    if (disabled.value)
      return false;

    const proceed = data.dispatchSelect(details.event);
    if (!proceed)
      return false;

    const val = data.value();
    highlight(val, false, data);

    let changed: boolean;
    if (selection.multiple.value && selection.behavior.value === 'replace' && modifiers.shift && anchor !== undefined) {
      changed = selection.selectRange(selectableValues.value, anchor, val, details);
    }
    else {
      anchor = val;
      changed = selection.select(val, details, modifiers.toggle);
    }

    if (toValue(options.resetSearchOnSelect) === true && search.value.value.length > 0)
      search.set('', { reason: 'select', source: details.source, event: details.event });

    return changed;
  }

  function select(
    val: V,
    details?: ChangeInit<CommandChangeReason>,
    modifiers: { shift?: boolean; toggle?: boolean } = {},
  ): boolean {
    if (disabled.value)
      return false;

    const data = findDataByValue(val);
    if (data)
      return selectData(data, details ?? { reason: 'press', source: 'api' }, modifiers);

    anchor = val;
    return selection.select(val, details ?? { reason: 'press', source: 'api' }, modifiers.toggle);
  }

  function commitHighlighted(details?: ChangeInit<CommandChangeReason>, modifiers: { shift?: boolean; toggle?: boolean } = {}): boolean {
    const cur = highlighted.value;
    if (cur === undefined)
      return false;
    const data = findDataByValue(cur);
    if (!data)
      return false;
    return selectData(data, details ?? { reason: 'keyboard', source: 'user' }, modifiers);
  }

  function clear(resetValue = false, details?: ChangeInit<CommandSearchReason>) {
    if (disabled.value)
      return;

    const init = details ?? { reason: 'clear', source: 'user' };
    search.set('', init);

    if (resetValue) {
      selection.set(selection.multiple.value ? [] : undefined, {
        reason: 'clear',
        source: init.source,
        event: init.event,
      });
    }

    const inputEl = inputElement.value;
    if (inputEl) {
      if (inputEl.value !== '')
        inputEl.value = '';
      if (init.source !== 'agent')
        inputEl.focus();
    }
  }

  let composing = false;
  const onCompositionStart = () => {
    composing = true;
  };
  const onCompositionEnd = () => {
    void nextTick(() => {
      composing = false;
    });
  };

  const { resolve } = useKeymap<CommandNavAction>(DEFAULT_KEYMAP, () => toValue(options.keymap));

  function moveEntry(action: CommandNavAction): ScoredEntry<V> | undefined {
    const list = getSelectableEntries();
    if (list.length === 0)
      return undefined;

    if (action === 'first')
      return list[0];
    if (action === 'last')
      return list.at(-1);

    const step = action === 'next' ? 1 : -1;
    const cur = highlighted.value;
    const index = cur === undefined ? -1 : list.findIndex(entry => selection.same(entry.value, cur));

    if (index === -1)
      return step === 1 ? list[0] : list.at(-1);

    let nextIndex = index + step;
    if (nextIndex < 0 || nextIndex >= list.length) {
      if (!loop.value)
        return list[index];
      nextIndex = (nextIndex + list.length) % list.length;
    }

    return list[nextIndex];
  }

  function move(action: CommandNavAction): V | undefined {
    return moveEntry(action)?.value;
  }

  function onKeydown(event: KeyboardEvent, fromInput = true): boolean {
    if (disabled.value || event.isComposing || event.keyCode === 229 || composing)
      return false;

    const action = resolve(event);
    if (action) {
      event.preventDefault();
      const next = moveEntry(action);
      if (next !== undefined) {
        highlight(next.value, true, next.data);
        if (event.shiftKey && selection.multiple.value && selection.behavior.value === 'replace')
          selectData(next.data, { reason: 'keyboard', source: 'user', event }, { shift: true });
      }
      return true;
    }

    if (event.key === 'Enter' || (event.key === ' ' && !fromInput)) {
      if (highlighted.value === undefined || !findDataByValue(highlighted.value))
        return false;
      event.preventDefault();
      commitHighlighted(
        { reason: 'keyboard', source: 'user', event },
        { toggle: (!fromInput && event.key === ' ') || event.ctrlKey || event.metaKey },
      );
      return true;
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && selection.multiple.value && !fromInput) {
      event.preventDefault();
      selection.set(selectableValues.value, { reason: 'keyboard', source: 'user', event });
      return true;
    }

    return false;
  }

  const announceText = computed(() => {
    const count = filteredCount.value;
    return count === 1 ? '1 result available.' : `${count} results available.`;
  });

  // Form participation -------------------------------------------------------

  const name = computed(() => toValue(options.name));
  const hasFormInput = computed(() => Boolean(name.value));

  const hiddenInputs = computed<InputHTMLAttributes[]>(() => {
    if (!hasFormInput.value)
      return [];

    const common: InputHTMLAttributes = {
      name: name.value,
      form: toValue(options.form),
      disabled: disabled.value || undefined,
      'aria-hidden': 'true',
      tabindex: -1,
      inert: true,
      style: HIDDEN_STYLE,
    };

    const selected = selection.values.value;
    if (selected.length === 0) {
      return toValue(options.required) === true
        ? [{ ...common, name: undefined, type: 'text', value: '', required: true }]
        : [];
    }

    return selected.map(val => ({ ...common, type: 'hidden', value: toFormValue(val) }));
  });

  const owningForm = () => {
    const id = toValue(options.form);
    return id ? globalThis.document?.getElementById(id) : rootElement.el.value?.closest('form');
  };

  useEventListener<Event>(() => (hasFormInput.value ? owningForm() : undefined), 'reset', () => {
    selection.set(initialValue, { reason: 'reset', source: 'user' });
    search.set(initialSearch, { reason: 'reset', source: 'user' });
  });

  // Parts --------------------------------------------------------------------

  const root = definePart(() => ({
    role: 'group',
    'aria-label': label.value,
    dir: dir.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-primitives-command-root': '',
  }), rootElement.setRef);

  const liveRegion = definePart(() => ({
    role: 'status',
    'aria-live': 'polite' as const,
    'aria-atomic': 'true',
    style: HIDDEN_STYLE,
  }));

  useAgentDescriptor({
    kind: 'command',
    element: () => rootElement.el.value,
    disabled: () => disabled.value,
    state: () => ({
      value: selection.value.value ?? (selection.multiple.value ? [] : null),
      searchTerm: search.value.value,
      filteredCount: filteredCount.value,
    }),
    items: () => collection.items().map(entry => ({
      value: entry.data.value(),
      label: entry.element ? (getAccessibleName(entry.element) || entry.data.text()) : entry.data.text(),
      disabled: entry.disabled,
    })),
    actions: {
      setValue: (val: V) => {
        if (disabled.value)
          return false;
        if (selection.multiple.value && Array.isArray(val))
          return selection.set(val, { reason: 'press', source: 'agent' });
        return select(val, { reason: 'press', source: 'agent' });
      },
      setSearch: (term: string) => setSearchTerm(String(term), { reason: 'input', source: 'agent' }),
      clear: (resetValue?: boolean) => clear(Boolean(resetValue), { reason: 'clear', source: 'agent' }),
    },
  });

  return {
    value: selection.value,
    values: selection.values,
    multiple: selection.multiple,
    searchTerm: search.value,
    highlighted: readonly(highlighted),
    filteredCount,
    selectableValues,
    announceText,
    disabled,
    dir,
    label,
    loop,
    shouldFilter,
    highlightOnHover,
    baseId,
    listId,
    element: rootElement.el,
    listElement,
    inputElement,
    hasInput,
    hasVisibleOptions,
    matchedCount: matchedCount as ShallowRef<number>,
    forceMountedCount: forceMountedCount as ShallowRef<number>,
    emptyVisibleCount,
    loadingCount,
    activeOptionId: readonly(activeOptionId),
    hasFormInput,
    hiddenInputs,
    collection,
    scoreText,
    registerEntry,
    unregisterEntry,
    bumpSelectable,
    isSelected: selection.isSelected,
    isHighlighted,
    same: selection.same,
    select,
    set: selection.set,
    commitHighlighted,
    commitSelected: commitHighlighted,
    setSearchTerm,
    clear,
    highlight,
    move,
    onKeydown,
    onCompositionStart,
    onCompositionEnd,
    parts: { root, liveRegion },
  };
}

export type UseCommandReturn<V = string> = ReturnType<typeof useCommand<V>>;

/** Narrow, value-agnostic view of `useCommand` accepted by non-item child composables. */
export type CommandMembership = Pick<
  UseCommandReturn<unknown>,
  | 'baseId'
  | 'listId'
  | 'label'
  | 'disabled'
  | 'multiple'
  | 'searchTerm'
  | 'filteredCount'
  | 'hasInput'
  | 'hasVisibleOptions'
  | 'emptyVisibleCount'
  | 'loadingCount'
  | 'activeOptionId'
  | 'listElement'
  | 'inputElement'
  | 'setSearchTerm'
  | 'clear'
  | 'onKeydown'
  | 'onCompositionStart'
  | 'onCompositionEnd'
>;
