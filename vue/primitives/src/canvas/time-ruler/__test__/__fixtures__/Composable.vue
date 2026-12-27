<script setup lang="ts">
import type { TimeRulerDirection, TimeRulerMode } from '../../index';
import {
  useTimeRuler,
  useTimeRulerCursor,
  useTimeRulerScreenReaderSummary,
} from '../../index';
import TickItem from './parts/TickItem.vue';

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

const ruler = useTimeRuler({
  duration: () => props.duration,
  fps: () => props.fps,
  mode: () => props.mode,
  defaultOffset: () => props.defaultOffset,
  defaultZoom: () => props.defaultZoom,
  minZoom: () => props.minZoom,
  maxZoom: () => props.maxZoom,
  focusable: () => props.focusable,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: true,
});

const cursorApi = useTimeRulerCursor({ ruler, time: 2 });
const summaryApi = useTimeRulerScreenReaderSummary({ ruler, settleDelay: 10 });

const { ticks, offset, zoom, parts: { root } } = ruler;
const { parts: { cursor } } = cursorApi;
const { message, parts: { summary } } = summaryApi;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    aria-label="Timeline ruler"
    style="position: relative; width: 400px; height: 32px;"
  >
    <TickItem
      v-for="(t, i) in ticks"
      :key="`${t.value}-${i}`"
      :tick="t"
    />
    <div v-bind="cursor" :ref="cursor.ref" style="top: 0; bottom: 0; width: 2px;" />
    <div v-bind="summary" :ref="summary.ref">
      {{ message }}
    </div>
    <span data-readout style="display: none;">{{ offset.toFixed(2) }}:{{ Math.round(zoom) }}</span>
  </div>
</template>
