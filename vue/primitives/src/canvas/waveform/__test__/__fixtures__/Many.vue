<script setup lang="ts">
import { shallowRef } from 'vue';
import { WaveformBars, WaveformCursor, WaveformRoot } from '../../index';

const { n = 1 } = defineProps<{ n?: number }>();
const PEAKS = Float32Array.from({ length: 24 }, (_, i) => Math.sin((i / 24) * Math.PI * 4));
const time = shallowRef(10);
function flip() {
  time.value = time.value === 10 ? 50 : 10;
}
</script>

<template>
  <div>
    <button type="button" data-flip @click="flip">
      Flip
    </button>
    <WaveformRoot
      v-for="i in n"
      :key="i"
      :peaks="PEAKS"
      :duration="100"
      :current-time="time"
      :style="{ position: 'relative', width: '180px', height: '40px' }"
    >
      <WaveformBars :style="{ width: '100%', height: '100%' }" />
      <WaveformCursor :style="{ position: 'absolute', top: '0', width: '4px', height: '100%' }" />
    </WaveformRoot>
  </div>
</template>
