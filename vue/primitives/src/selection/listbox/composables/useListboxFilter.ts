import type { MaybeRefOrGetter } from 'vue';
import type { UseListboxReturn } from './useListbox';
import { computed, onScopeDispose, toValue } from 'vue';
import { definePart } from '../../../core/parts';

export interface UseListboxFilterOptions<V> {
  /** The listbox it filters (`useListbox`). */
  listbox: UseListboxReturn<V>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** The text typed, for filtering the options you render. */
  onInput?: (text: string) => void;
}

/**
 * A text input that filters a listbox: it keeps focus while the arrows,
 * Home/End and Enter drive the list (`aria-activedescendant`), and the first
 * option is highlighted when the text changes. Filter the rendered options
 * yourself from the text.
 */
export function useListboxFilter<V>(options: UseListboxFilterOptions<V>) {
  const { listbox } = options;
  const disabled = computed(() => listbox.disabled.value || toValue(options.disabled) === true);

  listbox.filtered.value = true;
  onScopeDispose(() => {
    listbox.filtered.value = false;
  });

  const input = definePart(() => {
    const value = listbox.highlighted.value;
    const active = value === undefined ? undefined : listbox.collection.find(value)?.data.id();

    return {
      type: 'text',
      role: 'combobox',
      'aria-expanded': true,
      'aria-controls': listbox.listId.value,
      'aria-autocomplete': 'list',
      'aria-activedescendant': active,
      disabled: disabled.value || undefined,
      'data-disabled': disabled.value ? '' : undefined,
      onInput: (event: Event) => {
        options.onInput?.((event.target as HTMLInputElement).value);
        // The options change after this render: highlight the first one then.
        queueMicrotask(() => listbox.highlightFirst());
      },
      // Typing a word is not a selection: Enter mid-composition is ignored.
      onCompositionstart: listbox.onCompositionStart,
      onCompositionend: listbox.onCompositionEnd,
      // No highlight on focus (as in a combobox): the first ArrowDown highlights the first option.
      onKeydown: (event: KeyboardEvent) => {
        listbox.onKeydown(event, true);
      },
    };
  });

  return { parts: { input } };
}
