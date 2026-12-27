<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component, InputHTMLAttributes } from 'vue';

/**
 * The text input of a number field (`role="spinbutton"`). Typing changes the
 * value as it goes and Enter or blur commits it (clamped, snapped,
 * formatted); with `formatOptions`, characters that cannot make a number are
 * rejected. Arrow keys step, Shift+Arrow and PageUp/PageDown take large steps,
 * Home/End go to `min`/`max`, and the wheel steps while it is focused. Name it
 * with a `<label>` or `aria-label`.
 */
export interface NumberFieldInputProps extends /* @vue-ignore */ PrimitiveAttributes,
  /* @vue-ignore */ Pick<InputHTMLAttributes, 'placeholder' | 'autofocus' | 'size'> {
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
import { injectNumberFieldContext } from '../composables/context';

const { as = 'input' } = defineProps<NumberFieldInputProps>();

const { parts: { input } } = injectNumberFieldContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="input">
    <slot :props="input" />
  </TemplateMerge>
  <input v-else-if="as === 'input'" v-bind="input" :ref="input.ref">
  <component :is="as" v-else v-bind="input" :ref="input.ref" />
</template>
