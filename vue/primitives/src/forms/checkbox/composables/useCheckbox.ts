import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { CheckedState } from './types';
import type { CheckboxGroupChangeReason, UseCheckboxGroupReturn } from './useCheckboxGroup';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, toRaw, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { checkedStateName } from './types';

export type CheckboxChangeReason = 'press' | 'keyboard' | 'reset';
export type CheckboxAction = 'toggle';

type ChangeOptions = ChangeInit<CheckboxChangeReason & CheckboxGroupChangeReason>;

/**
 * What a checkbox needs from its group. Every method takes values as
 * `unknown`, so a group of any value type fits.
 */
export type CheckboxGroupMembership = Pick<
  UseCheckboxGroupReturn<unknown>,
  'value' | 'disabled' | 'required' | 'name' | 'form' | 'parentState' | 'rovingFocus' | 'roving' | 'isChecked' | 'toggle' | 'setAll' | 'toggleAll' | 'register' | 'reset'
>;

export interface UseCheckboxOptions<T = boolean> {
  /** The controlled value; a writable ref is written back. `undefined` leaves it uncontrolled. Ignored in a group. */
  modelValue?: MaybeRefOrGetter<T | 'indeterminate' | undefined>;
  /** The initial value while uncontrolled, and the value `form.reset()` restores. @default falsy */
  defaultValue?: T | 'indeterminate';
  /** The value of the checked state. @default true */
  truthy?: MaybeRefOrGetter<T>;
  /** The value of the unchecked state. @default false */
  falsy?: MaybeRefOrGetter<T>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Marks the checkbox required: `aria-required`, and native validation of the form input. */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name. With it, a hidden input submits `value` while checked. In a group, the group's name is used. */
  name?: MaybeRefOrGetter<string | undefined>;
  /**
   * In a group: the value this checkbox adds to the group's array. Otherwise:
   * what the form submits while checked (serialized).
   *
   * @default the serialized `truthy`
   */
  value?: MaybeRefOrGetter<unknown>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** The root's id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /**
   * The group this checkbox belongs to (`useCheckboxGroup`). Its checked state
   * is then membership of `value` in the group's array.
   */
  group?: CheckboxGroupMembership | null;
  /**
   * In a group: this checkbox checks and unchecks all of the group's
   * `allValues`, and is `indeterminate` while only some are checked.
   */
  parent?: MaybeRefOrGetter<boolean | undefined>;
  /**
   * Whether the root will be a native `<button>`, until it is bound (then its
   * tag decides). A non-button root gets `tabindex`, `aria-disabled` and Space
   * handling from the checkbox.
   *
   * @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
  /** Key bindings on top of Space; `null` removes one. Enter does nothing unless bound here (WAI-ARIA). */
  keymap?: MaybeRefOrGetter<Keymap<CheckboxAction> | undefined>;
  /** Called before a change outside a group (in a group, the group's hooks run). */
  onBeforeChange?: (value: T | 'indeterminate', details: ChangeDetails<CheckboxChangeReason>) => void;
  /** Called after a change outside a group (in a group, the group's hooks run). */
  onChange?: (value: T | 'indeterminate', details: ChangeDetails<CheckboxChangeReason>) => void;
}

/**
 * A checkbox with checked, unchecked and `'indeterminate'` states (WAI-ARIA
 * `checkbox`, including the mixed state). The value is generic: a pair of
 * `truthy`/`falsy` values, booleans by default. With `group` it is one of a
 * checkbox group, or with `parent` the group's "select all". Returns its
 * state, actions and the parts to bind: `root`, `indicator`, and `input`, a
 * hidden form field rendered next to the root when it has a name.
 *
 * @example
 * const { state, parts: { root, indicator } } = useCheckbox({ modelValue: accepted });
 * // <button v-bind="root" :ref="root.ref"><span v-if="state !== false" v-bind="indicator">✓</span></button>
 */
