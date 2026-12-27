<script lang="ts">
import type { Keymap } from '@robonen/vue';
import type { Component } from 'vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Direction } from '../../../utilities/config-provider';

/**
 * A horizontal bar of pull-down menus (`role="menubar"`), like the File / Edit /
 * View row in a desktop application. Coordinates its `MenubarMenu` children so
 * at most one menu is open at a time, maintains a single roving tab stop across
 * the triggers, supports trigger-level typeahead, and switches menus on
 * horizontal arrow keys or pointer hover.
 */
export interface MenubarRootProps extends /* @vue-ignore */ PrimitiveAttributes {
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`). @default 'div'
   */
  as?: string | Component;
  /** The controlled active menu value (`v-model`). */
  modelValue?: string;
  /** The initially open menu value while uncontrolled. */
  defaultValue?: string;
  /** Reading direction (`'ltr'` or `'rtl'`). */
  dir?: Direction;
  /** Wrap horizontal arrow navigation at the ends of the bar. @default true */
  loop?: boolean;
  /** Disables every trigger in the menubar. @default false */
  disabled?: boolean;
  /** Extra key bindings for trigger navigation (`null` disables a key). */
  keymap?: Keymap<RovingAction>;
}

export interface MenubarRootEmits {
  /** The active menu value changed (`v-model`). */
  'update:modelValue': [value: string | undefined];
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { provideMenubarContext } from '../composables/context';
import { useMenubar } from '../composables/useMenubar';

const props = withDefaults(defineProps<MenubarRootProps>(), {
  as: 'div',
  modelValue: undefined,
  loop: undefined,
  disabled: undefined,
});
const emit = defineEmits<MenubarRootEmits>();

const api = useMenubar({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  dir: () => props.dir,
  loop: () => props.loop,
  disabled: () => props.disabled,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
});

provideMenubarContext(api);
defineExpose({ $el: api.element, element: api.element, value: api.value });

const { value: activeValue, parts: { root } } = api;

defineSlots<{
  default?: (props: { props: typeof root.value; modelValue: string | undefined }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :model-value="activeValue" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root" :ref="root.ref">
    <slot :props="root" :model-value="activeValue" />
  </div>
  <component :is="as" v-else v-bind="root" :ref="root.ref">
    <slot :props="root" :model-value="activeValue" />
  </component>
</template>
