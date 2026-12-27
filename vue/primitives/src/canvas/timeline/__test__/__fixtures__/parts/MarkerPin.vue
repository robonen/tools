<script setup lang="ts">
import type { UseTimelineReturn } from '../../../index';
import { useTimelineMarker } from '../../../index';

const props = defineProps<{
  timeline: UseTimelineReturn;
  markerId: string;
}>();

const markerApi = useTimelineMarker({
  timeline: props.timeline,
  markerId: () => props.markerId,
});

const { marker: markerRecord, parts: { marker } } = markerApi;
</script>

<template>
  <button v-bind="marker" :ref="marker.ref">
    {{ markerRecord?.label }}
  </button>
</template>
