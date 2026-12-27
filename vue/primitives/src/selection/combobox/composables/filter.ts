export type ComboboxAcceptableValue = string | number | boolean | Record<string, unknown> | null;
export type AcceptableValue = ComboboxAcceptableValue;

export interface ComboboxFilterItem {
  id: string;
  textValue: string;
}

export type ComboboxFilterFunction = (
  items: ComboboxFilterItem[],
  searchTerm: string,
) => ComboboxFilterItem[];

export interface ComboboxFilterState {
  count: number;
  items: Set<string>;
  groups: Set<string>;
}

/**
 * Normalizes a string for case- and diacritic-insensitive matching via Unicode
 * canonical decomposition (`NFD` + strip combining marks + lowercase).
 */
export function foldAccents(value: string): string {
  return value.normalize('NFD').replaceAll(/\p{M}/gu, '').toLowerCase();
}

/**
 * Accent/diacritic-insensitive substring match (`"Café"` matches `"cafe"`).
 */
export function accentInsensitiveContains(haystack: string, needle: string): boolean {
  if (!needle)
    return true;
  return foldAccents(haystack).includes(foldAccents(needle));
}

export const defaultComboboxFilter: ComboboxFilterFunction = (items, searchTerm) => {
  if (!searchTerm)
    return items;
  const foldedNeedle = foldAccents(searchTerm);
  if (!foldedNeedle)
    return items;
  const out: ComboboxFilterItem[] = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i]!;
    if (foldAccents(item.textValue).includes(foldedNeedle))
      out.push(item);
  }
  return out;
};

/** Treats both `true` and Vue HTML boolean shorthand `""` as enabled. */
export function isTruthy(value: unknown): boolean {
  return value === true || value === '';
}

export const defaultFilter = defaultComboboxFilter;
