<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * A button that drops the draft; shown only while editing.
 */
export interface EditableCancelTriggerProps extends /* @vue-ignore */ PrimitiveAttributes {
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

const { as = 'button' } = defineProps<EditableCancelTriggerProps>();

const { parts: { cancelTrigger } } = injectEditableContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="cancelTrigger">
    <slot :props="cancelTrigger" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="cancelTrigger">
    <slot :props="cancelTrigger">Cancel</slot>
  </button>
  <component :is="as" v-else v-bind="cancelTrigger">
    <slot :props="cancelTrigger">Cancel</slot>
  </component>
</template>
