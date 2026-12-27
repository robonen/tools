<script setup lang="ts">
import { ref } from 'vue';
import SliderRange from '../../components/SliderRange.vue';
import SliderRoot from '../../components/SliderRoot.vue';
import SliderThumb from '../../components/SliderThumb.vue';
import SliderTrack from '../../components/SliderTrack.vue';

const { defaultValue = [40], disabled = false, name, orientation, inverted = false, minSteps = 0, step = 1 } = defineProps<{ defaultValue?: number[]; disabled?: boolean; name?: string; orientation?: 'horizontal' | 'vertical'; inverted?: boolean; minSteps?: number; step?: number }>();
const model = ref(defaultValue);
const commits = ref(0);
</script>

<template>
  <form aria-label="Filters">
    <SliderRoot v-model="model" :default-value="defaultValue" :disabled="disabled" :name="name" :orientation="orientation" :inverted="inverted" :min-steps-between-thumbs="minSteps" :step="step" @value-commit="commits++">
      <SliderTrack class="track" :style="orientation === 'vertical' ? 'position: relative; display: block; width: 8px; height: 200px' : 'position: relative; display: block; width: 200px; height: 8px'">
        <SliderRange class="range" style="position: absolute; display: block" />
        <SliderThumb v-for="(_, i) in defaultValue" :key="i" class="thumb" style="position: absolute; display: block; width: 10px; height: 10px" v-bind="defaultValue.length === 1 ? { 'aria-label': 'Volume' } : {}" />
      </SliderTrack>
    </SliderRoot>
    <button type="reset">
      Reset
    </button>
  </form>
  <output>{{ model.join(',') }}|{{ commits }}</output>
</template>
