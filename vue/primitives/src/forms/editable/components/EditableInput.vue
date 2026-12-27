<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The text input, shown while editing; focused (and with `selectOnFocus`, selected) when editing starts. Enter saves and Escape drops the draft, as `submitMode` says. Name it with a `<label for>` (the root's `id`) or `aria-label`.
 */
export interface EditableInputProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'input'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectEditableContext } from '../composables/context';

const { as = 'input' } = defineProps<EditableInputProps>();

const { parts: { input } } = injectEditableContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" />
  </TemplateMerge>
  <input v-else-if="as === 'input'" v-bind="input" :ref="input.ref">
  <component :is="as" v-else v-bind="input" :ref="input.ref" />
</template>
