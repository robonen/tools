<script setup lang="ts">
import { useSlider } from '../../composables/useSlider';
import Thumb from './parts/Thumb.vue';

const { defaultValue = [40], disabled = false, name, orientation, inverted = false, minSteps = 0, step = 1 } = defineProps<{ defaultValue?: number[]; disabled?: boolean; name?: string; orientation?: 'horizontal' | 'vertical'; inverted?: boolean; minSteps?: number; step?: number }>();

const slider = useSlider({
  defaultValue,
  disabled: () => disabled,
  name: () => name,
  orientation: () => orientation,
  inverted: () => inverted,
  minStepsBetweenThumbs: () => minSteps,
  step: () => step,
});
const { root, track, range } = slider.parts;
</script>

<template>
  <form aria-label="Filters">
    <span v-bind="root" :ref="root.ref">
      <span v-bind="track" :ref="track.ref" class="track" :style="orientation === 'vertical' ? 'position: relative; display: block; width: 8px; height: 200px' : 'position: relative; display: block; width: 200px; height: 8px'">
        <span v-bind="range" class="range" style="position: absolute; display: block" />
        <Thumb v-for="(_, i) in defaultValue" :key="i" :slider="slider" :label="defaultValue.length === 1 ? 'Volume' : undefined" />
      </span>
    </span>
    <button type="reset">
      Reset
    </button>
  </form>
</template>
