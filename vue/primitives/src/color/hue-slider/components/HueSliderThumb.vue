<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Draggable `role="slider"` thumb for `HueSliderRoot` (`0–360°`, default
 * `aria-label="Hue"` unless labeled or inside a labeled `ColorFieldRoot`).
 */
export interface HueSliderThumbProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectHueSliderContext } from '../composables/context';
import { useHueSliderThumb } from '../composables/useHueSlider';

withDefaults(defineProps<HueSliderThumbProps>(), {
  as: 'span',
});

const attrs = useAttrs();
const slider = injectHueSliderContext();
const api = useHueSliderThumb({
  slider,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
});

defineExpose({ element: api.element });

const { hue, percent, parts: { thumb } } = api;

defineSlots<{
  default?: (props: {
    props: typeof thumb.value;
    hue: number;
    percent: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="thumb">
    <slot :props="thumb" :hue="hue" :percent="percent" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :hue="hue" :percent="percent" />
  </span>
  <component :is="as" v-else v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :hue="hue" :percent="percent" />
  </component>
</template>
