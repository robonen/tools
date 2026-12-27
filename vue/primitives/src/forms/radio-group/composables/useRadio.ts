import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { UseRovingFocusReturn } from '../../../core/behaviors/useRovingFocus';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';

export type RadioChangeReason = 'press' | 'keyboard' | 'reset';
export type RadioAction = 'select';

/** `data-state` of a radio. */
export type RadioState = 'checked' | 'unchecked';

/** A radio of a group, as the group sees it. */
export interface RadioGroupMember {
  key: symbol;
  value: () => unknown;
  disabled: () => boolean;
}

/**
 * What a radio needs from its group (`useRadioGroup`). Values are `unknown`,
 * so a group of any value type fits.
 */
export interface RadioGroupMembership {
  disabled: { readonly value: boolean };
  required: { readonly value: boolean };
  name: () => string | undefined;
  form: () => string | undefined;
  roving: Pick<UseRovingFocusReturn<symbol>, 'item'>;
  isChecked: (value: unknown) => boolean;
  /** Whether any radio of the group is checked. */
  hasValue: () => boolean;
  /** Checks a value (making it the group's value) or unchecks it (clearing the group's value). */
  setChecked: (value: unknown, checked: boolean, details?: ChangeInit<RadioChangeReason>) => boolean;
  register: (member: RadioGroupMember) => () => void;
  reset: () => void;
}

export interface UseRadioOptions {
  /** The controlled checked state outside a group; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<boolean | undefined>;
  /** The initial state while uncontrolled, and the one `form.reset()` restores. Outside a group only. @default false */
  defaultValue?: boolean;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Marks the radio required for native form validation. Outside a group only (a group is required as a whole). */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name. With it, a hidden input submits `value` while checked. In a group, the group's name is used. */
  name?: MaybeRefOrGetter<string | undefined>;
  /**
   * In a group: the value this radio stands for. Otherwise: what the form
   * submits while it is checked (serialized).
   *
   * @default 'on'
   */
  value?: MaybeRefOrGetter<unknown>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** The root's id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** The group this radio belongs to (`useRadioGroup`). It is then checked while its `value` is the group's value. */
  group?: RadioGroupMembership | null;
  /**
   * Whether the root will be a native `<button>`, until it is bound (then its
   * tag decides). A non-button root gets `tabindex`, `aria-disabled` and Space
   * handling from the radio.
   *
   * @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
  /** Key bindings on top of Space; `null` removes one. Enter does nothing unless bound here (WAI-ARIA). */
  keymap?: MaybeRefOrGetter<Keymap<RadioAction> | undefined>;
  /** Called before a change outside a group (in a group, the group's hooks run). */
  onBeforeChange?: (checked: boolean, details: ChangeDetails<RadioChangeReason>) => void;
  /** Called after a change outside a group (in a group, the group's hooks run). */
  onChange?: (checked: boolean, details: ChangeDetails<RadioChangeReason>) => void;
}

/**
 * A radio button (WAI-ARIA `radio`): checked by a click or Space, never
 * unchecked by them. With `group` it is one option of a radio group: checked
 * while its `value` is the group's value, one tab stop for the group with
 * arrow keys that move and check. Returns its state, actions and the parts to
 * bind: `root`, `indicator` (shown while checked) and `input`, a hidden form
 * field rendered with the root when it has a name.
 *
 * @example
 * const group = useRadioGroup({ modelValue: plan });
 * const pro = useRadio({ group, value: 'pro' });
 * // <button v-bind="pro.parts.root" :ref="pro.parts.root.ref">Pro</button>
 */
