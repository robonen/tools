import type { MaybeRefOrGetter, ShallowRef } from 'vue';
import type { UseSelectReturn } from './useSelect';
import type { UseSelectContentReturn } from './useSelectContent';
import { getActiveElement } from '@robonen/platform/browsers';
import { useId } from '@robonen/vue';
import { computed, onScopeDispose, shallowRef, toValue, watch } from 'vue';
import { definePart, mergeParts, useElement } from '../../../core/parts';

export const SELECT_ITEM_SELECT_EVENT = 'select.itemSelect';
const POINTER_MOVE_THRESHOLD = 10;

export interface SelectItemSelectDetail<V = string> {
  value: V;
  originalEvent: Event;
}

export type SelectItemSelectEvent<V = string> = CustomEvent<SelectItemSelectDetail<V>>;

export interface UseSelectItemOptions<V = string> {
  /** The root select (`useSelect`). */
  select: UseSelectReturn<V>;
  /** The enclosing select content (`useSelectContent`). */
  content: UseSelectContentReturn<V>;
  /** Option value (must not be an empty string `""`). */
  value: MaybeRefOrGetter<V>;
  /** Disable this option. @default false */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Explicit plain-text label for typeahead and `SelectValue`. */
  textValue?: MaybeRefOrGetter<string | undefined>;
  /** Explicit element id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Cancelable callback fired before selection (`event.preventDefault()` blocks change). */
  onSelect?: (event: SelectItemSelectEvent<V>) => void;
}

/**
 * Selectable option (`role="option"`) inside `SelectContent`: guards against
 * empty-string values, registers its label into `select` so `SelectValue`
 * persists after close, participates in roving focus and drag-release pointer
 * selection (with a 10px movement guard from the trigger open position), and
 * emits a cancelable `select.itemSelect` event.
 */
