<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A tag's text; it names the tag.
 */
export interface TagsInputItemTextProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectTagsInputItemContext } from '../composables/context';

const { as = 'span' } = defineProps<TagsInputItemTextProps>();

const { parts: { text: part }, text } = injectTagsInputItemContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" :text="text" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="part">
    <slot :props="part" :text="text">{{ text }}</slot>
  </span>
  <component :is="as" v-else v-bind="part">
    <slot :props="part" :text="text">{{ text }}</slot>
  </component>
</template>
