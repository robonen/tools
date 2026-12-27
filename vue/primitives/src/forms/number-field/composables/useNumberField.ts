import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { getActiveElement } from '@robonen/platform/browsers';
import { clamp } from '@robonen/stdlib';
import { useControllable, useId, useKeymap } from '@robonen/vue';
import { computed, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { toFormValue, useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useLocale } from '../../../utilities/config-provider/useLocale';
import { createNumberFormat, handleDecimalOperation, snapValueToStep } from './utils';

export type NumberFieldChangeReason = 'input' | 'commit' | 'keyboard' | 'wheel' | 'stepper' | 'reset';
export type NumberFieldAction = 'increment' | 'decrement' | 'incrementLarge' | 'decrementLarge' | 'min' | 'max' | 'commit';

const DEFAULT_KEYMAP: Keymap<NumberFieldAction> = {
  ArrowUp: 'increment',
  ArrowDown: 'decrement',
  'Shift+ArrowUp': 'incrementLarge',
  'Shift+ArrowDown': 'decrementLarge',
  PageUp: 'incrementLarge',
  PageDown: 'decrementLarge',
  Home: 'min',
  End: 'max',
  Enter: 'commit',
};

export interface UseNumberFieldOptions {
  /** The controlled value (`null`: empty); a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<number | null | undefined>;
  /** The initial value while uncontrolled, and the one `form.reset()` restores. @default null */
  defaultValue?: number | null;
  min?: MaybeRefOrGetter<number | undefined>;
  max?: MaybeRefOrGetter<number | undefined>;
  /** @default 1 */
  step?: MaybeRefOrGetter<number | undefined>;
  /** Snap committed values to `min + n * step`; when off they are only clamped. @default true */
  stepSnapping?: MaybeRefOrGetter<boolean | undefined>;
  /** How many steps PageUp/PageDown and Shift+Arrow take. @default 10 */
  largeStep?: MaybeRefOrGetter<number | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  /** An empty field makes the form invalid (native validation on the input). */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Form field name; a hidden input submits the plain number under it. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** The input's id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** `Intl.NumberFormat` options for the text and the characters typing accepts (currency, percent, grouping). */
  formatOptions?: MaybeRefOrGetter<Intl.NumberFormatOptions | undefined>;
  /** @default the `ConfigProvider` locale, else `'en'` */
  locale?: MaybeRefOrGetter<string | undefined>;
  /** Scrolling over the focused input does not change the value. */
  disableWheelChange?: MaybeRefOrGetter<boolean | undefined>;
  /** Scrolling down increases instead of decreasing. */
  invertWheelChange?: MaybeRefOrGetter<boolean | undefined>;
  /** The stepper buttons move focus to the input. @default true */
  focusOnChange?: MaybeRefOrGetter<boolean | undefined>;
  /** Extra key bindings for the input; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<NumberFieldAction> | undefined>;
  onBeforeChange?: (value: number | null, details: ChangeDetails<NumberFieldChangeReason>) => void;
  onChange?: (value: number | null, details: ChangeDetails<NumberFieldChangeReason>) => void;
}

/**
 * A number input (WAI-ARIA `spinbutton`) with stepper buttons. Typing changes
 * the value as it goes; on Enter or blur it is clamped to `min`/`max`,
 * snapped to `step` and formatted with `formatOptions` and the locale. Arrow
 * keys, PageUp/PageDown, Home/End, the wheel over the focused input and the
 * stepper buttons (`useNumberFieldStepper`, held: repeating) step it.
 * Returns the value, actions and the parts to bind: `root`, `input` and
 * `hiddenInput`, the form field rendered when it has a name.
 *
 * @example
 * const field = useNumberField({ modelValue: quantity, min: 1 });
 * const plus = useNumberFieldStepper({ field, direction: 1 });
 */
export function useNumberField(options: UseNumberFieldOptions = {}) {
  const element = useElement<HTMLElement>();
  const inputElement = useElement<HTMLInputElement>();
  const inputId = useId(() => toValue(options.id), 'number-field');

  const min = computed(() => toValue(options.min));
  const max = computed(() => toValue(options.max));
  const step = computed(() => toValue(options.step) ?? 1);
  const largeStep = computed(() => toValue(options.largeStep) ?? 10);
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const formatOptions = computed(() => toValue(options.formatOptions));
  const locale = useLocale(() => toValue(options.locale));
  const numberFormat = createNumberFormat(locale, formatOptions);

  const initial = options.defaultValue ?? null;
  const model = useControllable<number | null, NumberFieldChangeReason>({
    value: options.modelValue,
    defaultValue: initial,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });
  const value = computed(() => model.value.value);

  /** Clamps to the bounds and, with `stepSnapping`, snaps to the step grid. */
  function normalize(next: number): number {
    if (toValue(options.stepSnapping) !== false && Number.isFinite(step.value))
      return snapValueToStep(next, min.value, max.value, step.value);

    return clamp(next, min.value ?? -Infinity, max.value ?? Infinity);
  }

  /**
   * Sets the value (`null` empties the field). It is clamped and snapped
   * unless `exact` (a number still being typed is not final yet).
   */
  function setValue(next: number | null, details?: ChangeInit<NumberFieldChangeReason>, exact = false): boolean {
    if (disabled.value || readonly.value)
      return false;

    return model.set(next === null || exact ? next : normalize(next), details);
  }

  /** Steps by `count` steps (negative: down) from the value, or from `min` (else 0) when empty. */
  function stepBy(count: number, details?: ChangeInit<NumberFieldChangeReason>): boolean {
    const base = value.value ?? min.value ?? 0;
    const delta = Math.abs(count) * step.value;

    return setValue(handleDecimalOperation(count < 0 ? '-' : '+', base, delta), details);
  }

  const increment = (details?: ChangeInit<NumberFieldChangeReason>) => stepBy(1, details);
  const decrement = (details?: ChangeInit<NumberFieldChangeReason>) => stepBy(-1, details);

  const canIncrement = computed(() => {
    const current = value.value;
    return !disabled.value && !readonly.value && (current === null || max.value === undefined || current < max.value);
  });
  const canDecrement = computed(() => {
    const current = value.value;
    return !disabled.value && !readonly.value && (current === null || min.value === undefined || current > min.value);
  });

  // Text --------------------------------------------------------------------

  const formatted = (current: number | null) => {
    if (current === null)
      return '';

    return formatOptions.value ? numberFormat.format(current) : String(current);
  };

  /** The value as the field shows it once committed. */
  const textValue = computed(() => formatted(value.value));

  /** A number from the field's text; `null` for empty or unreadable text. */
  function parse(raw: string): number | null {
    const trimmed = raw.trim();

    if (trimmed === '')
      return null;

    const parsed = formatOptions.value ? numberFormat.parse(trimmed) : Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  /** What the input shows: the text being typed, or the formatted value. */
  const text = shallowRef(textValue.value);

  watch(textValue, (next) => {
    // While the typed text still reads as the value ("1" for 1.00, "15000"
    // under a step of 500), leave it: rewriting it mid-edit moves the caret.
    if (text.value !== '' && parse(text.value) === value.value)
      return;

    text.value = next;
  });

  /** Commits the typed text: clamped, snapped and shown formatted. */
  function commit(raw: string, event?: Event): void {
    const trimmed = raw.trim();
    const parsed = parse(trimmed);

    if (trimmed === '' || parsed !== null)
      setValue(parsed, { reason: 'commit', source: 'user', event });

    // Shown final even when the value itself did not change.
    text.value = textValue.value;

    const el = inputElement.el.value;

    if (el && el.value !== text.value)
      el.value = text.value;
  }

  const inputMode = computed<'numeric' | 'decimal'>(() => {
    // Without format options the formatter's default fraction digits mean nothing.
    const fractionDigits = formatOptions.value ? (numberFormat.resolved.value.maximumFractionDigits ?? 0) : 0;
    return fractionDigits > 0 || !Number.isInteger(step.value) ? 'decimal' : 'numeric';
  });

  const { resolve } = useKeymap<NumberFieldAction>(DEFAULT_KEYMAP, () => toValue(options.keymap));

  const focusInput = () => {
    if (toValue(options.focusOnChange) !== false)
      inputElement.el.value?.focus();
  };

  // Parts -------------------------------------------------------------------

  const root = definePart(() => ({
    role: 'group',
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
  }), element.setRef);

  const input = definePart(() => ({
    id: inputId.value,
    type: 'text',
    role: 'spinbutton',
    inputmode: inputMode.value,
    autocomplete: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    'aria-roledescription': 'Number field',
    'aria-valuemin': min.value,
    'aria-valuemax': max.value,
    'aria-valuenow': value.value ?? undefined,
    'aria-valuetext': formatOptions.value && value.value !== null ? textValue.value : undefined,
    'aria-disabled': disabled.value || undefined,
    'aria-readonly': readonly.value || undefined,
    disabled: disabled.value || undefined,
    readonly: readonly.value || undefined,
    required: toValue(options.required) || undefined,
    value: text.value,
    onBeforeinput: (event: InputEvent) => {
      if (!formatOptions.value)
        return;

      const target = event.target as HTMLInputElement;
      const next = target.value.slice(0, target.selectionStart ?? undefined)
        + (event.data ?? '')
        + target.value.slice(target.selectionEnd ?? undefined);

      if (!numberFormat.isValidPartial(next))
        event.preventDefault();
    },
    onInput: (event: Event) => {
      const raw = (event.target as HTMLInputElement).value;
      text.value = raw;
      // Neither clamped nor snapped while typing: "15000" under a step of 500 must survive its first digit.
      setValue(parse(raw), { reason: 'input', source: 'user', event }, true);
    },
    onChange: (event: Event) => commit((event.target as HTMLInputElement).value, event),
    onBlur: (event: FocusEvent) => commit((event.target as HTMLInputElement).value, event),
    onKeydown: (event: KeyboardEvent) => {
      if (disabled.value || readonly.value)
        return;

      const action = resolve(event);
      const details = { reason: 'keyboard', source: 'user', event } as const;

      switch (action) {
        case 'increment':
        case 'decrement':
        case 'incrementLarge':
        case 'decrementLarge': {
          event.preventDefault();
          const count = action.endsWith('Large') ? largeStep.value : 1;
          stepBy(action.startsWith('increment') ? count : -count, details);
          break;
        }
        case 'min':
        case 'max': {
          const bound = action === 'min' ? min.value : max.value;

          if (bound !== undefined) {
            event.preventDefault();
            setValue(bound, details);
          }
          break;
        }
        case 'commit':
          commit((event.target as HTMLInputElement).value, event);
          break;
      }
    },
    onWheel: (event: WheelEvent) => {
      if (toValue(options.disableWheelChange) === true || disabled.value || readonly.value)
        return;

      // Only while focused, and not for mostly-horizontal trackpad scrolls.
      if (event.target !== getActiveElement() || Math.abs(event.deltaY) <= Math.abs(event.deltaX))
        return;

      event.preventDefault();
      const down = event.deltaY > 0;
      stepBy(down !== (toValue(options.invertWheelChange) === true) ? -1 : 1, { reason: 'wheel', source: 'user', event });
    },
  }), inputElement.setRef);

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => toFormValue(value.value),
    disabled: () => disabled.value,
    form: () => toValue(options.form),
    onReset: () => {
      model.set(initial, { reason: 'reset', source: 'user' });
      text.value = textValue.value;
      // The browser empties the visible input right after the reset event.
      queueMicrotask(() => {
        const el = inputElement.el.value;

        if (el)
          el.value = text.value;
      });
    },
  });

  useAgentDescriptor({
    kind: 'number-field',
    element: () => inputElement.el.value,
    state: () => ({ value: value.value }),
    disabled: () => disabled.value || readonly.value,
    actions: { setValue: (next: number | null) => setValue(next === null ? null : Number(next), { reason: 'commit', source: 'agent' }) },
  });

  return {
    /** The value, `null` when the field is empty. */
    value,
    /** The value as the field shows it once committed (formatted with `formatOptions`). */
    textValue,
    min,
    max,
    step,
    disabled,
    readonly,
    canIncrement,
    canDecrement,
    /** The root element once bound. */
    element: element.el,
    /** The input element once bound. */
    inputElement: inputElement.el,
    setValue,
    stepBy,
    increment,
    decrement,
    /** Whether the hidden form input should render (the field has a name). */
    hasInput: formControl.hasInput,
    /** The input's id. */
    inputId,
    /** Moves focus to the input, unless `focusOnChange` is off. */
    focusInput,
    parts: { root, input, hiddenInput: formControl.input },
  };
}

export type UseNumberFieldReturn = ReturnType<typeof useNumberField>;
