<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The button that opens and closes its section; `aria-expanded` and `aria-controls` point at the content. While it cannot close its open section (single, not `collapsible`) it has `aria-disabled`.
 */
export interface AccordionTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectAccordionItemContext } from '../composables/context';

const { as = 'button' } = defineProps<AccordionTriggerProps>();

const { parts: { trigger: part }, open } = injectAccordionItemContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" :open="open" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="part" :ref="part.ref">
    <slot :props="part" :open="open" />
  </component>
</template>
