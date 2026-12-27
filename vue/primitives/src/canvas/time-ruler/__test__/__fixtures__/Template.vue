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
    v-slot="{ props: rootProps, ticks }"
    as="template"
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
    @update:offset="liveOffset = $event"
    @update:zoom="liveZoom = $event"
  >
    <div
      class="mine-ruler-root"
      v-bind="rootProps"
      :ref="rootProps.ref"
      aria-label="Timeline ruler"
      style="position: relative; width: 400px; height: 32px;"
    >
      <template v-for="(t, i) in ticks" :key="`${t.value}-${i}`">
        <TimeRulerTick v-slot="{ props: tickProps }" as="template" :tick="t">
          <div class="mine-ruler-tick" v-bind="tickProps" :ref="tickProps.ref" style="top: 0; bottom: 0; width: 1px;" />
        </TimeRulerTick>
        <TimeRulerLabel v-if="t.major" v-slot="{ props: labelProps }" as="template" :tick="t">
          <span class="mine-ruler-label" v-bind="labelProps" :ref="labelProps.ref">{{ t.label }}</span>
        </TimeRulerLabel>
      </template>
      <TimeRulerCursor v-slot="{ props: cursorProps }" as="template" :time="2">
        <div class="mine-ruler-cursor" v-bind="cursorProps" :ref="cursorProps.ref" style="top: 0; bottom: 0; width: 2px;" />
      </TimeRulerCursor>
      <TimeRulerScreenReaderSummary v-slot="{ props: sumProps, message }" as="template" :settle-delay="10">
        <div class="mine-ruler-summary" v-bind="sumProps" :ref="sumProps.ref">
          {{ message }}
        </div>
      </TimeRulerScreenReaderSummary>
      <span data-readout style="display: none;">{{ liveOffset.toFixed(2) }}:{{ Math.round(liveZoom) }}</span>
    </div>
  </TimeRulerRoot>
</template>
