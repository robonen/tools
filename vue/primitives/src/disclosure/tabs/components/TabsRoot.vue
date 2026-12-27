<script lang="ts">
import type { PrimitiveAttributes } from '../../../core/primitive';
import type { Component } from 'vue';
import type { Keymap } from '@robonen/vue';
import type { RovingAction } from '../../../core/behaviors/useRovingFocus';
import type { TabsOrientation, TabsValue } from '../composables/useTabs';

/**
 * Layered panels with one visible at a time, each shown by its tab (WAI-ARIA
 * tabs): settings sections, dashboards, product details. Holds the selected
 * value (`v-model` or `defaultValue`, strings or numbers) and the keyboard
 * behavior of the tab list: arrows move between enabled tabs (in reading
 * direction), Home/End and PageUp/PageDown jump to the ends, and the tab stop
 * stays on the selected tab. With `activationMode: 'manual'` arrows only move
 * focus and Enter or Space selects.
 */
export interface TabsRootProps<V extends TabsValue = TabsValue> extends /* @vue-ignore */ PrimitiveAttributes {
  /** The controlled selected value (`v-model`). */
  modelValue?: V;
  /** The initially selected value while uncontrolled. */
  defaultValue?: V;
  /** @default 'horizontal' */
  orientation?: TabsOrientation;
  /** Reading direction for arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: 'ltr' | 'rtl';
  /** Wrap arrow navigation at the ends. @default true */
  loop?: boolean;
  /** Disables every tab. */
  disabled?: boolean;
  /** @default 'automatic' */
  activationMode?: 'automatic' | 'manual';
  /** Unmount inactive panels; with `false` they stay in the page, `hidden`. @default true */
  unmountOnHide?: boolean;
  /** Extra key bindings for moving between tabs; `null` removes one. */
  keymap?: Keymap<RovingAction>;
  /**
   * The element to render: a tag, a component, or `'template'` to merge onto
   * your own element (bind the slot's `props`).
   *
   * @default 'div'
   */
  as?: string | Component;
}
</script>

<script setup lang="ts" generic="V extends TabsValue = TabsValue">
import { TemplateMerge } from '../../../core/parts';
import { provideTabsContext } from '../composables/context';
import { useTabs } from '../composables/useTabs';


const props = withDefaults(defineProps<TabsRootProps<V>>(), {
  modelValue: undefined,
  loop: undefined,
  disabled: undefined,
  unmountOnHide: undefined,
  as: 'div',
});

const emit = defineEmits<{ 'update:modelValue': [value: V] }>();

const api = useTabs<V>({
  modelValue: () => props.modelValue,
  defaultValue: props.defaultValue,
  orientation: () => props.orientation,
  dir: () => props.dir,
  loop: () => props.loop,
  disabled: () => props.disabled,
  activationMode: () => props.activationMode,
  unmountOnHide: () => props.unmountOnHide,
  keymap: () => props.keymap,
  onChange: value => emit('update:modelValue', value),
});

provideTabsContext(api as never);
defineExpose({ value: api.value });

const { root } = api.parts;
const { value: selected } = api;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="root">
    <slot :props="root" :value="selected" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="root">
    <slot :props="root" :value="selected" />
  </div>
  <component :is="as" v-else v-bind="root">
    <slot :props="root" :value="selected" />
  </component>
</template>
