<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A decorative line to the next step, styled by `data-state` and `data-orientation`; hidden from assistive technology.
 */
export interface StepperSeparatorProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectStepperItemContext } from '../composables/context';

const { as = 'div' } = defineProps<StepperSeparatorProps>();

const { parts: { separator: part }, step, state } = injectStepperItemContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" :step="step" :state="state" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="part">
    <slot :props="part" :step="step" :state="state"></slot>
  </component>
</template>
