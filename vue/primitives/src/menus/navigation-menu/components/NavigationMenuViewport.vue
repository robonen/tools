<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { NavigationMenuViewportAlign } from '../composables/useNavigationMenuViewport';

/**
 * Shared animated surface that all `NavigationMenuContent` panels teleport
 * into, positioned beneath (or beside) the active trigger and exposing
 * `--primitives-navigation-menu-viewport-{width,height,left,top}`.
 */
export interface NavigationMenuViewportProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'div'
   */
  as?: string | Component;
  /** Keep mounted regardless of open state. @default false */
  forceMount?: boolean;
  /** Alignment relative to the active trigger. @default 'center' */
  align?: NavigationMenuViewportAlign;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectNavigationMenuContext } from '../composables/context';
import { useNavigationMenuViewport } from '../composables/useNavigationMenuViewport';

const props = withDefaults(defineProps<NavigationMenuViewportProps>(), {
  as: 'div',
  forceMount: undefined,
});

const api = useNavigationMenuViewport({
  menu: injectNavigationMenuContext(),
  forceMount: () => props.forceMount,
  align: () => props.align,
});

defineExpose({ $el: api.element, element: api.element });

const { rendered, parts: { viewport } } = api;

defineSlots<{
  default?: (props: { props: typeof viewport.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="rendered && as === 'template'" :part="viewport">
    <slot :props="viewport" />
  </TemplateMerge>
  <div v-else-if="rendered && as === 'div'" v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </div>
  <component :is="as" v-else-if="rendered" v-bind="viewport" :ref="viewport.ref">
    <slot :props="viewport" />
  </component>
</template>
