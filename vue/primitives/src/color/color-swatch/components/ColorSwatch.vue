<script lang="ts">
import type { HSVA } from '@robonen/stdlib';
import type { Component } from 'vue';
import type { PrimitiveAttributes } from '../../../core/primitive';

/** Accessible color preview swatch with automatic alpha checkerboard backdrop. */
export interface ColorSwatchProps extends /* @vue-ignore */ PrimitiveAttributes {
  value: string | HSVA;
  label?: string;
  as?: string | Component;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useColorSwatch } from '../composables/useColorSwatch';

const props = withDefaults(defineProps<ColorSwatchProps>(), {
  label: undefined,
  as: 'span',
});

const api = useColorSwatch({
  value: () => props.value,
  label: () => props.label,
});

defineExpose({ element: api.element, hex: api.hex, cssColor: api.cssColor });
const { swatch } = api.parts;
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="swatch">
    <slot :props="swatch" :hex="api.hex.value" :css-color="api.cssColor.value" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="swatch" :ref="swatch.ref">
    <slot :props="swatch" :hex="api.hex.value" :css-color="api.cssColor.value" />
  </span>
  <component :is="as" v-else v-bind="swatch" :ref="swatch.ref">
    <slot :props="swatch" :hex="api.hex.value" :css-color="api.cssColor.value" />
  </component>
</template>
