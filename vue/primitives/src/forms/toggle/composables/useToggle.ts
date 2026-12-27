import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { UseRovingFocusReturn } from '../../../core/behaviors/useRovingFocus';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, onScopeDispose, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';

export type ToggleChangeReason = 'press' | 'keyboard' | 'reset';
export type ToggleAction = 'toggle';

/** `data-state` of a toggle. */
export type ToggleState = 'on' | 'off';

/** A member of a toggle group, as the group sees it. */
export interface ToggleGroupMember {
  key: symbol;
  value: () => unknown;
  disabled: () => boolean;
}

/**
 * What a toggle needs from its group (`useToggleGroup`). Values are
 * `unknown`, so a group of any value type fits.
 */
export interface ToggleGroupMembership {
  /** Several toggles may be on at once; otherwise the group is a set of radios. */
  multiple: { readonly value: boolean };
  disabled: { readonly value: boolean };
  required: { readonly value: boolean };
  name: () => string | undefined;
  form: () => string | undefined;
  /** Whether the group is one tab stop with arrow keys between its toggles. */
  rovingFocus: { readonly value: boolean };
  roving: Pick<UseRovingFocusReturn<symbol>, 'item'>;
  isPressed: (value: unknown) => boolean;
  /** Whether any toggle of the group is on. */
  hasValue: () => boolean;
  setPressed: (value: unknown, pressed: boolean, details?: ChangeInit<ToggleChangeReason>) => boolean;
  register: (member: ToggleGroupMember) => () => void;
  reset: () => void;
}

export interface UseToggleOptions {
  /** The controlled pressed state; a writable ref is written back. `undefined` leaves it uncontrolled. Ignored in a group. */
  modelValue?: MaybeRefOrGetter<boolean | undefined>;
  /** The initial state while uncontrolled, and the one `form.reset()` restores. @default false */
  defaultValue?: boolean;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Marks the toggle required for native form validation. Outside a group only. */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name. With it, a hidden input submits `value` while the toggle is on. In a group, the group's name is used. */
  name?: MaybeRefOrGetter<string | undefined>;
  /**
   * In a group: the value this toggle stands for. Otherwise: what the form
   * submits while it is on (serialized).
   *
   * @default 'on'
   */
  value?: MaybeRefOrGetter<unknown>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** The root's id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** The group this toggle belongs to (`useToggleGroup`). It is then on while its `value` is in the group's selection. */
  group?: ToggleGroupMembership | null;
  /**
   * Whether the root will be a native `<button>`, until it is bound (then its
   * tag decides). A non-button root gets `tabindex`, `aria-disabled` and
   * Space/Enter handling from the toggle.
   *
   * @default true
   */
  nativeButton?: MaybeRefOrGetter<boolean | undefined>;
  /** Key bindings on top of Space and Enter (non-native roots only); `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<ToggleAction> | undefined>;
  /** Called before a change outside a group (in a group, the group's hooks run). */
  onBeforeChange?: (pressed: boolean, details: ChangeDetails<ToggleChangeReason>) => void;
  /** Called after a change outside a group (in a group, the group's hooks run). */
  onChange?: (pressed: boolean, details: ChangeDetails<ToggleChangeReason>) => void;
}

/**
 * A two-state button (WAI-ARIA toggle button, `aria-pressed`), like bold in a
 * text toolbar. With `group` it is one toggle of a toggle group: on while its
 * `value` is selected, and a `radio` when the group allows only one. Returns
 * its state, actions and the parts to bind: `root`, and `input`, a hidden form
 * field rendered next to the root when it has a name.
 *
 * @example
 * const { pressed, parts: { root } } = useToggle({ modelValue: bold });
 * // <button v-bind="root" :ref="root.ref" aria-label="Bold">B</button>
 */
