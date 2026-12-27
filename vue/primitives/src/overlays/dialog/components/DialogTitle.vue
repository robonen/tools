<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/** The dialog's name: the content is `aria-labelledby` it. Every dialog needs one; hide it visually if it should not show. */
export interface DialogTitleProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'h2'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectDialogContext } from '../composables/context';


const { as = 'h2' } = defineProps<DialogTitleProps>();

const { parts: { title } } = injectDialogContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="title">
    <slot :props="title" />
  </TemplateMerge>
  <h2 v-else-if="as === 'h2'" v-bind="title" :ref="title.ref">
    <slot :props="title" />
  </h2>
  <component :is="as" v-else v-bind="title" :ref="title.ref">
    <slot :props="title" />
  </component>
</template>
