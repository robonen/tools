<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * Text about the step; it describes the trigger.
 */
export interface StepperDescriptionProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'p'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectStepperItemContext } from '../composables/context';

const { as = 'p' } = defineProps<StepperDescriptionProps>();

const { parts: { description: part }, step, state } = injectStepperItemContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" :step="step" :state="state" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="part" :ref="part.ref">
    <slot :props="part" :step="step" :state="state"></slot>
  </component>
</template>
