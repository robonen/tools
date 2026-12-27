<script setup lang="ts">
import type { WaveformDirection, WaveformRegionData } from '../../index';
import {
  WaveformBars,
  WaveformCursor,
  WaveformEmpty,
  WaveformRegion,
  WaveformRegionHandle,
  WaveformRoot,
} from '../../index';

withDefaults(defineProps<{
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
</script>

<template>
  <WaveformRoot
    v-slot="{ regions }"
    aria-label="Track waveform"
    :peaks="peaks"
    :duration="duration"
    :default-current-time="defaultCurrentTime"
    :default-regions="defaultRegions"
    :create-region-on-drag="createRegionOnDrag"
    :step="step"
    :large-step="largeStep"
    :disabled="disabled"
    :dir="dir"
    style="position: relative; width: 300px; height: 60px;"
  >
    <WaveformBars style="width: 100%; height: 100%;" />
    <WaveformRegion
      v-for="r in regions"
      :key="r.id"
      :region-id="r.id"
    >
      <WaveformRegionHandle
        edge="start"
        style="position: absolute; left: 0; top: 0; width: 8px; height: 100%;"
      />
      <WaveformRegionHandle
        edge="end"
        style="position: absolute; right: 0; top: 0; width: 8px; height: 100%;"
      />
    </WaveformRegion>
    <WaveformCursor style="position: absolute; top: 0; width: 8px; height: 100%;" />
    <WaveformEmpty>No audio</WaveformEmpty>
  </WaveformRoot>
</template>
