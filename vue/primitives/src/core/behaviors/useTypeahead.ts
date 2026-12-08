import { findTypeaheadMatch } from '@robonen/stdlib';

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
  let buffer = '';
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** Adds a typed character and returns the item to move to, if any. */
  function type(char: string, current: Item | undefined): Item | undefined {
    buffer += char;
    clearTimeout(timer);
    timer = setTimeout(() => {
      buffer = '';
    }, options.timeout ?? 1000);

    return findTypeaheadMatch([...options.items()], buffer, current, options.text);
  }

  /** Whether a key event is a printable character for typeahead (no Ctrl, Alt or Meta). */
  const isTypeaheadKey = (event: KeyboardEvent) =>
    event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey;

  return { type, isTypeaheadKey, reset: () => (buffer = '') };
}
