<script lang="ts">
import type { AnchorHTMLAttributes, Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * A navigable link (`<a>` by default) placed either directly in a
 * `NavigationMenuList` or inside a `NavigationMenuContent` panel. Selecting it
 * dismisses the open menu (unless `select` calls `preventDefault()`) and sets
 * `aria-current="page"` when `active`.
 */
export interface NavigationMenuLinkProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ AnchorHTMLAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'a'
   */
  as?: string | Component;
  /** Marks the link as the current page (`aria-current="page"`, `data-active`). @default false */
  active?: boolean;
  /** Disables the link. @default false */
  disabled?: boolean;
}

export interface NavigationMenuLinkEmits {
  /** Fired when the link is selected; `event.preventDefault()` keeps the menu open. */
  select: [event: CustomEvent<{ originalEvent: Event }>];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectNavigationMenuContentContext, injectNavigationMenuContext } from '../composables/context';
import { useNavigationMenuLink } from '../composables/useNavigationMenuLink';

const props = withDefaults(defineProps<NavigationMenuLinkProps>(), {
  as: 'a',
  active: undefined,
  disabled: undefined,
});
const emit = defineEmits<NavigationMenuLinkEmits>();

const api = useNavigationMenuLink({
  menu: injectNavigationMenuContext(null),
  content: injectNavigationMenuContentContext(null),
  active: () => props.active,
  disabled: () => props.disabled,
  onSelect: event => emit('select', event),
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { link } } = api;

defineSlots<{
  default?: (props: { props: typeof link.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="link">
    <slot :props="link" />
  </TemplateMerge>
  <a v-else-if="as === 'a'" v-bind="link" :ref="link.ref">
    <slot :props="link" />
  </a>
  <component :is="as" v-else v-bind="link" :ref="link.ref">
    <slot :props="link" />
  </component>
</template>
