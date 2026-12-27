<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component, InputHTMLAttributes } from 'vue';

/**
 * The text input for new tags. Enter, the delimiter (and with the root's
 * options paste, Tab or leaving it) add the typed text; with the caret at the
 * start, Backspace and the arrows select tags and Backspace or Delete removes
 * the selected one. Name it with a `<label for>` (the root's `id`) or
 * `aria-label`.
 */
export interface TagsInputInputProps extends /* @vue-ignore */ PrimitiveAttributes,
  /* @vue-ignore */ Pick<InputHTMLAttributes, 'placeholder' | 'maxlength' | 'autofocus' | 'size'> {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own `<input>` (bind the slot's `props`).
   *
   * @default 'input'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectTagsInputContext } from '../composables/context';

const { as = 'input' } = defineProps<TagsInputInputProps>();

const { parts: { input } } = injectTagsInputContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" />
  </TemplateMerge>
  <input v-else-if="as === 'input'" v-bind="input" :ref="input.ref">
  <component :is="as" v-else v-bind="input" :ref="input.ref" />
</template>
