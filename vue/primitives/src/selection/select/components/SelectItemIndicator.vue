<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * Decorative selection indicator (`aria-hidden="true"`) rendered only while its
 * enclosing `SelectItem` is selected (`forceMount` keeps it rendered).
 */
export interface SelectItemIndicatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /** Render even when the parent item is not selected. */
  forceMount?: boolean;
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
import { useSelectItemIndicator } from '../composables/useSelectItem';

const props = withDefaults(defineProps<SelectItemIndicatorProps>(), {
  forceMount: undefined,
  as: 'span',
});

const { rendered, parts: { indicator } } = useSelectItemIndicator({
  item: injectSelectItemContext(),
  forceMount: () => props.forceMount,
});
</script>

<template>
  <TemplateMerge v-if="rendered && as === 'template'" :part="indicator">
    <slot :props="indicator" />
  </TemplateMerge>
  <span v-else-if="rendered && as === 'span'" v-bind="indicator">
    <slot :props="indicator" />
  </span>
  <component :is="as" v-else-if="rendered" v-bind="indicator">
    <slot :props="indicator" />
  </component>
</template>
