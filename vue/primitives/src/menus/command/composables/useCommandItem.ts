import type { MaybeRefOrGetter } from 'vue';
import type { UseCommandGroupReturn } from './useCommandGroup';
import type { CommandItemData, CommandSelectDetail, UseCommandReturn } from './useCommand';
import { useId } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export const COMMAND_SELECT_EVENT = 'command.itemSelect';

export interface UseCommandItemOptions<V = string> {
  /** The command palette this option belongs to (`useCommand`). */
  command: UseCommandReturn<V>;
  /** Optional enclosing group (`useCommandGroup`). */
  group?: UseCommandGroupReturn | null;
  /** Option identity value. */
  value: MaybeRefOrGetter<V>;
  /** Searchable plain-text label; falls back to rendered text or stringified `value`. */
  textValue?: MaybeRefOrGetter<string | undefined>;
  /** Extra keywords matched by the scoring filter. */
  keywords?: MaybeRefOrGetter<readonly string[] | undefined>;
  /** Disable this option (excluded from selection and keyboard navigation). @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Keep visible even when filtered out by `searchTerm`. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
  /** Explicit element id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Cancelable callback fired before selection (`event.preventDefault()` aborts commit). */
  onSelect?: (event: CustomEvent<CommandSelectDetail<V>>) => void;
}

/**
 * Selectable option (`role="option"`) inside a `useCommand` palette: separates
 * `aria-selected` (committed `modelValue`) from `data-highlighted` (active
 * keyboard/pointer option), hides via native `hidden` when filtered out, and
 * emits a cancelable `command.itemSelect` event on click or `Enter`.
 */
export function useCommandItem<V = string>(options: UseCommandItemOptions<V>) {
  const { command, group = null } = options;
  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), `${command.baseId.value}-item`);
  const domText = shallowRef('');

  const value = computed(() => toValue(options.value));
  const disabled = computed(() => command.disabled.value || toValue(options.disabled) === true);
  const forceMount = computed(() => toValue(options.forceMount) === true);

  function resolveText(): string {
    const explicit = toValue(options.textValue);
    if (explicit !== undefined)
      return explicit;
    if (domText.value)
      return domText.value;
    const val = value.value;
    return typeof val === 'string' || typeof val === 'number' ? String(val) : '';
  }

  const score = computed(() => command.scoreText(resolveText, () => toValue(options.keywords) ?? []));
  const matches = computed(() => score.value > 0);
  const selectable = computed(() => !disabled.value && matches.value);
  const visible = computed(() => forceMount.value || matches.value);
  const selected = computed(() => command.isSelected(value.value));
  const highlighted = computed(() => command.isHighlighted(value.value));

  function dispatchSelect(originalEvent?: Event): boolean {
    const selectEvent = new CustomEvent<CommandSelectDetail<V>>(COMMAND_SELECT_EVENT, {
      bubbles: false,
      cancelable: true,
      detail: { value: value.value, originalEvent },
    });
    options.onSelect?.(selectEvent);
    if (selectEvent.defaultPrevented)
      return false;
    element.el.value?.dispatchEvent(selectEvent);
    return !selectEvent.defaultPrevented;
  }

  const itemData: CommandItemData<V> = {
    id: () => id.value,
    value: () => value.value,
    text: resolveText,
    score: () => score.value,
    selectable: () => selectable.value,
    element: () => element.el.value,
    dispatchSelect,
  };

  const registration = command.collection.add({
    key: () => id.value,
    disabled: () => disabled.value,
    data: () => itemData,
  });

  command.registerEntry(id.value, itemData);

  let matchedCounted = false;
  watch(matches, (isMatch) => {
    if (isMatch && !matchedCounted) {
      matchedCounted = true;
      command.matchedCount.value++;
      if (group)
        group.matchedCount.value++;
    }
    else if (!isMatch && matchedCounted) {
      matchedCounted = false;
      command.matchedCount.value--;
      if (group)
        group.matchedCount.value--;
    }
  }, { immediate: true, flush: 'sync' });

  let forcedCounted = false;
  watch(forceMount, (isForced) => {
    if (isForced && !forcedCounted) {
      forcedCounted = true;
      command.forceMountedCount.value++;
    }
    else if (!isForced && forcedCounted) {
      forcedCounted = false;
      command.forceMountedCount.value--;
    }
  }, { immediate: true, flush: 'sync' });

  // Only notify the palette's highlight watcher when selectability, score, or identity actually changes.
  watch([selectable, score, value] as const, () => {
    command.bumpSelectable();
  });

  onScopeDispose(() => {
    registration.remove();
    command.unregisterEntry(id.value);
    if (matchedCounted) {
      matchedCounted = false;
      command.matchedCount.value--;
      if (group)
        group.matchedCount.value--;
    }
    if (forcedCounted) {
      forcedCounted = false;
      command.forceMountedCount.value--;
    }
  });

  const setItemRef = (el: unknown) => {
    const htmlEl = el instanceof HTMLElement ? el : null;
    const changed = element.el.value !== htmlEl;
    element.setRef(htmlEl);
    registration.bind(htmlEl);
    if (changed && htmlEl && toValue(options.textValue) === undefined)
      domText.value = htmlEl.textContent?.trim() ?? '';
  };

  const item = definePart(() => {
    const val = value.value;
    const dataVal = typeof val === 'string' || typeof val === 'number' ? String(val) : undefined;

    return {
      id: id.value,
      role: 'option',
      'aria-selected': selected.value,
      'aria-disabled': disabled.value || undefined,
      hidden: !visible.value ? true : undefined,
      tabindex: -1,
      'data-state': selected.value ? 'checked' : 'unchecked',
      'data-selected': selected.value ? '' : undefined,
      'data-highlighted': highlighted.value ? '' : undefined,
      'data-disabled': disabled.value ? '' : undefined,
      'data-primitives-state': visible.value ? 'visible' : 'hidden',
      'data-primitives-command-item': '',
      'data-value': dataVal,
      onClick: (event: MouseEvent) => {
        if (disabled.value) {
          event.preventDefault();
          return;
        }
        command.select(
          value.value,
          { reason: 'press', source: 'user', event },
          { shift: event.shiftKey, toggle: event.ctrlKey || event.metaKey },
        );
      },
      onPointermove: (event: PointerEvent) => {
        if (disabled.value || event.pointerType === 'touch' || !command.highlightOnHover.value)
          return;
        if (!highlighted.value)
          command.highlight(value.value, false, itemData);
      },
    };
  }, setItemRef);

  return {
    id,
    value,
    visible,
    selected,
    highlighted,
    disabled,
    score,
    element: element.el,
    parts: { item },
  };
}

export type UseCommandItemReturn<V = string> = ReturnType<typeof useCommandItem<V>>;

export interface CommandItemIndicatorTarget {
  selected: { readonly value: boolean };
}

export interface UseCommandItemIndicatorOptions {
  /** The parent command item (`useCommandItem`). */
  item: CommandItemIndicatorTarget;
  /** Keep mounted even when the item is not selected. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

/** Decorative selection indicator (`aria-hidden="true"`) inside a `CommandItem`. */
export function useCommandItemIndicator(options: UseCommandItemIndicatorOptions) {
  const rendered = computed(() => options.item.selected.value || toValue(options.forceMount) === true);

  const indicator = definePart(() => ({
    'aria-hidden': 'true',
    'data-primitives-command-item-indicator': '',
  }));

  return {
    rendered,
    parts: { indicator },
  };
}

export type UseCommandItemIndicatorReturn = ReturnType<typeof useCommandItemIndicator>;