export function useToggle(options: UseToggleOptions = {}) {
  const group = options.group ?? null;
  const initial = options.defaultValue ?? false;

  const element = useElement<HTMLElement>();
  const key = Symbol('toggle');
  const generatedId = useId(() => toValue(options.id), 'toggle');
  const model = useControllable<boolean, ToggleChangeReason>({
    value: options.modelValue,
    defaultValue: initial,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const ownDisabled = () => toValue(options.disabled) === true;
  const disabled = computed(() => ownDisabled() || (group?.disabled.value ?? false));
  const required = computed(() => toValue(options.required) === true);
  const memberValue = () => toValue(options.value);
  const pressed = computed(() => (group ? group.isPressed(memberValue()) : model.value.value === true));
  /** In a single-selection group the toggles are radios. */
  const radio = computed(() => group !== null && !group.multiple.value);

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

  // A stop of the group's roving focus (used only when the group enables it).
  const rovingItem = group?.roving.item({ key: () => key, disabled: () => disabled.value });
  const roving = computed(() => (group?.rovingFocus.value ? rovingItem : undefined));

  const setRootRef = (value: unknown) => {
    element.setRef(value);
    rovingItem?.ref(value);
  };

  function setPressed(next: boolean, details?: ChangeInit<ToggleChangeReason>): boolean {
    if (disabled.value)
      return false;

    return group ? group.setPressed(memberValue(), next, details) : model.set(next, details);
  }

  const toggle = (details?: ChangeInit<ToggleChangeReason>) => setPressed(!pressed.value, details);

  const { resolve } = useKeymap<ToggleAction>({ Space: 'toggle', Enter: 'toggle' }, () => toValue(options.keymap));

  const state = (): ToggleState => (pressed.value ? 'on' : 'off');

  const root = definePart(() => {
    const isNative = native.value;
    const stop = roving.value;
    const isRadio = radio.value;

    return {
      id: generatedId.value,
      type: isNative ? 'button' : undefined,
      role: isRadio ? 'radio' : undefined,
      'aria-pressed': isRadio ? undefined : pressed.value,
      'aria-checked': isRadio ? pressed.value : undefined,
      'aria-disabled': !isNative && disabled.value ? true : undefined,
      tabindex: stop ? stop.tabindex.value : (isNative ? undefined : (disabled.value ? -1 : 0)),
      disabled: isNative ? (disabled.value || undefined) : undefined,
      'data-state': state(),
      'data-disabled': disabled.value ? '' : undefined,
      onClick: (event: Event) => {
        toggle({ reason: 'press', source: 'user', event });
      },
      // Safari does not focus a button on click: focus it here, so the
      // group's tab stop follows the pointer like it does elsewhere.
      onMousedown: stop
        ? (event: MouseEvent) => {
            if (disabled.value)
              event.preventDefault();
            else
              element.el.value?.focus();
          }
        : undefined,
      onFocus: stop?.onFocus,
      onBlur: stop?.onBlur,
      onKeydown: (event: KeyboardEvent) => {
        if (stop?.onKeydown(event) || isNative)
          return;

        if (resolve(event) !== 'toggle')
          return;

        event.preventDefault();
        toggle({ reason: 'keyboard', source: 'user', event });
      },
    };
  }, setRootRef);

  const formControl = useFormControl({
    name: () => (group ? group.name() : toValue(options.name)),
    value: () => toFormValue(memberValue() ?? (group ? undefined : 'on')),
    checked: () => pressed.value,
    // In a group, "required" means one of them: every input requires itself while none is on.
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

  // A toggle of a group is described by the group (its items), like a tab.
  if (!group) {
    useAgentDescriptor({
      kind: 'toggle',
      element: () => element.el.value,
      state: () => ({ pressed: pressed.value }),
      disabled: () => disabled.value,
      actions: { setPressed: (next: boolean) => setPressed(next, { reason: 'press', source: 'agent' }) },
    });
  }

  return {
    /** Whether the toggle is on. */
    pressed,
    /** `'on'` or `'off'`. */
    state: computed(state),
    disabled,
    required,
    /** The root element once bound. */
    element: element.el,
    toggle,
    setPressed,
    /** Whether a hidden form input should render (the toggle has a name, or its group has). */
    hasInput: formControl.hasInput,
    parts: { root, input: formControl.input },
  };
}

export type UseToggleReturn = ReturnType<typeof useToggle>;
