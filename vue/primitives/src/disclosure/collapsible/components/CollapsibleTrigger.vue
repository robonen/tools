<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The button that shows and hides the content. Carries `aria-expanded`,
 * `aria-controls` (while the content is in the page), the root's disabled
 * state, and `data-state` (`open`/`closed`) for styling, like rotating a
 * chevron.
 */
export interface CollapsibleTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectCollapsibleContext } from '../composables/context';


const { as = 'button' } = defineProps<CollapsibleTriggerProps>();

const { parts: { trigger }, open } = injectCollapsibleContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" :open="open" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" :open="open" />
  </button>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" :open="open" />
  </component>
</template>
