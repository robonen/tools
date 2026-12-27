<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Accessible zoom-level announcer for a `CanvasStageRoot` with debounced `aria-live="polite"` SR updates.
 */
export interface CanvasStageZoomIndicatorProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Build the announced string from rounded zoom percentage. @default (percent) => `${percent}%` */
  format?: (percent: number) => string;
  /** Debounce delay in ms before announcing. @default 200 */
  settleDelay?: number;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { injectCanvasStageContext } from '../composables/context';
import { useCanvasStageZoomIndicator } from '../composables/useCanvasStage';

const props = withDefaults(defineProps<CanvasStageZoomIndicatorProps>(), {
  as: 'div',
  format: undefined,
  settleDelay: undefined,
});

const stage = injectCanvasStageContext();
const api = useCanvasStageZoomIndicator({
  stage,
  format: () => props.format,
  settleDelay: () => props.settleDelay,
});

defineExpose({ element: api.element });

const { zoom, percent, announced, parts: { indicator, liveRegion } } = api;

defineSlots<{
  default?: (props: {
    props: typeof indicator.value;
    zoom: number;
    percent: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="indicator">
    <slot :props="indicator" :zoom="zoom" :percent="percent" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="indicator" :ref="indicator.ref">
    <slot :props="indicator" :zoom="zoom" :percent="percent" />
    <span v-bind="liveRegion">{{ announced }}</span>
  </div>
  <component :is="as" v-else v-bind="indicator" :ref="indicator.ref">
    <slot :props="indicator" :zoom="zoom" :percent="percent" />
    <span v-bind="liveRegion">{{ announced }}</span>
  </component>
</template>
