<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/** A button that closes the dialog, like a cancel or a cross in the corner. */
export interface DialogCloseProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectDialogContext } from '../composables/context';


const { as = 'button' } = defineProps<DialogCloseProps>();

const { parts: { close } } = injectDialogContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="close">
    <slot :props="close" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="close" :ref="close.ref">
    <slot :props="close" />
  </button>
  <component :is="as" v-else v-bind="close" :ref="close.ref">
    <slot :props="close" />
  </component>
</template>
