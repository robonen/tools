<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/**
 * The safe answer: closes the alert without acting. It gets focus when the alert opens; always include one.
 */
export interface AlertDialogCancelProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectAlertDialogContext } from '../composables/context';

const { as = 'button' } = defineProps<AlertDialogCancelProps>();

const { parts: { cancel: part } } = injectAlertDialogContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="part">
    <slot :props="part" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="part" :ref="part.ref">
    <slot :props="part" />
  </button>
  <component :is="as" v-else v-bind="part" :ref="part.ref">
    <slot :props="part" />
  </component>
</template>
