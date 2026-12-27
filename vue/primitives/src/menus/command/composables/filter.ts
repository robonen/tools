export type CommandFilterFunction = (
  value: string,
  search: string,
  keywords?: readonly string[],
) => number;

/**
 * Default scoring filter for command items.
 *
 * - Empty search → `1` (visible).
 * - Case-insensitive substring match across `value` or any `keywords` → `1`.
 * - In-order character subsequence (loose fuzzy match) → `0.5`.
 * - Otherwise → `0` (hidden).
 */
export const defaultCommandFilter: CommandFilterFunction = (value, search, keywords) => {
  if (!search)
    return 1;

  const needle = search.toLowerCase();
  const haystack = (keywords && keywords.length > 0 ? [value, ...keywords].join(' ') : value).toLowerCase();

  if (haystack.includes(needle))
    return 1;

  let index = 0;
  for (let i = 0; i < haystack.length && index < needle.length; i++) {
    if (haystack[i] === needle[index])
      index++;
  }

  return index === needle.length ? 0.5 : 0;
};

export const defaultFilter = defaultCommandFilter;
