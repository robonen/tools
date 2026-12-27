<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';

/** The `tablist` that holds the tabs. Carries `aria-orientation` and `data-orientation`. */
export interface TabsListProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { TemplateMerge } from '../../../core/parts';
import { injectTabsContext } from '../composables/context';


const { as = 'div' } = defineProps<TabsListProps>();

const { parts: { list } } = injectTabsContext();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="list">
    <slot :props="list" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="list" :ref="list.ref">
    <slot :props="list" />
  </div>
  <component :is="as" v-else v-bind="list" :ref="list.ref">
    <slot :props="list" />
  </component>
</template>
