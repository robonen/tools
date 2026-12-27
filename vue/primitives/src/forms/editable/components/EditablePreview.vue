<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The value as text (the placeholder when empty, with `data-placeholder-shown`), hidden while editing. Focus, a double-click, Enter or F2 starts editing, as `activationMode` says.
 */
export interface EditablePreviewProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectEditableContext } from '../composables/context';

const { as = 'span' } = defineProps<EditablePreviewProps>();

const { parts: { preview }, previewText } = injectEditableContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="preview">
    <slot :props="preview" :text="previewText" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="preview">
    <slot :props="preview" :text="previewText">{{ previewText }}</slot>
  </span>
  <component :is="as" v-else v-bind="preview">
    <slot :props="preview" :text="previewText">{{ previewText }}</slot>
  </component>
</template>
