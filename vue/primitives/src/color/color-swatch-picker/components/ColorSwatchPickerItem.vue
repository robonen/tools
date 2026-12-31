<script lang="ts">
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Individual selectable color swatch (`role="option"`) inside `ColorSwatchPickerRoot`. */
export interface ColorSwatchPickerItemProps extends /* @vue-ignore */ PrimitiveAttributes {
  value: string;
  label?: string;
  disabled?: boolean;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectColorSwatchPickerContext } from '../composables/context';
import { useColorSwatchPickerItem } from '../composables/useColorSwatchPicker';

const props = withDefaults(defineProps<ColorSwatchPickerItemProps>(), {
  label: undefined,
  disabled: undefined,
  as: 'button',
});

const picker = injectColorSwatchPickerContext();
const api = useColorSwatchPickerItem({
  picker,
  value: () => props.value,
  label: () => props.label,
  disabled: () => props.disabled,
});

const { item } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="item">
    <slot :props="item" :selected="api.selected.value" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" type="button" v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="api.selected.value" />
  </button>
  <component :is="as" v-else v-bind="item" :ref="item.ref">
    <slot :props="item" :selected="api.selected.value" />
  </component>
</template>
