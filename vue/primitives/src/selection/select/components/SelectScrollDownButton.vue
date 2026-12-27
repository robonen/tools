<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Hover-driven auto-scroll button shown at the bottom of `SelectContent` when
 * the viewport has options scrolled below.
 */
export interface SelectScrollDownButtonProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSelectContentContext } from '../composables/context';
import { useSelectScrollButton } from '../composables/useSelectContent';

const { as = 'div' } = defineProps<SelectScrollDownButtonProps>();

const api = useSelectScrollButton({
  content: injectSelectContentContext(),
  direction: 'down',
});

defineExpose({ element: api.element });
const { rendered, parts: { button } } = api;
</script>

<template>
  <TemplateMerge v-if="rendered && as === 'template'" :part="button">
    <slot :props="button" />
  </TemplateMerge>
  <div v-else-if="rendered && as === 'div'" v-bind="button" :ref="button.ref">
    <slot :props="button" />
  </div>
  <component :is="as" v-else-if="rendered" v-bind="button" :ref="button.ref">
    <slot :props="button" />
  </component>
</template>
