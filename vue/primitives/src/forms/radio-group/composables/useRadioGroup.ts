import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { SelectionBy } from '../../../core/behaviors/useListSelection';
import type { RadioChangeReason, RadioGroupMember } from './useRadio';
import { getAccessibleName } from '@robonen/platform/browsers';
import { computed, shallowReactive, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useListSelection } from '../../../core/behaviors/useListSelection';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type RadioGroupOrientation = 'horizontal' | 'vertical';

export interface UseRadioGroupOptions<V = unknown> {
  /** The controlled value; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<V | undefined>;
  /** The initial value while uncontrolled, and the one `form.reset()` restores. */
  defaultValue?: V;
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: SelectionBy<V>;
  /** Disables every radio of the group. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** A radio must be checked for the form to be valid (`aria-required` on the group). */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name of every radio in the group; the checked one submits its value. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /**
   * Limits arrow keys to one axis and sets `aria-orientation`. Without it both
   * axes move, like native radio buttons.
   */
  orientation?: MaybeRefOrGetter<RadioGroupOrientation | undefined>;
  /** Reading direction for arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** Wrap arrow navigation at the ends. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Extra key bindings for moving focus; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  onBeforeChange?: (value: V | undefined, details: ChangeDetails<RadioChangeReason>) => void;
  onChange?: (value: V | undefined, details: ChangeDetails<RadioChangeReason>) => void;
}

/**
 * A set of radio buttons where one is checked (WAI-ARIA `radiogroup`).
 * Radios join it through `useRadio({ group, value })` (or by nesting
 * `RadioGroupItem` in `RadioGroupRoot`). Values are of any type, compared with
 * `by` (deep equality by default). One tab stop: the checked radio, else the
 * first enabled one; arrow keys move focus and check the radio they reach,
 * Home/End and PageUp/PageDown jump to the ends. Returns the value, its
 * actions and the `root` part.
 *
 * @example
 * const group = useRadioGroup({ modelValue: plan, name: 'plan' });
 * const starter = useRadio({ group, value: 'starter' });
 */
export function useRadioGroup<V = unknown>(options: UseRadioGroupOptions<V> = {}) {
  const element = useElement<HTMLElement>();
  const members = shallowReactive(new Map<symbol, RadioGroupMember>());

  const selection = useListSelection<V, RadioChangeReason>({
    modelValue: options.modelValue,
    defaultValue: options.defaultValue,
    by: options.by,
    onBeforeChange: options.onBeforeChange as UseRadioGroupOptions<V | V[]>['onBeforeChange'],
    onChange: options.onChange as UseRadioGroupOptions<V | V[]>['onChange'],
  });
  const initial = options.defaultValue;

  const disabled = computed(() => toValue(options.disabled) === true);
  const required = computed(() => toValue(options.required) === true);
  const orientation = computed(() => toValue(options.orientation));
  const dir = useDirection(() => toValue(options.dir));

  const isChecked = (value: unknown): boolean => selection.isSelected(value as V);

  function setValue(next: V | undefined, details?: ChangeInit<RadioChangeReason>): boolean {
    if (disabled.value)
      return false;

    return selection.set(next, details);
  }

  const roving = useRovingFocus<symbol>({
    orientation: () => orientation.value ?? 'both',
    dir,
    loop: () => toValue(options.loop),
    keymap: () => toValue(options.keymap),
    // While focus is outside, the checked radio holds the tab stop.
    // Registration order, not page order: sorting every radio by its position
    // on each registration would make mounting a large group quadratic.
    preferred: () => {
      for (const member of members.values()) {
        if (!member.disabled() && isChecked(member.value()))
          return member.key;
      }

      return undefined;
    },
    // Moving with the arrows checks the radio reached (WAI-ARIA).
    onNavigate: (key, event) => {
      const member = members.get(key);

      if (member && !isChecked(member.value()))
        setValue(member.value() as V, { reason: 'keyboard', source: 'user', event });
    },
  });

  /** Checks a value, or unchecks it (clearing the value when it is the checked one). */
  function setChecked(value: unknown, checked: boolean, details?: ChangeInit<RadioChangeReason>): boolean {
    if (checked === isChecked(value))
      return false;

    return setValue(checked ? value as V : undefined, details);
  }

  function register(member: RadioGroupMember): () => void {
    members.set(member.key, member);

    return () => members.delete(member.key);
  }

  /** Restores the initial value (on `form.reset()`); a no-op when it is already there. */
  const reset = () => selection.set(initial, { reason: 'reset', source: 'user' });

  const root = definePart(() => ({
    role: 'radiogroup',
    'aria-orientation': orientation.value,
    'aria-required': required.value || undefined,
    'aria-disabled': disabled.value || undefined,
    'data-orientation': orientation.value,
    'data-disabled': disabled.value ? '' : undefined,
    dir: dir.value,
  }), element.setRef);

  useAgentDescriptor({
    kind: 'radio-group',
    element: () => element.el.value,
    state: () => ({ value: selection.value.value }),
    disabled: () => disabled.value,
    items: () => roving.entries().map((entry) => {
      const value = members.get(entry.key)?.value();

      return {
        value,
        label: entry.element ? getAccessibleName(entry.element) : String(value),
        disabled: entry.disabled,
      };
    }),
    actions: { setValue: (next: V | undefined) => setValue(next, { reason: 'press', source: 'agent' }) },
  });

  const hasValueRef = computed(() => selection.values.value.length > 0);

  return {
    /** The checked radio's value, or `undefined`. */
    value: computed(() => selection.value.value as V | undefined),
    disabled,
    required,
    orientation,
    dir,
    /** The group's form field name. */
    name: () => toValue(options.name),
    form: () => toValue(options.form),
    /** The root element once bound. */
    element: element.el,
    roving,
    isChecked,
    hasValue: () => hasValueRef.value,
    setValue,
    setChecked,
    register,
    reset,
    parts: { root },
  };
}

export type UseRadioGroupReturn<V = unknown> = ReturnType<typeof useRadioGroup<V>>;
