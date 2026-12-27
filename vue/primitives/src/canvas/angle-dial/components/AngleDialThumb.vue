<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { AngleDialValueText } from '../composables/useAngleDial';

/**
 * Draggable `role="slider"` handle of an `AngleDialRoot` (radial control: omits `aria-orientation`).
 */
export interface AngleDialThumbProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Custom `aria-valuetext` formatter (`(deg) => `${Math.round(deg)}°`` by default). */
  valueText?: AngleDialValueText;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectAngleDialContext } from '../composables/context';
import { useAngleDialThumb } from '../composables/useAngleDial';

const props = withDefaults(defineProps<AngleDialThumbProps>(), {
  as: 'span',
  valueText: undefined,
});

const attrs = useAttrs();
const dial = injectAngleDialContext();
const api = useAngleDialThumb({
  dial,
  valueText: () => props.valueText,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  hasValueText: () => attrs['aria-valuetext'] !== undefined && attrs['aria-valuetext'] !== null,
});

defineExpose({ element: api.element, point: api.point });

const { value, point, parts: { thumb } } = api;

defineSlots<{
  default?: (props: {
    props: typeof thumb.value;
    value: number;
    point: { x: number; y: number };
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="thumb">
    <slot :props="thumb" :value="value" :point="point" />
  </TemplateMerge>
  <span v-else-if="as === 'span'" v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :value="value" :point="point" />
  </span>
  <component :is="as" v-else v-bind="thumb" :ref="thumb.ref">
    <slot :props="thumb" :value="value" :point="point" />
  </component>
</template>
