<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The heading around a trigger (WAI-ARIA accordion): screen reader users move between sections by heading. Pick the level with `as` (`h2`…`h6`).
 */
export interface AccordionHeaderProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'h3'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectAccordionItemContext } from '../composables/context';

const { as = 'h3' } = defineProps<AccordionHeaderProps>();

const { parts: { header: part }, open } = injectAccordionItemContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" :open="open" />
  </TemplateMerge>
  <component :is="as" v-else v-bind="part">
    <slot :props="part" :open="open" />
  </component>
</template>
