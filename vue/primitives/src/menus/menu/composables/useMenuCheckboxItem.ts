import type { ChangeDetails } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { CheckedState } from './constants';
import type { UseMenuItemOptions } from './useMenuItem';
import { useControllable } from '@robonen/vue';
import { definePart, mergeParts } from '../../../core/parts';
import { checkedStateOf, isIndeterminate } from './constants';
import { useMenuItem } from './useMenuItem';

export interface UseMenuCheckboxItemOptions extends Omit<UseMenuItemOptions, 'activate'> {
  /** The controlled state; a writable ref is written back. `undefined` leaves it uncontrolled. */
  checked?: MaybeRefOrGetter<CheckedState | undefined>;
  /** The initial state while uncontrolled. @default false */
  defaultChecked?: CheckedState;
  onBeforeChange?: (checked: CheckedState, details: ChangeDetails<'select'>) => void;
  onChange?: (checked: CheckedState, details: ChangeDetails<'select'>) => void;
  /** Choosing it toggled it (an indeterminate one becomes checked). */
  onCheckedChange?: (checked: boolean) => void;
}

/**
 * An option that is on or off (`role="menuitemcheckbox"`): choosing it
 * toggles it, then closes the menu unless `onSelect` prevents it.
 */
export function useMenuCheckboxItem(options: UseMenuCheckboxItemOptions) {
  const model = useControllable<CheckedState, 'select'>({
    value: options.checked,
    defaultValue: options.defaultChecked ?? false,
    onBeforeChange: options.onBeforeChange,
    onChange: (next, details) => {
      options.onChange?.(next, details);

      if (typeof next === 'boolean')
        options.onCheckedChange?.(next);
    },
  });

  const base = useMenuItem({
    ...options,
    activate: (_event, cause) => {
      const next = isIndeterminate(model.value.value) ? true : !model.value.value;
      model.set(next, { reason: 'select', source: 'user', event: cause });
    },
  });

  const item = definePart(() => mergeParts(base.parts.item.value, {
    role: 'menuitemcheckbox',
    'aria-checked': isIndeterminate(model.value.value) ? 'mixed' : model.value.value,
    'data-state': checkedStateOf(model.value.value),
  }));

  return {
    ...base,
    /** The state: on, off, or `'indeterminate'`. */
    checked: model.value,
    setChecked: (next: CheckedState) => model.set(next, { reason: 'select', source: 'api' }),
    parts: { item },
  };
}

export type UseMenuCheckboxItemReturn = ReturnType<typeof useMenuCheckboxItem>;
