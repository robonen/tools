<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * Holds the preview and the input. With `autoResize` it is the grid that sizes the input to the text.
 */
export interface EditableAreaProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectEditableContext } from '../composables/context';

const { as = 'div' } = defineProps<EditableAreaProps>();

const { parts: { area } } = injectEditableContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="area">
    <slot :props="area" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="area">
    <slot :props="area"></slot>
  </div>
  <component :is="as" v-else v-bind="area">
    <slot :props="area"></slot>
  </component>
</template>
