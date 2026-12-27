<script lang="ts">
import type { Component } from 'vue';
import type { PartBindings } from '../../../core/parts';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { SeparatorOrientation } from '../composables/useSeparator';

/**
 * Visual or semantic divider separating groups of content horizontally or
 * vertically (`role="separator"` by default, or `role="none"` when `decorative`).
 */
export interface SeparatorProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * Orientation of the separator. Any value other than `'vertical'` normalizes
   * to `'horizontal'`.
   *
   * @default 'horizontal'
   */
  orientation?: SeparatorOrientation;
  /**
   * Purely decorative divider (`role="none"` without `aria-orientation`).
   * @default false
   */
  decorative?: boolean;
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
import { useSeparator } from '../composables/useSeparator';

const props = withDefaults(defineProps<SeparatorProps>(), {
  orientation: undefined,
  decorative: undefined,
  as: 'div',
});

const api = useSeparator({
  orientation: () => props.orientation,
  decorative: () => props.decorative,
});

defineExpose({
  $el: api.element,
  element: api.element,
  orientation: api.orientation,
  decorative: api.decorative,
});

const { orientation: resolvedOrientation, decorative: resolvedDecorative } = api;
const { root } = api.parts;

defineSlots<{
  default?: (props: {
    props: PartBindings;
    orientation: SeparatorOrientation;
    decorative: boolean;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :orientation="resolvedOrientation" :decorative="resolvedDecorative" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :orientation="resolvedOrientation" :decorative="resolvedDecorative" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :orientation="resolvedOrientation" :decorative="resolvedDecorative" />
  </component>
</template>
