<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Visible label of a `SelectItem`: wires its `id` to the item's
 * `aria-labelledby` and registers its text for `SelectValue` and item-aligned placement.
 */
export interface SelectItemTextProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * Element to render: a tag, a component, or `'template'` to merge onto your
   * own element via slot `props`.
   *
   * @default 'span'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectSelectItemContext } from '../composables/context';
import { useSelectItemText } from '../composables/useSelectItem';

const { as = 'span' } = defineProps<SelectItemTextProps>();

const api = useSelectItemText({ item: injectSelectItemContext() });
defineExpose({ element: api.element });
const { parts: { text } } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="text">
    <slot :props="text" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="text" :ref="text.ref">
    <slot :props="text" />
  </span>
  <component :is="as" v-else v-bind="text" :ref="text.ref">
    <slot :props="text" />
  </component>
</template>
