<script setup lang="ts">
import type { WaveformDirection, WaveformRegionData } from '../../index';
import {
  useWaveform,
  useWaveformBars,
  useWaveformCursor,
  useWaveformEmpty,
} from '../../index';
import Region from './parts/Region.vue';

const props = withDefaults(defineProps<{
  peaks?: number[];
  duration?: number;
  defaultCurrentTime?: number;
  defaultRegions?: WaveformRegionData[];
  createRegionOnDrag?: boolean;
  step?: number;
  largeStep?: number;
  disabled?: boolean;
  dir?: WaveformDirection;
}>(), {
  peaks: () => Array.from({ length: 120 }, (_, i) => Math.sin((i / 120) * Math.PI * 6)),
  duration: 100,
  defaultCurrentTime: 25,
  defaultRegions: () => [{ id: 'r1', start: 10, end: 30, label: 'Intro' }],
  createRegionOnDrag: false,
  step: 5,
  largeStep: 20,
  disabled: false,
  dir: 'ltr',
});

const waveform = useWaveform({
  peaks: () => props.peaks,
  duration: () => props.duration,
  defaultCurrentTime: () => props.defaultCurrentTime,
  defaultRegions: () => props.defaultRegions,
  createRegionOnDrag: () => props.createRegionOnDrag,
  step: () => props.step,
  largeStep: () => props.largeStep,
  disabled: () => props.disabled,
  dir: () => props.dir,
  labelled: true,
});

const barsApi = useWaveformBars({ waveform });
const cursorApi = useWaveformCursor({ waveform });
const emptyApi = useWaveformEmpty({ waveform });

const { regions, parts: { root } } = waveform;
const { bars: barItems, barStyle, parts: { bars } } = barsApi;
const { parts: { cursor } } = cursorApi;
const { visible: emptyVisible, parts: { empty } } = emptyApi;
</script>

<template>
  <div
    v-bind="root"
    :ref="root.ref"
    aria-label="Track waveform"
    style="position: relative; width: 300px; height: 60px;"
  >
    <div v-bind="bars" :ref="bars.ref" style="width: 100%; height: 100%;">
      <span
        v-for="(bar, i) in barItems"
        :key="i"
        data-waveform-bar=""
        :style="barStyle(bar)"
      />
    </div>
    <Region
      v-for="r in regions"
      :key="r.id"
      :waveform="waveform"
      :region-id="r.id"
    />
    <div
      v-bind="cursor"
      :ref="cursor.ref"
      style="position: absolute; top: 0; width: 8px; height: 100%;"
    />
    <div v-if="emptyVisible" v-bind="empty" :ref="empty.ref">
      No audio
    </div>
  </div>
</template>
