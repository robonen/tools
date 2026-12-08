<script lang="ts">
import type { Component } from 'vue';

/**
 * The button that shows and hides the content. Carries `aria-expanded`,
 * `aria-controls` (while the content is in the page), the root's disabled
 * state, and `data-state` (`open`/`closed`) for styling, like rotating a
 * chevron.
 */
export interface CollapsibleTriggerProps {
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
import { mergeProps } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectCollapsibleContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const { as = 'button' } = defineProps<CollapsibleTriggerProps>();

const { parts: { trigger }, open } = injectCollapsibleContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" :open="open" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="mergeProps(trigger, $attrs)" :ref="trigger.ref">
    <slot :open="open" />
  </button>
  <component :is="as" v-else v-bind="mergeProps(trigger, $attrs)" :ref="trigger.ref">
    <slot :open="open" />
  </component>
</template>
