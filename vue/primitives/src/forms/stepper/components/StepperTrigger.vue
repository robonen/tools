<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The control that goes to its step (click, Enter, Space). The triggers share one tab stop (the current step's); arrows, Home and End move between the reachable ones. Named by the step's `StepperTitle`, described by its `StepperDescription`.
 */
export interface StepperTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'button'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectStepperItemContext } from '../composables/context';

const { as = 'button' } = defineProps<StepperTriggerProps>();

const { parts: { trigger: part }, step, state } = injectStepperItemContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" :step="step" :state="state" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="part" :ref="part.ref">
    <slot :props="part" :step="step" :state="state"></slot>
  </component>
</template>