export function useSelectItem<V = string>(options: UseSelectItemOptions<V>) {
  const { select, content } = options;
  const initialVal = toValue(options.value);
  if ((initialVal as unknown) === '') {
    throw new Error(
      'A <SelectItem /> must have a value prop that is not an empty string. Use undefined to clear the selection and show the placeholder.',
    );
  }

  const element = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), `${select.baseId.value}-item`);
  const textId = useId(undefined, `${select.baseId.value}-item-text`);
  const textElement = shallowRef<HTMLElement | null>(null);
  const textCount = shallowRef(0);
  const domLabel = shallowRef('');
  const isFocused = shallowRef(false);
  let pointerMovedAfterOpen = false;

  const value = computed(() => {
    const val = toValue(options.value);
    if ((val as unknown) === '') {
      throw new Error(
        'A <SelectItem /> must have a value prop that is not an empty string. Use undefined to clear the selection and show the placeholder.',
      );
    }
    return val;
  });

  const disabled = computed(() => select.disabled.value || toValue(options.disabled) === true);
  const selected = computed(() => select.isSelected(value.value));

  function resolvedLabel(): string {
    const explicit = toValue(options.textValue);
    if (explicit !== undefined)
      return explicit;
    const fromTextPart = textElement.value?.textContent?.trim();
    if (fromTextPart)
      return fromTextPart;
    if (domLabel.value)
      return domLabel.value;
    const val = value.value;
    return typeof val === 'string' || typeof val === 'number' ? String(val) : '';
  }

  const liveEntry = {
    id: id.value,
    value: () => value.value,
    label: resolvedLabel,
    disabled: () => disabled.value,
  };

  select.registerLiveOption(liveEntry);

  watch(
    () => [value.value, toValue(options.textValue), disabled.value, domLabel.value] as const,
    () => {
      select.updateLiveOption(liveEntry);
    },
  );

  watch(
    () => [element.el.value, selected.value, disabled.value] as const,
    ([el, isSel, isDis]) => {
      content.registerItemAnchor(el, isSel, isDis);
    },
    { immediate: true, flush: 'sync' },
  );

  watch(
    () => [textElement.value, selected.value] as const,
    ([el, isSel]) => {
      content.registerItemTextAnchor(el, isSel);
      if (el) {
        domLabel.value = el.textContent?.trim() ?? '';
        select.updateLiveOption(liveEntry);
      }
    },
    { immediate: true, flush: 'sync' },
  );

  const rovingKey = Symbol('select-item');
  const rovingItem = content.roving.item({
    key: () => rovingKey,
    disabled: () => disabled.value,
  });

  onScopeDispose(() => {
    select.unregisterLiveOption(id.value);
    content.registerItemAnchor(null, selected.value, disabled.value);
    content.registerItemTextAnchor(null, selected.value);
  });

  function hasMovedPastOpenThreshold(event: PointerEvent | MouseEvent): boolean {
    if (pointerMovedAfterOpen)
      return true;
    const pos = select.triggerPointerDownPos.value;
    if (!pos)
      return true;
    const moved = Math.abs(pos.x - Math.round(event.pageX)) >= POINTER_MOVE_THRESHOLD
      || Math.abs(pos.y - Math.round(event.pageY)) >= POINTER_MOVE_THRESHOLD;
    if (moved) {
      pointerMovedAfterOpen = true;
      select.triggerPointerDownPos.value = null;
    }
    return moved;
  }

  function triggerSelect(originalEvent: Event) {
    if (disabled.value)
      return;

    const selectEvent: SelectItemSelectEvent<V> = new CustomEvent(SELECT_ITEM_SELECT_EVENT, {
      bubbles: false,
      cancelable: true,
      detail: { value: value.value, originalEvent },
    });

    options.onSelect?.(selectEvent);
    if (selectEvent.defaultPrevented)
      return;

    element.el.value?.dispatchEvent(selectEvent);
    if (selectEvent.defaultPrevented)
      return;

    select.select(value.value, {
      reason: originalEvent instanceof KeyboardEvent ? 'keyboard' : 'select',
      source: 'user',
      event: originalEvent,
    }, { label: resolvedLabel() });
  }

  const rovingRef = rovingItem.ref;
  const setItemRef = (val: unknown) => {
    rovingRef(val);
    const htmlEl = val instanceof HTMLElement ? val : null;
    const changed = element.el.value !== htmlEl;
    element.setRef(htmlEl);
    if (changed && htmlEl && !textElement.value)
      domLabel.value = htmlEl.textContent?.trim() ?? '';
  };

  const item = definePart(() => mergeParts({
    tabindex: disabled.value ? undefined : -1,
    onKeydown: rovingItem.onKeydown,
    onFocus: () => {
      rovingItem.onFocus();
      isFocused.value = true;
    },
    onBlur: (event: FocusEvent) => {
      rovingItem.onBlur(event);
      isFocused.value = false;
    },
  }, {
    id: id.value,
    role: 'option',
    'aria-labelledby': textCount.value > 0 ? textId.value : undefined,
    'aria-selected': selected.value,
    'aria-disabled': disabled.value || undefined,
    'data-state': selected.value ? 'checked' : 'unchecked',
    'data-highlighted': isFocused.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-primitives-select-item': '',
    'data-primitives-select-text': resolvedLabel() || undefined,
    onClick: (event: MouseEvent) => {
      if (event.defaultPrevented)
        return;
      select.triggerPointerDownPos.value = null;
      triggerSelect(event);
    },
    onPointerdown: (event: PointerEvent) => {
      if (!disabled.value)
        (event.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
    },
    onPointerup: (event: PointerEvent) => {
      if (event.defaultPrevented)
        return;
      // Drag-from-trigger-then-release selects only once the pointer moved >=10px from the trigger press.
      if (!disabled.value && select.triggerPointerDownPos.value && hasMovedPastOpenThreshold(event))
        triggerSelect(event);
    },
    onPointermove: (event: PointerEvent) => {
      hasMovedPastOpenThreshold(event);
      if (event.pointerType !== 'mouse')
        return;
      if (disabled.value)
        content.focusContent();
      else
        (event.currentTarget as HTMLElement | null)?.focus({ preventScroll: true });
    },
    onPointerleave: (event: PointerEvent) => {
      if (event.pointerType !== 'mouse')
        return;
      if (event.currentTarget === getActiveElement())
        content.focusContent();
    },
    onKeydown: (event: KeyboardEvent) => {
      if (disabled.value || event.defaultPrevented)
        return;
      if (content.isTypingAhead.value && event.key === ' ')
        return;
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        triggerSelect(event);
      }
    },
  }), setItemRef);

  return {
    id,
    textId,
    textElement,
    textCount: textCount as ShallowRef<number>,
    domLabel,
    value,
    selected,
    highlighted: isFocused,
    disabled,
    element: element.el,
    parts: { item },
  };
}

