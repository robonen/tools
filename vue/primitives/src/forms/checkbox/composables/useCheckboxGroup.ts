import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { CheckedState } from './types';
import { isEqual } from '@robonen/stdlib';
import { useControllable } from '@robonen/vue';
import { computed, shallowReactive, toValue } from 'vue';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type CheckboxGroupChangeReason = 'press' | 'keyboard' | 'reset';

/** How two values of a group are compared: a property key, or a function. */
export type CheckboxGroupBy<V> = string | ((a: V, b: V) => boolean);

export interface UseCheckboxGroupOptions<V = unknown> {
  /** The controlled selection; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<V[] | undefined>;
  /** The initial selection while uncontrolled, and the one `form.reset()` restores. @default [] */
  defaultValue?: V[];
  /**
   * Every value the group offers, in order. A parent checkbox checks and
   * unchecks these, and shows `indeterminate` when only some are checked.
   */
  allValues?: MaybeRefOrGetter<readonly V[] | undefined>;
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: CheckboxGroupBy<V>;
  /** Disables every checkbox of the group. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** At least one checkbox must be checked for the form to be valid. */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name of every checkbox in the group; each checked one submits its value. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /**
   * One tab stop for the whole group, with arrow keys between the checkboxes.
   * Off by default: WAI-ARIA puts every checkbox of a group in the tab order.
   */
  rovingFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Which arrow keys move focus with `rovingFocus`. @default 'both' */
  orientation?: MaybeRefOrGetter<'horizontal' | 'vertical' | 'both' | undefined>;
  /** Reading direction for arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** Wrap arrow navigation at the ends. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  onBeforeChange?: (value: V[], details: ChangeDetails<CheckboxGroupChangeReason>) => void;
  onChange?: (value: V[], details: ChangeDetails<CheckboxGroupChangeReason>) => void;
}

interface Member {
  value: () => unknown;
  disabled: () => boolean;
}

function comparator<V>(by: CheckboxGroupBy<V> | undefined): (a: V, b: V) => boolean {
  if (by === undefined)
    return isEqual;

  if (typeof by === 'function')
    return by;

  return (a, b) => isEqual((a as Record<string, unknown> | null)?.[by], (b as Record<string, unknown> | null)?.[by]);
}

/**
 * A set of checkboxes behind one array of values (WAI-ARIA checkbox group).
 * Checkboxes join it through `useCheckbox({ group })` (or by nesting
 * `CheckboxRoot` in `CheckboxGroupRoot`): each one is checked while its
 * `value` is in the array, and toggling adds or removes it. A checkbox with
 * `parent` checks all of `allValues` at once and shows `indeterminate` while
 * only some are checked. Returns the selection, its actions and the `root`
 * part (`role="group"`).
 *
 * @example
 * const group = useCheckboxGroup({ modelValue: toppings, allValues: ['cheese', 'olives'] });
 * const cheese = useCheckbox({ group, value: 'cheese' });
 */
export function useCheckboxGroup<V = unknown>(options: UseCheckboxGroupOptions<V> = {}) {
  const same = comparator(options.by);
  const initial = options.defaultValue ?? [];
  const element = useElement<HTMLElement>();
  const members = shallowReactive(new Set<Member>());

  const sameMembers = (a: V[], b: V[]) => a.length === b.length && a.every(v => b.some(w => same(v, w)));

  const model = useControllable<V[], CheckboxGroupChangeReason>({
    value: options.modelValue,
    defaultValue: initial,
    equals: sameMembers,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = model.value;
  const disabled = computed(() => toValue(options.disabled) === true);
  const required = computed(() => toValue(options.required) === true);
  const allValues = () => toValue(options.allValues) ?? [];
  const rovingFocus = computed(() => toValue(options.rovingFocus) === true);
  const roving = useRovingFocus<symbol>({
    orientation: () => toValue(options.orientation),
    dir: useDirection(() => toValue(options.dir)),
    loop: () => toValue(options.loop),
    disabled: () => !rovingFocus.value,
  });

  const isChecked = (candidate: unknown): boolean => value.value.some(v => same(v, candidate as V));

  const isMemberDisabled = (candidate: V): boolean => {
    for (const member of members) {
      if (member.disabled() && same(member.value() as V, candidate))
        return true;
    }

    return false;
  };

  function setValue(next: V[], details?: ChangeInit<CheckboxGroupChangeReason>): boolean {
    if (disabled.value)
      return false;

    return model.set(next, details);
  }

  /** Adds or removes one value; `checked` forces a side, otherwise it flips. */
  function toggle(candidate: unknown, checked?: boolean, details?: ChangeInit<CheckboxGroupChangeReason>): boolean {
    const current = value.value;
    const index = current.findIndex(v => same(v, candidate as V));
    const on = checked ?? index === -1;

    if (on === (index !== -1))
      return false;

    return setValue(on ? [...current, candidate as V] : current.filter((_, i) => i !== index), details);
  }

  /** The state a parent checkbox shows: whether none, all or some of `allValues` are checked. */
  const parentState = computed<CheckedState>(() => {
    const all = allValues();
    let count = 0;

    for (const v of all) {
      if (isChecked(v))
        count++;
    }

    if (count === 0)
      return false;

    return count === all.length ? true : 'indeterminate';
  });

  /** Checks or unchecks every value of `allValues`, leaving disabled checkboxes as they are. */
  function setAll(checked: boolean, details?: ChangeInit<CheckboxGroupChangeReason>): boolean {
    const all = allValues();
    const next = all.filter(v => (isMemberDisabled(v) ? isChecked(v) : checked));
    // Values outside `allValues` stay selected.
    const others = value.value.filter(v => !all.some(a => same(a, v)));

    return setValue([...next, ...others], details);
  }

  /** What a parent checkbox does on press: unchecks all when every enabled one is checked, else checks all. */
  function toggleAll(details?: ChangeInit<CheckboxGroupChangeReason>): boolean {
    const allEnabledChecked = allValues().every(v => isMemberDisabled(v) || isChecked(v));

    return setAll(!allEnabledChecked, details);
  }

  /** Registers a checkbox of the group, so `setAll` can skip it while it is disabled. Returns the unregister function. */
  function register(member: Member): () => void {
    members.add(member);

    return () => members.delete(member);
  }

  /** Restores the initial selection (on `form.reset()`); a no-op when it is already there. */
  const reset = () => model.set(initial, { reason: 'reset', source: 'user' });

  const root = definePart(() => ({
    role: 'group',
    'aria-disabled': disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
  }), element.setRef);

  return {
    /** The values of the checked checkboxes. */
    value,
    disabled,
    required,
    /** The group's form field name. */
    name: () => toValue(options.name),
    form: () => toValue(options.form),
    /** The root element once bound. */
    element: element.el,
    parentState,
    /** Whether the group is one tab stop with arrow keys between its checkboxes. */
    rovingFocus,
    roving,
    isChecked,
    setValue,
    toggle,
    setAll,
    toggleAll,
    register,
    reset,
    parts: { root },
  };
}

export type UseCheckboxGroupReturn<V = unknown> = ReturnType<typeof useCheckboxGroup<V>>;
