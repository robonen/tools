<script setup lang="ts">
import type { TimeRulerDirection, TimeRulerMode } from '../../index';
import { shallowRef } from 'vue';
import {
  TimeRulerCursor,
  TimeRulerLabel,
  TimeRulerRoot,
  TimeRulerScreenReaderSummary,
  TimeRulerTick,
} from '../../index';

const props = withDefaults(defineProps<{
  duration?: number;
  fps?: number;
  mode?: TimeRulerMode;
  defaultOffset?: number;
  defaultZoom?: number;
  minZoom?: number;
  maxZoom?: number;
  focusable?: boolean;
  disabled?: boolean;
  dir?: TimeRulerDirection;
}>(), {
  duration: 600,
  fps: 30,
  mode: 'seconds',
  defaultOffset: 0,
  defaultZoom: 100,
  minZoom: 50,
  maxZoom: 300,
  focusable: true,
  disabled: false,
  dir: 'ltr',
});

const liveOffset = shallowRef(props.defaultOffset);
const liveZoom = shallowRef(props.defaultZoom);
</script>

<template>
  <TimeRulerRoot
    v-slot="{ ticks }"
    aria-label="Timeline ruler"
    :duration="duration"
    :fps="fps"
    :mode="mode"
    :default-offset="defaultOffset"
    :default-zoom="defaultZoom"
    :min-zoom="minZoom"
    :max-zoom="maxZoom"
    :focusable="focusable"
    :disabled="disabled"
    :dir="dir"
    style="position: relative; width: 400px; height: 32px;"
    @update:offset="liveOffset = $event"
    @update:zoom="liveZoom = $event"
  >
    <template v-for="(t, i) in ticks" :key="`${t.value}-${i}`">
      <TimeRulerTick :tick="t" style="top: 0; bottom: 0; width: 1px;" />
      <TimeRulerLabel v-if="t.major" :tick="t" />
    </template>
    <TimeRulerCursor :time="2" style="top: 0; bottom: 0; width: 2px;" />
    <TimeRulerScreenReaderSummary :settle-delay="10" />
    <span data-readout style="display: none;">{{ liveOffset.toFixed(2) }}:{{ Math.round(liveZoom) }}</span>
  </TimeRulerRoot>
</template>
