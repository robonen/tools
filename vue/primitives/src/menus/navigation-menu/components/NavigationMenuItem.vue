<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * A single entry in a `NavigationMenuList` (`<li>` by default), pairing one
 * `NavigationMenuTrigger` + `NavigationMenuContent` (or a standalone
 * `NavigationMenuLink`) under a shared `value`.
 */
export interface NavigationMenuItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'li'
   */
  as?: string | Component;
  /** Unique item value; auto-generated when omitted. */
  value?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectNavigationMenuContext, provideNavigationMenuItemContext } from '../composables/context';
import { useNavigationMenuItem } from '../composables/useNavigationMenuItem';

const props = withDefaults(defineProps<NavigationMenuItemProps>(), {
  as: 'li',
});

const api = useNavigationMenuItem({
  menu: injectNavigationMenuContext(),
  value: () => props.value,
});

provideNavigationMenuItemContext(api);
defineExpose({ $el: api.element, element: api.element, open: api.open, value: api.value });

const { open: isOpen, parts: { item } } = api;

defineSlots<{
  default?: (props: { props: typeof item.value; open: boolean }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :open="isOpen" />
  </TemplateMerge>
  <li v-else-if="as === 'li'" v-bind="item" :ref="item.ref">
    <slot :props="item" :open="isOpen" />
  </li>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :open="isOpen" />
  </component>
</template>
