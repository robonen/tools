import type { ChangeDetails, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, toRaw, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';

export type SwitchChangeReason = 'press' | 'keyboard' | 'reset';
export type SwitchAction = 'toggle';

export interface UseSwitchOptions<T = boolean> {
  /** The controlled value; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<T | undefined>;
  /** The initial value while uncontrolled, and the value `form.reset()` restores. @default falsy */
  defaultValue?: T;
  /** The value of the "on" state. @default true */
  truthy?: MaybeRefOrGetter<T>;
  /** The value of the "off" state. @default false */
  falsy?: MaybeRefOrGetter<T>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Marks the switch required: `aria-required`, and native validation of the form input. */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name. With it, a hidden input submits the value. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** What the form submits while on. @default the serialized `truthy` */
  value?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** The root's id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /**
   * Whether the root will be a native `<button>`, until it is bound (then its
   * tag decides). A non-button root gets `tabindex`, `aria-disabled` and
   * Space/Enter handling from the switch.
   *
   * @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
  /** Key bindings on top of Space and Enter (non-native roots only); `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<SwitchAction> | undefined>;
  onBeforeChange?: (value: T, details: ChangeDetails<SwitchChangeReason>) => void;
  onChange?: (value: T, details: ChangeDetails<SwitchChangeReason>) => void;
}

/**
 * A two-state switch (WAI-ARIA `switch` pattern). The value is generic: a pair
 * of `truthy`/`falsy` values, booleans by default. Returns its state, actions
 * and the parts to bind: `root` (the switch), `thumb`, and `input`, a hidden
 * form field rendered next to the root when the switch has a `name`.
 *
 * @example
 * const { parts: { root, thumb } } = useSwitch({ modelValue: enabled });
 * // <button v-bind="root" :ref="root.ref"><span v-bind="thumb" /></button>
 */
export function useSwitch<T = boolean>(options: UseSwitchOptions<T> = {}) {
  // Checked after `toValue`: a getter that returns undefined (an unset prop) means the default.
  const truthy = () => (toValue(options.truthy) ?? true) as T;
  const falsy = () => (toValue(options.falsy) ?? false) as T;
  const initial = options.defaultValue === undefined ? falsy() : options.defaultValue;

  const element = useElement<HTMLElement>();
  const generatedId = useId(() => toValue(options.id), 'switch');
  const model = useControllable<T, SwitchChangeReason>({
    value: options.modelValue,
    defaultValue: initial,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const value = model.value;
  const checked = computed(() => Object.is(toRaw(value.value), toRaw(truthy())));
  const disabled = computed(() => toValue(options.disabled) === true);
  const required = computed(() => toValue(options.required) === true);
  // The bound element decides (a component or `as="template"` may render a
  // <button> or not); until it binds, including on the server, the hint does.
  const native = computed(() => {
    const el = element.el.value;
    return el ? el.tagName === 'BUTTON' : toValue(options.nativeButton) !== false;
  });
  const state = () => (checked.value ? 'checked' : 'unchecked');

  function setChecked(next: boolean, details?: { reason?: SwitchChangeReason; source?: 'user' | 'agent' | 'api'; event?: Event }): boolean {
    if (disabled.value)
      return false;

    return model.set(next ? truthy() : falsy(), details);
  }

  const toggle = (details?: Parameters<typeof setChecked>[1]) => setChecked(!checked.value, details);

  const { resolve } = useKeymap<SwitchAction>({ Space: 'toggle', Enter: 'toggle' }, () => toValue(options.keymap));

  const root = definePart(() => {
    const isNative = native.value;

    return {
      id: generatedId.value,
      type: isNative ? 'button' : undefined,
      role: 'switch',
      'aria-checked': checked.value,
      'aria-required': required.value || undefined,
      'aria-disabled': !isNative && disabled.value ? true : undefined,
      tabindex: isNative ? undefined : (disabled.value ? -1 : 0),
      disabled: isNative ? (disabled.value || undefined) : undefined,
      'data-state': state(),
      'data-disabled': disabled.value ? '' : undefined,
      onClick: (event: Event) => {
        toggle({ reason: 'press', source: 'user', event });
      },
      onKeydown: isNative
        ? undefined
        : (event: KeyboardEvent) => {
            if (resolve(event) !== 'toggle')
              return;

            event.preventDefault();
            toggle({ reason: 'keyboard', source: 'user', event });
          },
    };
  }, element.setRef);

  const thumb = definePart(() => ({
    'data-state': state(),
    'data-disabled': disabled.value ? '' : undefined,
  }));

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => toValue(options.value) ?? toFormValue(truthy()),
    checked: () => checked.value,
    required: () => required.value,
    disabled: () => disabled.value,
    form: () => toValue(options.form),
    onReset: () => model.set(initial, { reason: 'reset', source: 'user' }),
  });

  useAgentDescriptor({
    kind: 'switch',
    element: () => element.el.value,
    state: () => ({ checked: checked.value }),
    disabled: () => disabled.value,
    actions: { setChecked: (next: boolean) => setChecked(next, { reason: 'press', source: 'agent' }) },
  });

  return {
    /** The current value (`truthy` or `falsy`). */
    value,
    checked,
    disabled,
    required,
    /** The root element once bound. */
    element: element.el,
    toggle,
    setChecked,
    /** Whether a hidden form input should render (the switch has a name). */
    hasInput: formControl.hasInput,
    parts: { root, thumb, input: formControl.input },
  };
}

export type UseSwitchReturn<T = boolean> = ReturnType<typeof useSwitch<T>>;
