<script lang="ts">
import type { ButtonHTMLAttributes, Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/**
 * The button in the menubar (`role="menuitem"`, `aria-haspopup="menu"`) that
 * toggles its `MenubarContent` on click, opens it on Enter, Space, ArrowDown,
 * or ArrowUp, switches open menus on mouse hover, and moves focus across
 * sibling triggers on horizontal arrow keys, Home, End, and typeahead.
 */
export interface MenubarTriggerProps extends /* @vue-ignore */ PrimitiveAttributes, /* @vue-ignore */ Pick<ButtonHTMLAttributes, 'disabled'> {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'button'
   */
  as?: string | Component;
  /** Disables opening or focusing this trigger. @default false */
  disabled?: boolean;
  /** Custom label used for trigger-level typeahead instead of `textContent`. */
  textValue?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectMenubarMenuContext } from '../composables/context';
import { useMenubarTrigger } from '../composables/useMenubarTrigger';

const props = withDefaults(defineProps<MenubarTriggerProps>(), {
  as: 'button',
  disabled: undefined,
});

const api = useMenubarTrigger({
  menu: injectMenubarMenuContext(),
  disabled: () => props.disabled,
  textValue: () => props.textValue,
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
