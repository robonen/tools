<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A button that saves the draft; shown only while editing.
 */
export interface EditableSubmitTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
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

const { as = 'button' } = defineProps<EditableSubmitTriggerProps>();

const { parts: { submitTrigger } } = injectEditableContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="submitTrigger">
    <slot :props="submitTrigger" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="submitTrigger">
    <slot :props="submitTrigger">Save</slot>
  </button>
  <component :is="as" v-else v-bind="submitTrigger">
    <slot :props="submitTrigger">Save</slot>
  </component>
</template>
