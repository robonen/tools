import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { SelectionBy } from '../../../core/behaviors/useListSelection';
import type { ToggleChangeReason, ToggleGroupMember } from '../../toggle/composables/useToggle';
import { getAccessibleName } from '@robonen/platform/browsers';
import { computed, shallowReactive, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useListSelection } from '../../../core/behaviors/useListSelection';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type ToggleGroupOrientation = 'horizontal' | 'vertical';

export interface UseToggleGroupOptions<V = unknown> {
  /** The controlled selection (a value, or an array with `multiple`); a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<V | V[] | undefined>;
  /** The initial selection while uncontrolled, and the one `form.reset()` restores. */
  defaultValue?: V | V[];
  /** Several toggles may be on at once. Otherwise the group is a radio group: one or none. */
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** How values are compared: a property key, or a function. @default deep equality */
  by?: SelectionBy<V>;
  /** Disables every toggle of the group. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** At least one toggle must be on for the form to be valid. */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name of every toggle in the group; each one that is on submits its value. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /**
   * One tab stop for the group, with arrow keys between the toggles. Turn it
   * off when a surrounding widget (a toolbar) moves focus itself.
   *
   * @default true
   */
  rovingFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** Which arrow keys move focus. @default 'horizontal' */
  orientation?: MaybeRefOrGetter<ToggleGroupOrientation | undefined>;
  /** Reading direction for arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** Wrap arrow navigation at the ends. @default true */
  loop?: MaybeRefOrGetter<boolean | undefined>;
  /** Extra key bindings for moving focus; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  onBeforeChange?: (value: V | V[] | undefined, details: ChangeDetails<ToggleChangeReason>) => void;
  onChange?: (value: V | V[] | undefined, details: ChangeDetails<ToggleChangeReason>) => void;
}

/**
 * A set of toggle buttons behind one selection, like text formatting (several
 * on) or alignment (one on). Toggles join it through `useToggle({ group,
 * value })` (or by nesting `ToggleGroupItem` in `ToggleGroupRoot`). With
 * `multiple` the selection is an array and each toggle has `aria-pressed`;
 * without it the group is a `radiogroup` of `radio` toggles and pressing the
 * one that is on turns it off. One tab stop with arrow keys between the
 * toggles (WAI-ARIA roving tabindex). Returns the selection, its actions and
 * the `root` part.
 *
 * @example
 * const group = useToggleGroup({ modelValue: align });
 * const left = useToggle({ group, value: 'left' });
 */
export function useToggleGroup<V = unknown>(options: UseToggleGroupOptions<V> = {}) {
  const element = useElement<HTMLElement>();
  const members = shallowReactive(new Map<symbol, ToggleGroupMember>());

  const selection = useListSelection<V, ToggleChangeReason>({
    modelValue: options.modelValue,
    defaultValue: options.defaultValue,
    multiple: options.multiple,
    by: options.by,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });
  const initial = options.defaultValue;

  const disabled = computed(() => toValue(options.disabled) === true);
  const required = computed(() => toValue(options.required) === true);
  const rovingFocus = computed(() => toValue(options.rovingFocus) !== false);
  const orientation = computed<ToggleGroupOrientation>(() => toValue(options.orientation) ?? 'horizontal');
  const dir = useDirection(() => toValue(options.dir));

  const isPressed = (value: unknown): boolean => selection.isSelected(value as V);

  const roving = useRovingFocus<symbol>({
    orientation,
    dir,
    loop: () => toValue(options.loop),
    disabled: () => !rovingFocus.value,
    keymap: () => toValue(options.keymap),
    // While focus is outside, the first toggle that is on holds the tab stop.
    // Registration order, not page order: sorting every item by its position
    // on each registration made mounting a large group quadratic in DOM reads.
    preferred: () => {
      for (const member of members.values()) {
        if (!member.disabled() && isPressed(member.value()))
          return member.key;
      }

      return undefined;
    },
  });

  function setValue(next: V | V[] | undefined, details?: ChangeInit<ToggleChangeReason>): boolean {
    if (disabled.value)
      return false;

    return selection.set(next, details);
  }

  /** Turns one value on or off; in a single group, turning one on turns the others off. */
  function setPressed(value: unknown, pressed: boolean, details?: ChangeInit<ToggleChangeReason>): boolean {
    if (pressed === isPressed(value))
      return false;

    if (disabled.value)
      return false;

    return selection.select(value as V, details);
  }

  function register(member: ToggleGroupMember): () => void {
    members.set(member.key, member);

    return () => members.delete(member.key);
  }

  /** Restores the initial selection (on `form.reset()`); a no-op when it is already there. */
  const reset = () => selection.set(initial, { reason: 'reset', source: 'user' });

  const root = definePart(() => {
    const radio = !selection.multiple.value;

    return {
      role: radio ? 'radiogroup' : 'group',
      'aria-orientation': radio ? orientation.value : undefined,
      'aria-disabled': disabled.value || undefined,
      'data-orientation': orientation.value,
      'data-disabled': disabled.value ? '' : undefined,
      dir: dir.value,
    };
  }, element.setRef);

  useAgentDescriptor({
    kind: 'toggle-group',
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
    actions: { setValue: (next: V | V[] | undefined) => setValue(next, { reason: 'press', source: 'agent' }) },
  });

  return {
    /** The selection: a value (or `undefined`), or an array with `multiple`. */
    value: selection.value,
    /** The selected values as an array, in either mode. */
    values: selection.values,
    multiple: selection.multiple,
    disabled,
    required,
    orientation,
    dir,
    /** The group's form field name. */
    name: () => toValue(options.name),
    form: () => toValue(options.form),
    /** The root element once bound. */
    element: element.el,
    /** Whether the group is one tab stop with arrow keys between its toggles. */
    rovingFocus,
    roving,
    isPressed,
    hasValue: () => selection.values.value.length > 0,
    setValue,
    setPressed,
    register,
    reset,
    parts: { root },
  };
}

export type UseToggleGroupReturn<V = unknown> = ReturnType<typeof useToggleGroup<V>>;
