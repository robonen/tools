import type { MaybeRefOrGetter } from 'vue';
import type { UseNumberFieldReturn } from './useNumberField';
import { computed, onScopeDispose, shallowRef, toValue } from 'vue';
import { definePart } from '../../../core/parts';

/** Delay before a held stepper button starts repeating, and between repeats (ms). */
const HOLD_DELAY = 400;
const HOLD_INTERVAL = 60;

/** What a stepper button needs from its number field (`useNumberField`). */
export type NumberFieldMembership = Pick<UseNumberFieldReturn, 'canIncrement' | 'canDecrement' | 'stepBy' | 'inputId' | 'focusInput'>;

export interface UseNumberFieldStepperOptions {
  /** The number field it steps (`useNumberField`). */
  field: NumberFieldMembership;
  /** `1` increases, `-1` decreases. */
  direction: 1 | -1;
  /** Disables this button alone. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * A stepper button of a number field: a click steps once, a held press
 * repeats (after 400 ms, every 60 ms) until released or the bound is reached.
 * Kept out of the tab order (the input is the control) and named
 * "Increase"/"Decrease" unless given an `aria-label`. Disabled at the bound.
 *
 * @example
 * const { parts: { button } } = useNumberFieldStepper({ field, direction: 1 });
 * // <button v-bind="button">+</button>
 */
export function useNumberFieldStepper(options: UseNumberFieldStepperOptions) {
  const { field, direction } = options;
  const enabled = computed(() => toValue(options.disabled) !== true && (direction === 1 ? field.canIncrement.value : field.canDecrement.value));
  const pressed = shallowRef(false);
  let timer: ReturnType<typeof setTimeout> | undefined;
  // A pointer press already stepped: the click the browser sends after it must not step again.
  let pressStepped = false;

  const stop = () => {
    pressed.value = false;
    clearTimeout(timer);
    timer = undefined;
  };

  function repeat(event: Event, delay: number): void {
    if (!enabled.value)
      return stop();

    field.stepBy(direction, { reason: 'stepper', source: 'user', event });
    timer = setTimeout(repeat, delay, event, HOLD_INTERVAL);
  }

  onScopeDispose(stop);

  const button = definePart(() => ({
    type: 'button',
    tabindex: -1,
    'aria-label': direction === 1 ? 'Increase' : 'Decrease',
    'aria-controls': field.inputId.value,
    disabled: enabled.value ? undefined : true,
    'data-disabled': enabled.value ? undefined : '',
    'data-pressed': pressed.value ? '' : undefined,
    style: pressed.value ? 'user-select:none' : undefined,
    onPointerdown: (event: PointerEvent) => {
      if (event.button !== 0 || pressed.value || !enabled.value)
        return;

      // Keeps focus where it is (the input).
      event.preventDefault();
      pressed.value = true;
      pressStepped = true;
      field.focusInput();
      repeat(event, HOLD_DELAY);
    },
    onPointerup: stop,
    // No click follows these: the next click is a real one again.
    onPointercancel: () => {
      stop();
      pressStepped = false;
    },
    onPointerleave: () => {
      stop();
      pressStepped = false;
    },
    onClick: (event: MouseEvent) => {
      if (pressStepped) {
        pressStepped = false;
        return;
      }

      // A click without a press first: the keyboard, a label, or code.
      if (enabled.value) {
        field.stepBy(direction, { reason: 'stepper', source: 'user', event });
        field.focusInput();
      }
    },
    onContextmenu: (event: Event) => event.preventDefault(),
  }));

  return {
    /** Whether the button steps (not disabled, not at the bound). */
    enabled,
    /** Whether it is held down. */
    pressed,
    parts: { button },
  };
}

export type UseNumberFieldStepperReturn = ReturnType<typeof useNumberFieldStepper>;
