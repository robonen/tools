<script setup lang="ts">
import type { HSVA } from '../../../internal/color';
import type { HueSliderDirection, HueSliderOrientation } from '../../composables/useHueSlider';
import { shallowRef } from 'vue';
import { useHueSlider, useHueSliderThumb } from '../../composables/useHueSlider';

const props = withDefaults(defineProps<{
  defaultValue?: HSVA;
  step?: number;
  largeStep?: number;
  orientation?: HueSliderOrientation;
  dir?: HueSliderDirection;
  inverted?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  name?: string;
}>(), {
  defaultValue: () => ({ h: 120, s: 0.7, v: 0.8, a: 1 }),
  step: 5,
  largeStep: 10,
  orientation: 'horizontal',
  dir: undefined,
  inverted: false,
  disabled: false,
  readonly: false,
  name: undefined,
});

const color = shallowRef<HSVA>(props.defaultValue);

const slider = useHueSlider({
  defaultValue: props.defaultValue,
  step: () => props.step,
  largeStep: () => props.largeStep,
  orientation: () => props.orientation,
  dir: () => props.dir,
  inverted: () => props.inverted,
  disabled: () => props.disabled,
  readonly: () => props.readonly,
  name: () => props.name,
  onChange: (next) => {
    color.value = next;
  },
});

const { hue, hasInput, parts: { root, input } } = slider;
const { parts: { thumb } } = useHueSliderThumb({ slider });
</script>

<template>
  <form aria-label="Hue form" @submit.prevent>
    <span
      v-bind="root"
      :ref="root.ref"
      class="hue-rail"
      style="position: relative; display: block; width: 200px; height: 20px;"
    >
      <span
        v-bind="thumb"
        :ref="thumb.ref"
        style="position: absolute; width: 12px; height: 12px;"
      />
      <input v-if="hasInput" v-bind="input" :ref="input.ref">
    </span>
    <output>{{ Math.round(hue) }}</output>
  </form>
</template>