export type UseSelectItemReturn<V = string> = ReturnType<typeof useSelectItem<V>>;

export interface SelectItemTextTarget {
  textId: { readonly value: string };
  textElement: ShallowRef<HTMLElement | null>;
  textCount: ShallowRef<number>;
  domLabel: ShallowRef<string>;
}

export interface UseSelectItemTextOptions {
  /** The parent select item (`useSelectItem`). */
  item: SelectItemTextTarget;
}

/** Visible label element of a `SelectItem`, captured for `SelectValue` and item-aligned placement. */
export function useSelectItemText(options: UseSelectItemTextOptions) {
  const { item } = options;
  const element = useElement<HTMLElement>();

  item.textCount.value++;
  watch(element.el, (el) => {
    item.textElement.value = el;
    if (el)
      item.domLabel.value = el.textContent?.trim() ?? '';
  }, { immediate: true, flush: 'sync' });

  onScopeDispose(() => {
    item.textCount.value--;
    if (item.textElement.value === element.el.value)
      item.textElement.value = null;
  });

  const text = definePart(() => ({
    id: item.textId.value,
    'data-primitives-select-item-text': '',
  }), element.setRef);

  return {
    element: element.el,
    parts: { text },
  };
}

export type UseSelectItemTextReturn = ReturnType<typeof useSelectItemText>;

export interface SelectItemIndicatorTarget {
  selected: { readonly value: boolean };
}

export interface UseSelectItemIndicatorOptions {
  /** The parent select item (`useSelectItem`). */
  item: SelectItemIndicatorTarget;
  /** Render even when the item is not selected. @default false */
  forceMount?: MaybeRefOrGetter<boolean | undefined>;
}

/** Decorative selection checkmark (`aria-hidden="true"`) inside a `SelectItem`. */
export function useSelectItemIndicator(options: UseSelectItemIndicatorOptions) {
  const rendered = computed(() => options.item.selected.value || toValue(options.forceMount) === true);

  const indicator = definePart(() => ({
    'aria-hidden': 'true',
    'data-primitives-select-item-indicator': '',
  }));

  return {
    rendered,
    parts: { indicator },
  };
}

export type UseSelectItemIndicatorReturn = ReturnType<typeof useSelectItemIndicator>;

/** Labelled group of options (`role="group"`), associated with `SelectLabel` when present. */
export function useSelectGroup() {
  const labelId = useId(undefined, 'select-group-label');
  const labelCount = shallowRef(0);

  const group = definePart(() => ({
    role: 'group',
    'aria-labelledby': labelCount.value > 0 ? labelId.value : undefined,
    'data-primitives-select-group': '',
  }));

  const label = definePart(() => ({
    id: labelId.value,
    'data-primitives-select-label': '',
  }));

  return {
    labelId,
    labelCount,
    parts: { group, label },
  };
}

export type UseSelectGroupReturn = ReturnType<typeof useSelectGroup>;

export interface UseSelectLabelOptions {
  /** The enclosing select group (`useSelectGroup`). */
  group: UseSelectGroupReturn;
}

/** Heading element inside a `SelectGroup`. */
export function useSelectLabel(options: UseSelectLabelOptions) {
  const { group } = options;
  group.labelCount.value++;
  onScopeDispose(() => {
    group.labelCount.value--;
  });

  return {
    parts: { label: group.parts.label },
  };
}

export type UseSelectLabelReturn = ReturnType<typeof useSelectLabel>;

/** Decorative divider (`aria-hidden="true"`) between groups or items inside `SelectContent`. */
export function useSelectSeparator() {
  const separator = definePart(() => ({
    'aria-hidden': 'true',
    'data-primitives-select-separator': '',
  }));

  return { parts: { separator } };
}

export type UseSelectSeparatorReturn = ReturnType<typeof useSelectSeparator>;
