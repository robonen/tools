<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Decorative chevron/icon wrapper (`aria-hidden="true"`) inside `SelectTrigger`. */
export interface SelectIconProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { useSelectIcon } from '../composables/useSelectTrigger';

const { as = 'span' } = defineProps<SelectIconProps>();

const { parts: { icon } } = useSelectIcon();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="icon">
    <slot :props="icon">
      <span>▼</span>
    </slot>
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="icon">
    <slot :props="icon">▼</slot>
  </span>
  <component :is="as" v-else v-bind="icon">
    <slot :props="icon">▼</slot>
  </component>
</template>
