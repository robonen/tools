import type { MaybeRefOrGetter } from 'vue';
import type { UseListboxReturn } from './useListbox';
import { useId } from '@robonen/vue';
import { computed, onScopeDispose, toValue } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseListboxOptionOptions<V> {
  /** The listbox this option belongs to (`useListbox`). */
  listbox: UseListboxReturn<V>;
  value: MaybeRefOrGetter<V>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** The text typeahead matches. @default the option's text content */
  textValue?: MaybeRefOrGetter<string | undefined>;
  /** Before a click or key selects it. `preventDefault()` cancels the selection. */
  onSelect?: (event: Event) => void;
}

/** An option of a listbox: selected by a click (or Enter/Space while highlighted), highlighted by the pointer with `highlightOnHover`. */
export function useListboxOption<V>(options: UseListboxOptionOptions<V>) {
  const { listbox } = options;
  const value = () => toValue(options.value);
  const disabled = computed(() => listbox.disabled.value || toValue(options.disabled) === true);
  const id = useId(undefined, `${listbox.baseId.value}-option`);

  let element: HTMLElement | null = null;
  const item = listbox.collection.add({
    key: value,
    disabled: () => disabled.value,
    data: () => ({
      text: () => toValue(options.textValue) ?? element?.textContent?.trim() ?? '',
      id: () => id.value,
    }),
  });

  onScopeDispose(item.remove);

  const selected = computed(() => listbox.isSelected(value()));
  const highlighted = computed(() => listbox.highlighted.value !== undefined && listbox.same(listbox.highlighted.value, value()));

  function onClick(event: MouseEvent): void {
    if (disabled.value)
      return;

    options.onSelect?.(event);

    if (!event.defaultPrevented)
      listbox.select(value(), { reason: 'press', source: 'user', event }, { shift: event.shiftKey, toggle: event.ctrlKey || event.metaKey });
  }

  function onPointermove(): void {
    if (!disabled.value && listbox.highlightOnHover() && !highlighted.value)
      listbox.highlight(value(), false);
  }

  function setOptionRef(el: unknown): void {
    element = el instanceof HTMLElement ? el : null;
    item.bind(element);
  }

  const option = definePart(() => ({
    id: id.value,
    role: 'option',
    'aria-selected': selected.value,
    'aria-disabled': disabled.value || undefined,
    'data-state': selected.value ? 'checked' : 'unchecked',
    'data-highlighted': highlighted.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    onClick,
    onPointermove,
  }), setOptionRef);

  return { selected, highlighted, disabled, parts: { option } };
}

export type UseListboxOptionReturn = ReturnType<typeof useListboxOption>;
