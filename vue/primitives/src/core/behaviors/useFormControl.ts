import type { ComputedRef, MaybeRefOrGetter } from 'vue';
import type { Part } from '../parts';
import { computed, toValue, watch } from 'vue';
import { definePart, useElement } from '../parts';

export interface UseFormControlOptions {
  /** Field name; without it no input is rendered (`hasInput` is false). */
  name: MaybeRefOrGetter<string | undefined>;
  /** What the form submits. */
  value: MaybeRefOrGetter<string>;
  /** For checkbox-like controls: whether the value is submitted at all. */
  checked?: MaybeRefOrGetter<boolean>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Called when the owning form resets, to restore the initial value. */
  onReset?: () => void;
}

export interface UseFormControlReturn {
  /** Bindings for a native `<input>` rendered next to the control: `<input v-if="hasInput" v-bind="input" :ref="input.ref">`. */
  input: Part;
  /** Whether the control takes part in a form (it has a name). */
  hasInput: ComputedRef<boolean>;
}

/**
 * The string a form submits for a control's value: strings as they are,
 * numbers and booleans as text, other values as JSON.
 */
export function toFormValue(value: unknown): string {
  if (value === null || value === undefined)
    return '';

  if (typeof value === 'string')
    return value;

  if (typeof value === 'number' || typeof value === 'boolean')
    return String(value);

  try {
    return JSON.stringify(value);
  }
  catch {
    return String(value);
  }
}

/** Keeps a form input out of sight and out of the layout. */
export const HIDDEN_STYLE = 'position:absolute;pointer-events:none;opacity:0;margin:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';

/**
 * Lets a custom control take part in a native `<form>`: a visually hidden,
 * inert `<input>` carries its name and value, so the form submits it, `required`
 * triggers native validation, and `form.reset()` restores the control.
 * Programmatic changes dispatch bubbling `input` and `change` events on the
 * input, so form libraries that listen to the form hear them like typing.
 */
export function useFormControl(options: UseFormControlOptions): UseFormControlReturn {
  const element = useElement<HTMLInputElement>();
  const checkable = options.checked !== undefined;

  const input = definePart(() => {
    const required = toValue(options.required) === true;

    return {
      // A hidden input is never validated: a required one is a (visually hidden) text input.
      type: checkable ? 'checkbox' : (required ? 'text' : 'hidden'),
      name: toValue(options.name),
      value: toValue(options.value),
      checked: checkable ? toValue(options.checked) : undefined,
      required: required || undefined,
      disabled: toValue(options.disabled) || undefined,
      form: toValue(options.form),
      'aria-hidden': 'true',
      tabindex: -1,
      inert: '',
      style: HIDDEN_STYLE,
    };
  }, element.setRef);

  // Changes made in code (not by the input itself) still reach form listeners.
  watch(
    () => [toValue(options.value), checkable ? toValue(options.checked) : undefined],
    ([value, checked], [previousValue, previousChecked]) => {
      const el = element.el.value;

      if (!el || (value === previousValue && checked === previousChecked))
        return;

      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { flush: 'post' },
  );

  // The form a control belongs to only exists once the input is in the page.
  watch(() => element.el.value?.form, (form, _previous, onCleanup) => {
    if (!form || !options.onReset)
      return;

    const onReset = options.onReset;
    const reset = () => {
      onReset();
      // The browser resets the fields right after this event: put the input
      // back in line with the control even when the control's value didn't change.
      queueMicrotask(() => {
        const el = element.el.value;

        if (!el)
          return;

        el.value = toValue(options.value);

        if (checkable)
          el.checked = toValue(options.checked) === true;
      });
    };
    form.addEventListener('reset', reset);
    onCleanup(() => form.removeEventListener('reset', reset));
  }, { flush: 'post' });

  return { input, hasInput: computed(() => Boolean(toValue(options.name))) };
}
