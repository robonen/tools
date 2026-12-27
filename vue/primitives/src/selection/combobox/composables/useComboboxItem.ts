import type { ComputedRef, MaybeRefOrGetter } from 'vue';
import type { ComboboxVirtualRowContext } from './context';
import type { ComboboxMembership, UseComboboxReturn } from './useCombobox';
import { useId } from '@robonen/vue';
import { computed, onScopeDispose, readonly, shallowRef, toValue, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';
import { isTruthy } from './filter';

export const COMBOBOX_ITEM_SELECT_EVENT = 'combobox.itemSelect';

export interface ComboboxItemSelectDetail<V = string> {
  value: V;
  originalEvent: Event;
}

export type ComboboxItemSelectEvent<V = string> = CustomEvent<ComboboxItemSelectDetail<V>>;

export interface UseComboboxItemOptions<V = string> {
  /** The root combobox (`useCombobox`). */
  combobox: UseComboboxReturn<V>;
  /** Optional enclosing group (`useComboboxGroup`). */
  group?: UseComboboxGroupReturn | null;
  /** Optional virtual row metadata (`ComboboxVirtualizer`). */
  virtualRow?: ComboboxVirtualRowContext | null;
  /** Option value (must not be an empty string `""`). */
  value: MaybeRefOrGetter<V>;
  /** Explicit searchable text label. Falls back to element `textContent`. */
  textValue?: MaybeRefOrGetter<string | undefined>;
  /** Disable this option. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Explicit element id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Cancelable callback fired before selection commits (`event.preventDefault()` blocks change). */
  onSelect?: (event: ComboboxItemSelectEvent<V>) => void;
}

/**
 * Selectable option (`role="option"`) inside `ComboboxContent`: rejects empty
 * `""` values, registers with `useCombobox` for filtering and keyboard
 * `Enter` selection, unmounts non-matching DOM via `rendered` (`v-if`) after
 * measuring text, stamps `aria-posinset` / `aria-setsize` inside
 * `ComboboxVirtualizer`, and dispatches a cancelable `combobox.itemSelect`
 * `CustomEvent`.
 */
export function useComboboxItem<V = string>(options: UseComboboxItemOptions<V>) {
  const { combobox, group = null, virtualRow = null } = options;

  const initialVal = toValue(options.value);
  if ((initialVal as unknown) === '') {
    throw new Error(
      '[ComboboxItem] `value` must not be an empty string — use `undefined` to clear the selection.',
    );
  }

  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), `${combobox.baseId.value}-item`);
  const domText = shallowRef('');
  const hasMeasuredDom = shallowRef(false);

  const value = computed<V>(() => {
    const val = toValue(options.value);
    if ((val as unknown) === '') {
      throw new Error(
        '[ComboboxItem] `value` must not be an empty string — use `undefined` to clear the selection.',
      );
    }
    return val;
  });

  const hasExplicitText = computed(() => toValue(options.textValue) !== undefined);

  function resolvedText(): string {
    const explicit = toValue(options.textValue);
    if (explicit !== undefined)
      return explicit;
    if (domText.value)
      return domText.value;
    const val = value.value;
    return typeof val === 'string' || typeof val === 'number' ? String(val) : '';
  }

  const disabled = computed(() => combobox.disabled.value || isTruthy(toValue(options.disabled)));
  const selected = computed(() => combobox.isSelected(value.value));
  const matched = computed(() => combobox.isItemMatched(id.value, resolvedText()));
  const rendered = computed(() => matched.value || (!hasExplicitText.value && !hasMeasuredDom.value));

  const highlighted = computed(() => {
    if (combobox.isVirtual.value) {
      return combobox.highlightedValue.value !== undefined
        && combobox.same(value.value, combobox.highlightedValue.value);
    }
    return combobox.highlightedId.value === id.value;
  });

  // Sync `highlightedId` when a virtualized highlighted row mounts into the DOM window.
  watch(
    () => [combobox.isVirtual.value, highlighted.value, element.el.value] as const,
    ([isVirt, isHi, el]) => {
      if (isVirt && isHi && el && combobox.highlightedId.value !== id.value)
        combobox.highlightedId.value = id.value;
    },
    { immediate: true, flush: 'sync' },
  );

  function trySelect(originalEvent: Event): boolean {
    if (disabled.value)
      return false;

    const selectEvent: ComboboxItemSelectEvent<V> = new CustomEvent(COMBOBOX_ITEM_SELECT_EVENT, {
      bubbles: false,
      cancelable: true,
      detail: { value: value.value, originalEvent },
    });

    options.onSelect?.(selectEvent);
    if (selectEvent.defaultPrevented)
      return false;

    element.el.value?.dispatchEvent(selectEvent);
    if (selectEvent.defaultPrevented)
      return false;

    combobox.select(
      value.value,
      {
        reason: originalEvent instanceof KeyboardEvent ? 'keyboard' : 'select',
        source: 'user',
        event: originalEvent,
      },
      resolvedText(),
    );
    return true;
  }

  const groupId = group?.id.value;
  const entry = {
    id: id.value,
    groupId,
    value: () => value.value,
    textValue: resolvedText,
    disabled: () => disabled.value,
    element: () => element.el.value,
    select: trySelect,
  };

  combobox.registerItem(entry);

  watch(
    () => [value.value, toValue(options.textValue), disabled.value, domText.value] as const,
    () => {
      combobox.updateItem(entry);
    },
  );

  onScopeDispose(() => {
    combobox.unregisterItem(id.value, groupId);
  });

  const setItemRef = (val: unknown) => {
    const htmlEl = val instanceof HTMLElement ? val : null;
    const changed = element.el.value !== htmlEl;
    element.setRef(htmlEl);
    if (changed && htmlEl) {
      if (toValue(options.textValue) === undefined)
        domText.value = htmlEl.textContent?.trim() ?? '';
      hasMeasuredDom.value = true;
    }
  };

  const item = definePart(() => ({
    id: id.value,
    role: 'option',
    tabindex: -1,
    hidden: !matched.value || undefined,
    'aria-selected': selected.value,
    'aria-disabled': disabled.value || undefined,
    'aria-posinset': virtualRow ? virtualRow.posinset() : undefined,
    'aria-setsize': virtualRow ? virtualRow.setsize() : undefined,
    'data-state': selected.value ? 'checked' : 'unchecked',
    'data-highlighted': highlighted.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-primitives-combobox-item': '',
    onPointerdown: (event: PointerEvent) => {
      // Keep focus on ComboboxInput when clicking an option.
      if (event.button === 0 && !event.ctrlKey)
        event.preventDefault();
    },
    onClick: (event: MouseEvent) => {
      if (disabled.value || event.defaultPrevented)
        return;
      event.preventDefault();
      trySelect(event);
    },
    onPointermove: () => {
      if (disabled.value || !combobox.highlightOnHover.value)
        return;
      if (combobox.isVirtual.value) {
        combobox.highlightedId.value = id.value;
        combobox.highlightedValue.value = value.value;
      }
      else if (combobox.highlightedId.value !== id.value) {
        combobox.highlightItemById(id.value, false);
      }
    },
  }), setItemRef);

  return {
    id,
    value,
    selected,
    highlighted,
    disabled,
    visible: matched,
    rendered,
    element: element.el,
    parts: { item },
  };
}

