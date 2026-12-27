<script setup lang="ts">
import type { HistogramChannel, HistogramData, HistogramScaleType } from '../../composables/utils';
import { shallowRef } from 'vue';
import { useHistogram, useHistogramBars } from '../../composables/useHistogram';

const props = withDefaults(defineProps<{
  initialData?: HistogramData;
  channel?: HistogramChannel;
  scaleType?: HistogramScaleType;
  disabled?: boolean;
  group?: boolean;
}>(), {
  initialData: () => [0, 50, 100],
  channel: 'l',
  scaleType: 'linear',
  disabled: false,
  group: false,
});

const data = shallowRef<HistogramData>(props.initialData);
const activeChannel = shallowRef<HistogramChannel>(props.channel);
const activeScale = shallowRef<HistogramScaleType>(props.scaleType);

const histogram = useHistogram({
  data,
  channel: activeChannel,
  scaleType: activeScale,
  disabled: () => props.disabled,
  group: () => props.group,
});

const barsApi = useHistogramBars({ histogram });
const { hasData, parts: { root } } = histogram;
const { series, parts: { bars } } = barsApi;
</script>

<template>
  <div>
    <div v-bind="root" :ref="root.ref" style="width: 120px; height: 40px;">
      <div v-bind="bars" :ref="bars.ref">
        <div
          v-for="row in series"
          :key="row.channel"
          :data-channel="row.channel"
          :style="row.varStyle"
        >
          <div
            v-for="(barStyle, i) in row.barStyles"
            :key="i"
            :data-bar="i"
            :style="barStyle"
          />
        </div>
      </div>
    </div>
    <span data-summary>{{ activeChannel }}|{{ activeScale }}|{{ hasData }}</span>
    <button type="button" data-empty-btn @click="data = [0, 0, 0]">
      Empty
    </button>
    <button type="button" data-rgb-btn @click="data = { r: [1, 2], g: [3, 4], b: [5, 6] }; activeChannel = 'rgb'">
      RGB
    </button>
    <button type="button" data-log-btn @click="activeScale = 'log'">
      Log
    </button>
  </div>
</template>
