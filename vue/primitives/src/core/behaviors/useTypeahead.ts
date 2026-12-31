import { findTypeaheadMatch } from '@robonen/stdlib';
import { useTimeoutFn } from '@robonen/vue';
import { computed, shallowRef } from 'vue';

export interface UseTypeaheadOptions<Item> {
  /** The items to search, in order. */
  items: () => readonly Item[];
  /** The text an item is matched by. */
  text: (item: Item) => string;
  /** How long typed characters keep adding to one search. @default 1000 */
  timeout?: number;
}

/**
 * Typeahead for lists: typing jumps to the next item whose text starts with
 * what was typed in the last second (repeating one letter cycles through the
 * items starting with it).
 */
export function useTypeahead<Item>(options: UseTypeaheadOptions<Item>) {
  const search = shallowRef('');
  const isTyping = computed(() => search.value !== '');
  const clearTimer = useTimeoutFn(() => {
    search.value = '';
  }, () => options.timeout ?? 1000, { immediate: false });

  /** Adds a typed character and returns the item to move to, if any. */
  function type(char: string, current: Item | undefined): Item | undefined {
    search.value += char;
    clearTimer.start();

    return findTypeaheadMatch([...options.items()], search.value, current, options.text);
  }

  /** Whether a key event is a printable character for typeahead (no Ctrl, Alt or Meta). */
  const isTypeaheadKey = (event: KeyboardEvent) =>
    event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;

  return {
    isTyping,
    type,
    isTypeaheadKey,
    reset: () => {
      clearTimer.stop();
      search.value = '';
    },
  };
}