export function useRadio(options: UseRadioOptions = {}) {
  const group = options.group ?? null;
  const initial = options.defaultValue ?? false;

  const element = useElement<HTMLElement>();
  const key = Symbol('radio');
  const generatedId = useId(() => toValue(options.id), 'radio');
  const model = useControllable<boolean, RadioChangeReason>({
    value: options.modelValue,
    defaultValue: initial,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const disabled = computed(() => toValue(options.disabled) === true || (group?.disabled.value ?? false));
  const required = computed(() => toValue(options.required) === true);
  const memberValue = () => toValue(options.value);
  const checked = computed(() => (group ? group.isChecked(memberValue()) : model.value.value === true));

  // The bound element decides (a component or `as="template"` may render a
  // <button> or not); until it binds, including on the server, the hint does.
  const native = computed(() => {
    const el = element.el.value;
    return el ? el.tagName === 'BUTTON' : toValue(options.nativeButton) !== false;
  });

  if (group) {
    const unregister = group.register({ key, value: memberValue, disabled: () => disabled.value });
    onScopeDispose(unregister);
  }

  // A stop of the group's roving focus.
  const roving = group?.roving.item({ key: () => key, disabled: () => disabled.value });

  const setRootRef = (value: unknown) => {
    element.setRef(value);
    roving?.ref(value);
  };

  /** Checks or unchecks the radio. Unchecking in a group clears the group's value. */
  function setChecked(next: boolean, details?: ChangeInit<RadioChangeReason>): boolean {
    if (disabled.value || next === checked.value)
      return false;

    return group ? group.setChecked(memberValue(), next, details) : model.set(next, details);
  }

  /** Checks the radio, like a click. */
  const select = (details?: ChangeInit<RadioChangeReason>) => setChecked(true, details);

  const { resolve } = useKeymap<RadioAction>({ Space: 'select' }, () => toValue(options.keymap));

  const state = (): RadioState => (checked.value ? 'checked' : 'unchecked');

  const root = definePart(() => {
    const isNative = native.value;

    return {
      id: generatedId.value,
      type: isNative ? 'button' : undefined,
      role: 'radio',
      'aria-checked': checked.value,
      'aria-disabled': !isNative && disabled.value ? true : undefined,
      tabindex: roving ? roving.tabindex.value : (isNative ? undefined : (disabled.value ? -1 : 0)),
      disabled: isNative ? (disabled.value || undefined) : undefined,
      'data-state': state(),
      'data-disabled': disabled.value ? '' : undefined,
      onClick: (event: Event) => {
        select({ reason: 'press', source: 'user', event });
      },
      // Safari does not focus a button on click: focus it here, so the
      // group's tab stop follows the pointer like it does elsewhere.
      onMousedown: roving
        ? (event: MouseEvent) => {
            if (disabled.value)
              event.preventDefault();
            else
              element.el.value?.focus();
          }
        : undefined,
      onFocus: roving?.onFocus,
      onBlur: roving?.onBlur,
      onKeydown: (event: KeyboardEvent) => {
        if (roving?.onKeydown(event))
          return;

        const action = resolve(event);

        if (isNative) {
          // A <button> clicks itself on Space and Enter; a radio ignores
          // Enter (WAI-ARIA, and it must not submit the form) unless the
          // keymap binds it.
          if (event.key !== 'Enter')
            return;

          event.preventDefault();

          if (action === 'select')
            select({ reason: 'keyboard', source: 'user', event });

          return;
        }

        if (action !== 'select')
          return;

        event.preventDefault();
        select({ reason: 'keyboard', source: 'user', event });
      },
    };
  }, setRootRef);

  const indicator = definePart(() => ({
    'data-state': state(),
    'data-disabled': disabled.value ? '' : undefined,
    style: 'pointer-events:none',
  }));

  const formControl = useFormControl({
    name: () => (group ? group.name() : toValue(options.name)),
    value: () => toFormValue(memberValue() ?? (group ? undefined : 'on')),
    checked: () => checked.value,
    // In a group, "required" means one of them: every input requires itself while none is checked.
    required: () => (group ? group.required.value && !group.hasValue() : required.value),
    disabled: () => disabled.value,
    form: () => toValue(options.form) ?? group?.form(),
    onReset: () => {
      if (group)
        group.reset();
      else
        model.set(initial, { reason: 'reset', source: 'user' });
    },
  });

  // A radio of a group is described by the group (its items).
  if (!group) {
    useAgentDescriptor({
      kind: 'radio',
      element: () => element.el.value,
      state: () => ({ checked: checked.value }),
      disabled: () => disabled.value,
      actions: { setChecked: (next: boolean) => setChecked(next, { reason: 'press', source: 'agent' }) },
    });
  }

  return {
    /** Whether the radio is checked. */
    checked,
    /** `'checked'` or `'unchecked'`. */
    state: computed(state),
    disabled,
    required,
    /** The root element once bound. */
    element: element.el,
    select,
    setChecked,
    /** Whether a hidden form input should render (the radio has a name, or its group has). */
    hasInput: formControl.hasInput,
    parts: { root, indicator, input: formControl.input },
  };
}

export type UseRadioReturn = ReturnType<typeof useRadio>;
