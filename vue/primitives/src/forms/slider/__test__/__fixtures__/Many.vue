<script setup lang="ts">
import { ref } from 'vue';
import SliderRange from '../../components/SliderRange.vue';
import SliderRoot from '../../components/SliderRoot.vue';
import SliderThumb from '../../components/SliderThumb.vue';
import SliderTrack from '../../components/SliderTrack.vue';

const { n = 1 } = defineProps<{ n?: number }>();
const value = ref(0);
</script>

<template>
  <button data-flip type="button" @click="value = (value + 1) % 100">
    Next
  </button>
  <SliderRoot v-for="i in n" :key="i" :model-value="[value]">
    <SliderTrack>
      <SliderRange />
    </SliderTrack>
    <SliderThumb :aria-label="`Slider ${i}`" />
  </SliderRoot>
</template>
