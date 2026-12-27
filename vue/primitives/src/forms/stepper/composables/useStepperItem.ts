import type { MaybeRefOrGetter } from 'vue';
import type { StepperState, UseStepperReturn } from './useStepper';
import { useId } from '@robonen/vue';
import { computed, onScopeDispose, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';

/** What a step needs from its stepper (`useStepper`). */
export type StepperMembership = Pick<UseStepperReturn, 'value' | 'orientation' | 'linear' | 'disabled' | 'goToStep' | 'register' | 'roving'>;

export interface UseStepperItemOptions {
  /** The stepper it belongs to (`useStepper`). */
  stepper: StepperMembership;
  /** Its number (1-based). */
  step: MaybeRefOrGetter<number>;
  /** Disables this step alone: it cannot be reached. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Shows the step as done whatever the current step. */
  completed?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * One step: the `item`, its `trigger` (goes to the step; one roving tab stop
 * for all triggers), `indicator`, `title` (names the trigger), `description`
 * (describes it) and `separator` (decorative line to the next step). Its
 * `state` is `completed` before the current step, `active` on it, `inactive`
 * after; `reachable` says whether the trigger can be used now.
 *
 * @example
 * const { state, parts: { item, trigger, title } } = useStepperItem({ stepper, step: 2 });
 */
export function useStepperItem(options: UseStepperItemOptions) {
  const { stepper } = options;
  const step = computed(() => toValue(options.step));
  const triggerId = useId(undefined, 'stepper-trigger');
  const titleId = useId(undefined, 'stepper-title');
  const descriptionId = useId(undefined, 'stepper-description');
  const titleElement = useElement<HTMLElement>();
  const descriptionElement = useElement<HTMLElement>();
  const triggerElement = useElement<HTMLElement>();

  const disabled = computed(() => stepper.disabled.value || toValue(options.disabled) === true);

  onScopeDispose(stepper.register({ step: () => step.value, disabled: () => disabled.value }));

  const state = computed<StepperState>(() => {
    if (toValue(options.completed) === true || stepper.value.value > step.value)
      return 'completed';

    return stepper.value.value === step.value ? 'active' : 'inactive';
  });

  /** Whether the trigger can be used: enabled, and (when linear) at most one step ahead. */
  const reachable = computed(() => !disabled.value && !(stepper.linear.value && step.value > stepper.value.value + 1));

  const stop = stepper.roving.item({ key: () => step.value, disabled: () => !reachable.value });

  const data = () => ({
    'data-state': state.value,
    'data-orientation': stepper.orientation.value,
    'data-disabled': reachable.value ? undefined : '',
  });

  const go = (event: Event) => stepper.goToStep(step.value, { reason: 'trigger', source: 'user', event });

  const item = definePart(() => ({
    'aria-current': state.value === 'active' ? 'step' : undefined,
    ...data(),
  }));

  const trigger = definePart(() => ({
    id: triggerId.value,
    type: 'button',
    tabindex: stop.tabindex.value,
    disabled: reachable.value ? undefined : true,
    // Its own content (the number) and the title: the name holds the visible text.
    'aria-labelledby': titleElement.el.value ? `${triggerId.value} ${titleId.value}` : undefined,
    'aria-describedby': descriptionElement.el.value ? descriptionId.value : undefined,
    ...data(),
    onClick: go,
    onFocus: stop.onFocus,
    onBlur: stop.onBlur,
    onKeydown: (event: KeyboardEvent) => {
      if (stop.onKeydown(event))
        return;

      // A button goes on its own click; another element needs Enter and Space.
      if ((event.key === 'Enter' || event.key === ' ') && triggerElement.el.value?.tagName !== 'BUTTON') {
        event.preventDefault();
        go(event);
      }
    },
  }), (el: unknown) => {
    triggerElement.setRef(el);
    stop.ref(el);
  });

  const indicator = definePart(() => ({ 'data-state': state.value }));
  const title = definePart(() => ({ id: titleId.value }), titleElement.setRef);
  const description = definePart(() => ({ id: descriptionId.value }), descriptionElement.setRef);

  const separator = definePart(() => ({
    'aria-hidden': 'true',
    'data-state': state.value,
    'data-orientation': stepper.orientation.value,
  }));

  return {
    step,
    state,
    disabled,
    reachable,
    parts: { item, trigger, indicator, title, description, separator },
  };
}

export type UseStepperItemReturn = ReturnType<typeof useStepperItem>;
