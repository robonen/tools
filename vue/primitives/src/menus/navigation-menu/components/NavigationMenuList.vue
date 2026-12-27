<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * The list of `NavigationMenuItem`s (`<ul>` by default), wrapped in a
 * relatively positioned track that hosts `NavigationMenuIndicator`.
 */
export interface NavigationMenuListProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The inner list element to render: a tag, a component, or `'template'` to
   * merge onto your own element (bind the slot's `props`). @default 'ul'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts">
import type { PartBindings } from '../../../core/parts';
import { mergeProps, useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectNavigationMenuContext } from '../composables/context';

defineOptions({ inheritAttrs: false });

const props = withDefaults(defineProps<NavigationMenuListProps>(), {
  as: 'ul',
});
const attrs: Record<string, unknown> = useAttrs();

const menu = injectNavigationMenuContext();
const { listWrapper, list } = menu.parts;

defineExpose({ $el: menu.indicatorTrack, element: menu.listElement });

defineSlots<{
  default?: (props: { props: PartBindings }) => unknown;
}>();
</script>

<template>
  <div v-bind="listWrapper" :ref="listWrapper.ref">
    <TemplateMerge v-if="props.as === 'template'" :part="mergeProps(attrs, list)">
      <slot :props="mergeProps(attrs, list)" />
    </TemplateMerge>
    <ul v-else-if="props.as === 'ul'" v-bind="mergeProps(attrs, list)" :ref="list.ref">
      <slot :props="mergeProps(attrs, list)" />
    </ul>
    <component :is="props.as" v-else v-bind="mergeProps(attrs, list)" :ref="list.ref">
      <slot :props="mergeProps(attrs, list)" />
    </component>
  </div>
</template>
