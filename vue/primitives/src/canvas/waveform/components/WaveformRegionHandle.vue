<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { WaveformRegionEdge } from '../composables/utils';

/**
 * Start or end trim handle (`role="slider"`) inside a `WaveformRegion`.
 */
export interface WaveformRegionHandleProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Which edge of the parent region this handle trims (`'start'` or `'end'`). */
  edge: WaveformRegionEdge;
}
</script>

<script setup lang="ts">
import { useAttrs } from 'vue';
import { TemplateMerge } from '../../../core/parts';
import { injectWaveformContext, injectWaveformRegionContext } from '../composables/context';
import { useWaveformRegionHandle } from '../composables/useWaveform';

const props = withDefaults(defineProps<WaveformRegionHandleProps>(), {
  as: 'div',
});

const attrs = useAttrs();
const waveform = injectWaveformContext();
const region = injectWaveformRegionContext();
const api = useWaveformRegionHandle({
  waveform,
  region,
  edge: () => props.edge,
  labelled: () => (attrs['aria-label'] ?? attrs['aria-labelledby']) !== undefined,
  hasValueText: () => attrs['aria-valuetext'] !== undefined,
});

defineExpose({ element: api.element });

const { edge: currentEdge, value: currentValue, parts: { handle } } = api;

defineSlots<{
  default?: (props: { props: typeof handle.value; edge: WaveformRegionEdge; value: number }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="handle">
    <slot :props="handle" :edge="currentEdge" :value="currentValue" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :edge="currentEdge" :value="currentValue" />
  </div>
  <component :is="as" v-else v-bind="handle" :ref="handle.ref">
    <slot :props="handle" :edge="currentEdge" :value="currentValue" />
  </component>
</template>
