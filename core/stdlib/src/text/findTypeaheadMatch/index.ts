/**
 * Whether every character of `text` is its first one (`"aaa"`), counted by
 * code point so an astral character repeated still counts as one.
 */
function isRepeatedChar(text: string): boolean {
  let first: string | undefined;

  for (const char of text) {
    if (first === undefined)
      first = char;
    else if (char !== first)
      return false;
  }

  return true;
}

/**
 * @name findTypeaheadMatch
 * @category Text
 * @description Finds the item a typeahead search moves to, as list widgets
 * (menus, listboxes, trees, selects) do when the user types while focused.
 * The search runs forward from the current item and wraps around. Typing one
 * character, or the same character repeatedly, cycles through the items that
 * start with it; a longer search matches by prefix and stays on the current item
 * while it still matches. Matching ignores case.
 *
 * @param {readonly Item[]} items The items in display order
 * @param {string} search The characters typed so far
 * @param {Item} [current] The item that has focus now
 * @param {(item: Item) => string} [getText=String] Reads the text an item is matched by
 * @returns {Item | undefined} The item to move to, or `undefined` to stay put
 *
 * @example
 * findTypeaheadMatch(['Apple', 'Banana', 'Avocado'], 'a', 'Apple'); // => 'Avocado'
 *
 * @example
 * findTypeaheadMatch(items, 'ban', current, item => item.label);
 *
 * @since 0.0.13
 */
export function findTypeaheadMatch<Item>(
  items: readonly Item[],
  search: string,
  current?: Item,
  getText: (item: Item) => string = String,
): Item | undefined {
  const length = items.length;

  if (length === 0 || search.length === 0)
    return undefined;

  // "aaa" cycles through the items starting with "a", like typing "a" three times.
  const needle = (isRepeatedChar(search) ? String.fromCodePoint(search.codePointAt(0)!) : search).toLowerCase();
  const currentIndex = current === undefined ? -1 : items.indexOf(current);
  const start = currentIndex === -1 ? 0 : currentIndex;
  // A single character moves on from the current item; a longer search may keep it.
  const skipCurrent = needle.length === 1 || (needle.length === 2 && needle.codePointAt(0)! > 0xFFFF);

  for (let i = 0; i < length; i++) {
    const item = items[(start + i) % length]!;

    if (skipCurrent && item === current)
      continue;

    if (getText(item).toLowerCase().startsWith(needle))
      return item === current ? undefined : item;
  }

  return undefined;
}
