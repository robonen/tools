<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A button that removes its tag. Out of the tab order (Backspace removes from the input); named "Remove <text>" unless given an `aria-label`.
 */
export interface TagsInputItemDeleteProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectTagsInputItemContext } from '../composables/context';

const { as = 'button' } = defineProps<TagsInputItemDeleteProps>();

const { parts: { delete: part } } = injectTagsInputItemContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="part">
    <slot :props="part"></slot>
  </button>
  <component :is="as" v-else v-bind="part">
    <slot :props="part"></slot>
  </component>
</template>
