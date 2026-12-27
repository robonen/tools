<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * One step. Contains its `StepperTrigger` and optionally an indicator, title,
 * description and separator. `data-state` is `completed`, `active` or
 * `inactive`; the current step has `aria-current="step"`.
 */
export interface StepperItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Its number (1-based). */
  step: number;
  /** Disables this step alone: it cannot be reached. */
  disabled?: boolean;
  /** Shows the step as done whatever the current step. */
  completed?: boolean;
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
import { injectStepperContext, provideStepperItemContext } from '../composables/context';
import { useStepperItem } from '../composables/useStepperItem';

const props = withDefaults(defineProps<StepperItemProps>(), {
  disabled: undefined,
  completed: undefined,
  as: 'div',
});

const api = useStepperItem({
  stepper: injectStepperContext(),
  step: () => props.step,
  disabled: () => props.disabled,
  completed: () => props.completed,
});

provideStepperItemContext(api);

const { parts: { item }, state, reachable } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :step="step" :state="state" :reachable="reachable" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="item">
    <slot :props="item" :step="step" :state="state" :reachable="reachable" />
  </component>
</template>
