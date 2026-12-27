<script lang="ts">
import type { ButtonHTMLAttributes, Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * The button that reveals its item's `NavigationMenuContent` on hover, click,
 * or keyboard, reflects open state via `data-state` and `aria-expanded`, and
 * joins the list's roving focus.
 */
export interface NavigationMenuTriggerProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ Pick<ButtonHTMLAttributes, 'disabled'> {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'button'
   */
  as?: string | Component;
  /** Disables interaction with this trigger. @default false */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectNavigationMenuItemContext } from '../composables/context';
import { useNavigationMenuTrigger } from '../composables/useNavigationMenuTrigger';

const props = withDefaults(defineProps<NavigationMenuTriggerProps>(), {
  as: 'button',
  disabled: undefined,
});

const api = useNavigationMenuTrigger({
  item: injectNavigationMenuItemContext(),
  disabled: () => props.disabled,
  nativeButton: () => props.as === 'button' || props.as === 'template',
});

defineExpose({ $el: api.element, element: api.element });

const { parts: { trigger } } = api;

defineSlots<{
  default?: (props: { props: typeof trigger.value }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="trigger">
    <slot :props="trigger" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </button>
  <component :is="as" v-else v-bind="trigger" :ref="trigger.ref">
    <slot :props="trigger" />
  </component>
</template>