export type UseComboboxItemReturn<V = string> = ReturnType<typeof useComboboxItem<V>>;

export interface ComboboxItemIndicatorTarget {
  id: ComputedRef<string>;
  selected: ComputedRef<boolean>;
  disabled: ComputedRef<boolean>;
}

export interface UseComboboxItemIndicatorOptions {
  /** The option this indicator belongs to (`useComboboxItem`). */
  item: ComboboxItemIndicatorTarget;
  /** Keep mounted while unselected. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Decorative selection indicator (`aria-hidden="true"`) inside `ComboboxItem`.
 */
export function useComboboxItemIndicator(options: UseComboboxItemIndicatorOptions) {
  const { item } = options;
  const element = useElement<HTMLElement>();

  const rendered = computed(() => isTruthy(toValue(options.forceMount)) || item.selected.value);

  const indicator = definePart(() => ({
    'aria-hidden': 'true',
    'data-state': item.selected.value ? 'checked' : 'unchecked',
    'data-primitives-combobox-item-indicator': '',
  }), element.setRef);

  return {
    rendered,
    element: element.el,
    parts: { indicator },
  };
}

export type UseComboboxItemIndicatorReturn = ReturnType<typeof useComboboxItemIndicator>;

export interface UseComboboxGroupOptions {
  /** The combobox (`useCombobox`). */
  combobox: ComboboxMembership;
  /** Explicit element id. */
  id?: MaybeRefOrGetter<string | undefined>;
}

/**
 * Option group (`role="group"`) inside `ComboboxViewport`: hides itself when
 * none of its child options match the current search query, and only emits
 * `aria-labelledby` while a `ComboboxLabel` is mounted inside it.
 */
export function useComboboxGroup(options: UseComboboxGroupOptions) {
  const { combobox } = options;
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), `${combobox.baseId.value}-group`);
  const labelId = shallowRef<string | undefined>();

  combobox.registerGroup(id.value);
  onScopeDispose(() => {
    combobox.unregisterGroup(id.value);
  });

  const visible = computed(() => combobox.isGroupVisible(id.value));

  function registerLabel(nextId: string) {
    labelId.value = nextId;
    return () => {
      if (labelId.value === nextId)
        labelId.value = undefined;
    };
  }

  const group = definePart(() => ({
    id: id.value,
    role: 'group',
    hidden: !visible.value || undefined,
    'aria-labelledby': labelId.value,
    'data-primitives-combobox-group': '',
  }), element.setRef);

  return {
    id,
    labelId: readonly(labelId),
    visible,
    registerLabel,
    element: element.el,
    parts: { group },
  };
}

