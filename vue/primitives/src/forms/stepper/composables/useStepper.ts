import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter, Ref } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import { useControllable } from '@robonen/vue';
import { computed, getCurrentScope, isReadonly, isRef, onMounted, shallowReactive, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useRovingFocus } from '../../../core/behaviors/useRovingFocus';
import { HIDDEN_STYLE } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type StepperOrientation = 'horizontal' | 'vertical';
export type StepperState = 'completed' | 'active' | 'inactive';
export type StepperChangeReason = 'trigger' | 'next' | 'prev' | 'programmatic';

/** A step as its stepper sees it (registered by `useStepperItem`). */
export interface StepperStep {
  step: () => number;
  disabled: () => boolean;
}

export interface UseStepperOptions {
  /** The controlled step (1-based); a writable ref is written back. */
  modelValue?: MaybeRefOrGetter<number | undefined>;
  /** The initial step while uncontrolled. @default 1 */
  defaultValue?: number;
  /** Which arrow keys move between the triggers. @default 'horizontal' */
  orientation?: MaybeRefOrGetter<StepperOrientation | undefined>;
  /** @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** Steps are taken in order: at most one step past the current one. @default true */
  linear?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** What the live region says when the step changes. @default `Step ${value} of ${total}` */
  announceLabel?: (state: { value: number; total: number }) => string;
  /** Extra key bindings for the triggers; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<RovingAction> | undefined>;
  onBeforeChange?: (step: number, details: ChangeDetails<StepperChangeReason>) => void;
  onChange?: (step: number, details: ChangeDetails<StepperChangeReason>) => void;
}

/**
 * Progress through ordered steps: a checkout, an onboarding wizard. Holds the
 * current step (1-based), counts the steps (`useStepperItem` registers each),
 * and decides which can be reached: with `linear` (the default) at most the
 * next one. The triggers are one roving tab stop (the current step's);
 * arrows, Home and End move between the reachable ones. A polite live region
 * (`status`) announces each change of step. Returns the state, `goToStep`,
 * `goToNextStep`, `goToPrevStep`, and the `root` and `status` parts.
 *
 * @example
 * const stepper = useStepper({ modelValue: step, linear: false });
 */
export function useStepper(options: UseStepperOptions = {}) {
  const element = useElement<HTMLElement>();
  const steps = shallowReactive(new Set<StepperStep>());

  const orientation = computed(() => toValue(options.orientation) ?? 'horizontal');
  const dir = useDirection(() => toValue(options.dir));
  const linear = computed(() => toValue(options.linear) !== false);
  const disabled = computed(() => toValue(options.disabled) === true);

  const source = options.modelValue;
  const writable = isRef(source) && !isReadonly(source) ? source as Ref<number | undefined> : undefined;

  const model = useControllable<number, StepperChangeReason>({
    value: source,
    defaultValue: options.defaultValue ?? 1,
    onBeforeChange: options.onBeforeChange,
    onChange: (step, details) => {
      if (writable)
        writable.value = step;

      options.onChange?.(step, details);
    },
  });

  const value = computed(() => model.value.value);

  // Steps register as they set up, after the root has rendered; the server renders them before the
  // markup that follows. Counting from the mount on keeps the server and the hydrating client equal.
  // (`getCurrentInstance` is null in a Vapor component: the scope tells a component from a plain call.)
  const mounted = shallowRef(!getCurrentScope());
  if (!mounted.value) {
    onMounted(() => {
      mounted.value = true;
    });
  }

  /** How many steps there are (`0` until mounted). */
  const total = computed(() => (mounted.value ? steps.size : 0));

  /** Whether `step` is registered and disabled; an unknown step counts as disabled. */
  const isStepDisabled = (step: number) => {
    for (const entry of steps) {
      if (entry.step() === step)
        return entry.disabled();
    }

    return true;
  };

  /** Whether `step` can be reached now: in range, enabled, and (when linear) at most one ahead. */
  const canReach = (step: number) => !disabled.value
    && step >= 1
    && step <= total.value
    && !(linear.value && step > value.value + 1)
    && !isStepDisabled(step);

  const isFirstStep = computed(() => value.value <= 1);
  const isLastStep = computed(() => total.value > 0 && value.value >= total.value);
  const hasNext = computed(() => value.value < total.value);
  const hasPrev = computed(() => value.value > 1);
  const isNextDisabled = computed(() => !canReach(value.value + 1));
  const isPrevDisabled = computed(() => !canReach(value.value - 1));

  /** Goes to `step` when it can be reached. Returns whether the step changed. */
  function goToStep(step: number, details?: ChangeInit<StepperChangeReason>): boolean {
    if (step === value.value || !canReach(step))
      return false;

    return model.set(step, details ?? { reason: 'programmatic', source: 'user' });
  }

  const goToNextStep = (details?: ChangeInit<StepperChangeReason>) => goToStep(value.value + 1, details ?? { reason: 'next', source: 'user' });
  const goToPrevStep = (details?: ChangeInit<StepperChangeReason>) => goToStep(value.value - 1, details ?? { reason: 'prev', source: 'user' });

  /** Adds a step to the count; returns the function that removes it. */
  function register(step: StepperStep): () => void {
    steps.add(step);
    return () => {
      steps.delete(step);
    };
  }

  const roving = useRovingFocus<number>({
    orientation,
    dir,
    loop: false,
    disabled,
    preferred: value,
    keymap: () => toValue(options.keymap),
  });

  // Empty until the step changes: the page loads silently, and the server (which cannot count the
  // steps before they render) and the client agree.
  const changed = shallowRef(false);
  watch(value, () => {
    changed.value = true;
  });

  const announcement = computed(() => {
    if (!changed.value)
      return '';

    return options.announceLabel
      ? options.announceLabel({ value: value.value, total: total.value })
      : `Step ${value.value} of ${total.value}`;
  });

  // Parts -------------------------------------------------------------------

  const root = definePart(() => ({
    role: 'group',
    dir: dir.value,
    'data-orientation': orientation.value,
    'data-linear': linear.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
  }), element.setRef);

  /** The live region; put `announcement` in it. */
  const status = definePart(() => ({
    role: 'status',
    'aria-live': 'polite',
    'aria-atomic': 'true',
    style: HIDDEN_STYLE,
  }));

  useAgentDescriptor({
    kind: 'stepper',
    element: () => element.el.value,
    state: () => ({ value: value.value, total: total.value }),
    disabled: () => disabled.value,
    actions: {
      goTo: (step: number) => goToStep(Number(step), { reason: 'programmatic', source: 'agent' }),
      next: () => goToNextStep({ reason: 'next', source: 'agent' }),
      prev: () => goToPrevStep({ reason: 'prev', source: 'agent' }),
    },
  });

  return {
    /** The current step (1-based). */
    value,
    /** How many steps there are; `0` before the mount (and on the server). */
    total,
    orientation,
    dir,
    linear,
    disabled,
    isFirstStep,
    isLastStep,
    hasNext,
    hasPrev,
    /** Whether the next step cannot be reached (also at the end). */
    isNextDisabled,
    /** Whether the previous step cannot be reached (also at the start). */
    isPrevDisabled,
    /** What the live region says: empty until the step changes. */
    announcement,
    /** The root element once bound. */
    element: element.el,
    canReach,
    goToStep,
    goToNextStep,
    goToPrevStep,
    register,
    roving,
    parts: { root, status },
  };
}

export type UseStepperReturn = ReturnType<typeof useStepper>;
