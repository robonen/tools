<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';

/**
 * Playhead scrubber (`role="slider"` over `[0, duration]` with SMPTE timecode `aria-valuetext`).
 */
export interface TimelinePlayheadProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Accessible label. @default 'Playhead' */
  label?: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelinePlayhead } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelinePlayheadProps>(), {
  as: 'div',
  label: 'Playhead',
});

const api = useTimelinePlayhead({
  label: () => props.label,
});

defineExpose({ element: api.element });

const { currentTime, parts: { playhead } } = api;

defineSlots<{
  default?: (props: {
    props: typeof playhead.value;
    currentTime: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="playhead">
    <slot :props="playhead" :current-time="currentTime" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="playhead" :ref="playhead.ref">
    <slot :props="playhead" :current-time="currentTime" />
  </div>
  <component :is="as" v-else v-bind="playhead" :ref="playhead.ref">
    <slot :props="playhead" :current-time="currentTime" />
  </component>
</template>
