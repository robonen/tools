<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * 2D `role="slider"` handle for `ColorAreaRoot`, announcing both saturation
 * and brightness via `aria-valuetext`.
 */
export interface ColorAreaThumbProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Override `aria-valuetext` describing both saturation and brightness (`0..1`). */
  valueText?: (saturation: number, value: number) => string | undefined;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectColorAreaContext } from '../composables/context';
import { useColorAreaThumb } from '../composables/useColorArea';

const props = withDefaults(defineProps<ColorAreaThumbProps>(), {
  as: 'span',
  valueText: undefined,
});

const attrs = useAttrs();
const area = injectColorAreaContext();
const api = useColorAreaThumb({
  area,
  valueText: () => props.valueText,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  hasExplicitValueText: () => attrs['aria-valuetext'] !== undefined && attrs['aria-valuetext'] !== null,
});

defineExpose({ element: api.element });

const { saturation, value, parts: { thumb } } = api;

defineSlots<{
  default?: (props: {
    props: typeof thumb.value;
    saturation: number;
    value: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="thumb">
    <slot :props="thumb" :saturation="saturation" :value="value" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :saturation="saturation" :value="value" />
  </span>
  <component :is="as" v-else v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :saturation="saturation" :value="value" />
  </component>
</template>
