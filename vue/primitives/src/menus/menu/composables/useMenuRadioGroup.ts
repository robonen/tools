import type { ChangeDetails } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { AcceptableValue } from './constants';
import type { UseMenuItemOptions } from './useMenuItem';
import { useControllable } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { definePart, mergeParts } from '../../../core/parts';
import { compare } from '../../../internal/utils/compare-values';
import { checkedStateOf } from './constants';
import { useMenuGroup } from './useMenuGroup';
import { useMenuItem } from './useMenuItem';

export interface UseMenuRadioGroupOptions<T = AcceptableValue> {
  /** The controlled value; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<T | undefined>;
  /** Alias of `modelValue`. */
  value?: MaybeRefOrGetter<T | undefined>;
  /** The initial value while uncontrolled. */
  defaultValue?: T;
  /** How values are compared. @default structural equality */
  by?: (a: T | undefined, b: T | undefined) => boolean;
  onBeforeChange?: (value: T | undefined, details: ChangeDetails<'select'>) => void;
  onChange?: (value: T | undefined, details: ChangeDetails<'select'>) => void;
  /** An item of the group was chosen. */
  onValueChange?: (value: T) => void;
}

/**
 * A set of options of which one is chosen (`role="group"`, named by its `label`
 * part while one is bound); its items join it with `useMenuRadioItem`. Choosing
 * an item sets the value.
 */
export function useMenuRadioGroup<T = AcceptableValue>(options: UseMenuRadioGroupOptions<T> = {}) {
  const menuGroup = useMenuGroup();
  const equals = options.by ?? ((a, b) => compare(a, b));

  const model = useControllable<T | undefined, 'select'>({
    value: options.modelValue !== undefined ? options.modelValue : options.value,
    defaultValue: options.defaultValue,
    equals,
    onBeforeChange: options.onBeforeChange,
    onChange: (next, details) => {
      options.onChange?.(next, details);

      if (next !== undefined)
        options.onValueChange?.(next);
    },
  });

  function setValue(value: T, cause?: Event) {
    model.set(value, { reason: 'select', source: 'user', event: cause });
  }

  return {
    value: model.value,
    labelId: menuGroup.labelId,
    equals,
    setValue,
    parts: {
      group: menuGroup.parts.group,
      label: menuGroup.parts.label,
    },
  };
}

export type UseMenuRadioGroupReturn<T = AcceptableValue> = ReturnType<typeof useMenuRadioGroup<T>>;

export type MenuRadioGroupMembership = Pick<UseMenuRadioGroupReturn<unknown>, 'value' | 'equals' | 'setValue'>;

export interface UseMenuRadioItemOptions<T = AcceptableValue> extends Omit<UseMenuItemOptions, 'activate'> {
  /** The group it belongs to (`useMenuRadioGroup`). */
  group: MenuRadioGroupMembership;
  /** The value choosing it sets. */
  value: MaybeRefOrGetter<T>;
}

/**
 * An option of a radio group (`role="menuitemradio"`): choosing it sets the
 * group's value, then closes the menu unless `onSelect` prevents it.
 */
export function useMenuRadioItem<T = AcceptableValue>(options: UseMenuRadioItemOptions<T>) {
  const { group } = options;
  const checked = computed(() => group.equals(group.value.value, toValue(options.value)));

  const base = useMenuItem({
    ...options,
    activate: (_event, cause) => {
      group.setValue(toValue(options.value), cause);
    },
  });

  const item = definePart(() => mergeParts(base.parts.item.value, {
    role: 'menuitemradio',
    'aria-checked': checked.value,
    'data-state': checkedStateOf(checked.value),
  }));

  return {
    ...base,
    checked,
    parts: { item },
  };
}

export type UseMenuRadioItemReturn = ReturnType<typeof useMenuRadioItem>;
