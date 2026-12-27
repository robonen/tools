<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The step's marker; shows its number unless given content.
 */
export interface StepperIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'span'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectStepperItemContext } from '../composables/context';

const { as = 'span' } = defineProps<StepperIndicatorProps>();

const { parts: { indicator: part }, step, state } = injectStepperItemContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" :step="step" :state="state" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="part">
    <slot :props="part" :step="step" :state="state">{{ step }}</slot>
  </component>
</template>
