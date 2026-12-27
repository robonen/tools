<script lang="ts">
import type { ButtonHTMLAttributes, Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * The button that toggles the dropdown menu on click, Enter, Space, ArrowDown,
 * or ArrowUp, and anchors the menu's position. Carries `aria-haspopup="menu"`,
 * `aria-expanded`, `aria-controls` (while open), and `data-state`; focus
 * returns to it when the menu closes.
 */
export interface DropdownMenuTriggerProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ Pick<ButtonHTMLAttributes, 'disabled'> {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'button'
   */
  as?: string | Component;
  /** Disables opening the menu from the trigger. @default false */
  disabled?: boolean;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectDropdownMenuContext } from '../composables/context';
import { useDropdownMenuTrigger } from '../composables/useDropdownMenuTrigger';

const props = withDefaults(defineProps<DropdownMenuTriggerProps>(), {
  as: 'button',
  disabled: undefined,
});

const api = useDropdownMenuTrigger({
  menu: injectDropdownMenuContext(),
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
