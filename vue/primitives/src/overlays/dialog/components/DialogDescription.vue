<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/** An optional description: the content is `aria-describedby` it while it is rendered. */
export interface DialogDescriptionProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { TemplateMerge } from '../../../core/parts';
import { injectDialogContext } from '../composables/context';


const { as = 'p' } = defineProps<DialogDescriptionProps>();

const { parts: { description } } = injectDialogContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="description">
    <slot :props="description" />
  </TemplateMerge>
  <p v-else-if="as === 'p'" v-bind="description" :ref="description.ref">
    <slot :props="description" />
  </p>
  <component :is="as" v-else v-bind="description" :ref="description.ref">
    <slot :props="description" />
  </component>
</template>
