<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Heading element inside a `SelectGroup`, wired to its `aria-labelledby`. */
export interface SelectLabelProps extends /* @vue-ignore */ PrimitiveAttributes {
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
import { injectSelectGroupContext } from '../composables/context';
import { useSelectLabel } from '../composables/useSelectItem';

const { as = 'div' } = defineProps<SelectLabelProps>();

const { parts: { label } } = useSelectLabel({ group: injectSelectGroupContext() });
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="label">
    <slot :props="label" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="label">
    <slot :props="label" />
  </div>
  <component :is="as" v-else v-bind="label">
    <slot :props="label" />
  </component>
</template>