export function useCheckbox<T = boolean>(options: UseCheckboxOptions<T> = {}) {
  // Checked after `toValue`: a getter that returns undefined (an unset prop) means the default.
  const truthy = () => (toValue(options.truthy) ?? true) as T;
  const falsy = () => (toValue(options.falsy) ?? false) as T;
  const initial = options.defaultValue === undefined ? falsy() : options.defaultValue;
  const group = options.group ?? null;

  const element = useElement<HTMLElement>();
  const rovingKey = Symbol('checkbox');
  const generatedId = useId(() => toValue(options.id), 'checkbox');
  const model = useControllable<T | 'indeterminate', CheckboxChangeReason>({
    value: options.modelValue,
    defaultValue: initial,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const parent = computed(() => group !== null && toValue(options.parent) === true);
  const ownDisabled = () => toValue(options.disabled) === true;
  const disabled = computed(() => ownDisabled() || (group?.disabled.value ?? false));
  const required = computed(() => toValue(options.required) === true);
  const memberValue = () => toValue(options.value);

  const state = computed<CheckedState>(() => {
    if (group)
      return parent.value ? group.parentState.value : group.isChecked(memberValue());

    const current = model.value.value;

    if (current === 'indeterminate')
      return 'indeterminate';

    return Object.is(toRaw(current), toRaw(truthy()));
  });

  // The bound element decides (a component or `as="template"` may render a
  // <button> or not); until it binds, including on the server, the hint does.
  const native = computed(() => {
    const el = element.el.value;
    return el ? el.tagName === 'BUTTON' : toValue(options.nativeButton) !== false;
  });

  if (group) {
    const unregister = group.register({ value: memberValue, disabled: () => ownDisabled() || parent.value });
    onScopeDispose(unregister);
  }

  // A stop of the group's roving focus (used only when the group enables it).
  const rovingItem = group?.roving.item({ key: () => rovingKey, disabled: () => disabled.value });
  const roving = computed(() => (group?.rovingFocus.value ? rovingItem : undefined));

  const setRootRef = (value: unknown) => {
    element.setRef(value);
    rovingItem?.ref(value);
  };

  /** Sets the state; `'indeterminate'` only outside a group. */
  function setChecked(next: CheckedState, details?: ChangeOptions): boolean {
    if (disabled.value)
      return false;

    if (group) {
      return parent.value
        ? group.setAll(next === true, details)
        : group.toggle(memberValue(), next === true, details);
    }

    return model.set(next === 'indeterminate' ? next : (next ? truthy() : falsy()), details);
  }

  /** Checks an unchecked or indeterminate checkbox, unchecks a checked one. */
  function toggle(details?: ChangeOptions): boolean {
    if (disabled.value)
      return false;

    if (parent.value)
      return group!.toggleAll(details);

    return setChecked(state.value !== true, details);
  }

  const { resolve } = useKeymap<CheckboxAction>({ Space: 'toggle' }, () => toValue(options.keymap));

  const root = definePart(() => {
    const isNative = native.value;
    const current = state.value;

    return {
      id: generatedId.value,
      type: isNative ? 'button' : undefined,
      role: 'checkbox',
      'aria-checked': current === 'indeterminate' ? 'mixed' : current,
      'aria-required': required.value || undefined,
      'aria-disabled': !isNative && disabled.value ? true : undefined,
      tabindex: roving.value ? roving.value.tabindex.value : (isNative ? undefined : (disabled.value ? -1 : 0)),
      disabled: isNative ? (disabled.value || undefined) : undefined,
      'data-state': checkedStateName(current),
      'data-disabled': disabled.value ? '' : undefined,
      onClick: (event: Event) => {
        toggle({ reason: 'press', source: 'user', event });
      },
      onFocus: roving.value?.onFocus,
      onBlur: roving.value?.onBlur,
      onKeydown: (event: KeyboardEvent) => {
        if (roving.value?.onKeydown(event))
          return;

        const action = resolve(event);

        if (isNative) {
          // A <button> clicks itself on Space and Enter; a checkbox ignores
          // Enter (WAI-ARIA) unless the keymap binds it.
          if (event.key === 'Enter' && action !== 'toggle')
            event.preventDefault();

          return;
        }

        if (action !== 'toggle')
          return;

        event.preventDefault();
        toggle({ reason: 'keyboard', source: 'user', event });
      },
    };
  }, setRootRef);

  const indicator = definePart(() => ({
    'data-state': checkedStateName(state.value),
    'data-disabled': disabled.value ? '' : undefined,
    style: 'pointer-events:none',
  }));

  const formControl = useFormControl({
    // A parent checkbox is not a value of its own: it submits nothing.
    name: () => (group ? (parent.value ? undefined : group.name()) : toValue(options.name)),
    value: () => {
      const submitted = memberValue();
      return submitted === undefined ? toFormValue(truthy()) : toFormValue(submitted);
    },
    checked: () => state.value === true,
    // In a group, "required" means one of them: every input requires itself while none is checked.
    required: () => (group ? group.required.value && group.value.value.length === 0 : required.value),
    disabled: () => disabled.value,
    form: () => toValue(options.form) ?? group?.form(),
    onReset: () => {
      if (group)
        group.reset();
      else
        model.set(initial, { reason: 'reset', source: 'user' });
    },
  });

  useAgentDescriptor({
    kind: 'checkbox',
    element: () => element.el.value,
    state: () => ({ checked: state.value === 'indeterminate' ? 'mixed' : state.value }),
    disabled: () => disabled.value,
    actions: { setChecked: (next: boolean) => setChecked(next, { reason: 'press', source: 'agent' }) },
  });

  return {
    /** The current value (`truthy`, `falsy` or `'indeterminate'`); outside a group only. */
    value: model.value,
    /** `true`, `false` or `'indeterminate'`. */
    state,
    /** Whether it is checked (not indeterminate). */
    checked: computed(() => state.value === true),
    indeterminate: computed(() => state.value === 'indeterminate'),
    disabled,
    required,
    /** The root element once bound. */
    element: element.el,
    toggle,
    setChecked,
    /** Whether a hidden form input should render (the checkbox has a name). */
    hasInput: formControl.hasInput,
    parts: { root, indicator, input: formControl.input },
  };
}

export type UseCheckboxReturn<T = boolean> = ReturnType<typeof useCheckbox<T>>;
