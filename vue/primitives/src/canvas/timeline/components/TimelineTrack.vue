<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TimelineTrack as TimelineTrackData } from '../composables/utils';

/**
 * Single track lane resolving its track record and providing `TimelineTrackContext`.
 */
export interface TimelineTrackProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Id of the track this lane renders. */
  trackId: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelineTrack } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineTrackProps>(), {
  as: 'div',
});

const api = useTimelineTrack({
  trackId: () => props.trackId,
});

defineExpose({ element: api.element });

const { track: trackRecord, height, parts: { track } } = api;

defineSlots<{
  default?: (props: {
    props: typeof track.value;
    track: TimelineTrackData | undefined;
    height: number;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="track">
    <slot :props="track" :track="trackRecord" :height="height" />
  </TemplateMerge>
  <div v-else-if="as === 'div'" v-bind="track" :ref="track.ref">
    <slot :props="track" :track="trackRecord" :height="height" />
  </div>
  <component :is="as" v-else v-bind="track" :ref="track.ref">
    <slot :props="track" :track="trackRecord" :height="height" />
  </component>
</template>
