<script setup lang="ts">
import type { WaveformDirection, WaveformRegionData } from '../../index';
import {
  WaveformBars,
  WaveformCursor,
  WaveformEmpty,
  WaveformRegion,
  WaveformRegionHandle,
  WaveformRoot,
  formatWaveformBarStyle,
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
    v-slot="{ props: rootProps, regions }"
    as="template"
    :peaks="peaks"
    :duration="duration"
    :default-current-time="defaultCurrentTime"
    :default-regions="defaultRegions"
    :create-region-on-drag="createRegionOnDrag"
    :step="step"
    :large-step="largeStep"
    :disabled="disabled"
    :dir="dir"
  >
    <div
      class="mine-wf-root"
      v-bind="rootProps"
      :ref="rootProps.ref"
      aria-label="Track waveform"
      style="position: relative; width: 300px; height: 60px;"
    >
      <WaveformBars v-slot="{ props: barsProps, bars }" as="template">
        <div
          class="mine-wf-bars"
          v-bind="barsProps"
          :ref="barsProps.ref"
          style="width: 100%; height: 100%;"
        >
          <span
            v-for="(bar, i) in bars"
            :key="i"
            data-waveform-bar=""
            :style="formatWaveformBarStyle(bar)"
          />
        </div>
      </WaveformBars>
      <WaveformRegion
        v-for="r in regions"
        :key="r.id"
        v-slot="{ props: regProps }"
        as="template"
        :region-id="r.id"
      >
        <div class="mine-wf-region" v-bind="regProps" :ref="regProps.ref">
          <WaveformRegionHandle v-slot="{ props: shProps }" as="template" edge="start">
            <div
              class="mine-wf-handle"
              v-bind="shProps"
              :ref="shProps.ref"
              style="position: absolute; left: 0; top: 0; width: 8px; height: 100%;"
            />
          </WaveformRegionHandle>
          <WaveformRegionHandle v-slot="{ props: ehProps }" as="template" edge="end">
            <div
              class="mine-wf-handle"
              v-bind="ehProps"
              :ref="ehProps.ref"
              style="position: absolute; right: 0; top: 0; width: 8px; height: 100%;"
            />
          </WaveformRegionHandle>
        </div>
      </WaveformRegion>
      <WaveformCursor v-slot="{ props: curProps }" as="template">
        <div
          class="mine-wf-cursor"
          v-bind="curProps"
          :ref="curProps.ref"
          style="position: absolute; top: 0; width: 8px; height: 100%;"
        />
      </WaveformCursor>
      <WaveformEmpty v-slot="{ props: emptyProps }" as="template">
        <div class="mine-wf-empty" v-bind="emptyProps" :ref="emptyProps.ref">
          No audio
        </div>
      </WaveformEmpty>
    </div>
  </WaveformRoot>
</template>
