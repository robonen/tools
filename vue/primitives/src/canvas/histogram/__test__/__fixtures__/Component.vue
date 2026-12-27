<script setup lang="ts">
import type { HistogramChannel, HistogramData, HistogramScaleType } from '../../composables/utils';
import { shallowRef } from 'vue';
import HistogramBars from '../../components/HistogramBars.vue';
import HistogramRoot from '../../components/HistogramRoot.vue';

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
</script>

<template>
  <div>
    <HistogramRoot
      v-slot="{ hasData }"
      :data="data"
      :channel="activeChannel"
      :scale-type="activeScale"
      :disabled="disabled"
      :group="group"
      style="width: 120px; height: 40px;"
    >
      <HistogramBars />
      <span data-summary>{{ activeChannel }}|{{ activeScale }}|{{ hasData }}</span>
    </HistogramRoot>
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
