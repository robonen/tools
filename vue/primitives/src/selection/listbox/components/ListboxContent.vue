<script lang="ts">
import type { Component } from 'vue';

/** The `listbox` element that holds the options and takes keyboard focus. */
export interface ListboxContentProps {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { mergeProps } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectListboxContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const { as = 'div' } = defineProps<ListboxContentProps>();

const { parts: { list } } = injectListboxContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="list">
    <slot :props="list" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="mergeProps(list, $attrs)" :ref="list.ref">
    <slot />
  </div>
  <component :is="as" v-else v-bind="mergeProps(list, $attrs)" :ref="list.ref">
    <slot />
  </component>
</template>
