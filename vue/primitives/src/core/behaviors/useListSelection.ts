import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { isEqual, shallowEqualArray, shallowEqualSet } from '@robonen/stdlib';
import { useControllable } from '@robonen/vue';
import { computed, toValue } from 'vue';

/** How two values are compared: a property key, or a function. */
export type SelectionBy<V> = string | ((a: V, b: V) => boolean);

/**
 * `'toggle'`: selecting a selected value deselects it, and in multiple mode
 * each value toggles on its own. `'replace'`: a selection replaces the
 * previous one (multiple mode extends it with Shift and the modifier key).
 */
export type SelectionBehavior = 'toggle' | 'replace';

export interface UseListSelectionOptions<V, Reason extends string = string> {
  /** The controlled selection (a value, or an array when `multiple`); a writable ref is written back. */
  modelValue?: MaybeRefOrGetter<V | V[] | undefined>;
  defaultValue?: V | V[];
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** How values are compared. @default deep equality */
  by?: SelectionBy<V>;
  /** @default 'toggle' */
  behavior?: MaybeRefOrGetter<SelectionBehavior | undefined>;
  onBeforeChange?: (value: V | V[] | undefined, details: ChangeDetails<Reason>) => void;
  onChange?: (value: V | V[] | undefined, details: ChangeDetails<Reason>) => void;
}

/**
 * The selection of a list (listbox, select, grid): one value or several,
 * compared with `by` (deep equality by default, so objects from a server
 * match), toggled or replaced, with ranges for Shift-selection.
 */
export function useListSelection<V, Reason extends string = string>(options: UseListSelectionOptions<V, Reason> = {}) {
  const multiple = computed(() => toValue(options.multiple) === true);
  const behavior = computed<SelectionBehavior>(() => toValue(options.behavior) ?? 'toggle');
  const by = options.by;

  const same = (a: V, b: V): boolean => {
    if (by === undefined)
      return isEqual(a, b);

    if (typeof by === 'function')
      return by(a, b);

    return isEqual((a as Record<string, unknown> | null)?.[by], (b as Record<string, unknown> | null)?.[by]);
  };

  const normalize = (value: V | V[] | undefined): V | V[] | undefined => {
    if (multiple.value)
      return Array.isArray(value) ? value : (value === undefined ? [] : [value]);

    return Array.isArray(value) ? value[0] : value;
  };

  const sameSelection = (a: V | V[] | undefined, b: V | V[] | undefined): boolean => {
    if (Array.isArray(a) && Array.isArray(b))
      return a.length === b.length && a.every(v => b.some(w => same(v, w)));

    if (a === undefined || b === undefined || Array.isArray(a) || Array.isArray(b))
      return a === b;

    return same(a, b);
  };

  const model = useControllable<V | V[] | undefined, Reason>({
    value: options.modelValue,
    defaultValue: normalize(options.defaultValue),
    equals: sameSelection,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  /** The selected values as an array, in either mode. */
  const values = computed<V[]>((prev) => {
    const value = model.value.value;
    const next = Array.isArray(value) ? value : (value === undefined ? [] : [value]);
    return shallowEqualArray(prev, next) ? prev! : next;
  });

  // O(1) lookup table for primitive values or string property keys; falls back to `same` for objects/custom `by`.
  const fastKeySet = computed<Set<unknown> | null>((prev) => {
    if (typeof by === 'function')
      return null;
    const list = values.value;
    const set = new Set<unknown>();
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const key = by === undefined ? item : (item as Record<string, unknown> | null)?.[by];
      if (key !== null && typeof key === 'object')
        return null;
      set.add(key);
    }
    return prev && shallowEqualSet(prev, set) ? prev : set;
  });

  const isSelected = (value: V): boolean => {
    const set = fastKeySet.value;
    if (set !== null) {
      const key = by === undefined ? value : (value as Record<string, unknown> | null)?.[by as string];
      if (key === null || typeof key !== 'object')
        return set.has(key);
    }
    const list = values.value;
    for (let i = 0; i < list.length; i++) {
      if (same(list[i]!, value))
        return true;
    }
    return false;
  };

  const set = (next: V | V[] | undefined, details?: ChangeInit<Reason>) => model.set(normalize(next), details);

  /**
   * Selects a value the way a click does: by `behavior`, toggling or
   * replacing. With `extend` (a modifier key) multiple replace mode toggles
   * the value in the selection instead of replacing it.
   */
  function select(value: V, details?: ChangeInit<Reason>, extend = false): boolean {
    if (!multiple.value) {
      const deselect = behavior.value === 'toggle' && isSelected(value);
      return set(deselect ? undefined : value, details);
    }

    if (behavior.value === 'replace' && !extend)
      return set([value], details);

    return set(isSelected(value) ? values.value.filter(v => !same(v, value)) : [...values.value, value], details);
  }

  /** Selects the values between `from` and `to` in `ordered` (inclusive), replacing the selection. */
  function selectRange(ordered: readonly V[], from: V, to: V, details?: ChangeInit<Reason>): boolean {
    const start = ordered.findIndex(v => same(v, from));
    const end = ordered.findIndex(v => same(v, to));

    if (start === -1 || end === -1)
      return false;

    return set(ordered.slice(Math.min(start, end), Math.max(start, end) + 1), details);
  }

  return {
    /** The selection: a value, or an array when `multiple`. */
    value: model.value,
    values,
    multiple,
    behavior,
    same,
    isSelected,
    select,
    selectRange,
    /** Replaces the selection. */
    set,
  };
}

export type UseListSelectionReturn<V, Reason extends string = string> = ReturnType<typeof useListSelection<V, Reason>>;