export type UseComboboxGroupReturn = ReturnType<typeof useComboboxGroup>;

export interface UseComboboxLabelOptions {
  /** Optional enclosing group (`useComboboxGroup`). */
  group?: UseComboboxGroupReturn | null;
  /** Explicit element id. */
  id?: MaybeRefOrGetter<string | undefined>;
}

/**
 * Heading label for a `ComboboxGroup`, automatically linked to the group's
 * `aria-labelledby` while mounted.
 */
export function useComboboxLabel(options: UseComboboxLabelOptions = {}) {
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'combobox-group-label');

  if (options.group) {
    const unregister = options.group.registerLabel(id.value);
    onScopeDispose(unregister);
  }

  const label = definePart(() => ({
    id: id.value,
    'data-primitives-combobox-label': '',
  }), element.setRef);

  return {
    id,
    element: element.el,
    parts: { label },
  };
}

export type UseComboboxLabelReturn = ReturnType<typeof useComboboxLabel>;

export interface UseComboboxEmptyOptions {
  /** The combobox (`useCombobox`). */
  combobox: ComboboxMembership;
  /** Render even when matching options exist. @default false */
  always?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * Empty-state fallback (`role="presentation"`) rendered when zero options match
 * the search query (or unconditionally when `always` is true).
 */
export function useComboboxEmpty(options: UseComboboxEmptyOptions) {
  const { combobox } = options;
  const element = useElement<HTMLElement>();

  const rendered = computed(() =>
    isTruthy(toValue(options.always)) || combobox.filteredCount.value === 0);

  const empty = definePart(() => ({
    role: 'presentation',
    'data-primitives-combobox-empty': '',
  }), element.setRef);

  return {
    rendered,
    element: element.el,
    parts: { empty },
  };
}

export type UseComboboxEmptyReturn = ReturnType<typeof useComboboxEmpty>;

/**
 * Decorative visual divider (`role="separator" aria-hidden="true"`) inside
 * `ComboboxViewport`.
 */
export function useComboboxSeparator() {
  const element = useElement<HTMLElement>();

  const separator = definePart(() => ({
    role: 'separator',
    'aria-orientation': 'horizontal',
    'aria-hidden': 'true',
    'data-primitives-combobox-separator': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { separator },
  };
}

export type UseComboboxSeparatorReturn = ReturnType<typeof useComboboxSeparator>;
