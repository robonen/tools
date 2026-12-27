<script lang="ts">
import type { PrimitiveAttributes, PrimitiveProps } from '../../../core/primitive';
import type { TimelineMarker as TimelineMarkerData } from '../composables/utils';

/**
 * Time-pinned marker button (`data-marker-id`) that jumps the playhead on click.
 */
export interface TimelineMarkerProps
  extends PrimitiveProps,
  /* @vue-ignore */ PrimitiveAttributes {
  /** Id of the marker this pin renders. */
  markerId: string;
}
</script>

<script setup lang="ts">
import { TemplateMerge } from '../../../core/parts';
import { useTimelineMarker } from '../composables/useTimeline';

const props = withDefaults(defineProps<TimelineMarkerProps>(), {
  as: 'button',
});

const api = useTimelineMarker({
  markerId: () => props.markerId,
  nativeButton: () => props.as === 'button',
});

defineExpose({ element: api.element });

const { marker: markerRecord, parts: { marker } } = api;

defineSlots<{
  default?: (props: {
    props: typeof marker.value;
    marker: TimelineMarkerData | undefined;
  }) => unknown;
}>();
</script>

<template>
  <TemplateMerge v-if="as === 'template'" :part="marker">
    <slot :props="marker" :marker="markerRecord" />
  </TemplateMerge>
  <button v-else-if="as === 'button'" v-bind="marker" :ref="marker.ref">
    <slot :props="marker" :marker="markerRecord" />
  </button>
  <component :is="as" v-else v-bind="marker" :ref="marker.ref">
    <slot :props="marker" :marker="markerRecord" />
  </component>
</template>
