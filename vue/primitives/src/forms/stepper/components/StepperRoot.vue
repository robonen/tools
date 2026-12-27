<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { StepperOrientation } from '../composables/useStepper';

/**
 * Progress through ordered steps: a checkout, an onboarding wizard. Holds the
 * current step (`v-model`, 1-based); contains a `StepperItem` per step (with
 * `StepperTrigger`, `StepperIndicator`, `StepperTitle`, `StepperDescription`,
 * `StepperSeparator`). With `linear` (the default) at most the next step can
 * be reached. A polite live region announces the step. Name it with
 * `aria-label`.
 */
export interface StepperRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled step, 1-based (`v-model`). */
  modelValue?: number;
  /** Initial step while uncontrolled. @default 1 */
  defaultValue?: number;
  /** Which arrow keys move between the triggers. @default 'horizontal' */
  orientation?: StepperOrientation;
  /** @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** Steps are taken in order: at most one past the current one. @default true */
  linear?: boolean;
  disabled?: boolean;
  /** What the live region says when the step changes. @default `Step ${value} of ${total}` */
  announceLabel?: (state: { value: number; total: number }) => string;
  /** Extra key bindings for the triggers; `null` removes one. */
  keymap?: Keymap<RovingAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideStepperContext } from '../composables/context';
import { useStepper } from '../composables/useStepper';

const props = withDefaults(defineProps<StepperRootProps>(), {
  modelValue: undefined,
  linear: undefined,
  disabled: undefined,
  as: 'div',
});

const emit = defineEmits<{
  'update:modelValue': [step: number];
}>();

const api = useStepper({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  orientation: () => props.orientation,
  dir: () => props.dir,
  linear: () => props.linear,
  disabled: () => props.disabled,
  announceLabel: props.announceLabel,
  keymap: () => props.keymap,
  onChange: step => emit('update:modelValue', step),
});

provideStepperContext(api);

// Plain calls: bound as handlers, they would get the event as change details.
const goToStep = (step: number) => api.goToStep(step);
const goToNextStep = () => api.goToNextStep();
const goToPrevStep = () => api.goToPrevStep();

const { root, status } = api.parts;
const { value, total, isFirstStep, isLastStep, hasNext, hasPrev, isNextDisabled, isPrevDisabled, announcement } = api;

defineExpose({
  element: api.element,
  value,
  total,
  isFirstStep,
  isLastStep,
  hasNext,
  hasPrev,
  isNextDisabled,
  isPrevDisabled,
  goToStep,
  goToNextStep,
  goToPrevStep,
});

// One root element in every mode but "template", so a parent's scoped styles reach it. The live
// region is inside the root; next to it for your own element.
// No comment at the template root: in development it turns the root into a
// fragment, and a wrapper's ref would get a text node instead of the element.
</script>

<template>
  <template v-if="as === 'template'">
    <TemplateMerge :part="root">
      <slot
        :props="root"
        :value="value"
        :total="total"
        :is-first-step="isFirstStep"
        :is-last-step="isLastStep"
        :has-next="hasNext"
        :has-prev="hasPrev"
        :is-next-disabled="isNextDisabled"
        :is-prev-disabled="isPrevDisabled"
        :go-to-step="goToStep"
        :go-to-next-step="goToNextStep"
        :go-to-prev-step="goToPrevStep"
      />
    </TemplateMerge>
    <span v-bind="status">{{ announcement }}</span>
  </template>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot
      :props="root"
      :value="value"
      :total="total"
      :is-first-step="isFirstStep"
      :is-last-step="isLastStep"
      :has-next="hasNext"
      :has-prev="hasPrev"
      :is-next-disabled="isNextDisabled"
      :is-prev-disabled="isPrevDisabled"
      :go-to-step="goToStep"
      :go-to-next-step="goToNextStep"
      :go-to-prev-step="goToPrevStep"
    />
    <span v-bind="status">{{ announcement }}</span>
  </component>
</template>
