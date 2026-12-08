<script lang="ts">
import type { Component } from 'vue';

/** An optional description: the content is `aria-describedby` it while it is rendered. */
export interface DialogDescriptionProps {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'p'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectDialogContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const { as = 'p' } = defineProps<DialogDescriptionProps>();

const { parts: { description } } = injectDialogContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="description">
    <slot :props="description" />
  </TemplateMerge>
  <p v-else-if="as === 'p'" v-bind="mergeProps(description, $attrs)" :ref="description.ref">
    <slot />
  </p>
  <component :is="as" v-else v-bind="mergeProps(description, $attrs)" :ref="description.ref">
    <slot />
  </component>
</template>
