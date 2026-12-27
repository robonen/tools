<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { Tick } from '../../../internal/scale';
import type { TimeRulerMode } from '../../time-ruler';

/**
 * Time axis sitting above the tracks, synchronized with the timeline's scale
 * and scrubbing the playhead on click or drag.
 */
export interface TimelineRulerProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Tick label rendering mode. @default 'timecode' */
  mode?: TimeRulerMode;
  /** Target pixel spacing between ticks. @default 80 */
  targetDensity?: number;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelineRuler } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineRulerProps>(), {
  as: 'div',
  mode: 'timecode',
  targetDensity: 80,
});

const api = useTimelineRuler({
  mode: () => props.mode,
  targetDensity: () => props.targetDensity,
});

defineExpose({ element: api.element });

const { ticks, majorTicks, minorTicks, scale, formatTime, parts: { ruler } } = api;

defineSlots<{
  default?: (props: {
    props: typeof ruler.value;
    ticks: Tick[];
    majorTicks: Tick[];
    minorTicks: Tick[];
    scale: (seconds: number) => number;
    formatTime: (seconds: number) => string;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="ruler">
    <slot
      :props="ruler"
      :ticks="ticks"
      :major-ticks="majorTicks"
      :minor-ticks="minorTicks"
      :scale="scale"
      :format-time="formatTime"
    />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="ruler" :ref="ruler.ref">
    <slot
      :props="ruler"
      :ticks="ticks"
      :major-ticks="majorTicks"
      :minor-ticks="minorTicks"
      :scale="scale"
      :format-time="formatTime"
    />
  </div>
  <component :is="as" v-else v-bind="ruler" :ref="ruler.ref">
    <slot
      :props="ruler"
      :ticks="ticks"
      :major-ticks="majorTicks"
      :minor-ticks="minorTicks"
      :scale="scale"
      :format-time="formatTime"
    />
  </component>
</template>
