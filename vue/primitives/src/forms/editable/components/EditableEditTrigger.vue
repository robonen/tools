<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A button that starts editing; hidden while editing.
 */
export interface EditableEditTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectEditableContext } from '../composables/context';

const { as = 'button' } = defineProps<EditableEditTriggerProps>();

const { parts: { editTrigger } } = injectEditableContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="editTrigger">
    <slot :props="editTrigger" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="editTrigger">
    <slot :props="editTrigger">Edit</slot>
  </button>
  <component :is="as" v-else v-bind="editTrigger">
    <slot :props="editTrigger">Edit</slot>
  </component>
</template>
