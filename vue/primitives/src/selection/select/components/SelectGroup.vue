<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Labelled group of options (`role="group"`), named by a child `SelectLabel`. */
export interface SelectGroupProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideSelectGroupContext } from '../composables/context';
import { useSelectGroup } from '../composables/useSelectItem';

const { as = 'div' } = defineProps<SelectGroupProps>();

const api = useSelectGroup();
provideSelectGroupContext(api);
const { parts: { group } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="group">
    <slot :props="group" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="group">
    <slot :props="group" />
  </div>
  <component :is="as" v-else v-bind="group">
    <slot :props="group" />
  </component>
</template>
