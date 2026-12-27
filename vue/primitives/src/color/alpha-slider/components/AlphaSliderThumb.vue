<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Draggable `role="slider"` thumb for `AlphaSliderRoot` (`0–1`, default
 * `aria-label="Alpha"` unless labeled or inside a labeled `ColorFieldRoot`).
 */
export interface AlphaSliderThumbProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectAlphaSliderContext } from '../composables/context';
import { useAlphaSliderThumb } from '../composables/useAlphaSlider';

withDefaults(defineProps<AlphaSliderThumbProps>(), {
  as: 'span',
});

const attrs = useAttrs();
const slider = injectAlphaSliderContext();
const api = useAlphaSliderThumb({
  slider,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
});

defineExpose({ element: api.element });

const { alpha, percent, parts: { thumb } } = api;

defineSlots<{
  default?: (props: {
    props: typeof thumb.value;
    alpha: number;
    percent: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="thumb">
    <slot :props="thumb" :alpha="alpha" :percent="percent" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :alpha="alpha" :percent="percent" />
  </span>
  <component :is="as" v-else v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :alpha="alpha" :percent="percent" />
  </component>
</template>
