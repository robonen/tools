<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Decorative divider (`aria-hidden="true"`) inside `SelectContent`. */
export interface SelectSeparatorProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { useSelectSeparator } from '../composables/useSelectItem';

const { as = 'div' } = defineProps<SelectSeparatorProps>();

const { parts: { separator } } = useSelectSeparator();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="separator">
    <slot :props="separator" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="separator">
    <slot :props="separator" />
  </div>
  <component :is="as" v-else v-bind="separator">
    <slot :props="separator" />
  </component>
</template>
