<script setup lang="ts">
import type { UseWaveformReturn } from '../../../index';
import { useWaveformRegion, useWaveformRegionHandle } from '../../../index';

const props = defineProps<{
  waveform: UseWaveformReturn;
  regionId: string;
}>();

const regionApi = useWaveformRegion({
  waveform: props.waveform,
  regionId: () => props.regionId,
});
const startApi = useWaveformRegionHandle({
  waveform: props.waveform,
  region: regionApi.regionContext,
  edge: 'start',
});
const endApi = useWaveformRegionHandle({
  waveform: props.waveform,
  region: regionApi.regionContext,
  edge: 'end',
});

const { parts: { region } } = regionApi;
const { parts: { handle: startHandle } } = startApi;
const { parts: { handle: endHandle } } = endApi;
</script>

<template>
  <div v-bind="region" :ref="region.ref">
    <div
      v-bind="startHandle"
      :ref="startHandle.ref"
      style="position: absolute; left: 0; top: 0; width: 8px; height: 100%;"
    />
    <div
      v-bind="endHandle"
      :ref="endHandle.ref"
      style="position: absolute; right: 0; top: 0; width: 8px; height: 100%;"
    />
  </div>
</template>
