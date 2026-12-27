<script setup lang="ts">
import type { HistogramScaleType } from '../../composables/utils';
import { shallowRef } from 'vue';
import HistogramBars from '../../components/HistogramBars.vue';
import HistogramRoot from '../../components/HistogramRoot.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const sampleBins = [0, 12, 48, 120, 240, 190, 96, 32, 8, 0];
const scaleType = shallowRef<HistogramScaleType>('linear');
</script>

<template>
  <div>
    <button
      type="button"
      data-flip
      @click="scaleType = scaleType === 'linear' ? 'log' : 'linear'"
    >
      Flip
    </button>
    <HistogramRoot
      v-for="i in n"
      :key="i"
      :data="sampleBins"
      :scale-type="scaleType"
    >
      <HistogramBars />
    </HistogramRoot>
  </div>
</template>
